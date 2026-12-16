// Árbol de evoluciones: de dónde viene una carta y con quién puede fusionarse.
// Las parejas sin ningún resultado descubierto ocultan al otro progenitor
// hasta que se usa una pista.
import { CARDS } from "./catalog.js";
import { getCard, inspectFusionVariants, MAX_GENERATION } from "./engine.js";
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

export function evolutionTree(state, cardId) {
  const card = getCard(cardId, state);
  if (!card || card.category === "aberration") return null;
  const known = new Set(state.discovered ?? []);
  const limit = card.generation >= MAX_GENERATION;
  const chimeras = (state.discovered ?? []).filter(id => state.fusions?.[id] && id !== card.id);
  const rows = limit ? [] : [...CARDS.map(base => base.id), ...chimeras].map(id => pairRow(state, card, id, known)).filter(Boolean);
  const order = (a, b) => Number(b.found > 0) - Number(a.found > 0) || Number(b.hinted) - Number(a.hinted) ||
    (b.found / b.total) - (a.found / a.total) || a.partner.name.localeCompare(b.partner.name, "es");
  const base = rows.filter(row => row.partner.generation === 0).sort(order);
  const advanced = rows.filter(row => row.partner.generation > 0).sort(order);
  const summary = list => ({ pairs: list.length, forms: list.reduce((sum, row) => sum + row.total, 0),
    found: list.reduce((sum, row) => sum + row.found, 0), hidden: list.filter(row => !row.visible).length });
  return { card, limit, ancestors: ancestry(state, card), base, advanced, totals: { base: summary(base), advanced: summary(advanced) } };
}
