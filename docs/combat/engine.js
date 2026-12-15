import { alive, fraction, random, TACTIC_POWER, TACTICS, tacticCharges, tacticsPerRound, TRAINING_RULES } from "./config.js";
import { applyEffect, EFFECTS, emit, hasHarmful, initializePassive, snapshot, stat, upkeep } from "./effects.js";
import { SKILLS } from "./skills.js";
import { availableTargets, targetsFor } from "./targeting.js";

const sides = ["player", "enemy"];
const failure = message => ({ ok: false, error: message });
const commands = rules => Object.fromEntries(sides.map(side => [side, { remaining: tacticCharges(rules), orders: [], used: [] }]));
export const budgetUsed = slots => slots.reduce((total, entry) => total + (entry?.profile.cost ?? 0), 0);

export function validateFormation(slots, rules = TRAINING_RULES, available = null) {
  if (!Array.isArray(slots) || slots.length !== rules.slots || !slots.some(Boolean)) {
    return failure("Coloca entre una y seis criaturas.");
  }
  const used = new Set();
  for (const entry of slots.filter(Boolean)) {
    if (!entry.profile?.maxHp || !entry.copyId || (available && available.get(entry.copyId) !== entry.profile.cardId)) {
      return failure("Una de las copias ya no está disponible.");
    }
    if (used.has(entry.copyId)) return failure("Cada copia solo puede ocupar una posición.");
    used.add(entry.copyId);
  }
  if (budgetUsed(slots) > rules.budget) return failure(`El despliegue supera los ${rules.budget} puntos.`);
  return { ok: true };
}

function deploy(slots, side) {
  return slots.flatMap((entry, slot) => entry ? [{
    ...entry.profile, side, slot, id: side + ":" + entry.copyId, hp: entry.profile.maxHp, shield: 0, shields: [],
    cooldowns: {}, effects: {}, hasActed: false, intercepted: false, stunUntil: 0, passiveUsed: false,
    metrics: { damage: 0, received: 0, healing: 0, protection: 0, support: 0, control: 0, skills: 0 }
  }] : []);
}

export function startCombat(player, enemy, { seed = 1, rules = TRAINING_RULES, available = null } = {}) {
  const first = validateFormation(player, rules, available);
  if (!first.ok) return first;
  const second = validateFormation(enemy, rules);
  if (!second.ok) return second;
  const state = { rules, seed: seed >>> 0, initialSeed: seed >>> 0, round: 1, phase: "orders",
    units: [...deploy(player, "player"), ...deploy(enemy, "enemy")], commands: commands(rules),
    events: [], history: [], result: null };
  for (const unit of state.units) initializePassive(state, unit);
  state.history = [...state.events];
  return { ok: true, state };
}

export function canUse(state, unit, key) {
  return alive(unit) && (key === unit.basic || !unit.effects.silence) &&
    (unit.cooldowns[key] ?? 0) <= state.round;
}

function usable(state, unit, key, target = null) {
  const skill = SKILLS[key];
  const pool = availableTargets(state, unit, skill);
  const matches = target ? pool.filter(candidate => candidate.id === target) : pool;
  if (!matches.length) return false;
  if (skill.intent === "heal") return matches.some(candidate => fraction(candidate) < .94 || hasHarmful(candidate) && skill.effects.some(effect => effect.type === "cleanse"));
  if (skill.intent === "cleanse") return matches.some(candidate => hasHarmful(candidate) || fraction(candidate) < .72);
  return true;
}

// Un mando se reserva para la ronda y solo se gasta al ejecutarse.
export function issueOrder(state, side, order) {
  if (state.phase !== "orders" || !sides.includes(side)) return failure("Espera a la próxima ronda.");
  const tactic = TACTICS[order?.type];
  const command = state.commands[side];
  if (!tactic) return failure("Ese mando no existe.");
  if (command.orders.length >= tacticsPerRound(state.rules)) return failure("Ya preparaste un mando para esta ronda.");
  if (command.remaining - command.orders.length <= 0) return failure("No te quedan mandos en este combate.");
  const target = state.units.find(unit => unit.id === order.target && alive(unit));
  if (tactic.target === "enemy" && (!target || target.side === side)) return failure("Elige un rival en pie.");
  if (tactic.target === "ally" && (!target || target.side !== side)) return failure("Elige una criatura aliada en pie.");
  if (order.type === "rescue" && target.hp >= target.maxHp && !hasHarmful(target)) return failure("Esa criatura está ilesa.");
  if (order.type === "unleash") {
    if (target.effects.stun) return failure("Está aturdida y no podrá actuar esta ronda.");
    if (!availableTargets(state, target, SKILLS[target.special]).length) return failure("Su habilidad especial no tiene objetivo ahora.");
  }
  const entry = { type: order.type, ...(tactic.target !== "none" ? { target: target.id } : {}) };
  return { ok: true, state: { ...state, commands: { ...state.commands,
    [side]: { ...command, orders: [...command.orders, entry] } } } };
}

export function clearOrders(state, side = "player") {
  return { ...state, commands: { ...state.commands, [side]: { ...state.commands[side], orders: [] } } };
}

function spend(state, side, order) {
  const command = state.commands[side];
  command.remaining -= 1;
  command.used.push({ round: state.round, type: order.type, ...(order.target ? { target: order.target } : {}) });
}

function openTactics(state) {
  for (const side of sides) for (const order of state.commands[side].orders) {
    emit(state, "tactic", { side, tactic: order.type, target: order.target ?? null });
    if (order.type === "unleash") continue;
    spend(state, side, order);
    const target = state.units.find(unit => unit.id === order.target);
    if (order.type === "rescue" && alive(target)) {
      const amount = Math.min(target.maxHp - target.hp, Math.round(target.maxHp * TACTIC_POWER.rescue));
      if (amount) {
        target.hp += amount;
        emit(state, "heal", { actor: target.id, target: target.id, amount, periodic: false, tactic: true }, target);
      }
      const removed = Object.keys(target.effects).filter(id => EFFECTS[id].harmful);
      for (const id of removed) delete target.effects[id];
      if (removed.length) emit(state, "cleanse", { actor: target.id, target: target.id, effects: removed, tactic: true }, target);
    }
    if (order.type === "wall") {
      for (const ally of state.units.filter(unit => unit.side === side && alive(unit))) {
        const capacity = Math.floor(ally.maxHp * state.rules.shieldCap);
        const amount = Math.max(0, Math.min(capacity - ally.shield, Math.round(ally.maxHp * TACTIC_POWER.wall)));
        if (!amount) continue;
        ally.shields.push({ source: "tactic", amount, until: state.round + 2 });
        ally.shield += amount;
        emit(state, "shield", { actor: ally.id, target: ally.id, amount, tactic: true }, ally);
      }
    }
  }
}

// Desatar amplifica daño, curación y escudos, y alarga los estados.
const unleashed = effect => ["damage", "heal", "shield"].includes(effect.type)
  ? { ...effect, factor: (effect.factor ?? 1) * TACTIC_POWER.unleash }
  : effect.type === "status" ? { ...effect, duration: (effect.duration ?? 1) + 1 } : effect;

function chooseAction(state, actor, difficulty) {
  const orders = state.commands[actor.side].orders;
  const focus = orders.find(order => order.type === "focus")?.target;
  if (orders.some(order => order.type === "unleash" && order.target === actor.id)) {
    const skill = SKILLS[actor.special];
    const attack = ["offense", "control"].includes(skill.intent);
    const targets = targetsFor(state, actor, skill, attack ? focus : null, difficulty);
    if (targets.length) return { skill, targets, priority: 999, unleashed: true };
  }
  const keys = [actor.special, actor.main, actor.basic].filter(key => canUse(state, actor, key));
  const choices = keys.flatMap(key => {
    const skill = SKILLS[key];
    const attack = ["offense", "control"].includes(skill.intent);
    const targets = targetsFor(state, actor, skill, attack ? focus : null, difficulty);
    if (!targets.length || !usable(state, actor, key, targets[0].id)) return [];
    const target = targets[0];
    const critical = skill.intent === "heal" && fraction(target) < .38;
    const value = {
      offense: key === actor.basic ? 4 : 17,
      control: 19 + Number(!hasHarmful(target)) * 8,
      heal: 18 + (1 - fraction(target)) * 38,
      cleanse: 19 + Number(hasHarmful(target)) * 23,
      guard: target.shield > target.maxHp * .16 ? -3 : 20 + Number(target.role === "healer") * 6 +
        Number(fraction(target) < .55) * 4,
      buff: skill.effects.some(effect => target.effects[effect.id]) ? 5 : 24
    }[skill.intent];
    // Con un asalto concentrado, atacar al marcado pesa más que proteger o potenciar.
    const priority = (critical ? 120 : 0) + value + (key === actor.special ? 4 : 0)
      + (attack && target.id === focus ? 16 : 0) + (attack && difficulty === "hard" && target.effects.expose ? 8 : 0)
      - (difficulty === "beginner" && key === actor.special && !critical ? 11 : 0);
    return [{ skill, targets, priority }];
  });
  return choices.sort((a, b) => b.priority - a.priority)[0];
}

function resultIfFinished(state, limit = false) {
  const player = state.units.some(unit => unit.side === "player" && alive(unit));
  const enemy = state.units.some(unit => unit.side === "enemy" && alive(unit));
  if (player && enemy && !limit) return false;
  let winner = player === enemy ? null : player ? "player" : "enemy";
  // En la Arena, si se agota el tiempo gana quien conserva más vida.
  if (!winner && player && enemy && state.rules.tiebreak === "health") {
    const share = side => {
      const units = state.units.filter(unit => unit.side === side);
      return units.reduce((sum, unit) => sum + Math.max(0, unit.hp), 0) / units.reduce((sum, unit) => sum + unit.maxHp, 0);
    };
    const gap = share("player") - share("enemy");
    winner = Math.abs(gap) < .01 ? null : gap > 0 ? "player" : "enemy";
  }
  state.result = { winner, reason: limit && player && enemy ? "limit" : "incapacitation", rounds: state.round };
  state.phase = "finished";
  emit(state, "result", state.result);
  return true;
}

export function resolveRound(previous, difficulty = "normal", playerDifficulty = "normal") {
  if (previous.phase !== "orders") return previous;
  const state = {
    ...previous, events: [], units: structuredClone(previous.units), commands: structuredClone(previous.commands)
  };
  emit(state, "round");
  if (!resultIfFinished(state)) {
    openTactics(state);
    const initiative = state.units.filter(alive).map(unit => ({ unit, tie: random(state) }));
    initiative.sort((a, b) => stat(b.unit, "agility") - stat(a.unit, "agility") || a.tie - b.tie);
    emit(state, "initiative", { order: initiative.map(({ unit }) => unit.id) });
    for (const { unit } of initiative) {
      if (!alive(unit)) continue;
      if (unit.effects.stun) {
        unit.hasActed = true;
        emit(state, "skip", { actor: unit.id, effect: "stun" }, unit);
        continue;
      }
      const action = chooseAction(state, unit, unit.side === "enemy" ? difficulty : playerDifficulty);
      unit.hasActed = true;
      if (!action) continue;
      const { skill, targets } = action;
      const special = skill.id === unit.special;
      if (skill.cooldown) {
        unit.cooldowns[skill.id] = state.round + skill.cooldown;
        unit.metrics.skills += 1;
      }
      if (action.unleashed) spend(state, unit.side, state.commands[unit.side].orders.find(order => order.type === "unleash"));
      emit(state, "action", { actor: unit.id, skill: skill.id, targets: targets.map(target => target.id), special,
        ...(action.unleashed ? { unleashed: true } : {}) }, unit);
      const effects = action.unleashed ? skill.effects.map(unleashed) : skill.effects;
      for (const target of targets) for (const effect of effects) applyEffect(state, unit, target, effect);
      if (resultIfFinished(state)) break;
    }
  }
  if (!state.result && !resultIfFinished(state, state.round >= state.rules.maxRounds)) {
    state.round += 1;
    state.commands = Object.fromEntries(sides.map(side => [side, { ...state.commands[side], orders: [] }]));
    upkeep(state);
    resultIfFinished(state);
  }
  state.history = [...previous.history, ...state.events];
  return state;
}

export function squadResults(state, side) {
  return state.units.filter(unit => unit.side === side).map(unit => ({
    ...snapshot(unit), name: unit.name, role: unit.role, metrics: { ...unit.metrics }
  }));
}
