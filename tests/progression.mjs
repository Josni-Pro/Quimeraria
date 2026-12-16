import assert from "node:assert/strict";
import { test } from "node:test";
import { createGame, fuseCards, loadGame, serializeGame } from "../docs/engine.js";
import { arenaProgress } from "../docs/arena-records.js";
import { ACHIEVEMENTS, DAILY_BONUS, HINT_PRICE, MISSION_POOL } from "../docs/progression-config.js";
import { achievementBoard, buyHint, claimAchievement, claimAll, claimDailyBonus, claimMission, dailyState, hintTokens,
  isRevealed, missionBoard, missionsForDay, pendingRewards, trackProgress, useHint } from "../docs/progression.js";

const NOON = new Date(2026, 11, 16, 12).getTime();
const DAY = 86400000;
const fresh = () => loadGame(serializeGame({ ...createGame(), tutorial: { step: "done" }, coins: 500 }));
const kinds = ids => ids.map(id => MISSION_POOL.find(item => item.id === id).kind);

function withReceipt(game, receipt) {
  const arena = arenaProgress(game);
  return { ...game, arena: { ...arena, history: [{ id: "m" + Math.random(), name: "Prueba", outcome: "win", rounds: 8, bonuses: [], ...receipt }, ...arena.history] } };
}

test("Cada día hay 3 misiones sencillas y 2 difíciles, estables durante el día", () => {
  const game = fresh();
  const today = missionsForDay(game, "2026-12-16");
  assert.equal(today.length, 5);
  assert.deepEqual(kinds(today), ["simple", "simple", "simple", "hard", "hard"]);
  assert.deepEqual(missionsForDay(game, "2026-12-16"), today);
  const week = new Set(Array.from({ length: 7 }, (_, day) => missionsForDay(game, `2026-12-${10 + day}`).join()));
  assert.ok(week.size > 3);
  // Sin quimeras G2 no se pide una G3.
  assert.ok(!Array.from({ length: 30 }, (_, day) => missionsForDay(game, `2026-11-${String(day + 1).padStart(2, "0")}`)).flat().includes("g3"));
});

test("Fusionar y descubrir se cuentan en las misiones del día", () => {
  const before = fresh();
  const fused = fuseCards(before, "lobo", "mamut", () => 0);
  const after = trackProgress(before, fused.state, NOON);
  const counts = after.progress.daily.counts;
  assert.equal(counts.fusions, 1);
  assert.equal(counts.discoveries, 1);
  assert.equal(counts.bestGeneration, 1);
  assert.equal(after.progress.lifetime.daysPlayed, 1);
  assert.deepEqual(loadGame(serializeGame(after)).progress, after.progress);
});

test("La misión de racha cuenta la racha que ya llevabas", () => {
  const before = { ...fresh(), arena: { ...arenaProgress({}), streak: 37, bestStreak: 37, wins: 37 } };
  const after = trackProgress(before, withReceipt(before, { streak: 38, difficulty: "hard", rounds: 5, tactics: 2,
    bonuses: [{ id: "flawless", amount: 4 }] }), NOON);
  const counts = after.progress.daily.counts;
  assert.equal(counts.bestStreak, 38);
  assert.equal(counts.wins, 1);
  assert.equal(counts.hardWins, 1);
  assert.equal(counts.quick, 1);
  assert.equal(counts.flawless, 1);
  assert.equal(counts.tactics, 2);
  const streak = MISSION_POOL.find(item => item.id === "streak");
  assert.ok(counts[streak.counter] >= streak.target);
  // Una retirada no cuenta como combate jugado.
  const withdrawn = trackProgress(after, withReceipt(after, { outcome: "withdraw" }), NOON);
  assert.equal(withdrawn.progress.daily.counts.games, 1);
});

test("Las misiones se reclaman una vez y completar las cinco da el premio del día", () => {
  let game = trackProgress(fresh(), fresh(), NOON);
  const daily = dailyState(game, NOON);
  const missions = daily.missions.map(id => MISSION_POOL.find(item => item.id === id));
  assert.equal(claimMission(game, missions[0].id, NOON).ok, false);
  const counts = Object.fromEntries(Object.keys(daily.counts).map(key => [key, 99]));
  game = { ...game, progress: { ...game.progress, daily: { ...daily, counts } } };
  let coins = game.coins;
  for (const mission of missions) {
    const claimed = claimMission(game, mission.id, NOON);
    assert.ok(claimed.ok, claimed.error);
    assert.equal(claimed.state.coins, coins + mission.reward.coins);
    assert.equal(claimMission(claimed.state, mission.id, NOON).ok, false);
    game = claimed.state;
    coins = game.coins;
  }
  assert.ok(missionBoard(game, NOON).bonus.claimable);
  const packs = game.packStock?.length ?? 0;
  const bonus = claimDailyBonus(game, NOON);
  assert.ok(bonus.ok);
  assert.equal(bonus.state.packStock.length, packs + 1);
  assert.equal(bonus.state.coins, coins + DAILY_BONUS.coins);
  assert.equal(bonus.state.progress.lifetime.perfectDays, 1);
  assert.equal(bonus.state.progress.lifetime.missionsDone, 5);
  assert.equal(claimDailyBonus(bonus.state, NOON).ok, false);
  // Al día siguiente hay misiones nuevas sin reclamar.
  assert.ok(missionBoard(bonus.state, NOON + DAY).missions.every(item => !item.claimed));
});

test("Los días seguidos se cuentan y una ausencia reinicia la racha", () => {
  let game = fresh();
  for (const day of [0, 1, 2]) game = trackProgress(game, game, NOON + day * DAY);
  assert.equal(game.progress.lifetime.dayStreak, 3);
  game = trackProgress(game, game, NOON + 5 * DAY);
  assert.equal(game.progress.lifetime.dayStreak, 1);
  assert.equal(game.progress.lifetime.bestDayStreak, 3);
  assert.equal(game.progress.lifetime.daysPlayed, 4);
  assert.ok(achievementBoard(game).find(item => item.id === "row-3").claimable);
});

test("Los logros dan su recompensa una sola vez y se pueden reclamar todos juntos", () => {
  let game = fresh();
  game = trackProgress(game, fuseCards(game, "lobo", "mamut", () => 0).state, NOON);
  game = { ...game, pendingReveal: null, arena: { ...arenaProgress({}), wins: 1, bestStreak: 1 }, favorites: ["lobo"] };
  const first = achievementBoard(game).find(item => item.id === "disc-1");
  assert.ok(first.claimable);
  const claimed = claimAchievement(game, "disc-1", NOON);
  assert.equal(claimed.state.coins, game.coins + first.reward.coins);
  assert.equal(claimAchievement(claimed.state, "disc-1", NOON).ok, false);
  const all = claimAll(claimed.state, NOON);
  assert.ok(all.ok);
  assert.ok(all.totals.count >= 2);
  assert.equal(pendingRewards(all.state, NOON), 0);
  assert.equal(new Set(ACHIEVEMENTS.map(item => item.id)).size, ACHIEVEMENTS.length);
});

test("Las pistas se compran, se gastan y revelan una pareja", () => {
  let game = fresh();
  assert.equal(hintTokens(game), 0);
  assert.equal(useHint(game, "lobo", "zorro").ok, false);
  game = buyHint(game).state;
  assert.equal(game.coins, 500 - HINT_PRICE);
  game = useHint(game, "zorro", "lobo").state;
  assert.ok(isRevealed(game, "lobo", "zorro"));
  assert.equal(hintTokens(game), 0);
  assert.equal(buyHint({ ...game, coins: 1 }).ok, false);
  assert.deepEqual(loadGame(serializeGame(game)).progress.hints, game.progress.hints);
});
