import { COMBAT_STATS } from "./creature-profiles.js";
import { effectiveStats, healCost, healthSummary, minutesToRecover } from "./health.js";

export const escapeHealth = value => String(value ?? "").replace(/[&<>"']/g,char=>
  ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" })[char]);

export function conditionLabel(record,status = healthSummary(record)) {
  return `${status.fatigue} · ${record.fatigue}/100 · ${status.wound}`;
}

export function availabilityLabel(status,record) {
  if (!status.available) return status.blocked;
  if (record.fatigue>=75) return "Exhausta · disponible con penalizaciones";
  if (record.wound || record.fatigue>=25) return "Disponible con penalizaciones";
  return "Disponible";
}

export function healthDetails(record,status,stats,{ heal = "" } = {}) {
  const effective = effectiveStats(stats,record);
  const minutes = minutesToRecover(record);
  const cost = healCost(record);
  return `<div class="creature-health-detail">
    <p><strong>${conditionLabel(record,status)}</strong>${status.damage ? ` · ${status.damage}` : ""}</p>
    <p>${availabilityLabel(status,record)}${minutes ? ` · Se recupera sola en unos ${minutes} min` : ""}</p>
    ${status.needsCare ? `<div class="creature-health-stats">${Object.entries(COMBAT_STATS).map(([id,label])=>`<div><small>${label}</small>
      <strong>${stats[id]} → ${effective.stats[id]}</strong><span>${effective.penalties[id] ? "−"+Math.round(effective.penalties[id]*100)+" %" : "0 %"}</span></div>`).join("")}</div>` : ""}
    ${heal && cost ? `<button class="button" data-action="heal-copy" data-id="${escapeHealth(heal)}">Curar ahora · ${cost} óbolos</button>` : ""}
  </div>`;
}
