// Misiones diarias, logros y pistas. Solo datos y lecturas puras de la partida.
import { CARDS } from "./catalog.js";
import { ARENA_RANKS, CHALLENGES, CHAMPIONS } from "./arena-config.js";

export const HINT_PRICE = 30;
export const DAILY_SIMPLE = 3;
export const DAILY_HARD = 2;
// Premio por completar las cinco misiones del día.
export const DAILY_BONUS = Object.freeze({ coins: 25, hints: 1, pack: "explorador" });

// Contadores diarios que alimentan las misiones. Los rellena trackProgress.
export const DAILY_COUNTERS = Object.freeze(["fusions", "discoveries", "games", "wins", "hardWins", "flawless", "quick",
  "tactics", "packs", "expeditions", "longExpeditions", "trophies", "bestStreak", "bestGeneration", "rareFinds"]);

const discoveredFusions = game => (game.discovered ?? []).filter(id => game.fusions?.[id]);
const maxGeneration = game => Math.max(0, ...discoveredFusions(game).map(id => game.fusions[id].generation ?? 0));
const anyChimeraAt = generation => game => discoveredFusions(game).some(id => (game.fusions[id].generation ?? 0) >= generation);

// kind: simple o hard. target: meta del día. eligible: si tiene sentido proponerla a esta partida.
export const MISSION_POOL = Object.freeze([
  { id: "fuse", kind: "simple", counter: "fusions", target: 2, title: "Enciende el crisol", text: "Fusiona 2 cartas.", reward: { coins: 15 } },
  { id: "discover", kind: "simple", counter: "discoveries", target: 1, title: "Algo nuevo bajo el vapor", text: "Descubre 1 quimera que no tenías.", reward: { coins: 18 } },
  { id: "play", kind: "simple", counter: "games", target: 2, title: "Calentamiento", text: "Juega 2 combates en la Arena.", reward: { coins: 12 } },
  { id: "win", kind: "simple", counter: "wins", target: 2, title: "Dos de dos", text: "Gana 2 combates en la Arena.", reward: { coins: 18 } },
  { id: "pack", kind: "simple", counter: "packs", target: 1, title: "Sello roto", text: "Abre 1 sobre.", reward: { coins: 12 } },
  { id: "expedition", kind: "simple", counter: "expeditions", target: 1, title: "De vuelta a casa", text: "Completa 1 expedición.", reward: { coins: 15 } },
  { id: "tactics", kind: "simple", counter: "tactics", target: 2, title: "Voz de mando", text: "Usa 2 mandos en combates de la Arena.", reward: { coins: 12 } },
  { id: "streak", kind: "hard", counter: "bestStreak", target: 5, title: "Racha encendida", text: "Gana un combate con una racha de 5 victorias o más. Cuenta la racha que ya llevas.", reward: { coins: 45, hints: 1 } },
  { id: "g3", kind: "hard", counter: "bestGeneration", target: 3, title: "Tercera generación", text: "Fusiona con éxito una quimera G3 o superior.", reward: { coins: 50, hints: 1 }, eligible: anyChimeraAt(2) },
  { id: "g2", kind: "hard", counter: "bestGeneration", target: 2, title: "Sangre mezclada", text: "Fusiona con éxito una quimera G2 o superior.", reward: { coins: 40, hints: 1 }, eligible: game => maxGeneration(game) >= 1 && maxGeneration(game) < 3 },
  { id: "hard-wins", kind: "hard", counter: "hardWins", target: 2, title: "Contra los mejores", text: "Gana 2 combates en dificultad Difícil.", reward: { coins: 45, hints: 1 }, eligible: game => (game.arena?.wins ?? 0) >= 15 },
  { id: "flawless", kind: "hard", counter: "flawless", target: 2, title: "Nadie se queda atrás", text: "Gana 2 combates sin perder ninguna criatura.", reward: { coins: 40, hints: 1 } },
  { id: "quick", kind: "hard", counter: "quick", target: 3, title: "Golpe de mano", text: "Consigue 3 victorias rápidas (6 rondas o menos).", reward: { coins: 40, hints: 1 } },
  { id: "discover-3", kind: "hard", counter: "discoveries", target: 3, title: "Cuaderno lleno", text: "Descubre 3 quimeras nuevas.", reward: { coins: 45, hints: 1 } },
  { id: "rare", kind: "hard", counter: "rareFinds", target: 1, title: "Rareza del crisol", text: "Descubre una forma poco común, rara o excepcional.", reward: { coins: 40, hints: 2 } },
  { id: "long-trip", kind: "hard", counter: "longExpeditions", target: 1, title: "Más allá del umbral", text: "Completa una expedición de 4 horas o más.", reward: { coins: 50, hints: 1 }, eligible: game => (game.stats?.expeditions ?? 0) >= 2 },
  { id: "trophy", kind: "hard", counter: "trophies", target: 1, title: "Trofeo", text: "Vence a un campeón o completa un desafío de la Arena por primera vez.", reward: { coins: 60, hints: 1 },
    eligible: game => (game.arena?.champions?.length ?? 0) + (game.arena?.challenges?.length ?? 0) < Object.keys(CHAMPIONS).length + Object.keys(CHALLENGES).length && (game.arena?.wins ?? 0) >= 5 }
]);

export const ACHIEVEMENT_CATEGORIES = Object.freeze({
  discovery: "Descubrimiento", forge: "Forja y alquimia", collection: "Colección", combat: "Combate",
  expeditions: "Expediciones", constancy: "Constancia"
});

const life = key => game => game.progress?.lifetime?.[key] ?? 0;
const arena = key => game => game.arena?.[key] ?? 0;
const stat = key => game => game.stats?.[key] ?? 0;
const familiesFound = game => new Set(discoveredFusions(game).map(id => game.fusions[id].family).filter(family => family && !["classic", "legacy"].includes(family))).size;
const legendFound = game => discoveredFusions(game).filter(id => ["mythology", "divine", "ancestral", "convergence"].includes(game.fusions[id].family)).length;
const exceptionalFound = game => discoveredFusions(game).filter(id => game.fusions[id].quality === "exceptional").length;
const pairForms = game => {
  const counts = new Map();
  for (const id of discoveredFusions(game)) {
    const key = [...(game.fusions[id].parents ?? [])].sort().join("+");
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Math.max(0, ...counts.values());
};
const baseOwned = game => CARDS.filter(card => (game.inventory?.[card.id] ?? 0) > 0).length;
const routesCleared = game => Object.keys(game.expeditions?.cleared ?? {}).length;
const rankIndex = game => ARENA_RANKS.reduce((best, rank, index) => (game.arena?.peak ?? 0) >= rank[1] ? index : best, 0);

const tier = (category, id, title, text, metric, target, reward) => ({ id, category, title, text, metric, target, reward });

export const ACHIEVEMENTS = Object.freeze([
  tier("discovery", "disc-1", "Primer aliento", "Descubre tu primera quimera.", game => discoveredFusions(game).length, 1, { coins: 20 }),
  tier("discovery", "disc-10", "Aprendiz del crisol", "Descubre 10 quimeras.", game => discoveredFusions(game).length, 10, { coins: 40, hints: 1 }),
  tier("discovery", "disc-25", "Cuaderno de campo", "Descubre 25 quimeras.", game => discoveredFusions(game).length, 25, { coins: 60, hints: 1 }),
  tier("discovery", "disc-50", "Naturalista de lo imposible", "Descubre 50 quimeras.", game => discoveredFusions(game).length, 50, { coins: 90, hints: 2 }),
  tier("discovery", "disc-100", "Bestiario vivo", "Descubre 100 quimeras.", game => discoveredFusions(game).length, 100, { coins: 150, hints: 3, pack: "quimerico" }),
  tier("discovery", "disc-250", "Archivista del Crisol", "Descubre 250 quimeras.", game => discoveredFusions(game).length, 250, { coins: 250, hints: 5, pack: "quimerico" }),
  tier("discovery", "disc-500", "La enciclopedia que camina", "Descubre 500 quimeras.", game => discoveredFusions(game).length, 500, { coins: 400, hints: 8, pack: "panteon" }),
  tier("discovery", "gen-2", "Sangre mezclada", "Descubre una quimera de generación 2.", maxGeneration, 2, { coins: 40 }),
  tier("discovery", "gen-3", "Tercera generación", "Descubre una quimera de generación 3.", maxGeneration, 3, { coins: 80, hints: 1 }),
  tier("discovery", "gen-4", "El límite del crisol", "Descubre una quimera de generación 4.", maxGeneration, 4, { coins: 150, hints: 2, pack: "quimerico" }),
  tier("discovery", "legend-1", "Leyenda viva", "Descubre una forma mitológica, divina, ancestral o convergente.", legendFound, 1, { coins: 60, hints: 1 }),
  tier("discovery", "legend-10", "Panteón de bolsillo", "Descubre 10 formas legendarias.", legendFound, 10, { coins: 160, hints: 3, pack: "panteon" }),
  tier("discovery", "families-5", "Muchas maneras de nacer", "Descubre variantes de 5 familias distintas.", familiesFound, 5, { coins: 50, hints: 1 }),
  tier("discovery", "families-12", "Taxonomía del caos", "Descubre variantes de 12 familias distintas.", familiesFound, 12, { coins: 160, hints: 3 }),
  tier("discovery", "exceptional-1", "Lo excepcional", "Descubre una variante excepcional.", exceptionalFound, 1, { coins: 80, hints: 1 }),
  tier("discovery", "pair-3", "Todas sus caras", "Descubre 3 formas distintas de una misma pareja.", pairForms, 3, { coins: 50, hints: 1 }),

  tier("forge", "fuse-10", "Manos calientes", "Fusiona 10 veces con éxito.", stat("fusions"), 10, { coins: 30 }),
  tier("forge", "fuse-50", "Oficio de forja", "Fusiona 50 veces con éxito.", stat("fusions"), 50, { coins: 70, hints: 1 }),
  tier("forge", "fuse-200", "Maestría del vapor", "Fusiona 200 veces con éxito.", stat("fusions"), 200, { coins: 150, hints: 2 }),
  tier("forge", "fuse-500", "El crisol no duerme", "Fusiona 500 veces con éxito.", stat("fusions"), 500, { coins: 300, pack: "quimerico" }),
  tier("forge", "aberration-1", "Error de cálculo", "Obtén tu primera aberración. Le pasa a cualquiera.", stat("fusionFailures"), 1, { coins: 15 }),
  tier("forge", "essence-1", "Nada se pierde", "Crea una esencia en Alquimia.", stat("essencesCreated"), 1, { coins: 30 }),
  tier("forge", "essence-5", "Transmutador paciente", "Crea 5 esencias.", stat("essencesCreated"), 5, { coins: 80, hints: 1 }),

  tier("collection", "packs-10", "Coleccionista", "Abre 10 sobres.", stat("packs"), 10, { coins: 30 }),
  tier("collection", "packs-50", "Olor a sobre nuevo", "Abre 50 sobres.", stat("packs"), 50, { coins: 80, hints: 1 }),
  tier("collection", "packs-200", "Montaña de envoltorios", "Abre 200 sobres.", stat("packs"), 200, { coins: 200, pack: "panteon" }),
  tier("collection", "base-all", "Catálogo completo", `Ten a la vez las ${CARDS.length} cartas base.`, baseOwned, CARDS.length, { coins: 120, hints: 2, pack: "explorador" }),
  tier("collection", "portrait-3", "Obra maestra", "Lleva un retrato a su versión magistral.", game => Math.max(0, ...Object.values(game.portraits ?? {})), 3, { coins: 60 }),
  tier("collection", "favorite-1", "Debilidad confesada", "Marca una carta como favorita.", game => game.favorites?.length ?? 0, 1, { coins: 10 }),
  tier("collection", "squad-1", "Estratega previsor", "Guarda un escuadrón en la Arena.", game => (game.squads ?? []).filter(squad => squad.slots.some(Boolean)).length, 1, { coins: 15 }),

  tier("combat", "win-1", "Primer triunfo", "Gana tu primer combate en la Arena.", arena("wins"), 1, { coins: 20 }),
  tier("combat", "win-10", "Gladiador", "Gana 10 combates.", arena("wins"), 10, { coins: 40 }),
  tier("combat", "win-50", "Favorito del público", "Gana 50 combates.", arena("wins"), 50, { coins: 90, hints: 1 }),
  tier("combat", "win-200", "Leyenda de la arena", "Gana 200 combates.", arena("wins"), 200, { coins: 200, hints: 2, pack: "panteon" }),
  tier("combat", "streak-5", "Racha encendida", "Encadena 5 victorias seguidas.", arena("bestStreak"), 5, { coins: 40 }),
  tier("combat", "streak-10", "Imparable", "Encadena 10 victorias seguidas.", arena("bestStreak"), 10, { coins: 90, hints: 1 }),
  tier("combat", "streak-25", "Nadie te para", "Encadena 25 victorias seguidas.", arena("bestStreak"), 25, { coins: 200, hints: 2 }),
  tier("combat", "streak-50", "Racha de leyenda", "Encadena 50 victorias seguidas.", arena("bestStreak"), 50, { coins: 400, hints: 3, pack: "quimerico" }),
  tier("combat", "flawless-1", "Todos a casa", "Gana sin perder ninguna criatura.", life("flawless"), 1, { coins: 30 }),
  tier("combat", "flawless-25", "Escuadra intacta", "Gana 25 combates sin bajas.", life("flawless"), 25, { coins: 120, hints: 2 }),
  tier("combat", "quick-10", "Fulminante", "Consigue 10 victorias rápidas.", life("quick"), 10, { coins: 60, hints: 1 }),
  tier("combat", "hard-25", "Sin miedo a nada", "Gana 25 combates en Difícil.", life("hardWins"), 25, { coins: 120, hints: 2 }),
  tier("combat", "tactics-50", "Voz de mando", "Usa 50 mandos en la Arena.", life("tactics"), 50, { coins: 60, hints: 1 }),
  tier("combat", "champion-1", "Caída de un campeón", "Vence a un campeón de la Arena.", game => game.arena?.champions?.length ?? 0, 1, { coins: 80, hints: 1 }),
  tier("combat", "champion-all", "Sin rivales", "Vence a todos los campeones.", game => game.arena?.champions?.length ?? 0, Object.keys(CHAMPIONS).length, { coins: 300, hints: 3, pack: "panteon" }),
  tier("combat", "challenge-all", "Reglas de otro", "Completa todos los desafíos.", game => game.arena?.challenges?.length ?? 0, Object.keys(CHALLENGES).length, { coins: 200, hints: 2 }),
  tier("combat", "rank-3", "Medalla de oro", `Alcanza el rango ${ARENA_RANKS[3][0]}.`, rankIndex, 3, { coins: 100, hints: 1 }),
  tier("combat", "rank-6", "Maestría", `Alcanza el rango ${ARENA_RANKS[6][0]}.`, rankIndex, 6, { coins: 250, hints: 3, pack: "quimerico" }),

  tier("expeditions", "exp-1", "Primeras botas", "Completa una expedición.", stat("expeditions"), 1, { coins: 20 }),
  tier("expeditions", "exp-10", "Viajero", "Completa 10 expediciones.", stat("expeditions"), 10, { coins: 50 }),
  tier("expeditions", "exp-50", "Cartografía de pies cansados", "Completa 50 expediciones.", stat("expeditions"), 50, { coins: 120, hints: 2 }),
  tier("expeditions", "exp-150", "Nunca en casa", "Completa 150 expediciones.", stat("expeditions"), 150, { coins: 250, pack: "panteon" }),
  tier("expeditions", "routes-all", "Todas las rutas", "Supera con éxito todas las rutas con riesgo.", routesCleared, 6, { coins: 150, hints: 2 }),

  tier("constancy", "days-3", "Vuelvo mañana", "Juega 3 días distintos.", life("daysPlayed"), 3, { coins: 30 }),
  tier("constancy", "days-7", "Una semana en el crisol", "Juega 7 días distintos.", life("daysPlayed"), 7, { coins: 70, hints: 1 }),
  tier("constancy", "days-30", "Residente", "Juega 30 días distintos.", life("daysPlayed"), 30, { coins: 200, hints: 3, pack: "quimerico" }),
  tier("constancy", "days-100", "Parte del paisaje", "Juega 100 días distintos.", life("daysPlayed"), 100, { coins: 500, hints: 5, pack: "panteon" }),
  tier("constancy", "row-3", "Tres al hilo", "Juega 3 días seguidos.", life("bestDayStreak"), 3, { coins: 40 }),
  tier("constancy", "row-7", "Semana perfecta", "Juega 7 días seguidos.", life("bestDayStreak"), 7, { coins: 100, hints: 2 }),
  tier("constancy", "row-14", "Costumbre", "Juega 14 días seguidos.", life("bestDayStreak"), 14, { coins: 220, hints: 3 }),
  tier("constancy", "row-30", "Un mes sin faltar", "Juega 30 días seguidos.", life("bestDayStreak"), 30, { coins: 450, hints: 5, pack: "panteon" }),
  tier("constancy", "missions-1", "Encargo cumplido", "Completa una misión diaria.", life("missionsDone"), 1, { coins: 15 }),
  tier("constancy", "missions-25", "Gente de palabra", "Completa 25 misiones diarias.", life("missionsDone"), 25, { coins: 80, hints: 1 }),
  tier("constancy", "missions-100", "Agenda impecable", "Completa 100 misiones diarias.", life("missionsDone"), 100, { coins: 250, hints: 3 }),
  tier("constancy", "perfect-1", "Día redondo", "Completa las 5 misiones de un día.", life("perfectDays"), 1, { coins: 50, hints: 1 }),
  tier("constancy", "perfect-10", "Diez días redondos", "Completa las 5 misiones en 10 días distintos.", life("perfectDays"), 10, { coins: 200, hints: 3 })
]);
