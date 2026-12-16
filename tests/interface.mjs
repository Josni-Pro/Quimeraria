import assert from "node:assert/strict";
import { test } from "node:test";
import { createGame, fuseCards } from "../docs/engine.js";
import { evolutionTree } from "../docs/evolution-tree.js";
import { createPickCycle } from "../docs/pick-cycle.js";
import { treeCanvasMarkup, treeLayout } from "../docs/tree-canvas.js";

function apply(step, list, id, capacity, available) {
  const action = step("prueba", list, id, capacity, available);
  if (action === "add") list.push(id);
  if (action === "remove") list.splice(list.lastIndexOf(id), 1);
  if (action === "replace") list[capacity - 1] = id;
  return list.filter(item => item === id).length;
}

test("Tocar una carta suma copias hasta el máximo y luego las quita: 1, 2, 1, 0", () => {
  const step = createPickCycle();
  const team = [];
  assert.deepEqual([1, 2, 3, 4].map(() => apply(step, team, "buho", 3, 2)), [1, 2, 1, 0]);
  // Con el equipo lleno, tocar otra carta presente la quita en lugar de añadir.
  const full = ["buho", "mamut"];
  assert.equal(apply(step, full, "mamut", 2, 1), 0);
  assert.deepEqual([1, 2, 3].map(() => apply(step, full, "buho", 2, 2)), [2, 1, 0]);
  assert.deepEqual(full, []);
});

test("El árbol se dibuja con antepasados a la izquierda, parejas en columna y sus formas a la derecha", () => {
  let game = { ...createGame(), tutorial: { step: "done" }, coins: 999 };
  const fused = fuseCards(game, "lobo", "mamut", () => 0);
  game = { ...fused.state, pendingReveal: null };
  const tree = evolutionTree(game, fused.card.id);
  const layout = treeLayout(tree, tree.base);
  const focus = layout.focus;
  const ancestors = layout.nodes.filter(node => node.kind === "ancestor");
  const partners = layout.nodes.filter(node => node.kind === "partner");
  const results = layout.nodes.filter(node => node.kind === "result");
  assert.equal(ancestors.length, 2);
  assert.ok(ancestors.every(node => node.x < focus.x));
  assert.equal(partners.length, tree.base.length);
  assert.ok(partners.every(node => node.x > focus.x));
  assert.equal(results.length, tree.base.reduce((sum, row) => sum + row.total, 0));
  assert.ok(results.every(node => node.x > partners[0].x));
  assert.equal(layout.links.filter(link => link.kind === "ancestry").length, 2);
  const markup = treeCanvasMarkup(layout, { portrait: () => null, sigil: () => "✧", hints: 1, owner: fused.card.id });
  assert.equal((markup.match(/class="tree-link /g) ?? []).length, layout.links.length);
  assert.match(markup, /data-action="use-hint"/);
});
