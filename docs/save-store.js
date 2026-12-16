import { loadGame, serializeGame } from "./engine.js";
import { trackProgress } from "./progression.js";

export const SAVE_KEY = "quimeraria:partida:v1";
export const PRESENTATION_KEY = "quimeraria:entrenamiento:preferencias:v1";

export function readGame() {
  try { return loadGame(localStorage.getItem(SAVE_KEY)); }
  catch { return loadGame(null); }
}

export function presentationPreferences() {
  try { return JSON.parse(localStorage.getItem(PRESENTATION_KEY)) ?? {}; }
  catch { return {}; }
}

export async function commitGame(operation) {
  const commit = () => {
    try {
      const before = loadGame(localStorage.getItem(SAVE_KEY));
      const result = operation(before);
      if (!result.ok) return result;
      // Cada cambio guardado alimenta misiones y logros.
      const tracked = { ...result, state: trackProgress(before,result.state) };
      localStorage.setItem(SAVE_KEY,serializeGame(tracked.state));
      return tracked;
    } catch {
      return { ok:false,error:"El navegador impide guardar la partida." };
    }
  };
  return navigator.locks?.request ? navigator.locks.request(SAVE_KEY,commit) : commit();
}

// Opciones de desarrollo. Solo se activan desde diagnostics.html, que no se
// publica, y aceleran las expediciones para probar fusiones con rapidez.
export const DEV_KEY = "quimeraria:desarrollo:v1";
export function devSettings() {
  try { return JSON.parse(localStorage.getItem(DEV_KEY)) ?? {}; }
  catch { return {}; }
}
