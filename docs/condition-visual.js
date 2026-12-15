// Estado visible de un ejemplar: la fatiga oscurece la ilustración y cada
// nivel de herida añade grietas. Fuera de combate (herida grave) la carta se
// muestra partida en fragmentos separados.

const SHARDS = [
  "polygon(0 0, 58% 0, 46% 38%, 0 52%)",
  "polygon(58% 0, 100% 0, 100% 44%, 62% 50%, 46% 38%)",
  "polygon(0 52%, 46% 38%, 62% 50%, 40% 100%, 0 100%)",
  "polygon(62% 50%, 100% 44%, 100% 100%, 40% 100%)"
];

export function conditionClasses(record, busy = "") {
  if (!record) return "";
  const classes = [];
  if (busy) classes.push("card--busy");
  if (record.wound >= 3) classes.push("card--shattered");
  else if (record.wound > 0) classes.push(`card--cracked-${record.wound}`);
  if (record.fatigue >= 25) classes.push("card--tired");
  return classes.join(" ");
}

export function conditionStyle(record) {
  return record?.fatigue ? ` style="--fatigue:${Math.min(1, record.fatigue / 100).toFixed(2)}"` : "";
}

export function conditionArt(artHtml, record) {
  if (!record?.wound) return artHtml;
  if (record.wound >= 3) {
    // Las copias recortadas no siempre entran en la zona de carga diferida.
    artHtml = artHtml.replace('loading="lazy"', 'loading="eager"');
    return `<span class="card-shards">${SHARDS.map((shape, index) =>
      `<span class="card-shard card-shard--${index + 1}" style="clip-path:${shape}">${artHtml}</span>`).join("")}</span>`;
  }
  return `${artHtml}<span class="card-cracks card-cracks--${record.wound}" aria-hidden="true"></span>`;
}

export function conditionNote(record, busy = "") {
  if (busy) return busy;
  if (!record) return "";
  if (record.wound >= 3) return "Fuera de combate";
  if (record.wound === 2) return "Herida moderada";
  if (record.wound === 1) return "Herida leve";
  if (record.fatigue >= 75) return "Exhausta";
  if (record.fatigue >= 50) return "Fatigada";
  if (record.fatigue >= 25) return "Cansada";
  return "";
}
