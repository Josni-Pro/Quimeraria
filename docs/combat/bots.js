import { alive, fraction, tacticCharges, tacticsPerRound } from "./config.js";
import { issueOrder, resolveRound } from "./engine.js";
import { SKILLS } from "./skills.js";
import { availableTargets } from "./targeting.js";

export const DIFFICULTIES = Object.freeze({
  beginner: "Principiante", normal: "Normal", hard: "Difícil"
});

// Mandos que cada dificultad se permite gastar por combate. "hard" también dirige el modo automático del jugador.
export const TACTIC_BUDGET = Object.freeze({ beginner: 0, normal: 2, hard: 3 });
export const AUTO_COMMANDER = "hard";

const worth = unit => unit.cost * 10 + (unit.role === "healer" ? 14 : unit.role === "support" ? 6 : 0) + unit.hp / 10;
const reaches = (state, unit, enemy) => [unit.basic, unit.main, unit.special].some(key =>
  ["offense", "control"].includes(SKILLS[key].intent) && availableTargets(state, unit, SKILLS[key]).includes(enemy));

// Elige un único mando con reglas legibles: salvar, blindar, desatar o rematar.
export function chooseTactic(state, side = "enemy", difficulty = "normal") {
  const allies = state.units.filter(unit => unit.side === side && alive(unit));
  const enemies = state.units.filter(unit => unit.side !== side && alive(unit));
  if (!allies.length || !enemies.length) return null;
  const command = state.commands[side];
  const left = command.remaining - command.orders.length;
  const late = state.round >= state.rules.maxRounds - 3;
  // Un comandante experto guarda el último mando para emergencias.
  const reserve = difficulty === "hard" && left === 1 && !late && enemies.length > 1;
  const hurt = allies.filter(unit => fraction(unit) < .34 && enemies.length).sort((a, b) => worth(b) - worth(a))[0];
  if (hurt && (allies.length > 1 || fraction(hurt) < .25)) return { type: "rescue", target: hurt.id };
  const average = allies.reduce((sum, unit) => sum + fraction(unit), 0) / allies.length;
  const shielded = allies.filter(unit => unit.shield > unit.maxHp * .12).length;
  if (allies.length >= 3 && average < .62 && shielded < allies.length / 2 && enemies.length >= 2) return { type: "wall" };
  if (reserve) return null;
  if (state.round >= (difficulty === "hard" ? 2 : 3)) {
    const caster = allies.filter(unit => !unit.effects.stun && availableTargets(state, unit, SKILLS[unit.special]).length).map(unit => {
      const skill = SKILLS[unit.special];
      const waiting = (unit.cooldowns[unit.special] ?? 0) > state.round + 1 || unit.effects.silence;
      const healing = ["heal", "guard"].includes(skill.intent) && average < .6;
      const striking = ["offense", "control"].includes(skill.intent);
      const score = !waiting ? 0 : healing ? 4 : striking ? 3 + Number(skill.target === "area") : 0;
      return { unit, score: score + unit.cost / 10 };
    }).sort((a, b) => b.score - a.score)[0];
    if (caster?.score >= 3) return { type: "unleash", target: caster.unit.id };
  }
  const prey = enemies.map(enemy => ({ enemy, hunters: allies.filter(unit => reaches(state, unit, enemy)).length }))
    .filter(entry => entry.hunters >= Math.min(2, allies.length))
    .sort((a, b) => fraction(a.enemy) - fraction(b.enemy) || worth(b.enemy) - worth(a.enemy))[0];
  const healer = difficulty === "hard" && enemies.find(enemy => enemy.role === "healer" && fraction(enemy) < .8 &&
    allies.filter(unit => reaches(state, unit, enemy)).length >= 2);
  if (prey && fraction(prey.enemy) < .5) return { type: "focus", target: prey.enemy.id };
  if (healer) return { type: "focus", target: healer.id };
  if (late && left > 0) return prey ? { type: "focus", target: prey.enemy.id } : null;
  return null;
}

export function planBot(state, difficulty = "normal", side = "enemy") {
  if (state.phase !== "orders") return state;
  const command = state.commands[side];
  const spent = tacticCharges(state.rules) - command.remaining;
  const budget = Math.min(command.remaining, (TACTIC_BUDGET[difficulty] ?? 0) - spent) - command.orders.length;
  if (budget <= 0 || command.orders.length >= tacticsPerRound(state.rules)) return state;
  const tactic = chooseTactic(state, side, difficulty);
  const next = tactic ? issueOrder(state, side, tactic) : null;
  return next?.ok ? next.state : state;
}

export function advanceCombat(state, difficulty) {
  return resolveRound(planBot(state, difficulty), difficulty);
}

// commander: si se indica, la escuadra del jugador gasta sola los mandos restantes.
export function finishCombat(start, difficulty, commander = null) {
  let state = start;
  while (state.phase === "orders") {
    const planned = commander && !state.commands.player.orders.length ? planBot(state, commander, "player") : state;
    state = advanceCombat(planned, difficulty);
  }
  return state;
}

export function simulateCombat(start, { player = "normal", enemy = "normal" } = {}) {
  let state = start;
  while (state.phase === "orders") {
    state = resolveRound(planBot(planBot(state, player, "player"), enemy), enemy, player);
  }
  return state;
}
