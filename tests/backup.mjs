import assert from "node:assert/strict";
import { test } from "node:test";
import { backupCode, backupFileName, exportBackup, parseBackup } from "../docs/backup.js";
import { createGame, loadGame, serializeGame } from "../docs/engine.js";

const sample = () => loadGame(serializeGame({ ...createGame(), coins: 345, favorites: ["lobo"], tutorial: { step: "done" } }));

test("El respaldo en archivo y en código devuelve la misma partida", () => {
  const game = sample();
  for (const text of [exportBackup(game, 0), backupCode(game), serializeGame(game)]) {
    const parsed = parseBackup(text);
    assert.ok(parsed.ok, parsed.error);
    assert.deepEqual(parsed.state, game);
    assert.equal(parsed.summary.coins, 345);
  }
  assert.match(backupFileName(new Date(2026, 11, 16)), /quimeraria-respaldo-2026-12-16\.json/);
});

test("Un respaldo dañado o ajeno se rechaza con un mensaje claro", () => {
  assert.match(parseBackup("").error, /vacío/);
  assert.match(parseBackup("QMR1:no-es-base64!!").error, /código completo/);
  assert.match(parseBackup('{"hola":1}').error, /no contiene/);
  assert.match(parseBackup(JSON.stringify({ ...JSON.parse(serializeGame(sample())), version: 999 })).error, /más nueva/);
  const code = backupCode(sample());
  assert.equal(parseBackup(code.slice(0, code.length - 40)).ok, false);
});
