// Expediciones por tiempo. Las cartas salen durante minutos u horas y vuelven
// con óbolos, cartas base o sobres sellados. El resultado depende del atributo
// que pide la ruta y se fija con una semilla guardada al partir, así que
// recargar la página no cambia lo que traen.
import { ABILITIES, CARDS, TRAITS } from "./catalog.js";
import { activeCopies, creatureCopies } from "./creature-instances.js";
import { COMBAT_STATS, getCreatureProfiles } from "./creature-profiles.js";
import { effectiveStats, healthFor, healthSummary, normalizeHealth, saveHealth } from "./health.js";
import { grantSealedPacks } from "./pack-transactions.js";

export const ABILITY_STAT = Object.freeze({ power: "strength", guard: "defense", focus: "magic" });
export const abilityBonusPercent = skill => Math.min(3, Math.max(0, skill?.bonus ?? 0)) * 10;

export const EXPEDITION_RULES = Object.freeze({
  maxActive: 3,
  traitBonus: 0.15,
  fatigueBase: 6,
  fatiguePerHour: 9,
  fatigueCap: 40,
  riskBelow: 0.7,
  devScale: 1 / 120
});

export const EXPEDITION_ROUTES = Object.freeze([
  { id: "senda", name: "Senda del recolector", description: "Recoge minerales en las afueras. No necesita cartas y siempre está disponible.",
    minutes: 5, slots: 0, focus: null, recommended: 0, coins: [10, 14] },
  { id: "puente", name: "Puente quebrado", description: "Sostén las vigas mientras el resto del equipo cruza el barranco.",
    minutes: 15, slots: 2, focus: "defense", trait: "forja", recommended: 120, coins: [20, 28], card: { chance: 0.12 } },
  { id: "observatorio", name: "Observatorio sellado", description: "Descifra las marcas grabadas en la puerta del observatorio.",
    minutes: 30, slots: 2, focus: "magic", trait: "erudicion", recommended: 120, coins: [30, 42], card: { chance: 0.18 } },
  { id: "barranco", name: "Barranco de los fósiles", description: "Despeja el paso hasta un yacimiento hundido. Puede aparecer una especie extinta.",
    minutes: 60, slots: 2, focus: "strength", trait: "arremetida", recommended: 140, coins: [44, 60], card: { chance: 0.32, category: "extinct" } },
  { id: "necropolis", name: "Necrópolis sumergida", description: "Resiste la presión de las galerías inundadas y vuelve con lo que custodian.",
    minutes: 120, slots: 3, focus: "resistance", trait: "oceano", recommended: 185, coins: [70, 92], card: { chance: 0.38 }, pack: { chance: 0.12 } },
  { id: "celeste", name: "Umbral celeste", description: "Cruza el umbral antes de que cambie el cielo. Allí habitan criaturas míticas.",
    minutes: 240, slots: 3, focus: "agility", trait: "presagio", recommended: 230, coins: [105, 135], card: { chance: 0.45, category: "mythic" }, pack: { chance: 0.25 } },
  { id: "cumbre", name: "Cumbre de los dioses", description: "Una travesía de una noche. Los dioses solo reciben a quien aguanta el ascenso.",
    minutes: 480, slots: 3, focus: "vitality", trait: "autoridad", recommended: 260, coins: [170, 220], card: { chance: 0.55, category: "deity" }, pack: { chance: 0.4 } }
]);

const ROUTE_BY_ID = new Map(EXPEDITION_ROUTES.map(route => [route.id, route]));
export const expeditionRoute = id => ROUTE_BY_ID.get(id) ?? null;
const fail = error => ({ ok: false, error });

function mulberry(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6D2B79F5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function expeditionState(game) {
  return game.expeditions ?? { active: [], cleared: {} };
}

function routeTime(route, scale = 1) {
  return Math.max(2000, Math.round(route.minutes * 60000 * scale));
}

function contribution(route, card, record) {
  const stats = getCreatureProfiles(card)?.combat.stats;
  if (!stats || !route.focus) return 0;
  const effective = effectiveStats(stats, record).stats[route.focus];
  const skill = ABILITIES[card.ability];
  const boost = skill && ABILITY_STAT[skill.stat] === route.focus ? abilityBonusPercent(skill) / 100 : 0;
  return effective * (1 + boost);
}

export function bestCopy(game, cardId, exclude = new Set()) {
  const busy = activeCopies(game);
  const options = creatureCopies(game, cardId).filter(copy => !busy.has(copy.id) && !exclude.has(copy.id))
    .map(copy => ({ copyId: copy.id, record: healthFor(game, copy.id) }))
    .filter(entry => healthSummary(entry.record).available);
  options.sort((a, b) => a.record.wound - b.record.wound || a.record.fatigue - b.record.fatigue);
  return options[0] ?? null;
}

export function previewExpedition(game, routeId, cardIds, getCard) {
  const route = expeditionRoute(routeId);
  if (!route) return fail("Esta expedición no está disponible.");
  if (!Array.isArray(cardIds) || cardIds.length !== route.slots) {
    return fail(route.slots ? `Elige ${route.slots} cartas para esta ruta.` : "Esta ruta no admite cartas.");
  }
  const used = new Set();
  const members = [];
  for (const cardId of cardIds) {
    const card = getCard(cardId, game);
    if (!card?.stats || card.category === "aberration") return fail("Las aberraciones no pueden salir de expedición.");
    const copy = bestCopy(game, cardId, used);
    if (!copy) return fail(`${card.name} no tiene ejemplares disponibles. Puede estar ocupada, herida de gravedad o agotada.`);
    used.add(copy.copyId);
    members.push({ cardId, copyId: copy.copyId, card, record: copy.record, power: contribution(route, card, copy.record) });
  }
  const hasTrait = route.trait && members.some(({ card }) => card.traits?.includes(route.trait));
  const raw = members.reduce((sum, member) => sum + member.power, 0);
  const power = Math.round(raw * (1 + (hasTrait ? EXPEDITION_RULES.traitBonus : 0)));
  const ratio = route.recommended ? power / route.recommended : 1;
  return { ok: true, route, members, power, ratio, hasTrait, forecast: forecast(ratio) };
}

export function forecast(ratio) {
  if (ratio >= 1.3) return { id: "excellent", label: "Botín excelente" };
  if (ratio >= 1) return { id: "good", label: "Éxito previsto" };
  if (ratio >= 0.7) return { id: "partial", label: "Botín reducido" };
  return { id: "risky", label: "Riesgo de heridas" };
}

export function startExpedition(game, routeId, cardIds, getCard, { now = Date.now(), seed, scale = 1 } = {}) {
  const current = expeditionState(game);
  if (current.active.length >= EXPEDITION_RULES.maxActive) {
    return fail(`Puedes tener ${EXPEDITION_RULES.maxActive} expediciones en curso a la vez.`);
  }
  if (routeId === "senda" && current.active.some(item => item.routeId === "senda")) {
    return fail("Ya hay un recolector en la Senda.");
  }
  const preview = previewExpedition(game, routeId, cardIds, getCard);
  if (!preview.ok) return preview;
  const sequence = game.sequence + 1;
  const entry = {
    id: `expedition-${sequence}`, routeId, startedAt: now, endsAt: now + routeTime(preview.route, scale),
    seed: Number.isSafeInteger(seed) ? seed >>> 0 : Math.floor(Math.random() * 2 ** 32),
    power: preview.power, ratio: Math.round(preview.ratio * 1000) / 1000,
    members: preview.members.map(({ cardId, copyId }) => ({ cardId, copyId }))
  };
  return { ok: true, entry, state: { ...game, sequence, expeditions: { ...current, active: [...current.active, entry] } } };
}

function rollReward(route, entry, firstClear) {
  const random = mulberry(entry.seed);
  const ratio = route.recommended ? entry.ratio : 1;
  const [low, high] = route.coins;
  const base = low + Math.round((high - low) * random());
  let coins;
  if (ratio >= 1) coins = Math.round(base * (1 + Math.min(0.3, (ratio - 1) * 0.6)));
  else if (ratio >= 0.5) coins = Math.round(base * (0.45 + 0.55 * (ratio - 0.5) / 0.5));
  else coins = Math.max(3, Math.round(low * 0.3));
  const luck = Math.min(1.2, ratio);
  let card = null;
  if (route.card && random() < route.card.chance * luck) {
    const pool = CARDS.filter(item => !route.card.category || item.category === route.card.category);
    const weights = pool.map(item => [0.9, 0.55, 0.28, 0.12, 0.04][item.rarity] ?? 0.04);
    let pick = random() * weights.reduce((sum, value) => sum + value, 0);
    card = pool.find((item, index) => (pick -= weights[index]) < 0)?.id ?? pool[0].id;
  }
  const pack = route.pack && random() < route.pack.chance * luck ? "explorador" : null;
  const bonus = firstClear && route.recommended && ratio >= 1 ? Math.round(low * 0.5) : 0;
  const risk = random();
  return { coins: coins + bonus, firstClear: bonus, card, pack, risk };
}

export function expeditionOutcome(game, entry) {
  const route = expeditionRoute(entry.routeId);
  const cleared = Boolean(expeditionState(game).cleared?.[route.id]);
  return { route, ...rollReward(route, entry, !cleared) };
}

export function claimExpedition(game, id, getCard, { now = Date.now() } = {}) {
  const current = expeditionState(game);
  const entry = current.active.find(item => item.id === id);
  if (!entry) return fail("Esta expedición ya regresó.");
  if (now < entry.endsAt) return fail("El equipo todavía no regresa.");
  const outcome = expeditionOutcome(game, entry);
  const { route } = outcome;
  const inventory = { ...game.inventory };
  const discovered = new Set(game.discovered);
  if (outcome.card) {
    inventory[outcome.card] = (inventory[outcome.card] ?? 0) + 1;
    discovered.add(outcome.card);
  }
  const health = { ...game.health };
  const hours = route.minutes / 60;
  const wear = Math.min(EXPEDITION_RULES.fatigueCap, Math.round(EXPEDITION_RULES.fatigueBase + hours * EXPEDITION_RULES.fatiguePerHour));
  const hurt = route.recommended && entry.ratio < EXPEDITION_RULES.riskBelow && outcome.risk < (EXPEDITION_RULES.riskBelow - entry.ratio) * 1.4;
  const injuries = [];
  for (const [index, member] of entry.members.entries()) {
    if (!creatureCopies({ ...game, inventory }, member.cardId).some(copy => copy.id === member.copyId)) continue;
    const before = healthFor(game, member.copyId);
    const wound = hurt && index === 0 ? Math.max(before.wound, 1) : before.wound;
    if (wound > before.wound) injuries.push(getCard(member.cardId, game)?.name ?? member.cardId);
    saveHealth(health, member.copyId, normalizeHealth({ ...before, fatigue: before.fatigue + wear, wound,
      family: wound > before.wound ? "bio" : before.family }), now);
  }
  let next = {
    ...game, coins: game.coins + outcome.coins, inventory, discovered: [...discovered], health,
    expeditions: { active: current.active.filter(item => item.id !== id),
      cleared: route.recommended && entry.ratio >= 1 ? { ...current.cleared, [route.id]: true } : current.cleared },
    history: [{ kind: "expedition", missionId: route.id, success: entry.ratio >= 1, reward: outcome.coins, score: entry.power }, ...game.history].slice(0, 24),
    stats: { ...game.stats, expeditions: game.stats.expeditions + 1, won: game.stats.won + Number(entry.ratio >= 1),
      missions: entry.ratio >= 1 ? { ...game.stats.missions, [route.id]: (game.stats.missions?.[route.id] ?? 0) + 1 } : game.stats.missions }
  };
  if (outcome.pack) next = grantSealedPacks(next, outcome.pack, 1).state;
  return { ok: true, state: next, outcome: { ...outcome, wear, injuries } };
}

export function recallExpedition(game, id) {
  const current = expeditionState(game);
  if (!current.active.some(item => item.id === id)) return fail("Esta expedición ya regresó.");
  return { ok: true, state: { ...game, expeditions: { ...current, active: current.active.filter(item => item.id !== id) } } };
}

export function restoreExpeditions(raw, game) {
  const source = raw?.expeditions;
  if (!source || typeof source !== "object") return { expeditions: { active: [], cleared: {} } };
  const known = new Set();
  const active = [];
  for (const entry of Array.isArray(source.active) ? source.active : []) {
    const route = expeditionRoute(entry?.routeId);
    if (!route || typeof entry.id !== "string" || !Number.isFinite(entry.endsAt) || !Number.isFinite(entry.startedAt)) continue;
    const members = Array.isArray(entry.members) ? entry.members.filter(member =>
      typeof member?.cardId === "string" && typeof member.copyId === "string" && !known.has(member.copyId) &&
      creatureCopies(game, member.cardId).some(copy => copy.id === member.copyId)) : [];
    if (members.length !== route.slots) continue;
    members.forEach(member => known.add(member.copyId));
    active.push({ id: entry.id, routeId: route.id, startedAt: entry.startedAt, endsAt: entry.endsAt,
      seed: Number(entry.seed) >>> 0, power: Number(entry.power) || 0, ratio: Number(entry.ratio) || 0, members });
  }
  const cleared = Object.fromEntries(Object.keys(source.cleared ?? {}).filter(id => ROUTE_BY_ID.has(id)).map(id => [id, true]));
  return { expeditions: { active: active.slice(0, EXPEDITION_RULES.maxActive), cleared } };
}

export function focusLabel(route) {
  return route.focus ? COMBAT_STATS[route.focus] : "Sin requisito";
}

export function traitLabel(route) {
  return route.trait ? TRAITS[route.trait]?.name ?? "" : "";
}

export function formatDuration(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total % 3600 / 60);
  const seconds = total % 60;
  if (hours) return `${hours} h ${String(minutes).padStart(2, "0")} min`;
  if (minutes) return `${minutes} min ${String(seconds).padStart(2, "0")} s`;
  return `${seconds} s`;
}
