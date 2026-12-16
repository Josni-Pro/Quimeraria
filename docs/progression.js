// Seguimiento de misiones diarias, logros y pistas. trackProgress compara la
// partida antes y después de cada cambio guardado y anota lo que pasó.
import { ACHIEVEMENTS, DAILY_BONUS, DAILY_COUNTERS, DAILY_HARD, DAILY_SIMPLE, HINT_PRICE, MISSION_POOL } from "./progression-config.js";
import { EXPEDITION_ROUTES } from "./expeditions.js";
import { grantSealedPacks } from "./pack-transactions.js";
import { emptyProgress } from "./progression-state.js";

const fail = error => ({ ok: false, error });
const LONG_TRIP = 240;
const routeMinutes = new Map(EXPEDITION_ROUTES.map(route => [route.id, route.minutes]));

export const localDay = (time = Date.now()) => {
  const date = new Date(time);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const dayNumber = day => Math.round(Date.UTC(...day.split("-").map((part, index) => Number(part) - (index === 1 ? 1 : 0))) / 86400000);

function hash(text) {
  let value = 2166136261;
  for (const character of text) value = Math.imul(value ^ character.charCodeAt(0), 16777619);
  return value >>> 0;
}

function pick(pool, count, seed) {
  const bag = [...pool];
  const chosen = [];
  let state = seed || 1;
  while (bag.length && chosen.length < count) {
    state = Math.imul(state ^ (state >>> 15), 2246822507) >>> 0;
    chosen.push(bag.splice(state % bag.length, 1)[0]);
  }
  return chosen;
}

// Las misiones del día dependen de la fecha y de lo que ya puede hacer la partida.
export function missionsForDay(game, day) {
  const usable = mission => !mission.eligible || mission.eligible(game);
  const seed = hash(day + ":" + (game.progress?.seed ?? 0));
  const simple = pick(MISSION_POOL.filter(item => item.kind === "simple" && usable(item)), DAILY_SIMPLE, seed);
  const hard = pick(MISSION_POOL.filter(item => item.kind === "hard" && usable(item)), DAILY_HARD, seed ^ 0x9e3779b9);
  return [...simple, ...hard].map(item => item.id);
}

const blankCounts = () => Object.fromEntries(DAILY_COUNTERS.map(key => [key, 0]));
const freshDaily = (game, day) => ({ day, missions: missionsForDay(game, day), counts: blankCounts(), claimed: [], bonus: false });

function progressOf(game) {
  return game.progress ?? emptyProgress();
}

export function dailyState(game, now = Date.now()) {
  const day = localDay(now);
  const daily = progressOf(game).daily;
  return daily?.day === day ? daily : freshDaily(game, day);
}

// Lo que ocurrió entre dos estados de la partida, contado para las misiones.
function events(before, after) {
  const found = blankCounts();
  const delta = key => Math.max(0, (after.stats?.[key] ?? 0) - (before.stats?.[key] ?? 0));
  found.fusions = delta("fusions");
  found.packs = delta("packs");
  found.expeditions = delta("expeditions");
  const known = new Set(before.discovered ?? []);
  for (const id of after.discovered ?? []) {
    const card = after.fusions?.[id];
    if (known.has(id) || !card) continue;
    found.discoveries += 1;
    if (["uncommon", "rare", "exceptional"].includes(card.quality)) found.rareFinds += 1;
  }
  const reveal = after.pendingReveal;
  if (found.fusions && reveal?.outcome === "success" && reveal.id !== before.pendingReveal?.id) {
    found.bestGeneration = after.fusions?.[reveal.cardId]?.generation ?? 0;
  }
  if (found.expeditions) {
    found.longExpeditions = (after.history ?? []).filter(entry => entry.kind === "expedition").slice(0, found.expeditions)
      .filter(entry => (routeMinutes.get(entry.missionId) ?? 0) >= LONG_TRIP).length;
  }
  const seen = new Set((before.arena?.history ?? []).map(entry => entry.id));
  for (const receipt of after.arena?.history ?? []) {
    if (seen.has(receipt.id) || receipt.outcome === "withdraw") continue;
    found.games += 1;
    found.tactics += receipt.tactics ?? 0;
    if (receipt.outcome !== "win") continue;
    found.wins += 1;
    if (receipt.difficulty === "hard") found.hardWins += 1;
    if ((receipt.bonuses ?? []).some(line => line.id === "flawless")) found.flawless += 1;
    if ((receipt.rounds ?? 99) <= 6) found.quick += 1;
    if (receipt.champion || receipt.challenge) found.trophies += 1;
    found.bestStreak = Math.max(found.bestStreak, receipt.streak ?? 0);
  }
  return found;
}

const MAXED = new Set(["bestStreak", "bestGeneration"]);
const missionById = new Map(MISSION_POOL.map(item => [item.id, item]));

export function trackProgress(before, after, now = Date.now()) {
  const progress = progressOf(after);
  const day = localDay(now);
  const found = events(before, after);
  const daily = dailyState(after, now);
  const counts = { ...daily.counts };
  for (const key of DAILY_COUNTERS) counts[key] = MAXED.has(key) ? Math.max(counts[key], found[key]) : counts[key] + found[key];
  const lifetime = { ...progress.lifetime };
  lifetime.flawless += found.flawless;
  lifetime.quick += found.quick;
  lifetime.hardWins += found.hardWins;
  lifetime.tactics += found.tactics;
  if (lifetime.lastDay !== day) {
    const gap = lifetime.lastDay ? dayNumber(day) - dayNumber(lifetime.lastDay) : null;
    lifetime.daysPlayed += 1;
    lifetime.dayStreak = gap === 1 ? lifetime.dayStreak + 1 : 1;
    lifetime.bestDayStreak = Math.max(lifetime.bestDayStreak, lifetime.dayStreak);
    lifetime.lastDay = day;
  }
  return { ...after, progress: { ...progress, lifetime, daily: { ...daily, counts } } };
}

export function missionBoard(game, now = Date.now()) {
  const daily = dailyState(game, now);
  const missions = daily.missions.map(id => missionById.get(id)).filter(Boolean).map(mission => {
    const value = Math.min(mission.target, daily.counts[mission.counter] ?? 0);
    const done = value >= mission.target;
    const claimed = daily.claimed.includes(mission.id);
    return { ...mission, value, done, claimed, claimable: done && !claimed };
  });
  const complete = missions.length > 0 && missions.every(mission => mission.claimed);
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return { day: daily.day, missions, bonus: { ...DAILY_BONUS, claimable: complete && !daily.bonus, claimed: daily.bonus },
    resetsIn: midnight.getTime() - now };
}

export function achievementBoard(game) {
  const claimed = progressOf(game).achievements;
  return ACHIEVEMENTS.map(item => {
    const value = Math.min(item.target, item.metric(game));
    const done = value >= item.target;
    return { ...item, value, done, claimed: Boolean(claimed[item.id]), claimable: done && !claimed[item.id] };
  });
}

export function pendingRewards(game, now = Date.now()) {
  const board = missionBoard(game, now);
  return board.missions.filter(item => item.claimable).length + Number(board.bonus.claimable) +
    achievementBoard(game).filter(item => item.claimable).length;
}

function grant(game, reward) {
  let next = { ...game, coins: game.coins + (reward.coins ?? 0) };
  if (reward.hints) {
    const progress = progressOf(next);
    next.progress = { ...progress, hints: { ...progress.hints, tokens: progress.hints.tokens + reward.hints } };
  }
  if (reward.pack) next = grantSealedPacks(next, reward.pack, 1).state;
  return next;
}

export function claimMission(game, id, now = Date.now()) {
  const board = missionBoard(game, now);
  const mission = board.missions.find(item => item.id === id);
  if (!mission) return fail("Esa misión no es de hoy.");
  if (mission.claimed) return fail("Ya reclamaste esta misión.");
  if (!mission.done) return fail("Todavía no completas esta misión.");
  const daily = dailyState(game, now);
  const progress = progressOf(game);
  const lifetime = { ...progress.lifetime, missionsDone: progress.lifetime.missionsDone + 1 };
  const next = grant({ ...game, progress: { ...progress, lifetime, daily: { ...daily, claimed: [...daily.claimed, id] } } }, mission.reward);
  return { ok: true, state: next, reward: mission.reward };
}

export function claimDailyBonus(game, now = Date.now()) {
  const board = missionBoard(game, now);
  if (board.bonus.claimed) return fail("Ya recibiste el premio de hoy.");
  if (!board.bonus.claimable) return fail("Reclama las cinco misiones del día para recibir el premio.");
  const daily = dailyState(game, now);
  const progress = progressOf(game);
  const lifetime = { ...progress.lifetime, perfectDays: progress.lifetime.perfectDays + 1 };
  return { ok: true, reward: DAILY_BONUS,
    state: grant({ ...game, progress: { ...progress, lifetime, daily: { ...daily, bonus: true } } }, DAILY_BONUS) };
}

export function claimAchievement(game, id, now = Date.now()) {
  const item = achievementBoard(game).find(entry => entry.id === id);
  if (!item) return fail("Ese logro no existe.");
  if (item.claimed) return fail("Ya reclamaste este logro.");
  if (!item.done) return fail("Todavía no consigues este logro.");
  const progress = progressOf(game);
  return { ok: true, reward: item.reward,
    state: grant({ ...game, progress: { ...progress, achievements: { ...progress.achievements, [id]: now } } }, item.reward) };
}

export function claimAll(game, now = Date.now()) {
  let next = game;
  const totals = { coins: 0, hints: 0, packs: 0, count: 0 };
  const add = result => {
    if (!result.ok) return;
    next = result.state;
    totals.coins += result.reward.coins ?? 0;
    totals.hints += result.reward.hints ?? 0;
    totals.packs += Number(Boolean(result.reward.pack));
    totals.count += 1;
  };
  for (const mission of missionBoard(next, now).missions.filter(item => item.claimable)) add(claimMission(next, mission.id, now));
  if (missionBoard(next, now).bonus.claimable) add(claimDailyBonus(next, now));
  for (const item of achievementBoard(next).filter(entry => entry.claimable)) add(claimAchievement(next, item.id, now));
  return totals.count ? { ok: true, state: next, totals } : fail("No hay recompensas pendientes.");
}

// Pistas: revelan qué carta completa una pareja todavía sin descubrir.
export const pairKey = (a, b) => [a, b].sort().join("|");
export const hintTokens = game => progressOf(game).hints.tokens;
export const isRevealed = (game, a, b) => progressOf(game).hints.revealed.includes(pairKey(a, b));

export function buyHint(game) {
  if (game.coins < HINT_PRICE) return fail(`Una pista cuesta ${HINT_PRICE} óbolos.`);
  const progress = progressOf(game);
  return { ok: true, state: { ...game, coins: game.coins - HINT_PRICE,
    progress: { ...progress, hints: { ...progress.hints, tokens: progress.hints.tokens + 1 } } } };
}

export function useHint(game, a, b) {
  const progress = progressOf(game);
  if (isRevealed(game, a, b)) return fail("Esa pareja ya está revelada.");
  if (progress.hints.tokens < 1) return fail("No te quedan pistas. Consíguelas en misiones y logros o cómpralas.");
  return { ok: true, state: { ...game, progress: { ...progress,
    hints: { tokens: progress.hints.tokens - 1, revealed: [...progress.hints.revealed, pairKey(a, b)] } } } };
}
