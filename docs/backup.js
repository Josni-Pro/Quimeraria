// Respaldo de la partida: un archivo JSON o un código de texto para copiar y pegar.
import { createGame, loadGame, SAVE_VERSION, serializeGame } from "./engine.js";

const CODE_PREFIX = "QMR1:";
const MAX_BACKUP = 6_000_000;

function toBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return btoa(binary);
}

function fromBase64(code) {
  const binary = atob(code.replace(/\s+/g, ""));
  return new TextDecoder().decode(Uint8Array.from(binary, character => character.charCodeAt(0)));
}

export function backupSummary(game) {
  const cards = Object.values(game.inventory ?? {}).reduce((sum, count) => sum + count, 0);
  return { cards, discovered: (game.discovered ?? []).filter(id => game.fusions?.[id]).length, coins: game.coins ?? 0, points: game.arena?.points ?? 0 };
}

export function exportBackup(game, now = Date.now()) {
  return JSON.stringify({ app: "quimeraria", format: 1, version: SAVE_VERSION, savedAt: new Date(now).toISOString(),
    summary: backupSummary(game), save: JSON.parse(serializeGame(game)) });
}

export const backupCode = game => CODE_PREFIX + toBase64(serializeGame(game));

export function backupFileName(now = new Date()) {
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(value => String(value).padStart(2, "0")).join("-");
  return `quimeraria-respaldo-${day}.json`;
}

// Acepta el archivo de respaldo, el código QMR1 o el texto guardado tal cual.
export function parseBackup(text) {
  const fail = error => ({ ok: false, error });
  if (typeof text !== "string" || !text.trim()) return fail("El respaldo está vacío.");
  if (text.length > MAX_BACKUP) return fail("El archivo es demasiado grande para ser un respaldo de Quimeraria.");
  let raw;
  try {
    const trimmed = text.trim();
    raw = JSON.parse(trimmed.startsWith(CODE_PREFIX) ? fromBase64(trimmed.slice(CODE_PREFIX.length)) : trimmed);
  } catch {
    return fail("No es un respaldo válido: revisa que hayas copiado el código completo.");
  }
  const save = raw?.app === "quimeraria" ? raw.save : raw;
  if (!save || typeof save !== "object" || typeof save.version !== "number" || typeof save.inventory !== "object") {
    return fail("Ese archivo no contiene una partida de Quimeraria.");
  }
  if (save.version > SAVE_VERSION) return fail("El respaldo viene de una versión más nueva del juego. Actualiza la página e inténtalo otra vez.");
  const state = loadGame(save);
  if (serializeGame(state) === serializeGame(createGame()) && Object.keys(save.inventory).length) {
    return fail("No se pudo leer la partida del respaldo.");
  }
  return { ok: true, state, summary: backupSummary(state) };
}
