// Simula combates de la Arena con equipos variados y resume duración,
// resultados y óbolos. Compara una escuadra que no usa mandos con una que los
// usa con el estratega automático. Uso: node scripts/arena-sim.mjs [combates]
import { advanceArena, arenaOffers, beginArena } from "../docs/arena.js";
import { AUTO_COMMANDER, planBot } from "../docs/combat/bots.js";
import { arenaProgress } from "../docs/arena-records.js";
import { CARDS } from "../docs/catalog.js";
import { createGame, fuseCards, loadGame, serializeGame } from "../docs/engine.js";
import { creatureCopies } from "../docs/creature-instances.js";
import { healCost } from "../docs/health.js";

const fights = Number(process.argv[2] ?? 240);
const reload = game => loadGame(serializeGame(game));
function rng(seed) {
  let value = seed >>> 0;
  return () => ((value = (Math.imul(value, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// Colección de juego medio: todas las cartas base y algunas quimeras.
function collection(random) {
  let game = { ...createGame(), coins: 99999, inventory: Object.fromEntries(CARDS.map(card => [card.id, 3])) };
  const fused = [];
  for (let i = 0; i < 6; i++) {
    const [a, b] = [CARDS[Math.floor(random() * CARDS.length)].id, CARDS[Math.floor(random() * CARDS.length)].id];
    const result = fuseCards(game, a, b, () => 0);
    if (result.ok && result.card.category === "fusion") {
      game = { ...result.state, pendingReveal: null, inventory: { ...result.state.inventory, [a]: 3, [b]: 3 } };
      fused.push(result.card.id);
    }
  }
  return { game: reload(game), fused };
}

function team(game, fused, random, chimeras) {
  const pool = [...CARDS.map(card => card.id)].sort(() => random() - .5).slice(0, 6 - chimeras);
  const picks = [...fused.slice(0, chimeras), ...pool];
  return picks.map(id => creatureCopies(game, id)[0]?.id ?? null);
}

const stats = {};
const add = (key, receipt) => {
  const entry = stats[key] ??= { n: 0, rounds: [], win: 0, draw: 0, coins: 0, limit: 0 };
  entry.n += 1;
  entry.rounds.push(receipt.rounds);
  entry.win += Number(receipt.outcome === "win");
  entry.draw += Number(receipt.outcome === "draw");
  entry.coins += receipt.coins;
  entry.bonus = (entry.bonus ?? 0) + (receipt.bonuses ?? []).filter(line => line.id !== "daily").reduce((sum, line) => sum + line.amount, 0);
  entry.daily = (entry.daily ?? 0) + (receipt.bonuses ?? []).filter(line => line.id === "daily").reduce((sum, line) => sum + line.amount, 0);
  // Coste de curar al instante la escuadra después del combate.
  const care = receipt.health.reduce((sum, row) => sum + healCost(row.after), 0);
  const side = receipt.outcome === "win" ? "careWin" : "careLoss";
  entry[side] = (entry[side] ?? 0) + care;
  entry[side + "N"] = (entry[side + "N"] ?? 0) + 1;
  entry.wounds = (entry.wounds ?? 0) + receipt.health.filter(row => row.after.wound > row.before.wound).length;
};

for (let i = 0; i < fights; i++) {
  const random = rng(i * 7919 + 13);
  const { game, fused } = collection(random);
  for (const points of [0, 300, 900]) {
    const base = reload({ ...game, arena: { ...arenaProgress({}), points, peak: points, serial: i } });
    const offers = arenaOffers(base).board;
    for (const offer of offers) {
      const chimeras = points === 0 ? 0 : points === 300 ? 2 : 4;
      let slots = team(base, fused, random, chimeras);
      let started = beginArena(base, offer.id, slots);
      if (!started.ok) { slots = team(base, fused, random, 0); started = beginArena(base, offer.id, slots); }
      if (!started.ok) continue;
      for (const mode of ["sin mandos", "estratega"]) {
        let game = started.state, battle = started.battle, done = null;
        while (!done?.receipt) {
          const orders = mode === "estratega" ? planBot(battle, AUTO_COMMANDER, "player").commands.player.orders : [];
          done = advanceArena(game, started.active.id, battle.round, orders);
          if (!done.ok) throw new Error(done.error);
          game = done.state;
          battle = done.battle;
        }
        add(`${points} pts · ${offer.difficulty} · ${mode}`, done.receipt);
      }
    }
  }
}

const pct = (a, b) => `${Math.round(a / b * 100)} %`;
for (const [key, entry] of Object.entries(stats)) {
  const sorted = [...entry.rounds].sort((a, b) => a - b);
  const avg = sorted.reduce((sum, value) => sum + value, 0) / sorted.length;
  console.log(`${key.padEnd(32)} n=${String(entry.n).padStart(4)}  rondas ${avg.toFixed(1).padStart(4)} (p90 ${sorted[Math.floor(sorted.length * .9)]})  victorias ${pct(entry.win, entry.n).padStart(5)}  empates ${pct(entry.draw, entry.n).padStart(4)}  óbolos/combate ${((entry.coins - entry.daily) / entry.n).toFixed(1)} (bonos ${(entry.bonus / entry.n).toFixed(1)})  curar: tras victoria ${(entry.careWin / (entry.careWinN || 1)).toFixed(1)}, tras derrota ${(entry.careLoss / (entry.careLossN || 1)).toFixed(1)}  heridas/combate ${(entry.wounds / entry.n).toFixed(2)}`);
}
