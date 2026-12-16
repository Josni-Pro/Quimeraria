// Sección Objetivos: misiones del día, logros y pistas.
import { packDefinition } from "./pack-config.js";
import { ACHIEVEMENT_CATEGORIES, HINT_PRICE } from "./progression-config.js";
import { achievementBoard, hintTokens, missionBoard } from "./progression.js";

const escape = value => String(value ?? "").replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);

export function rewardChips(reward) {
  return `<span class="reward-chips">${reward.coins ? `<span class="reward-chip coins">◈ ${reward.coins}</span>` : ""}${reward.hints ? `<span class="reward-chip hints">✧ ${reward.hints} ${reward.hints === 1 ? "pista" : "pistas"}</span>` : ""}${reward.pack ? `<span class="reward-chip pack">▣ ${escape(packDefinition(reward.pack)?.name ?? "Sobre")}</span>` : ""}</span>`;
}

function bar(value, target) {
  const percent = Math.round(Math.min(1, value / target) * 100);
  return `<span class="goal-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${target}" aria-valuenow="${value}"><i style="width:${percent}%"></i></span>`;
}

function duration(ms) {
  const minutes = Math.max(1, Math.round(ms / 60000));
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours} h ${minutes % 60} min` : `${minutes} min`;
}

function action(item, kind) {
  if (item.claimed) return '<span class="goal-done">✓ Reclamada</span>';
  if (item.claimable) return `<button class="button button--warning" type="button" data-action="${kind}" data-id="${escape(item.id)}">Reclamar</button>`;
  return `<span class="goal-count">${item.value} / ${item.target}</span>`;
}

function missionCard(mission) {
  return `<li class="goal-card mission ${mission.kind}${mission.claimable ? " ready" : ""}${mission.claimed ? " claimed" : ""}">
    <span class="goal-kind">${mission.kind === "hard" ? "Difícil" : "Sencilla"}</span>
    <div class="goal-copy"><strong>${escape(mission.title)}</strong><p>${escape(mission.text)}</p>${bar(mission.value, mission.target)}</div>
    <div class="goal-side">${rewardChips(mission.reward)}${action(mission, "claim-mission")}</div></li>`;
}

function achievementCard(item) {
  return `<li class="goal-card achievement${item.claimable ? " ready" : ""}${item.claimed ? " claimed" : ""}">
    <span class="goal-medal" aria-hidden="true">${item.claimed ? "✦" : item.done ? "✧" : "◇"}</span>
    <div class="goal-copy"><strong>${escape(item.title)}</strong><p>${escape(item.text)}</p>${item.claimed ? "" : bar(item.value, item.target)}</div>
    <div class="goal-side">${rewardChips(item.reward)}${action(item, "claim-achievement")}</div></li>`;
}

export function renderObjectives(state, { now = Date.now(), tab = "misiones" } = {}) {
  const board = missionBoard(state, now);
  const achievements = achievementBoard(state);
  const ready = board.missions.filter(item => item.claimable).length + Number(board.bonus.claimable) + achievements.filter(item => item.claimable).length;
  const claimed = achievements.filter(item => item.claimed).length;
  const days = state.progress?.lifetime ?? {};
  const doneToday = board.missions.filter(item => item.claimed).length;
  const header = `<section class="goal-summary" aria-label="Resumen de objetivos">
      <div><small>Pistas</small><strong>✧ ${hintTokens(state)}</strong><button class="button" type="button" data-action="buy-hint" ${state.coins < HINT_PRICE ? "disabled" : ""}>Comprar · ${HINT_PRICE} óbolos</button></div>
      <div><small>Días seguidos</small><strong>${days.dayStreak ?? 0}</strong><span>Récord ${days.bestDayStreak ?? 0} · ${days.daysPlayed ?? 0} ${days.daysPlayed === 1 ? "día jugado" : "días jugados"}</span></div>
      <div><small>Logros</small><strong>${claimed} / ${achievements.length}</strong>${ready ? `<button class="button button--warning" type="button" data-action="claim-all">Reclamar todo (${ready})</button>` : "<span>Nada pendiente</span>"}</div>
    </section>
    <p class="goal-help">Las pistas revelan qué carta falta en una combinación sin descubrir. Úsalas en el <strong>árbol de evoluciones</strong> de cada carta, dentro de su ficha en la Colección.</p>`;
  const tabs = `<nav class="goal-tabs" aria-label="Objetivos">
      <a href="#objetivos" data-action="goal-tab" data-id="misiones" ${tab === "misiones" ? 'aria-current="page"' : ""}>Misiones de hoy <b>${doneToday}/${board.missions.length}</b></a>
      <a href="#objetivos" data-action="goal-tab" data-id="logros" ${tab === "logros" ? 'aria-current="page"' : ""}>Logros <b>${claimed}/${achievements.length}</b></a></nav>`;
  if (tab === "logros") {
    const groups = Object.entries(ACHIEVEMENT_CATEGORIES).map(([id, name]) => {
      const items = achievements.filter(item => item.category === id)
        .sort((a, b) => Number(b.claimable) - Number(a.claimable) || Number(a.claimed) - Number(b.claimed) || b.value / b.target - a.value / a.target);
      return `<section class="goal-group"><h2>${name} <small>${items.filter(item => item.claimed).length}/${items.length}</small></h2>
        <ul class="goal-list">${items.map(achievementCard).join("")}</ul></section>`;
    }).join("");
    return header + tabs + groups;
  }
  const bonus = board.bonus;
  return header + tabs + `<section class="goal-group"><h2>Misiones de hoy <small>Se renuevan en ${duration(board.resetsIn)}</small></h2>
      <ul class="goal-list">${board.missions.map(missionCard).join("")}</ul>
      <div class="goal-card bonus${bonus.claimable ? " ready" : ""}${bonus.claimed ? " claimed" : ""}">
        <span class="goal-medal" aria-hidden="true">★</span>
        <div class="goal-copy"><strong>Día completo</strong><p>Reclama las cinco misiones para recibir este premio extra.</p>${bar(doneToday, board.missions.length)}</div>
        <div class="goal-side">${rewardChips(bonus)}${bonus.claimed ? '<span class="goal-done">✓ Reclamado</span>' : bonus.claimable ? '<button class="button button--warning" type="button" data-action="claim-bonus">Reclamar</button>' : `<span class="goal-count">${doneToday} / ${board.missions.length}</span>`}</div>
      </div></section>`;
}
