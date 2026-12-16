import assert from "node:assert/strict";
import { test } from "node:test";
import { CARDS } from "../docs/catalog.js";
import { createGame, fuseCards, getCard, inspectAberrationVariants, inspectFusionVariants, MAX_GENERATION } from "../docs/engine.js";
import { BASE_LORE } from "../docs/lore-data.js";
import { cardDescription, loreFor } from "../docs/lore.js";
import { evolutionTree } from "../docs/evolution-tree.js";
import { useHint } from "../docs/progression.js";

const broken = text => !text || /undefined|null|\{|\}|  |\s[.,;:]|\.\./.test(text);
const SLOTS = ["place", "habit", "quirk", "gift", "love", "fear", "deed", "sound"];

test("Cada carta base tiene historia propia y fragmentos para heredar", () => {
  assert.deepEqual(Object.keys(BASE_LORE).sort(), CARDS.map(card => card.id).sort());
  for (const card of CARDS) {
    const lore = loreFor(card);
    assert.equal(lore.source, "base", card.id);
    assert.deepEqual(lore.sections.map(section => section.label), ["Origen", "Vida", "Hazañas"]);
    for (const slot of SLOTS) assert.ok(BASE_LORE[card.id][slot]?.length, `${card.id} sin ${slot}`);
  }
});

test("Todas las quimeras de primera generación tienen historia distinta y sin huecos", () => {
  const game = createGame();
  const stories = new Set();
  let count = 0;
  for (const [index, first] of CARDS.entries()) for (const second of CARDS.slice(index)) {
    for (const variant of inspectFusionVariants(game, first.id, second.id).variants) {
      const lore = loreFor(variant, id => getCard(id, game));
      for (const section of lore.sections) assert.ok(!broken(section.text), `${variant.id}: ${section.text}`);
      assert.doesNotMatch(cardDescription(variant, id => getCard(id, game)), /combina los rasgos/);
      stories.add(lore.sections.map(section => section.text).join("|"));
      count++;
    }
  }
  assert.equal(stories.size, count);
  assert.ok(count > 1000);
});

test("Las formas legendarias usan su historia escrita y las aberraciones la suya", () => {
  const game = createGame();
  const kitsune = inspectFusionVariants(game, "zorro", "zorro").variants.find(card => card.variantKey === "kitsune");
  assert.match(loreFor(kitsune, id => getCard(id, game)).sections[0].text, /tradición japonesa/);
  const aberration = inspectAberrationVariants(game, "lobo", "mamut").variants[0];
  const lore = loreFor(aberration, id => getCard(id, game));
  assert.equal(lore.source, "aberration");
  assert.ok(lore.sections.every(section => !broken(section.text)));
});

test("El árbol de evoluciones cuenta formas, oculta progenitores y las pistas los revelan", () => {
  let game = { ...createGame(), tutorial: { step: "done" }, coins: 999 };
  const fused = fuseCards(game, "lobo", "mamut", () => 0);
  game = { ...fused.state, pendingReveal: null };
  const tree = evolutionTree(game, "lobo");
  assert.equal(tree.base.length, CARDS.length);
  const mammoth = tree.base.find(row => row.partner.id === "mamut");
  assert.ok(mammoth.visible && mammoth.found === 1 && mammoth.total > 1);
  assert.equal(tree.base[0].partner.id, "mamut");
  const hidden = tree.base.find(row => row.partner.id === "zorro");
  assert.equal(hidden.visible, false);
  assert.ok(hidden.results.every(result => result.name === null));
  game = { ...game, progress: { ...game.progress, hints: { tokens: 1, revealed: [] } } };
  game = useHint(game, "lobo", "zorro").state;
  const revealed = evolutionTree(game, "lobo").base.find(row => row.partner.id === "zorro");
  assert.ok(revealed.visible && revealed.hinted);
  assert.ok(revealed.results.every(result => result.name === null));
  // La quimera conoce su linaje y también puede seguir evolucionando con cartas base.
  const chimera = evolutionTree(game, fused.card.id);
  assert.deepEqual(chimera.ancestors.map(node => node.card.id).sort(), ["lobo", "mamut"]);
  assert.ok(chimera.base.length > 0 && chimera.base.every(row => row.generation === 2));
  assert.ok(MAX_GENERATION >= 2);
});
