import assert from "node:assert/strict";
import { test } from "node:test";
import { createGame, loadGame, serializeGame } from "../docs/engine.js";
import { emptySquads, isFavorite, renameSquad, restoreSquads, saveSquad, SQUAD_COUNT, squadPlacement, toggleFavorite } from "../docs/saved-lists.js";

const slots = (...ids) => Array.from({ length: 6 }, (_, index) => ids[index] ? { cardId: ids[index], copyId: ids[index] + ":" + index } : null);

test("Hay cinco escuadrones con nombre y se guardan en la partida", () => {
  const game = createGame();
  assert.equal(game.squads.length, SQUAD_COUNT);
  const saved = saveSquad(game, 2, slots("lobo", "mamut"));
  assert.ok(saved.ok);
  const renamed = renameSquad(saved.state, 2, "   Muro   de   marfil   que   resiste   todo ");
  assert.equal(renamed.state.squads[2].name, "Muro de marfil que resis");
  assert.equal(renamed.state.squads[2].slots[1].cardId, "mamut");
  const loaded = loadGame(serializeGame(renamed.state));
  assert.deepEqual(loaded.squads[2], renamed.state.squads[2]);
  assert.equal(saveSquad(game, 7, slots("lobo")).ok, false);
  assert.equal(renameSquad(game, 1, "").state.squads[1].name, "Escuadrón 2");
});

test("Los escuadrones descartan cartas inexistentes y datos corruptos", () => {
  const restored = restoreSquads([{ name: 5, slots: [{ cardId: "nada" }, { cardId: "lobo", copyId: 3 }, null, null, null, null] }, "basura"], id => id === "lobo");
  assert.equal(restored.length, SQUAD_COUNT);
  assert.equal(restored[0].name, "Escuadrón 1");
  assert.deepEqual(restored[0].slots.slice(0, 2), [null, { cardId: "lobo" }]);
  assert.deepEqual(restored[1], emptySquads()[1]);
});

test("Al cargar un escuadrón se usa el ejemplar guardado o, si no está libre, otro de la misma carta", () => {
  const copies = {
    lobo: [{ copyId: "a", available: false }, { copyId: "b", available: true }],
    mamut: [{ copyId: "m", available: true }],
    buho: [{ copyId: "h", available: false }]
  };
  const squad = { name: "Prueba", slots: [{ cardId: "lobo", copyId: "a" }, { cardId: "mamut", copyId: "m" }, { cardId: "buho", copyId: "h" }, { cardId: "lobo", copyId: "b" }, null, null] };
  const { slots: placed, missing } = squadPlacement(squad, id => copies[id] ?? []);
  assert.deepEqual(placed.map(copy => copy?.copyId ?? null), ["b", "m", null, null, null, null]);
  assert.deepEqual(missing, ["buho", "lobo"]);
});

test("Las favoritas se marcan, se desmarcan y sobreviven a la recarga", () => {
  let game = createGame();
  assert.equal(isFavorite(game, "lobo"), false);
  const marked = toggleFavorite(game, "lobo");
  assert.ok(marked.favorite);
  game = loadGame(serializeGame({ ...marked.state, favorites: [...marked.state.favorites, "inventada", "lobo"] }));
  assert.deepEqual(game.favorites, ["lobo"]);
  const cleared = toggleFavorite(game, "lobo");
  assert.equal(cleared.favorite, false);
  assert.deepEqual(cleared.state.favorites, []);
});
