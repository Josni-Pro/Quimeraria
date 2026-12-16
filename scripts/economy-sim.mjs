// Simula semanas de juego completas: Arena, expediciones, Forja, sobres,
// curación, misiones diarias y logros. Resume de dónde salen y adónde van los
// óbolos y cuántas misiones se completan. Uso: node scripts/economy-sim.mjs [jugadores] [días]
import { advanceArena, arenaOffers, beginArena } from "../docs/arena.js";
import { ARENA_RULES } from "../docs/arena-config.js";
import { AUTO_COMMANDER, planBot } from "../docs/combat/bots.js";
import { createGame, fuseCards, getCard, loadGame, MAX_GENERATION, previewFusion, serializeGame } from "../docs/engine.js";
import { activeCopies, creatureCopies } from "../docs/creature-instances.js";
import { claimExpedition, startExpedition } from "../docs/expeditions.js";
import { healCopies, healthFor, healthSummary } from "../docs/health.js";
import { acknowledgePackOpening, purchasePackBatch, revealPackCards, startPackOpening } from "../docs/pack-transactions.js";
import { achievementBoard, claimAll, missionBoard, trackProgress } from "../docs/progression.js";
import { MISSION_POOL } from "../docs/progression-config.js";

const players = Number(process.argv[2] ?? 12);
const days = Number(process.argv[3] ?? 14);
const START = new Date(2027, 0, 4, 18).getTime();
const DAY = 86400000;
const failures = {};
const PROFILES = {
  casual: { fights: 6, fuses: 2, packs: 1, trip: "observatorio", overnight: null, hard: 0 },
  activo: { fights: 16, fuses: 5, packs: 3, trip: "barranco", overnight: "celeste", hard: .35 }
};

function rng(seed) {
  let value = seed >>> 0;
  return () => ((value = (Math.imul(value, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function run(profileName, seed) {
  const profile = PROFILES[profileName];
  const random = rng(seed);
  let game = loadGame(serializeGame({ ...createGame(), tutorial: { step: "done" } }));
  const ledger = { arena: 0, expeditions: 0, rewards: 0, fusions: 0, packs: 0, heals: 0 };
  const daily = [];
  const missions = { done: 0, offered: 0, perfect: 0, byId: {} };
  let now = START;
  // Cada acción pasa por trackProgress, igual que en la página.
  const act = (result, bucket) => {
    if (!result?.ok) return false;
    const coins = result.state.coins - game.coins;
    if (bucket) ledger[bucket] += coins;
    game = trackProgress(game, result.state, now);
    return true;
  };
  const free = () => {
    const busy = activeCopies(game);
    return Object.keys(game.inventory).flatMap(id => {
      const card = getCard(id, game);
      if (!card || card.category === "aberration") return [];
      return creatureCopies(game, id).filter(copy => !busy.has(copy.id) && healthSummary(healthFor(game, copy.id)).available)
        .map(copy => ({ id: copy.id, card }));
    });
  };
  // La mejor escuadra que cabe en el presupuesto de la Arena.
  const team = () => {
    const chosen = [];
    let budget = 12;
    for (const entry of free().sort((a, b) => b.card.rarity - a.card.rarity || b.card.generation - a.card.generation || random() - .5)) {
      const cost = ARENA_RULES.deployment[entry.card.generation ?? 0] ?? 1;
      if (chosen.length >= 6 || cost > budget) continue;
      chosen.push(entry.id);
      budget -= cost;
    }
    return [...chosen, ...Array(6).fill(null)].slice(0, 6);
  };

  for (let day = 0; day < days; day++) {
    if (day) daily.push({ ...ledger });
    now = START + day * DAY + Math.floor(random() * 3) * 3600000;
    game = { ...game, health: {}, arena: game.arena ? { ...game.arena, lastWinDay: null } : game.arena };
    game = trackProgress(game, game, now);
    // Expediciones que volvieron durante la noche.
    for (const entry of [...(game.expeditions?.active ?? [])]) act(claimExpedition(game, entry.id, getCard, { now }), "expeditions");
    act(startExpedition(game, "senda", [], getCard, { now, seed: Math.floor(random() * 2 ** 31) }), null);
    const tripCards = free().sort((a, b) => b.card.rarity - a.card.rarity).slice(0, 3).map(entry => entry.card.id);
    act(startExpedition(game, profile.trip, tripCards.slice(0, 2), getCard, { now, seed: Math.floor(random() * 2 ** 31) }), null);

    for (let fight = 0; fight < profile.fights; fight++) {
      const offers = arenaOffers(game).board;
      const offer = offers.find(item => item.difficulty === (random() < profile.hard ? "hard" : "normal")) ?? offers[0];
      const started = beginArena(game, offer.id, team());
      if (!started.ok) { failures[started.error] = (failures[started.error] ?? 0) + 1; break; }
      game = started.state;
      let battle = started.battle, done = null;
      while (!done?.receipt) {
        const orders = planBot(battle, AUTO_COMMANDER, "player").commands.player.orders;
        done = advanceArena(game, started.active.id, battle.round, orders);
        if (!done.ok) throw new Error(done.error);
        if (!done.receipt) { game = done.state; battle = done.battle; }
      }
      act(done, "arena");
      // Cura solo a quien quedó fuera de combate o agotado.
      const blocked = done.receipt.health.filter(row => !healthSummary(row.after).available || row.after.fatigue >= 50).map(row => row.copyId);
      if (blocked.length) act(healCopies(game, blocked), "heals");
    }

    for (let i = 0; i < profile.fuses; i++) {
      const pool = Object.keys(game.inventory).filter(id => {
        const card = getCard(id, game);
        return card && card.category !== "aberration" && card.generation < MAX_GENERATION && game.inventory[id] > 0;
      });
      let fused = false;
      for (let attempt = 0; attempt < 30 && !fused; attempt++) {
        const a = pool[Math.floor(random() * pool.length)], b = pool[Math.floor(random() * pool.length)];
        const preview = previewFusion(game, a, b);
        if (!preview.ok || !preview.affordable || game.coins - preview.cost < 20) continue;
        const result = fuseCards(game, a, b, random);
        if (act(result, "fusions")) { game = { ...game, pendingReveal: null }; fused = true; }
      }
    }

    for (let i = 0; i < profile.packs && game.coins >= 100; i++) {
      if (!act(purchasePackBatch(game, "explorador", 1), "packs")) break;
      const seal = game.packStock.at(-1);
      const opening = startPackOpening(game, [seal.id], random);
      if (!act(opening)) break;
      act(revealPackCards(game, opening.opening.id));
      act(acknowledgePackOpening(game, opening.opening.id));
    }
    // Sobres regalados por misiones y logros: se abren al momento.
    for (const seal of [...(game.packStock ?? [])]) {
      const opening = startPackOpening(game, [seal.id], random);
      if (!act(opening)) continue;
      act(revealPackCards(game, opening.opening.id));
      act(acknowledgePackOpening(game, opening.opening.id));
    }

    if (profile.overnight) {
      const cards = free().sort((a, b) => b.card.rarity - a.card.rarity).slice(0, 3).map(entry => entry.card.id);
      act(startExpedition(game, profile.overnight, cards, getCard, { now, seed: Math.floor(random() * 2 ** 31) }), null);
    }
    const board = missionBoard(game, now);
    for (const mission of board.missions) {
      const entry = missions.byId[mission.id] ??= { offered: 0, done: 0 };
      entry.offered++;
      entry.done += Number(mission.done);
      missions.offered++;
      missions.done += Number(mission.done);
    }
    missions.perfect += Number(board.missions.every(mission => mission.done));
    act(claimAll(game, now), "rewards");
  }
  daily.push({ ...ledger });
  return { game, ledger, daily, missions, achievements: achievementBoard(game).filter(item => item.claimed).length,
    discovered: (game.discovered ?? []).filter(id => game.fusions?.[id]).length };
}

process.on("exit", () => Object.keys(failures).length && console.log("\nArena sin empezar:", failures));
for (const profile of Object.keys(PROFILES)) {
  const results = Array.from({ length: players }, (_, index) => run(profile, index * 7919 + 17));
  const avg = pick => results.reduce((sum, result) => sum + pick(result), 0) / results.length;
  const perDay = pick => (avg(pick) / days).toFixed(1);
  console.log(`\n== Perfil ${profile} · ${players} jugadores · ${days} días ==`);
  console.log(`óbolos al final ${avg(r => r.game.coins).toFixed(0)} · descubrimientos ${avg(r => r.discovered).toFixed(1)} · logros ${avg(r => r.achievements).toFixed(1)}`);
  console.log(`por día · Arena +${perDay(r => r.ledger.arena)} · Expediciones +${perDay(r => r.ledger.expeditions)} · Misiones y logros +${perDay(r => r.ledger.rewards)}`);
  console.log(`por día · Fusiones ${perDay(r => r.ledger.fusions)} · Sobres ${perDay(r => r.ledger.packs)} · Curación ${perDay(r => r.ledger.heals)}`);
  // Ingresos de la última semana: los logros ya no pesan tanto.
  const week = Math.min(7, days - 1);
  const late = key => avg(r => r.daily.at(-1)[key] - r.daily.at(-1 - week)[key]) / week;
  if (days > 8) console.log(`última semana, por día · Arena +${late("arena").toFixed(1)} · Expediciones +${late("expeditions").toFixed(1)} · Misiones y logros +${late("rewards").toFixed(1)} · Curación ${late("heals").toFixed(1)}`);
  console.log(`misiones completadas ${(avg(r => r.missions.done / r.missions.offered) * 100).toFixed(0)} % · días perfectos ${(avg(r => r.missions.perfect / days) * 100).toFixed(0)} %`);
  const byId = {};
  for (const result of results) for (const [id, entry] of Object.entries(result.missions.byId)) {
    const total = byId[id] ??= { offered: 0, done: 0 };
    total.offered += entry.offered;
    total.done += entry.done;
  }
  console.log("por misión · " + Object.entries(byId).sort().map(([id, entry]) =>
    `${id}${MISSION_POOL.find(item => item.id === id)?.kind === "hard" ? "*" : ""} ${Math.round(entry.done / entry.offered * 100)}%`).join(" · "));
}
