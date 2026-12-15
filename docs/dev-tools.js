// Herramientas de desarrollo. Solo existen en diagnostics.html, que no se
// publica (ver scripts/build-static.mjs).
import { DEV_KEY, SAVE_KEY, devSettings } from "./save-store.js";
import { createGame, loadGame, serializeGame } from "./engine.js";

const panel = document.querySelector("#dev-tools");
const status = panel.querySelector("output");

function edit(change, message) {
  try {
    const game = loadGame(localStorage.getItem(SAVE_KEY));
    localStorage.setItem(SAVE_KEY, serializeGame(change(game)));
    status.textContent = message;
  } catch {
    status.textContent = "El navegador impide guardar la partida.";
  }
}

function paint() {
  const fast = Boolean(devSettings().fastExpeditions);
  panel.querySelector("[data-dev=fast]").textContent = fast ? "Expediciones rápidas: activadas" : "Expediciones rápidas: desactivadas";
  panel.querySelector("[data-dev=fast]").setAttribute("aria-pressed", String(fast));
}

panel.addEventListener("click", event => {
  const action = event.target.closest("[data-dev]")?.dataset.dev;
  if (action === "fast") {
    localStorage.setItem(DEV_KEY, JSON.stringify({ ...devSettings(), fastExpeditions: !devSettings().fastExpeditions }));
    paint();
    status.textContent = "Las nuevas expediciones duran 1/120 de lo normal.";
  }
  if (action === "coins") edit(game => ({ ...game, coins: game.coins + 500 }), "+500 óbolos.");
  if (action === "finish") edit(game => ({ ...game, expeditions: { ...game.expeditions,
    active: game.expeditions.active.map(entry => ({ ...entry, endsAt: Date.now() })) } }), "Las expediciones en curso ya pueden recogerse.");
  if (action === "heal") edit(game => ({ ...game, health: {} }), "Todas las cartas están sanas.");
  if (action === "reset") {
    if (!confirm("¿Borrar la partida de este navegador y empezar de cero?")) return;
    edit(() => createGame(), "Partida nueva creada. El tutorial aparecerá al abrir el juego.");
  }
});
paint();
