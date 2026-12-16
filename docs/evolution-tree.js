// Árbol de evoluciones: de dónde viene una carta y con quién puede fusionarse.
// Las parejas sin ningún resultado descubierto ocultan al otro progenitor
// hasta que se usa una pista.
import { CARDS } from "./catalog.js";
import { canFuse, getCard, inspectFusionVariants, MAX_GENERATION } from "./engine.js";
import { isRevealed } from "./progression.js";

const QUALITY_ORDER = { exceptional: 0, rare: 1, uncommon: 2, common: 3 };

function pairRow(state, card, partnerId, known) {
  const inspection = inspectFusionVariants(state, card.id, partnerId);
  if (!inspection.ok) return null;
  const partner = getCard(partnerId, state);
  const results = inspection.variants.map(variant => ({
    id: variant.id, quality: variant.quality, family: variant.family,
    known: known.has(variant.id), name: known.has(variant.id) ? variant.name : null
  })).sort((a, b) => Number(b.known) - Number(a.known) || QUALITY_ORDER[a.quality] - QUALITY_ORDER[b.quality]);
  const found = results.filter(result => result.known).length;
  const hinted = !found && isRevealed(state, card.id, partnerId);
  return { partner, results, found, total: results.length, visible: found > 0 || hinted, hinted,
    generation: Math.max(card.generation, partner.generation) + 1 };
}

function ancestry(state, card, depth = 0) {
  if (!card?.parents?.length || depth > 3) return null;
  return card.parents.map(id => {
    const parent = getCard(id, state);
    return parent ? { card: parent, parents: ancestry(state, parent, depth + 1) } : null;
  }).filter(Boolean);
}

const pairOrder = (a, b) => Number(b.found > 0) - Number(a.found > 0) || Number(b.hinted) - Number(a.hinted) ||
  (b.found / b.total) - (a.found / a.total) || a.partner.name.localeCompare(b.partner.name, "es");

export function evolutionTree(state, cardId) {
  const card = getCard(cardId, state);
  if (!card || card.category === "aberration") return null;
  const known = new Set(state.discovered ?? []);
  const limit = card.generation >= MAX_GENERATION;
  const chimeras = (state.discovered ?? []).filter(id => state.fusions?.[id] && id !== card.id);
  const rows = limit ? [] : [...CARDS.map(base => base.id), ...chimeras].map(id => pairRow(state, card, id, known)).filter(Boolean);
  const base = rows.filter(row => row.partner.generation === 0).sort(pairOrder);
  const advanced = rows.filter(row => row.partner.generation > 0).sort(pairOrder);
  const summary = list => ({ pairs: list.length, forms: list.reduce((sum, row) => sum + row.total, 0),
    found: list.reduce((sum, row) => sum + row.found, 0), hidden: list.filter(row => !row.visible).length });
  return { card, limit, ancestors: ancestry(state, card), base, advanced, totals: { base: summary(base), advanced: summary(advanced) } };
}

// Todas las ramas: desde la carta, cada forma descubierta se despliega con las
// parejas que ya dieron alguna forma, y así hasta el límite de generación.
// Las posibilidades sin descubrir se resumen en contadores, porque solo desde
// una carta base hay cientos de miles de formas posibles.
export function evolutionBranches(state, cardId) {
  const card = getCard(cardId, state);
  if (!card || card.category === "aberration") return null;
  const known = new Set(state.discovered ?? []);
  const chimeras = (state.discovered ?? []).filter(id => state.fusions?.[id]);
  const offspring = new Map();
  const link = (parent, partner) => {
    if (!offspring.has(parent)) offspring.set(parent, new Set());
    offspring.get(parent).add(partner);
  };
  for (const id of chimeras) {
    const [a, b] = state.fusions[id].parents ?? [];
    if (!a || !b) continue;
    link(a, b);
    link(b, a);
  }
  const candidates = [...CARDS.map(base => base.id), ...chimeras];
  const totals = { forms: 0, pairs: 0, deepest: card.generation };
  const grow = (form, depth) => {
    const partners = offspring.get(form.id) ?? new Set();
    const final = form.generation >= MAX_GENERATION;
    const pairs = final ? [] : [...partners].map(partnerId => pairRow(state, form, partnerId, known)).filter(row => row?.found);
    pairs.sort(pairOrder);
    for (const pair of pairs) {
      totals.pairs += 1;
      pair.pending = pair.total - pair.found;
      pair.branches = pair.results.filter(result => result.known).map(result => {
        const child = getCard(result.id, state);
        totals.forms += 1;
        totals.deepest = Math.max(totals.deepest, child.generation);
        return grow(child, depth + 1);
      });
    }
    // Parejas posibles que todavía no dieron ninguna forma (como en «Directas»).
    const rest = final ? 0 : candidates.filter(id => !(id === form.id && state.fusions?.[id]) &&
      !partners.has(id) && canFuse(state, form.id, id)).length;
    return { card: form, depth, final, pairs, rest,
      descendants: pairs.reduce((sum, pair) => sum + pair.branches.reduce((inner, child) => inner + 1 + child.descendants, 0), 0) };
  };
  const root = grow(card, 0);
  return { card, limit: root.final, ancestors: ancestry(state, card), root, totals };
}

// Hasta qué profundidad pueden abrirse todas las ramas sin pasar de «budget»
// nodos. Lo que quede más hondo empieza plegado y se abre a mano.
export function branchDepthWithin(root, budget) {
  const perDepth = [];
  const walk = branch => {
    const own = branch.pairs.reduce((sum, pair) => sum + 1 + pair.branches.length + Number(pair.pending > 0), 0) + Number(branch.rest > 0);
    perDepth[branch.depth] = (perDepth[branch.depth] ?? 0) + own;
    for (const pair of branch.pairs) pair.branches.forEach(walk);
  };
  walk(root);
  let used = 0;
  for (let depth = 0; depth < perDepth.length; depth += 1) {
    used += perDepth[depth];
    if (used > budget) return Math.max(0, depth - 1);
  }
  return perDepth.length - 1;
}
