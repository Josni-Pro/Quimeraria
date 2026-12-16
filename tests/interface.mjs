import assert from "node:assert/strict";
import { test } from "node:test";
import { CARDS } from "../docs/catalog.js";
import { createGame, fuseCards } from "../docs/engine.js";
import { branchDepthWithin, evolutionBranches, evolutionTree } from "../docs/evolution-tree.js";
import { createPickCycle } from "../docs/pick-cycle.js";
import { branchLayout, treeCanvasMarkup, treeLayout } from "../docs/tree-canvas.js";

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

// Lobo → Mamut → Zorro → Sirena → Dragón: una cadena descubierta hasta G4.
function chain() {
  let game = { ...createGame(), tutorial: { step: "done" }, coins: 99999, inventory: Object.fromEntries(CARDS.map(card => [card.id, 3])) };
  let current = "lobo";
  const forms = [];
  for (const partner of ["mamut", "zorro", "sirena", "dragon"]) {
    const fused = fuseCards({ ...game, inventory: { ...game.inventory, [current]: 3, [partner]: 3 } }, current, partner, () => 0);
    assert.equal(fused.outcome, "success");
    game = { ...fused.state, pendingReveal: null };
    current = fused.card.id;
    forms.push(fused.card);
  }
  return { game, forms };
}

test("«Todas las ramas» despliega cada forma descubierta hasta el límite de generación", () => {
  const { game, forms } = chain();
  const tree = evolutionBranches(game, "lobo");
  assert.equal(tree.totals.forms, 4);
  assert.equal(tree.totals.deepest, 4);
  assert.equal(tree.root.descendants, 4);
  let branch = tree.root;
  for (const form of forms) {
    assert.equal(branch.pairs.length, 1);
    branch = branch.pairs[0].branches[0];
    assert.equal(branch.card.id, form.id);
  }
  assert.equal(branch.final, true);
  assert.equal(branch.rest, 0);
  // Las parejas sin probar de Lobo coinciden con las de «Directas».
  const direct = evolutionTree(game, "lobo");
  const untried = [...direct.base, ...direct.advanced].filter(row => !row.found).length;
  assert.equal(tree.root.rest, untried);
});

test("Las ramas se dibujan en cascada sin encimarse y se pueden plegar", () => {
  const { game, forms } = chain();
  const tree = evolutionBranches(game, "lobo");
  const layout = branchLayout(tree);
  const formNodes = layout.nodes.filter(node => node.kind === "form");
  assert.equal(formNodes.length, 4);
  formNodes.reduce((previous, node) => { assert.ok(node.x > previous.x); return node; });
  const columns = Map.groupBy(layout.nodes, node => node.x);
  for (const column of columns.values()) {
    const sorted = column.toSorted((a, b) => a.y - b.y);
    for (let index = 1; index < sorted.length; index += 1) assert.ok(sorted[index].y - sorted[index - 1].y >= 40, "nodos encimados");
  }
  const markup = treeCanvasMarkup(layout, { portrait: () => null, sigil: () => "✧", hints: 0, owner: "lobo" });
  assert.match(markup, /data-action="tree-fold"/);
  assert.match(markup, /data-action="tree-direct"/);
  assert.equal((markup.match(/class="tree-link /g) ?? []).length, layout.links.length);
  const folded = branchLayout(tree, branch => branch.card.id !== forms[0].id);
  assert.equal(folded.nodes.filter(node => node.kind === "form").length, 1);
  assert.equal(branchDepthWithin(tree.root, 1000), 4);
  assert.equal(branchDepthWithin(tree.root, 1), 0);
});
