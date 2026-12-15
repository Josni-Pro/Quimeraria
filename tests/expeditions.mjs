import { test } from "node:test";
import assert from "node:assert/strict";
import { CARDS } from "../docs/catalog.js";
import { advanceTutorial, createGame, fuseCards, getCard, inspectFusionVariants, loadGame, previewFusion, serializeGame,
  skipTutorial, startTutorial, tutorialStep } from "../docs/engine.js";
import { claimExpedition, EXPEDITION_ROUTES, EXPEDITION_RULES, expeditionOutcome, previewExpedition, recallExpedition, startExpedition } from "../docs/expeditions.js";

const ok = result => { assert.ok(result.ok, result.error); return result; };
const reload = game => loadGame(serializeGame(game));

test("El tutorial regala dos cartas, garantiza la primera quimera y avanza por sus pasos", () => {
  const fresh = createGame();
  assert.equal(tutorialStep(fresh), "welcome");
  assert.equal(tutorialStep(reload({ ...fresh, tutorial: undefined })), "done");
  const guided = ok(startTutorial(fresh)).state;
  assert.equal(guided.inventory.alquimista, 2);
  assert.equal(guided.inventory.lobo, 2);
  const odds = previewFusion(guided, "alquimista", "lobo");
  assert.equal(odds.aberrationRate, 0);
  const fused = ok(fuseCards(guided, "alquimista", "lobo", () => 0.9999));
  assert.equal(fused.card.name, "Arcanolobo");
  assert.equal(tutorialStep(fused.state), "shop");
  assert.ok(fused.state.coins >= 55, "Debe alcanzar para el sobre más barato");
  const later = ok(advanceTutorial(fused.state, "shop", "expedition")).state;
  assert.equal(tutorialStep(later), "expedition");
  assert.equal(tutorialStep(ok(advanceTutorial(later, "shop", "done")).state), "expedition");
  const skipped = ok(skipTutorial(fresh)).state;
  assert.equal(skipped.coins, fresh.coins);
  assert.equal(skipped.inventory.lobo, 1);
});

test("Las expediciones son deterministas, limitadas y se pueden cancelar sin botín", () => {
  const game = { ...createGame(), inventory: Object.fromEntries(CARDS.map(card => [card.id, 2])) };
  let state = game;
  const ids = [];
  for (const route of EXPEDITION_ROUTES.slice(0, EXPEDITION_RULES.maxActive)) {
    const picks = CARDS.slice(ids.length, ids.length + route.slots).map(card => card.id);
    const started = ok(startExpedition(state, route.id, picks, getCard, { now: 0, seed: 11 }));
    ids.push(...picks);
    state = started.state;
  }
  assert.ok(!startExpedition(state, "celeste", ["thor", "atenea", "anubis"], getCard, { now: 0 }).ok);
  const [first] = state.expeditions.active;
  assert.deepEqual(expeditionOutcome(state, first), expeditionOutcome(reload(state), first));
  const recalled = ok(recallExpedition(state, first.id));
  assert.equal(recalled.state.coins, state.coins);
  assert.equal(recalled.state.expeditions.active.length, EXPEDITION_RULES.maxActive - 1);
  const preview = previewExpedition(game, "puente", ["mamut", "mamut"], getCard);
  assert.equal(preview.members[0].copyId === preview.members[1].copyId, false);
});

test("Las rutas largas pagan más que las cortas y la Senda siempre está disponible", () => {
  const sorted = [...EXPEDITION_ROUTES].sort((a, b) => a.minutes - b.minutes);
  for (const [index, route] of sorted.entries()) {
    if (index) assert.ok(route.coins[0] > sorted[index - 1].coins[0], route.name);
  }
  const empty = { ...createGame(), coins: 0, inventory: {} };
  const trip = ok(startExpedition(empty, "senda", [], getCard, { now: 0, seed: 1 }));
  const back = ok(claimExpedition(trip.state, trip.entry.id, getCard, { now: trip.entry.endsAt }));
  assert.ok(back.state.coins >= 10);
});

test("Los nombres de las variantes no repiten la fórmula 'Oficio · Animal' y no se duplican entre parejas", () => {
  const state = createGame();
  const names = new Map();
  for (const [index, first] of CARDS.entries()) {
    for (const second of CARDS.slice(index)) {
      for (const card of inspectFusionVariants(state, first.id, second.id).variants) {
        assert.ok(!card.name.includes(" · "), card.name);
        if (card.family === "convergence") continue;
        const pair = [first.id, second.id].sort().join("+");
        assert.ok(!names.has(card.name) || names.get(card.name) === pair, `${card.name} se repite`);
        names.set(card.name, pair);
      }
    }
  }
});
