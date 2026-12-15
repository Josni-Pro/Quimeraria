// Escuadrones guardados para la Arena y cartas favoritas. Se guardan en la partida
// por carta y ejemplar; al cargar, si un ejemplar no está libre se usa otro de la misma carta.

export const SQUAD_COUNT = 5;
export const SQUAD_NAME_LIMIT = 24;
const SLOTS = 6;

export const emptySquads = () => Array.from({ length: SQUAD_COUNT }, (_, index) => ({ name: `Escuadrón ${index + 1}`, slots: Array(SLOTS).fill(null) }));
const cleanName = (value, fallback) => {
  const name = typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, SQUAD_NAME_LIMIT) : "";
  return name || fallback;
};

export function restoreSquads(saved, exists) {
  const base = emptySquads();
  if (!Array.isArray(saved)) return base;
  return base.map((fallback, index) => {
    const squad = saved[index];
    const slots = Array.isArray(squad?.slots) && squad.slots.length === SLOTS ? squad.slots.map(item =>
      item && typeof item.cardId === "string" && exists(item.cardId)
        ? { cardId: item.cardId, ...(typeof item.copyId === "string" ? { copyId: item.copyId } : {}) } : null) : fallback.slots;
    return { name: cleanName(squad?.name, fallback.name), slots };
  });
}

export function restoreFavorites(saved, exists) {
  return Array.isArray(saved) ? [...new Set(saved.filter(id => typeof id === "string" && exists(id)))] : [];
}

const squadsOf = game => Array.isArray(game.squads) && game.squads.length === SQUAD_COUNT ? game.squads : emptySquads();

export function saveSquad(game, index, slots, name) {
  if (!Number.isInteger(index) || index < 0 || index >= SQUAD_COUNT) return { ok: false, error: "Ese escuadrón no existe." };
  if (!Array.isArray(slots) || slots.length !== SLOTS) return { ok: false, error: "La formación no es válida." };
  const squads = squadsOf(game).map((squad, position) => position !== index ? squad : {
    name: cleanName(name ?? squad.name, squad.name),
    slots: slots.map(entry => entry ? { cardId: entry.cardId, ...(entry.copyId ? { copyId: entry.copyId } : {}) } : null)
  });
  return { ok: true, state: { ...game, squads } };
}

export function renameSquad(game, index, name) {
  const squads = squadsOf(game);
  if (!squads[index]) return { ok: false, error: "Ese escuadrón no existe." };
  return saveSquad(game, index, squads[index].slots, name);
}

// Convierte un escuadrón guardado en ejemplares disponibles de la colección actual.
// copiesFor(cardId) devuelve los ejemplares de la carta con { copyId, available }.
export function squadPlacement(squad, copiesFor) {
  const used = new Set();
  const missing = [];
  const slots = squad.slots.map(item => {
    if (!item) return null;
    const copies = copiesFor(item.cardId).filter(copy => copy.available && !used.has(copy.copyId));
    const pick = copies.find(copy => copy.copyId === item.copyId) ?? copies[0] ?? null;
    if (pick) used.add(pick.copyId);
    else missing.push(item.cardId);
    return pick;
  });
  return { slots, missing };
}

export const squadSize = squad => squad.slots.filter(Boolean).length;

export function isFavorite(game, cardId) {
  return Array.isArray(game.favorites) && game.favorites.includes(cardId);
}

export function toggleFavorite(game, cardId) {
  const favorites = Array.isArray(game.favorites) ? game.favorites : [];
  const next = favorites.includes(cardId) ? favorites.filter(id => id !== cardId) : [...favorites, cardId];
  return { ok: true, state: { ...game, favorites: next }, favorite: next.includes(cardId) };
}
