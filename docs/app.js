import { mountGameNavigation } from "./game-nav.js";
import { PRESENTATION_KEY as soundKey, SAVE_KEY } from "./save-store.js";
import { activeCopies, chooseMaterials, creatureCopies, occupationLabel } from "./creature-instances.js";
import { healCopies, healCost, healthFor, healthSummary, minutesToRecover } from "./health.js";
import { conditionLabel, healthDetails } from "./health-ui.js";
import { CARD_ORDERS, readCardOrder, recentCards, sortCardEntries, writeCardOrder } from "./card-order.js";
import { ABILITIES, CARDS, CATEGORIES, ECONOMY, RARITIES, TRAITS } from "./catalog.js";
import {
  acknowledgeReveal, advanceTutorial, createEssence, createGame, describeDiscoveredFusion, fuseCards, getCard, getFusionCopies, loadGame,
  MAX_GENERATION, previewFusion, serializeGame, setAnimationMode, skipTutorial, startTutorial, tutorialStep, TUTORIAL_GIFT, useEssence
} from "./engine.js";
import { bestCopy, claimExpedition, EXPEDITION_ROUTES, EXPEDITION_RULES, expeditionOutcome, expeditionRoute, expeditionState, focusLabel,
  forecast, formatDuration, previewExpedition, recallExpedition, startExpedition, traitLabel } from "./expeditions.js";
import { conditionArt, conditionClasses, conditionNote, conditionStyle } from "./condition-visual.js";
import { getPortrait, portraitFinish, portraitLevelFor, portraitStatus } from "./illustrations.js";
import { describeFusionPortrait } from "./fusion-art.js";
import { PORTRAIT_PROFILES } from "./portrait-profiles.js";
import { renderAlchemy, renderAberrationDetails, renderEssences } from "./alchemy-ui.js";
import { energyAccent, playRitual } from "./ritual.js";
import { ALCHEMY } from "./game-config.js";
import { FAILURE_FAMILIES } from "./aberration-concepts.js";
import { CONCEPT_LABELS, getCreatureConcept } from "./creature-concepts.js";
import { CAPABILITY_FAMILIES, COMBAT_ROLES, COMBAT_STATS, getCreatureProfiles, MOBILITY_LABELS, STAT_HELP, STAT_ICONS, STAT_SHORT, UTILITY_FAMILIES } from "./creature-profiles.js";
import { ABILITY_STAT, abilityBonusPercent } from "./expeditions.js";
import { DEV_KEY, devSettings } from "./save-store.js";
import { VARIANT_FAMILIES, VARIANT_QUALITY_LABELS } from "./fusion-variants.js";

import { oddsDetails, openingDetails, purchaseDetails, renderCheckoutTotal, renderPackOpening, renderPackShop } from "./pack-shop.js";
import { playPackRupture } from "./pack-visuals.js";
import { acknowledgePackOpening, getBaseCopies, purchasePackBatch, quotePackOpening, quotePackPurchase, revealPackCards, startPackOpening } from "./pack-transactions.js";
import { packDefinition } from "./pack-config.js";
import { createBattleAudio } from "./training-audio.js";
import { isFavorite, toggleFavorite } from "./saved-lists.js";
import { backupCode, backupFileName, backupSummary, exportBackup, parseBackup } from "./backup.js";
import { buyHint, claimAchievement, claimAll, claimDailyBonus, claimMission, localDay, pendingRewards, trackProgress, useHint } from "./progression.js";
import { renderObjectives } from "./objectives-view.js";
import { branchDepthWithin, evolutionBranches, evolutionTree } from "./evolution-tree.js";
import { createPickCycle } from "./pick-cycle.js";
import { branchLayout, mountTreeCanvas, treeCanvasMarkup, treeLayout } from "./tree-canvas.js";
import { cardDescription, loreFor } from "./lore.js";
import { HINT_PRICE } from "./progression-config.js";
import { hintTokens } from "./progression.js";

const number = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 });
const collator = new Intl.Collator("es-MX");
const app = document.querySelector("#app");
const modal = document.querySelector("#modal");
const modalContent = document.querySelector("#modal-content");
const toast = document.querySelector("#toast");
const sigils = { human: "✺", animal: "❖", extinct: "◈", mythic: "✵", deity: "✷", fusion: "✧", aberration: "◬" };
const preferredOrder = ["alquimista", "lobo", "mamut", "buho", "obrero", "zorro"];
const pages = {
  forja: { title: "Forja de fusión", description: "Combina dos cartas y descubre la quimera que nace de sus rasgos." },
  alquimia: { title: "Alquimia", description: "Convierte las aberraciones de las fusiones fallidas en esencias que recuperan sus linajes." },
  coleccion: { title: "Colección", description: "Consulta tus cartas, sus rasgos y las quimeras que has descubierto." },
  sobres: { title: "Tienda de sobres", description: "Compra sobres con óbolos y encuentra materiales para nuevas fusiones." },
  expediciones: { title: "Expediciones", description: "Envía a tus criaturas de viaje. Vuelven pasado un tiempo con óbolos, cartas o sobres." },
  objetivos: { title: "Objetivos", description: "Misiones que cambian cada día y logros permanentes. Todos dan recompensa." }
};

let persisted;
try { persisted = localStorage.getItem(SAVE_KEY); } catch { /* The current session still works. */ }
let state = persisted ? loadGame(persisted) : createGame();
let selected = tutorialStep(state) === "forge" ? preferredOrder.slice(0, 2) : [];
let chosenCopies = [];
let latestFusion = null;
let lastExpedition = null;
let alchemySelection = [];
let revealRunning = false;
let revealVisible = false;
let missionId = EXPEDITION_ROUTES[1].id;
let goalTab = "misiones";
let team = [];
let view = currentView();
const nav = mountGameNavigation({ section:view,coins:state.coins,onSettings:showSettings,onWallet:showRules });
let category = "all";
let collectionMode = "owned";
let collectionGroup = "none";
let query = "";
const filterKey = "quimeraria:filtros-cartas:v1";
function storedFilters() {
  try { return JSON.parse(sessionStorage.getItem(filterKey)) ?? {}; }
  catch { return {}; }
}
const filtersByView = storedFilters();
({category,query} = filtersByView[view] ?? { category,query });
function saveSectionFilters() {
  filtersByView[view] = { category,query };
  try { sessionStorage.setItem(filterKey,JSON.stringify(filtersByView)); } catch { /* Sesión sin persistencia. */ }
}
let order = readCardOrder();
let toastTimer;
let storageUnavailable = false;
const shop = { id: "explorador", quantity: 1, custom: false, batch: null, sheet: 0, filter: "",
  flip: null, away: false, fast: false, skipped: false, animatedId: null };
let packMotion;
let pendingStockIds;
function soundPreferences() {
  try {
    return JSON.parse(localStorage.getItem(soundKey)) ?? {};
  } catch { return {}; }
}
const shopSound = createBattleAudio(() => {
  const settings = soundPreferences();
  return settings.muted === false && Number.isFinite(settings.volume) ? Math.max(0, Math.min(100, settings.volume)) : 0;
});

function setPackSound(changes) {
  try { localStorage.setItem(soundKey,JSON.stringify({ ...soundPreferences(), ...changes })); }
  catch { showToast("El navegador impide guardar el sonido."); }
}
const portraitObserver = typeof IntersectionObserver === "function" ? new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    portraitObserver.unobserve(target);
    requestAnimationFrame(() => paintDeferredPortrait(target));
  }
}, { rootMargin: "140px" }) : null;

function escape(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function currentView() {
  const id = location.hash.slice(1);
  return Object.hasOwn(pages, id) ? id : "forja";
}

function intro(id) {
  const page = pages[id];
  const lab = id === "forja" || id === "alquimia";
  const aberrations = Object.entries(state.inventory).reduce((sum, [cardId, count]) => sum + (getCard(cardId, state)?.category === "aberration" ? count : 0), 0);
  const essences = Object.keys(state.essences ?? {}).length;
  const switcher = lab ? `<nav class="lab-switch" aria-label="Laboratorio">
      <a href="#forja" ${id === "forja" ? 'aria-current="page"' : ""}><span aria-hidden="true">✦</span> Forja</a>
      <a href="#alquimia" ${id === "alquimia" ? 'aria-current="page"' : ""}><span aria-hidden="true">⚗︎</span> Alquimia${aberrations + essences ? ` <b class="lab-badge">${aberrations + essences}</b>` : ""} <span aria-hidden="true">→</span></a>
    </nav>` : "";
  return `${tutorialBanner(id)}<div class="page-intro"><div class="eyebrow"><i aria-hidden="true">✧</i> ${lab ? "El laboratorio" : "Quimeraria"}</div>
    <h1>${page.title}</h1><p>${page.description}</p>${switcher}</div>`;
}

function tutorialBanner(id) {
  const step = tutorialStep(state);
  if (id === "sobres" && state.pendingPack && !shop.away && !openingComplete(state.pendingPack)) return "";
  const skip = '<button type="button" class="button button--quiet" data-action="tutorial-skip">Saltar tutorial</button>';
  const box = (index, title, body, action = "") => `<aside class="tutorial-banner" aria-label="Tutorial"><span class="tutorial-step">Paso ${index} de 3</span>
    <div><strong>${title}</strong><p>${body}</p></div><div class="tutorial-actions">${action}${skip}</div></aside>`;
  if (step === "forge") return id === "forja"
    ? box(1, "Tu primera fusión", "Te regalamos un Alquimista y un Lobo extra, y ya están en la mesa. Pulsa <b>Fusionar cartas</b>: en el tutorial la fusión siempre sale bien.")
    : box(1, "Tu primera fusión", "Vuelve a la Forja para combinar el Alquimista y el Lobo.", '<a class="button button--primary" href="#forja">Ir a la Forja</a>');
  if (step === "shop") return id === "sobres"
    ? box(2, "Tu primer sobre", "Con los óbolos que te quedan alcanza para el <b>Sobre del Explorador</b>. Elígelo y confirma la compra.")
    : box(2, "Tu primer sobre", "Los sobres traen cartas base para nuevas fusiones. Tienes óbolos para el más barato.", '<a class="button button--primary" href="#sobres">Ir a Sobres</a>');
  if (step === "expedition") return id === "expediciones"
    ? box(3, "Tu primera expedición", "Elige una ruta y dos criaturas. Volverán pasado un tiempo con óbolos y, a veces, cartas o sobres.")
    : box(3, "Tu primera expedición", "Las expediciones te dan óbolos mientras haces otras cosas.", '<a class="button button--primary" href="#expediciones">Ir a Expediciones</a>');
  return "";
}

function showWelcome() {
  showModal("Bienvenido a Quimeraria", `<p>Quimeraria es un juego de fusión de cartas: combinas personas, animales, especies extintas, criaturas míticas y dioses para descubrir quimeras nuevas.</p>
    <p>El tutorial dura tres pasos: tu primera fusión, tu primer sobre y tu primera expedición. Te regala un <b>Alquimista</b> y un <b>Lobo</b> extra para que fusionar no reduzca tu colección.</p>
    <p>Si lo saltas conservas los ${state.coins} óbolos iniciales, suficientes para tu primer sobre.</p>
    <div class="modal-actions"><button class="button" data-action="tutorial-skip">Saltar</button>
    <button class="button button--primary" data-action="tutorial-start">Empezar tutorial</button></div>`);
}

function photo(portrait, extra = "", loading = "lazy") {
  return portrait.src ? `<img class="portrait-image ${extra}" src="${escape(portrait.src)}" alt="" loading="${loading}" decoding="async" draggable="false">` : "";
}

function resultPortrait(outcome) {
  return getPortrait(outcome.card, state, outcome.portraitLevel ?? portraitLevelFor(outcome.card, state));
}

function paintDeferredPortrait(target) {
  if (!target.isConnected) return;
  const id = target.dataset.deferredPortrait;
  if (state.pendingReveal?.cardId === id && !revealVisible) return;
  const card = getCard(id, state);
  if (!card) return;
  const portrait = getPortrait(card, state);
  const wound = Number(target.closest(".card")?.dataset.wound ?? 0);
  target.innerHTML = conditionArt(photo(portrait), wound ? { wound } : null);
  target.removeAttribute("data-deferred-portrait");
  target.closest(".card")?.classList.toggle("card--fallback", !portrait.src);
}

function observePortraits(root = app) {
  for (const target of root.querySelectorAll("[data-deferred-portrait]")) {
    if (portraitObserver) portraitObserver.observe(target);
    else paintDeferredPortrait(target);
  }
}

function visualTraits(card) {
  if (card.identity?.visual && (card.identity.brief || card.identity.shape !== "classic")) return card.identity.visual;
  if (card.category !== "fusion" && card.category !== "aberration") return PORTRAIT_PROFILES[card.id]?.visual ?? "";
  return describeFusionPortrait(card, state);
}

function badge(card, extra = "") {
  if (card.category === "aberration") return `<span class="rarity-badge aberration-badge ${extra}">Aberración</span>`;
  const rarity = RARITIES[card.rarity];
  return `<span class="rarity-badge ${extra}" style="--rarity:${rarity.color}">${rarity.name}</span>`;
}

function traits(card) {
  return (card.traits ?? []).map(id => `<span>${escape(TRAITS[id]?.name)}</span>`).join("");
}

function combatStats(card) {
  return isFunctional(card) ? getCreatureProfiles(card)?.combat.stats ?? null : null;
}

function powerOf(card) {
  const stats = combatStats(card);
  return stats ? Object.values(stats).reduce((sum, value) => sum + value, 0) : 0;
}

function statList(card, { compare = null } = {}) {
  const stats = combatStats(card);
  if (!stats) return "";
  const parentStats = compare?.map(parent => combatStats(parent)).filter(Boolean) ?? [];
  const best = id => parentStats.length ? Math.max(...parentStats.map(values => values[id])) : null;
  return `<div class="result-stats result-stats--six">${Object.entries(COMBAT_STATS).map(([id, name]) => {
    const reference = best(id);
    const delta = reference === null ? "" : stats[id] - reference;
    return `<div class="stat" title="${escape(STAT_HELP[id])}"><span class="stat-icon" aria-hidden="true">${STAT_ICONS[id]}</span><span class="stat-name">${name}</span><strong>${stats[id]}</strong>${delta !== "" && delta > 0 ? `<small class="stat-gain">+${delta}</small>` : ""}</div>`;
  }).join("")}<div class="stat stat--power"><span class="stat-icon" aria-hidden="true">◆</span><span class="stat-name">Poder total</span><strong>${powerOf(card)}</strong>${parentStats.length ? `<small class="stat-gain">+${powerOf(card) - Math.max(...compare.map(powerOf))}</small>` : ""}</div></div>`;
}

// Resumen de lo que una quimera mejora respecto al mejor de sus progenitores.
function gainsSummary(card) {
  const stats = combatStats(card);
  const parents = (card.parents ?? []).map(id => getCard(id, state)).filter(isFunctional);
  if (!stats || card.category !== "fusion" || !parents.length) return "";
  const best = Math.max(...parents.map(powerOf));
  const gains = Object.entries(stats).map(([id, value]) => [id, value - Math.max(...parents.map(parent => combatStats(parent)[id]))])
    .filter(([, delta]) => delta > 0).sort((a, b) => b[1] - a[1]);
  return `<div class="reveal-gains"><span class="reveal-gains-power"><i aria-hidden="true">◆</i> Poder ${powerOf(card)} <b>+${powerOf(card) - best}</b></span>
    ${gains.map(([id, delta]) => `<span>${COMBAT_STATS[id]} <b>+${delta}</b></span>`).join("")}
    <small>Comparado con el mejor de sus progenitores</small></div>`;
}

function ability(card, showDescription = false) {
  const skill = ABILITIES[card.ability];
  if (!skill) return "";
  return `<div class="ability"><span aria-hidden="true">❋</span><strong>${escape(skill.name)}</strong><span>+${abilityBonusPercent(skill)} % en expediciones de ${COMBAT_STATS[ABILITY_STAT[skill.stat]]}${showDescription ? ". " + escape(skill.description) : ""}</span></div>`;
}

function cardFace(card, options = {}) {
  const { action, count, slot, compact, eager = false, picked = 0, condition = null } = options;
  const portrait = getPortrait(card, state, undefined, { defer: !slot && !eager });
  const finish = portraitFinish(portrait.level);
  const tag = action ? "button" : "div";
  const label = RARITIES[card.rarity]?.name ?? CATEGORIES[card.category].singular;
  const modifiers = [!portrait.src && !portrait.deferred && "card--fallback", (picked || slot) && "card--selected",
    portrait.kind === "generated" && "card--generated", card.category === "aberration" && "card--aberration",
    conditionClasses(condition?.record, condition?.busy)].filter(Boolean).join(" ");
  const note = conditionNote(condition?.record, condition?.busy);
  const favorite = isFavorite(state, card.id);
  const attributes = action ? `type="button" data-action="${action}" data-id="${escape(card.id)}"
    aria-label="${escape(card.name)}, ${label}${count ? `, ${count} copias` : ""}${favorite ? ", favorita" : ""}"${action === "choose" || action === "team" ? ` aria-pressed="${picked > 0}"` : ""}` : "";
  return `<${tag} ${attributes} class="card ${modifiers}" data-portrait-level="${portrait.level}"${conditionStyle(condition?.record)}${condition?.record?.wound ? ` data-wound="${condition.record.wound}"` : ""}>
    <span class="card-art" data-sigil="${sigils[card.category]}" aria-hidden="true"${portrait.deferred ? ` data-deferred-portrait="${escape(card.id)}"` : ""}>${conditionArt(photo(portrait, "", slot || eager ? "eager" : "lazy"), condition?.record)}</span>
    ${note ? `<span class="card-condition">${escape(note)}</span>` : ""}
    ${badge(card, "card-badge")}
    ${favorite ? '<span class="card-fav" title="Favorita" aria-hidden="true">★</span>' : ""}
    ${combatStats(card) ? `<span class="card-power" title="Poder total"><i aria-hidden="true">◆</i>${powerOf(card)}</span>` : ""}
    ${count || picked ? `<span class="card-count ${picked ? "card-pick" : ""}">${picked ? "✓" + (picked > 1 ? picked : "") : "×" + count}</span>` : ""}
    <span class="card-name">${escape(card.name)}</span>
    <span class="card-kind">${CATEGORIES[card.category].singular}${card.generation ? " · G" + card.generation : ""}${finish ? " · " + finish : ""}${card.category === "aberration" ? " · " + (FAILURE_FAMILIES[card.family] ?? FAILURE_FAMILIES.historical) : ""}</span>
    ${slot ? `<span class="card-tags">${traits(card)}</span>` : ""}
    ${compact && combatStats(card) ? `<span class="micro-stats" aria-label="Poder total ${powerOf(card)}">${Object.entries(combatStats(card)).map(([id, value]) => `<span title="${COMBAT_STATS[id]}"><i aria-hidden="true">${STAT_SHORT[id]}</i>${value}</span>`).join("")}</span>` : ""}
  </${tag}>`;
}

// Muestra el ejemplar que se usaría: el más sano de los disponibles. Si todos
// están ocupados o fuera de combate, enseña ese estado.
function cardCondition(cardId, exclude = new Set()) {
  const copies = creatureCopies(state, cardId).filter(copy => !exclude.has(copy.id));
  if (!copies.length) return null;
  const free = bestCopy(state, cardId, exclude);
  if (free) return { record: free.record, busy: "" };
  const busy = copies.map(copy => occupationLabel(state, copy.id)).find(Boolean);
  const records = copies.map(copy => healthFor(state, copy.id)).sort((a, b) => a.wound - b.wound || a.fatigue - b.fatigue);
  return { record: records[0], busy: busy && records[0].wound < 3 ? busy : "" };
}

function ingredients(materials) {
  const occupied = activeCopies(state);
  return [0, 1].map(i => {
    const card = getCard(selected[i], state);
    const copies = card ? creatureCopies(state,card.id) : [];
    const picked = chosenCopies[i] ?? materials?.[i]?.copyId;
    const other = chosenCopies[1-i] ?? materials?.[1-i]?.copyId;
    const options = copies.map(({id},index)=>{
      const record = healthFor(state,id);
      const unavailable = occupied.has(id) || id===other;
      return `<option value="${escape(id)}" ${id===picked ? "selected" : ""} ${unavailable ? "disabled" : ""}>Ejemplar ${index+1} · ${occupationLabel(state,id) || conditionLabel(record)}</option>`;
    }).join("");
    return `<div class="ingredient-col"><span class="ingredient-label">Material ${i === 0 ? "I" : "II"}</span>
      <div class="ingredient-slot">${card ? cardFace(card, { slot: true, condition: (picked || materials?.[i]?.copyId) ? { record: healthFor(state, picked || materials[i].copyId), busy: "" } : null }) +
        `<button type="button" class="remove-slot" data-action="remove" data-id="${i}" aria-label="Quitar ${escape(card.name)}">×</button>`
        : `<button type="button" class="ingredient-empty" data-action="inventory"><strong aria-hidden="true">+</strong> Elegir carta</button>`}</div>
      ${copies.length ? `<label class="forge-copy">Ejemplar del material ${i+1}<select aria-label="Ejemplar del material ${i+1}" data-material-copy="${i}">
        ${copies.some(copy=>copy.id===picked) ? "" : '<option value="">Elegir ejemplar</option>'}${options}</select></label>` : ""}</div>`;
  }).join('<div class="ritual" aria-hidden="true">✧</div>');
}

function forgePreview() {
  return selected.length === 2 ? previewFusion(state, ...selected, chosenCopies) : null;
}

function renderResult() {
  if (!latestFusion) {
    return `<div class="result result-mystery" aria-label="Resultado oculto">
      <div class="mystery-ring" aria-hidden="true"></div>
      <div class="mystery-card" aria-hidden="true"><span>?</span></div>
      <span class="mystery-label">Resultado sellado</span>
    </div>`;
  }
  const { card } = latestFusion;
  const portrait = resultPortrait(latestFusion);
  const finish = portraitFinish(portrait.level);
  const aberration = card.category === "aberration";
  return `<div class="result result--${portrait.kind} ${aberration ? "result--aberration" : ""}" data-portrait-level="${portrait.level}">
    <div class="result-art" aria-hidden="true">${photo(portrait, "", "eager")}</div>
    <div class="result-top"><span class="result-label">✧ &nbsp; ${aberration ? "Fusión inestable" : "Fusión completada"}</span>${badge(card)}</div>
    ${finish ? `<div class="finish-label">Ilustración ${finish.toLowerCase()}</div>` : ""}
    <h2>${escape(card.name)}</h2><p class="result-description">${escape(card.description)}</p>
    ${statList(card, { compare: aberration ? null : card.parents.map(id => getCard(id, state)).filter(Boolean) })}${ability(card)}
    ${aberration ? "" : '<p class="stat-legend">En verde, lo que supera al mejor de sus progenitores.</p>'}
    <div class="result-links">
      <button type="button" class="explain" data-action="explain">Ver origen y rasgos</button>
      ${portrait.src ? '<button type="button" class="explain" data-action="portrait-result">Ver ilustración</button>' : ""}
      ${aberration ? '<a class="explain" href="#alquimia">Ir a Alquimia</a>' : ""}
    </div>
  </div>`;
}

function isFunctional(card) {
  return Boolean(card?.stats && card.category !== "aberration");
}

function inventory() {
  return Object.entries(state.inventory).map(([id, count]) => ({ card: getCard(id, state), count })).filter(item => item.card);
}

function collectionItems() {
  const owned = inventory();
  if (view === "forja") return owned.filter(({card}) => isFunctional(card));
  if (collectionMode === "owned") return owned;
  if (collectionMode === "discovered") {
    return state.discovered.map(id => ({ card: getCard(id, state), count: state.inventory[id] ?? 0 })).filter(item => item.card);
  }
  const ids = new Set([...CARDS.map(card => card.id), ...state.discovered]);
  return [...ids].map(id => ({ card: getCard(id, state), count: state.inventory[id] ?? 0 })).filter(item => item.card);
}

function normalize(value) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("es");
}

function cardNames(ids) {
  return ids.map(id => getCard(id, state)?.name ?? id);
}

function speciesName(card, concept = getCreatureConcept(card)) {
  if (concept.speciesId === "humano") return "Humano";
  return concept.speciesName ?? getCard(concept.speciesId, state)?.name ?? card.name;
}

function roleNames(combat) {
  return [combat.role, combat.secondaryRole].map(id => COMBAT_ROLES[id]?.name).filter(Boolean);
}

function interpretationName(card) {
  return VARIANT_FAMILIES[card.family] ?? "Histórica";
}

function collectionGroups(items) {
  const groups = new Map();
  for (const item of items) {
    const { card } = item;
    let label = CATEGORIES[card.category].name;
    let key = card.category;
    if (isFunctional(card) && collectionGroup === "species") {
      const concept = getCreatureConcept(card);
      key = concept.speciesId;
      label = speciesName(card, concept);
    }
    if (card.category === "fusion" && collectionGroup === "combination") {
      key = card.combinationId ?? card.parents.join("+");
      label = cardNames(card.parents).join(" + ");
    }
    if (card.category === "fusion" && collectionGroup === "family") {
      key = card.family ?? "legacy";
      label = interpretationName(card);
    }
    if (card.category === "aberration" && collectionGroup === "family") {
      key = "aberration-" + card.family;
      label = FAILURE_FAMILIES[card.family] ?? FAILURE_FAMILIES.historical;
    }
    if (!groups.has(key)) groups.set(key, { label, items: [] });
    groups.get(key).items.push(item);
  }
  return [...groups.values()].sort((a, b) => collator.compare(a.label, b.label));
}

function sortControls(context = "card") {
  return `<div class="sort-controls"><label>Orden
    <select id="${context}-order">${Object.entries(CARD_ORDERS).map(([id,name]) =>
      `<option value="${id}" ${order.by === id ? "selected" : ""}>${name}</option>`).join("")}</select></label>
    <label>Dirección <select id="${context}-direction"><option value="desc" ${order.direction === "desc" ? "selected" : ""}>Descendente</option>
      <option value="asc" ${order.direction === "asc" ? "selected" : ""}>Ascendente</option></select></label></div>`;
}
function ordered(items) {
  return sortCardEntries(items,order,recentCards(state));
}

function collectionGrid() {
  if (category === "essence") return renderEssences({ state, includeUsed: collectionMode !== "owned", query });
  const action = view === "forja" ? "choose" : "detail";
  const search = normalize(query);
  const items = ordered(collectionItems().filter(({ card }) => {
    if (category === "normal" && card.generation !== 0) return false;
    if (category === "favorites" && !isFavorite(state, card.id)) return false;
    if (!["all", "normal", "favorites"].includes(category) && card.category !== category) return false;
    if (!search) return true;
    const terms = [card.name, ...(card.traits ?? []).map(id => TRAITS[id]?.name)];
    if (view === "coleccion" && isFunctional(card)) {
      terms.push(speciesName(card), ...roleNames(getCreatureProfiles(card).combat));
    }
    if (view === "coleccion" && card.category === "fusion") terms.push(interpretationName(card));
    if (view === "coleccion" && card.category === "aberration") terms.push(FAILURE_FAMILIES[card.family], ...cardNames(card.parents));
    return normalize(terms.join(" ")).includes(search);
  }));
  if (!items.length) return category === "favorites" && !state.favorites?.length
    ? '<div class="empty">Aún no tienes favoritas. Abre la ficha de una carta en la Colección y pulsa «☆ Marcar como favorita».</div>'
    : '<div class="empty">No hay cartas con estos filtros.</div>';
  const tile = ({ card, count }) => {
    const picked = view === "forja" ? selected.filter(id => id === card.id).length : 0;
    const condition = isFunctional(card) && count ? cardCondition(card.id) : null;
    return `<div class="card-tile">${cardFace(card, { action, count, compact: true, picked, condition })}</div>`;
  };
  if (view !== "coleccion" || collectionGroup === "none") return items.map(tile).join("");
  return collectionGroups(items).map(group => `<section class="collection-group">
    <h3>${escape(group.label)}</h3>
    <div class="card-grid">${group.items.map(tile).join("")}</div>
  </section>`).join("");
}

function renderInventory() {
  const total = inventory().reduce((sum, item) => sum + item.count, 0);
  const modeSwitch = view === "coleccion" ? `<div class="filters tabs" aria-label="Vista de colección">
    ${[["owned","En tu inventario"],["discovered","Descubiertas"],["catalog","Catálogo"]].map(([id, name]) =>
      `<button class="tab" data-action="mode" data-id="${id}" aria-pressed="${collectionMode === id}">${name}</button>`).join("")}</div>` : "";
  return `<section id="inventory" class="section" aria-labelledby="inventory-title" tabindex="-1">
    <div class="section-head">
      <div><div class="section-title"><h2 id="inventory-title">${view === "forja" ? "Tu colección" : category === "essence" ? "Esencias quiméricas" : "Cartas"}</h2>
          ${category === "essence" ? "" : `<span class="count">${number.format(view === "coleccion" && collectionMode !== "owned" ? collectionItems().length : total)} cartas</span>`}</div>
        <p class="section-sub">${view === "forja" ? "Selecciona cartas para preparar una fusión." : category === "essence" ? "Consulta las esencias y los materiales que recuperó cada una." : "Selecciona una carta para ver su ficha."}</p></div>
      ${view === "forja" ? '<a class="link-quiet" href="#coleccion">Ver colección →</a>' : ""}
    </div>
    ${modeSwitch}
    <div class="filters"><div class="tabs" aria-label="Filtrar por origen">
      ${[["all","Todas"], ["favorites","★ Favoritas"], ...Object.entries(CATEGORIES).map(([id, item]) => [id, item.name]), ["normal","Cartas base"]].filter(([id]) => view !== "forja" || !["aberration","essence"].includes(id)).map(([id, name]) =>
        `<button class="tab" type="button" data-action="filter" data-id="${id}" aria-pressed="${category === id}">${name}</button>`).join("")}
    </div><input type="search" class="search" id="search" aria-label="${category === "essence" ? "Buscar esencia o progenitor" : view === "coleccion" ? "Buscar carta, rasgo, especie o rol" : "Buscar carta o rasgo"}" placeholder="${category === "essence" ? "Buscar esencia o progenitor…" : view === "coleccion" ? "Buscar en la colección…" : "Buscar carta o rasgo…"}" value="${escape(query)}">
    ${view === "coleccion" && category !== "essence" ? `<label class="group-control">Agrupar por
      <select id="collection-group">
        ${[["none", "Sin agrupar"], ["species", "Especie"], ["family", "Interpretación"], ["combination", "Combinación"]].map(([key, label]) =>
          `<option value="${key}"${collectionGroup === key ? " selected" : ""}>${label}</option>`).join("")}
      </select></label>` : ""}${category === "essence" ? "" : sortControls()}</div>
    <div class="card-grid ${category === "essence" ? "card-grid--essences" : ""}" id="card-grid">${collectionGrid()}</div>
  </section>`;
}

function renderForge() {
  const preview = forgePreview();
  const materials = chooseMaterials(state,selected,chosenCopies);
  const hurt = materials?.filter(({copyId})=>healthSummary(healthFor(state,copyId)).needsCare) ?? [];
  return `${intro("forja")}<section class="forge" aria-label="Mesa de fusión">
    <div class="forge-left">
      <div class="forge-title"><span aria-hidden="true">⚗</span> Mesa de fusión</div>
      <div class="ingredient-row">${ingredients(materials)}</div>
      <div class="forge-footer">
        ${lastFavorites(selected).length ? `<p class="forge-favorite-warning" role="status">★ ${escape(favoriteWarning(lastFavorites(selected)))}. Te pediremos confirmación antes de fusionar.</p>` : ""}
        ${hurt.length ? `<p class="forge-health-warning" role="status">${hurt.map(({cardId})=>escape(getCard(cardId,state).name)).join(" y ")} presenta desgaste o heridas. La Forja consumirá los ejemplares seleccionados con las probabilidades habituales.</p>` : ""}
        <button class="button button--primary button--forge" type="button" data-action="fuse" ${preview?.ok && preview.affordable ? "" : "disabled"}>
          <span aria-hidden="true">✦</span> Fusionar cartas ${preview?.ok ? `<span class="button-price"><span aria-hidden="true">◈</span> ${preview.cost} <span class="sr-only">óbolos</span></span>` : ""}
        </button>
        ${preview?.ok ? `<div class="fusion-odds">
          <span><i aria-hidden="true">✦</i> Éxito <strong>${number.format(preview.successRate * 100)} %</strong></span>
          <span><i aria-hidden="true">◬</i> Aberración <strong>${number.format(preview.aberrationRate * 100)} %</strong></span>
        </div>` : ""}
        ${preview && !preview.ok ? `<p>${escape(preview.error)}</p>` : preview?.ok && !preview.affordable ? '<p>Te faltan óbolos. Puedes ganarlos en expediciones.</p>' : ""}
      </div>
    </div>${renderResult()}</section>${renderInventory()}`;
}

const openingComplete = pending => Boolean(pending) &&
  pending.revealed.length === pending.packs.reduce((total, pack) => total + pack.cards.length, 0);

// Los resultados de una apertura se muestran en una ventana sobre la tienda.
function renderShop() {
  const pending = state.pendingPack;
  if (!pending || shop.away) return renderPackShop(state,shop);
  const opening = renderPackOpening(state,shop,id => getCard(id,state),card => getPortrait(card,state).src);
  if (!openingComplete(pending)) return opening;
  return renderPackShop({ ...state, pendingPack: null },shop) + `<div class="pack-results-layer" id="pack-results-layer">
    <div class="pack-results-window" role="dialog" aria-modal="true" aria-label="Cartas obtenidas">
      <button type="button" class="pack-results-close" data-action="pack-result-leave" data-id="sobres" aria-label="Cerrar resultados y volver a Sobres">×</button>
      ${opening}</div></div>`;
}

async function closePackResults() {
  const opening = state.pendingPack;
  if (!openingComplete(opening)) return;
  await transact(game => acknowledgePackOpening(game, opening.id), resetOpening, { durable: true, repaint: view === "sobres" });
}

function animatePendingPack() {
  const stage = app.querySelector("#pack-stage");
  const pending = state.pendingPack;
  if (!stage || !pending || shop.animatedId === pending.id) return;
  shop.animatedId = pending.id;
  if (["skip", "off"].includes(state.settings.animation) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  packMotion = playPackRupture(stage,{
    mode: state.settings.animation,
    fast: shop.fast,
    onBreak: theme => shopSound.play(({ profundidades:"water", arcano:"magic", quimerico:"alchemy",
      panteon:"divine", primordial:"heavy", naturaleza:"nature", civilizacion:"slash" })[theme] ?? "arrow")
  });
}

function focusShop(id) {
  const element = document.getElementById(id);
  if (!element) return;
  element.scrollIntoView({ block:"start", behavior: "instant" });
  element.querySelector("button, input, select")?.focus({ preventScroll:true });
}

function resetOpening() {
  shop.sheet = 0;
  shop.receiptPage = 0;
  shop.showReceipts = false;
  shop.filter = "";
  shop.flip = null;
  shop.skipped = false;
  shop.away = false;
}

async function openSavedPacks(button, ids, previous = null, mode = "individual") {
  button.disabled = true;
  shopSound.unlock();
  const outcome = await transact(game => {
    const available = previous ? acknowledgePackOpening(game,previous) : { ok:true,state:game };
    if (!available.ok) return available;
    const started = startPackOpening(available.state,ids,Math.random,mode);
    return started.ok && mode === "joint" ? revealPackCards(started.state,started.opening.id) : started;
  },resetOpening,{ durable:true });
  if (outcome.ok) focusShop(mode === "joint" ? "pack-results" : "pack-stage");
}

async function exposePack(button, id) {
  const openingId = state.pendingPack?.id;
  button.disabled = true;
  shopSound.unlock();
  await transact(game => revealPackCards(game,openingId,id ? [id] : null), outcome => {
    shop.flip = id;
    const picks = outcome.state.pendingPack.packs.flatMap(pack => pack.cards);
    const card = id && picks.find(entry => entry.id === id);
    shopSound.play(card && getCard(card.cardId,state)?.rarity >= 3 ? "magic" : card?.isNew ? "heal" : "arrow");
  },{ durable:true });
  const next = app.querySelector(id ? '[data-action="pack-reveal"]' : '[data-action="pack-result-leave"]');
  next?.focus({ preventScroll:true });
}

function expeditionScale() {
  return devSettings().fastExpeditions ? EXPEDITION_RULES.devScale : 1;
}

function expeditionChoices() {
  const route = expeditionRoute(missionId);
  return ordered(inventory().filter(({card})=>isFunctional(card) && normalize(card.name).includes(normalize(query))))
    .map(({card,count})=>{
      const picked = team.filter(id=>id===card.id).length;
      return cardFace(card,{ action:"team",count,compact:true,picked,condition:cardCondition(card.id) });
    }).join("") || '<div class="empty">No hay cartas con este filtro.</div>';
}

function activeExpeditions(now = Date.now()) {
  const { active } = expeditionState(state);
  if (!active.length) return "";
  return `<section class="panel expedition-active" aria-labelledby="active-title">
    <h2 id="active-title">En camino <span class="count">${active.length}/${EXPEDITION_RULES.maxActive}</span></h2>
    <ul class="expedition-runs">${active.map(entry => {
      const route = expeditionRoute(entry.routeId);
      const done = now >= entry.endsAt;
      const total = Math.max(1, entry.endsAt - entry.startedAt);
      const progress = Math.min(1, (now - entry.startedAt) / total);
      const names = entry.members.map(member => getCard(member.cardId, state)?.name ?? member.cardId);
      return `<li class="expedition-run ${done ? "is-done" : ""}">
        <div><strong>${escape(route.name)}</strong><span>${names.length ? escape(names.join(", ")) : "Recolector"} · ${escape(forecast(route.recommended ? entry.ratio : 1).label)}</span></div>
        <div class="expedition-bar" role="progressbar" aria-label="Progreso" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(progress * 100)}" data-start="${entry.startedAt}" data-end="${entry.endsAt}"><span style="width:${(progress * 100).toFixed(1)}%"></span></div>
        <div class="expedition-run-actions">${done
          ? `<button class="button button--primary" data-action="expedition-claim" data-id="${escape(entry.id)}">Recoger botín</button>`
          : `<span class="expedition-timer" data-ends="${entry.endsAt}">${formatDuration(entry.endsAt - now)}</span>
             <button class="button button--quiet" data-action="expedition-recall" data-id="${escape(entry.id)}">Hacer volver</button>`}</div>
      </li>`;
    }).join("")}</ul></section>`;
}

function routeRewards(route) {
  const parts = [`${route.coins[0]}–${route.coins[1]} óbolos`];
  if (route.card) parts.push(`${Math.round(route.card.chance * 100)} % de carta${route.card.category ? " " + CATEGORIES[route.card.category].singular.toLowerCase() : ""}`);
  if (route.pack) parts.push(`${Math.round(route.pack.chance * 100)} % de sobre`);
  return parts.join(" · ");
}

function renderExpeditions() {
  const route = expeditionRoute(missionId);
  const preview = route.slots ? previewExpedition(state, route.id, team, getCard) : null;
  const ready = route.slots === 0 || preview?.ok;
  const scale = expeditionScale();
  const summary = lastExpedition ? `<div class="message-box" role="status">${[].concat(lastExpedition).slice(0, 3).map(line => `<p>${escape(line)}</p>`).join("")}</div>` : "";
  const full = expeditionState(state).active.length >= EXPEDITION_RULES.maxActive;
  return `${intro("expediciones")}${summary}${activeExpeditions()}<div class="mission-layout">
    <aside class="mission-list" aria-label="Elegir ruta">${EXPEDITION_ROUTES.map(item => `<button class="mission-choice" type="button" data-action="mission" data-id="${item.id}" aria-pressed="${item.id === missionId}">
      <strong>${escape(item.name)}</strong><span>${formatDuration(item.minutes * 60000 * scale)} · ${item.slots ? item.slots + " cartas · " + escape(focusLabel(item)) : "Sin cartas"}</span>
    </button>`).join("")}</aside>
    <section class="panel mission-team" aria-labelledby="mission-title">
      <div><h2 id="mission-title">${escape(route.name)}</h2><p>${escape(route.description)}</p></div>
      <div class="mission-info">
        <span class="count">Duración ${formatDuration(route.minutes * 60000 * scale)}</span>
        ${route.focus ? `<span class="count">Atributo: ${escape(focusLabel(route))}</span><span class="count">Poder recomendado ${route.recommended}</span>` : ""}
        ${route.trait ? `<span class="count">${escape(traitLabel(route))} +${Math.round(EXPEDITION_RULES.traitBonus * 100)} %</span>` : ""}
        <span class="count">Botín: ${escape(routeRewards(route))}</span>
      </div>
      ${route.slots ? `<p>Elige ${route.slots} cartas. Cuenta su ${escape(focusLabel(route).toLowerCase())}; las heridas y la fatiga la reducen. Al volver, el equipo regresa cansado.</p>
      ${sortControls("expedition")}<input type="search" id="expedition-search" class="search" aria-label="Buscar criatura para expedición" placeholder="Buscar criatura" value="${escape(query)}">
      <div class="card-grid" id="expedition-cards">${expeditionChoices()}</div>` : '<p>El recolector sale solo. Es una forma segura de conseguir óbolos aunque no te queden criaturas disponibles.</p>'}
      <div class="mission-controls">
        <span class="mission-progress">${route.slots ? preview?.ok ? `Poder ${preview.power}/${route.recommended} · ${escape(preview.forecast.label)}` : `Equipo ${team.length}/${route.slots}${preview && !preview.ok && team.length === route.slots ? " · " + escape(preview.error) : ""}` : "Listo para salir"}</span>
        ${preview?.ok ? '<button class="button" data-action="mission-info">Ver cálculo</button>' : ""}
        <button class="button button--primary" data-action="run" ${ready && !full ? "" : "disabled"}>${full ? "Todos los equipos están fuera" : "Enviar expedición"}</button>
      </div>
    </section></div>`;
}

function render(focus) {
  nav.update(view,state.coins,pendingRewards(state));
  if ((state.pendingReveal || revealRunning) && !revealVisible) return;
  portraitObserver?.disconnect();
  packMotion?.dispose();
  packMotion = null;
  if (view === "forja") app.innerHTML = renderForge();
  if (view === "coleccion") app.innerHTML = intro(view) + renderInventory();
  if (view === "sobres") {
    app.innerHTML = tutorialBanner("sobres") + renderShop();
    animatePendingPack();
  }
  if (view === "expediciones") app.innerHTML = renderExpeditions();
  if (view === "objetivos") app.innerHTML = intro(view) + renderObjectives(state, { tab: goalTab });
  if (view === "alquimia") app.innerHTML = intro(view) + renderAlchemy({ state, selection: alchemySelection, cardFace, order });
  observePortraits();
  if (focus?.action) [...app.querySelectorAll("[data-action]")].find(item => item.dataset.action === focus.action && item.dataset.id === focus.id)?.focus({ preventScroll: true });
}

function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toastTimer = setTimeout(() => { toast.textContent = ""; }, 4000);
}

function showModal(title, body) {
  modal.classList.remove("modal-wide");
  modalContent.innerHTML = `<div class="modal-inner"><button class="help-button modal-close" aria-label="Cerrar" data-action="close">×</button>
    <h2 id="modal-title">${escape(title)}</h2>${body}</div>`;
  observePortraits(modalContent);
  if (!modal.open) modal.showModal();
  modalContent.querySelector(".modal-close").focus({ preventScroll: true });
}

// Ventana de confirmación con el estilo del juego. Resuelve true solo si se acepta.
function confirmChoice(title, body, accept) {
  return new Promise(resolve => {
    showModal(title, `${body}<div class="modal-actions"><button class="button" type="button" data-confirm="no">Cancelar</button>
      <button class="button button--warning" type="button" data-confirm="yes">${escape(accept)}</button></div>`);
    modalContent.querySelector('[data-confirm="no"]').focus();
    const finish = value => {
      modalContent.removeEventListener("click", choose);
      modal.removeEventListener("close", closed);
      resolve(value);
    };
    const choose = event => {
      const answer = event.target.closest("[data-confirm]");
      if (!answer) return;
      finish(answer.dataset.confirm === "yes");
      modal.close();
    };
    const closed = () => finish(false);
    modalContent.addEventListener("click", choose);
    modal.addEventListener("close", closed);
  });
}

// Favoritas cuya última copia se consumiría con estos materiales.
function lastFavorites(materials) {
  return [...new Set(materials)].filter(id => isFavorite(state, id) &&
    (state.inventory[id] ?? 0) <= materials.filter(item => item === id).length);
}

function favoriteWarning(last) {
  const names = cardNames(last).join(" y ");
  return last.length > 1 ? `${names} son favoritas y son tus últimas copias` : `${names} es favorita y es tu última copia`;
}

async function allowSpendingFavorites(materials, verb) {
  const last = lastFavorites(materials);
  if (!last.length) return true;
  return confirmChoice("Vas a usar una favorita", `<p class="favorite-warning">★ ${escape(favoriteWarning(last))}.
    Si continúas, ${last.length > 1 ? "desaparecerán" : "desaparecerá"} de tu inventario.</p>`, `Sí, ${verb} de todos modos`);
}

function rewardText(reward) {
  const parts = [reward.coins ? `${reward.coins} óbolos` : "", reward.hints ? `${reward.hints} ${reward.hints === 1 ? "pista" : "pistas"}` : "",
    reward.pack ? "un sobre en la tienda" : ""].filter(Boolean);
  return parts.join(", ") || "sin premio";
}

function showRules() {
  showModal("Cómo jugar", `<p>Empiezas con ${Object.keys(createGame().inventory).length} cartas y ${ECONOMY.startingCoins} óbolos.</p>
    <ul>
      <li><strong>Forja.</strong> Combina dos cartas. Gasta óbolos y una copia de cada material. Una quimera exitosa siempre supera a sus progenitores en poder total y en sus dos atributos fuertes.</li>
      <li><strong>Alquimia.</strong> Está dentro de la Forja. Una fusión fallida deja una aberración; reúne ${ALCHEMY.aberrationsPerEssence} para crear una esencia que recupera a sus progenitores.</li>
      <li><strong>Atributos.</strong> Todas las cartas usan los mismos seis: Vitalidad, Fuerza, Defensa, Agilidad, Magia y Resistencia. Sirven en la Arena y en las expediciones.</li>
      <li><strong>Variantes.</strong> Una misma pareja puede originar criaturas distintas. Repetir una variante mejora su retrato cuando tiene versiones refinada y magistral.</li>
      <li><strong>Linajes.</strong> Puedes fusionar dos copias de la misma carta o cruzar quimeras de linajes distintos, hasta la generación ${MAX_GENERATION}.</li>
      <li><strong>Expediciones.</strong> Envía cartas durante minutos u horas. Cada ruta pide un atributo y vuelve con óbolos, a veces con cartas o sobres. La Senda del recolector no necesita cartas.</li>
      <li><strong>Heridas.</strong> La Arena y las expediciones cansan y hieren. Una carta agrietada rinde menos; una carta partida está fuera de combate. Se recuperan solas con el tiempo o puedes curarlas desde su ficha.</li>
      <li><strong>Sobres.</strong> Cada tipo tiene sus probabilidades y su propia garantía.</li>
    </ul>`);
}

function showSettings() {
  const choices = [["full", "Completa"], ["reduced", "Reducida"], ["off", "Saltar animación"]];
  const sound = soundPreferences();
  showModal("Configuración", `<p>Animaciones de apertura y fusión</p>
    <div class="animation-settings" role="group" aria-label="Animaciones de apertura y fusión">
      ${choices.map(([id, label]) => `<button class="button" type="button" data-action="animation-mode" data-id="${id}" aria-pressed="${state.settings.animation === id}">${label}</button>`).join("")}
    </div>
    ${view === "sobres" ? `<div class="animation-settings shop-sound">
      <button type="button" class="button" data-action="pack-mute" aria-pressed="${sound.muted !== false}">${sound.muted === false ? "Silenciar" : "Activar sonido"}</button>
      <label>Volumen <input id="pack-volume" type="range" min="0" max="100" value="${Number.isFinite(sound.volume) ? sound.volume : 28}"></label>
    </div>` : ""}
    <section class="backup-panel" aria-labelledby="backup-title">
      <h3 id="backup-title">Respaldo de la partida</h3>
      <p>Tu progreso se guarda solo en este navegador. Descarga un respaldo o copia el código para recuperarlo en otro dispositivo.</p>
      <div class="animation-settings">
        <button class="button" type="button" data-action="backup-download">Descargar respaldo</button>
        <button class="button" type="button" data-action="backup-copy">Copiar código</button>
        <button class="button" type="button" data-action="backup-import">Restaurar…</button>
      </div>
    </section>`);
}

function showRestore() {
  showModal("Restaurar partida", `<p>Elige el archivo de respaldo o pega el código. <strong>La partida actual se reemplaza.</strong></p>
    <label class="backup-file">Archivo de respaldo <input id="backup-file" type="file" accept=".json,.txt,application/json,text/plain"></label>
    <label class="backup-code">Código de respaldo <textarea id="backup-text" rows="4" placeholder="QMR1:…" spellcheck="false"></textarea></label>
    <p id="backup-message" role="status"></p>
    <div class="modal-actions"><button class="button" type="button" data-action="settings">Volver</button>
      <button class="button button--warning" type="button" data-action="backup-restore">Revisar y restaurar</button></div>`);
}

async function restoreBackup() {
  const message = modalContent.querySelector("#backup-message");
  const file = modalContent.querySelector("#backup-file")?.files?.[0];
  const text = file ? await file.text() : modalContent.querySelector("#backup-text")?.value ?? "";
  const parsed = parseBackup(text);
  if (!parsed.ok) { message.textContent = parsed.error; return; }
  const now = backupSummary(state), next = parsed.summary;
  const line = item => `${item.cards} cartas, ${item.discovered} descubrimientos y ${item.coins} óbolos`;
  const accepted = await confirmChoice("¿Reemplazar la partida?", `<p>Ahora tienes ${line(now)}.</p>
    <p>El respaldo tiene <strong>${line(next)}</strong>.</p><p>Esto no se puede deshacer, salvo con otro respaldo.</p>`, "Restaurar respaldo");
  if (!accepted) return;
  selected = [];
  const outcome = await transact(() => ({ ok: true, state: parsed.state }), () => showToast("Partida restaurada."), { durable: true });
  if (outcome.ok && modal.open) modal.close();
}

function showExplanation(card = latestFusion?.card) {
  if (!card) return;
  const formula = describeDiscoveredFusion(state, card.id);
  if (!formula) {
    showCard(card.id);
    return;
  }
  showModal("Fórmula de fusión", `<p><strong>${escape(card.name)}</strong> · Generación ${card.generation} · Afinidad ${formula.synergy}/3</p>
    <p>${card.parents.map(id => escape(getCard(id, state)?.name ?? id)).join(" + ")}</p>
    ${visualTraits(card) ? `<p><strong>Motivos de los linajes</strong> · ${escape(visualTraits(card))}.</p>` : ""}
    <ul>${formula.explanation.map(line => `<li>${escape(line)}</li>`).join("")}</ul>
    ${statList(card)}<div class="card-tags">${traits(card)}</div>`);
}

function showPortrait(card, portrait = getPortrait(card, state)) {
  if (!portrait.src) return;
  const finish = portraitFinish(portrait.level);
  showModal(card.name, `<div class="portrait-view" data-portrait-level="${portrait.level}">
    <img src="${escape(portrait.src)}" alt="${escape(visualTraits(card) || card.name)}">
  </div>${finish ? `<p>Ilustración ${finish.toLowerCase()}</p>` : ""}
  ${card.parents.length ? `<p>${card.parents.map(id => escape(getCard(id, state)?.name ?? id)).join(" + ")}</p>` : ""}`);
}

function detailRows(rows) {
  return `<dl class="creature-details">${rows.filter(([, value]) => value !== undefined && value !== "").map(([label, value]) =>
    `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join("")}</dl>`;
}

function copyOrigins(card, count) {
  if (card.category !== "fusion") return "Carta base";
  const labels = { fusion: "Forja", essence: "Esencia quimérica", legacy: "Histórica" };
  const copies = getFusionCopies(state, card.id);
  const totals = new Map();
  for (const { origin } of copies) totals.set(origin, (totals.get(origin) ?? 0) + 1);
  if (count > copies.length) totals.set("legacy", count - copies.length);
  return totals.size ? [...totals].map(([origin, amount]) => `${labels[origin]} ×${amount}`).join(" · ")
    : labels[card.origin] ?? "Histórica";
}

function creatureProfile(card, portrait, count) {
  const concept = getCreatureConcept(card);
  const { combat, utility } = getCreatureProfiles(card);
  return detailRows([
    ["Especie", speciesName(card, concept)],
    ["Interpretación", card.category === "fusion" ? interpretationName(card) : ""],
    ["Generación", card.generation],
    ["Rol", roleNames(combat).join(" / ")],
    ["Origen", copyOrigins(card, count)],
    ["Linaje", card.generation ? cardNames(card.lineage).join(", ") : ""],
    ["Ilustración", portraitStatus(portrait)],
  ]) + `<details class="creature-profile">
    <summary>Perfil estratégico</summary>
    ${detailRows([
      ["Naturaleza", CONCEPT_LABELS.nature[concept.nature]],
      ["Anatomía", CONCEPT_LABELS.anatomy[concept.anatomy]],
      ["Características", concept.features.join(", ")],
      ["Calidad conceptual", card.family === "legacy" ? "" : VARIANT_QUALITY_LABELS[card.quality]],
      ["Movilidad", MOBILITY_LABELS[combat.mobility]],
      ["Afinidades", combat.affinities.join(", ")],
      ["Presupuesto", combat.powerBudget],
      ["Costo de despliegue", combat.deploymentCost],
      ["Capacidades", combat.capabilities.map(id => CAPABILITY_FAMILIES[id]?.name).filter(Boolean).join(", ")],
      ["Utilidad", utility.capabilities.map(id => UTILITY_FAMILIES[id]).filter(Boolean).join(", ")],
      ...Object.entries(combat.stats).map(([id, value]) => [COMBAT_STATS[id], value]),
    ])}
  </details>`;
}

function cardSheet(card) {
  const id = card.id;
  const count = state.inventory[id] || 0;
  const portrait = getPortrait(card, state);
  const copies = getBaseCopies(state,id);
  const aberrant = card.category === "aberration";
  const owned = view==="forja" || (view==="coleccion" && collectionMode==="owned");
  const occupied = activeCopies(state);
  const health = !aberrant && owned && count ? creatureCopies(state,id) : [];
  return `<div class="detail-layout">${cardFace(card, { compact: true, eager: true })}
    <div>${aberrant ? "" : `<p>${escape(cardDescription(card, parent => getCard(parent, state)))}</p>`}${statList(card)}
    <div class="card-tags">${traits(card)}</div><div class="detail-ability">${ability(card, true)}</div>
    <p>${count ? `${count} ${count === 1 ? "copia" : "copias"} en el inventario.` : "Sin copias en el inventario."}</p>
    ${aberrant ? renderAberrationDetails({ state, card }) : card.parents.length ? `<p>Materiales · ${escape(cardNames(card.parents).join(" + "))}</p>` : ""}</div></div>
    ${aberrant ? "" : creatureProfile(card, portrait, count)}
    ${health.length ? `<details class="creature-profile" open><summary>Estado de los ejemplares (${health.length})</summary>
      <label class="forge-copy">Ejemplar <select id="card-health-copy" data-card="${escape(id)}">${health.map(({id},index)=>`<option value="${escape(id)}">Ejemplar ${index+1} · ${occupationLabel(state,id) || conditionLabel(healthFor(state,id))}</option>`).join("")}</select></label>
      <div id="card-health-details">${healthDetails(healthFor(state,health[0].id),healthSummary(healthFor(state,health[0].id),occupied.has(health[0].id)),getCreatureProfiles(card).combat.stats,{ heal:health[0].id })}</div>
    </details>` : ""}
    ${copies.length ? `<details class="creature-profile"><summary>Ejemplares de sobres (${copies.length})</summary>
      <ul class="pack-instance-list">${copies.map(copy => `<li>${escape(copy.id)} · ${escape(packDefinition(copy.packId).name)}</li>`).join("")}</ul></details>` : ""}
    <div class="modal-actions">
      ${count || isFavorite(state, id) ? `<button class="button favorite-toggle" data-action="favorite" data-id="${escape(id)}" aria-pressed="${isFavorite(state, id)}">${isFavorite(state, id) ? "★ Favorita" : "☆ Marcar como favorita"}</button>` : ""}
      ${portrait.src ? `<button class="button" data-action="portrait-card" data-id="${escape(id)}">Ver ilustración</button>` : ""}
      ${card.category === "fusion" ? `<button class="button" data-action="formula-card" data-id="${escape(id)}">Ver fórmula</button>` : ""}
      ${count && isFunctional(card) && card.generation < MAX_GENERATION ? `<button class="button button--primary" data-action="use" data-id="${escape(id)}">Llevar a la forja</button>` : ""}
    </div>`;
}

const CARD_TABS = [["ficha", "Ficha"], ["historia", "Historia"], ["arbol", "Evoluciones"]];
let cardTab = "ficha";

function showCard(id, { tab = cardTab, keepScroll = false } = {}) {
  const card = getCard(id, state);
  if (!card) return;
  const scroll = keepScroll ? [modal.scrollTop, modalContent.scrollTop] : null;
  const tabs = card.category === "aberration" ? CARD_TABS.slice(0, 2) : CARD_TABS;
  cardTab = tabs.some(([key]) => key === tab) ? tab : "ficha";
  const tabsNav = `<nav class="card-tabs" aria-label="Secciones de la carta">${tabs.map(([key, label]) =>
    `<button type="button" class="card-tab" data-action="card-tab" data-id="${key}" data-card="${escape(id)}" aria-pressed="${cardTab === key}">${label}</button>`).join("")}</nav>`;
  const content = cardTab === "historia" ? loreSheet(card) : cardTab === "arbol" ? treeSheet(card) : cardSheet(card);
  showModal(card.name, tabsNav + content);
  modal.classList.toggle("modal-wide", cardTab === "arbol");
  if (scroll) [modal.scrollTop, modalContent.scrollTop] = scroll;
  const viewport = cardTab === "arbol" && modalContent.querySelector(".tree-viewport");
  treeCanvas = viewport && treeView ? mountTreeCanvas(viewport, treeView.focus, treeView.top, { restore: treeRestore, paint: paintTreePortrait }) : null;
  treeRestore = null;
}

function loreSheet(card) {
  const lore = loreFor(card, id => getCard(id, state));
  if (!lore) return '<p class="empty">Esta carta todavía no tiene historia escrita.</p>';
  return `<article class="lore-sheet">${lore.sections.map(section =>
    `<section><h3>${section.label}</h3><p>${escape(section.text)}</p></section>`).join("")}
    ${card.parents?.length ? `<p class="lore-parents">Progenitores · ${card.parents.map(parent => `<button type="button" class="link-button" data-action="card-open" data-id="${escape(parent)}" data-tab="historia">${escape(getCard(parent, state)?.name ?? parent)}</button>`).join(" + ")}</p>` : ""}</article>`;
}

let treeGroup = "base";
let treeFilter = "all";
let treeView = null;
// «Directas» muestra las parejas de la carta; «Todas las ramas» despliega cada
// forma descubierta con sus propias fusiones hasta el final del linaje.
let treeMode = "direct";
const treeFolds = new Map();
let treeFoldDefault = "auto";
let treeCanvas = null;
let treeRestore = null;
const TREE_NODE_BUDGET = 450;

// Los retratos con arte se muestran al momento; los generados se pintan al
// verse en el lienzo (ver mountTreeCanvas).
function treePortrait(id) {
  const found = getCard(id, state);
  if (!found) return null;
  const portrait = getPortrait(found, state, undefined, { defer: true });
  return portrait.deferred ? { deferred: true } : portrait.src;
}

function paintTreePortrait(target) {
  const found = getCard(target.dataset.treePortrait, state);
  const src = found ? getPortrait(found, state).src : null;
  if (src) target.innerHTML = `<img src="${escape(src)}" alt="" draggable="false">`;
  target.removeAttribute("data-tree-portrait");
}

// Al plegar o desplegar se conserva la vista y la rama tocada no se mueve.
function keepTreeView(anchorId, box) {
  treeRestore = treeCanvas ? { view: treeCanvas.view(), anchor: box ? { id: anchorId, left: box.left, top: box.top } : null } : null;
}

function treeSheet(card) {
  const branches = treeMode === "branches";
  const tree = branches ? evolutionBranches(state, card.id) : evolutionTree(state, card.id);
  if (!tree) return "";
  const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
  if (branches) return branchSheet(card, tree, plural);
  const line = totals => `${plural(totals.pairs, "pareja", "parejas")} · ${plural(totals.forms, "forma", "formas")} · ${plural(totals.found, "descubierta", "descubiertas")}${totals.hidden ? ` · ${plural(totals.hidden, "progenitor oculto", "progenitores ocultos")}` : ""}`;
  const group = tree.advanced.length ? treeGroup : "base";
  const filters = { all: () => true, found: row => row.found > 0, missing: row => row.found < row.total };
  const rows = (group === "advanced" ? tree.advanced : tree.base).filter(filters[treeFilter] ?? filters.all);
  const layout = treeLayout(tree, rows);
  treeView = { focus: layout.focus, top: layout.contentTop };
  const chip = (action, id, label, active) => `<button type="button" class="tree-chip-button" data-action="${action}" data-id="${id}" data-card="${escape(card.id)}" aria-pressed="${active}">${label}</button>`;
  const tokens = hintTokens(state);
  return `<section class="tree-sheet">
    <p class="tree-help">Arrastra para moverte, acerca con la rueda o pellizcando y toca una carta para ver su árbol. Las formas con retrato ya las descubriste; ✧ revela un progenitor oculto.</p>
    <div class="tree-toolbar">
      ${tree.limit ? "" : `${treeModeChips(card, chip)}${tree.advanced.length ? `<div class="tree-chips">${chip("tree-group", "base", `Cartas base (${tree.base.length})`, group === "base")}${chip("tree-group", "advanced", `Mis quimeras (${tree.advanced.length})`, group === "advanced")}</div>` : ""}
      <div class="tree-chips">${chip("tree-filter", "all", "Todas", treeFilter === "all")}${chip("tree-filter", "found", "Descubiertas", treeFilter === "found")}${chip("tree-filter", "missing", "Por descubrir", treeFilter === "missing")}</div>`}
      <div class="tree-hints"><span>✧ <strong>${tokens}</strong> ${tokens === 1 ? "pista" : "pistas"}</span>
        <button type="button" class="tree-chip-button" data-action="buy-hint" data-card="${escape(card.id)}" ${state.coins < HINT_PRICE ? "disabled" : ""}>Comprar · ${HINT_PRICE} óbolos</button></div>
    </div>
    <p class="tree-summary">${tree.limit ? `Generación ${MAX_GENERATION}: el final del linaje, ya no puede fusionarse.` : line(group === "advanced" ? tree.totals.advanced : tree.totals.base)}</p>
    ${treeCanvasMarkup(layout, { portrait: treePortrait, sigil: found => sigils[found.category] ?? "✧", hints: tokens, owner: card.id })}
  </section>`;
}

function treeModeChips(card, chip) {
  return `<div class="tree-chips tree-modes">${chip("tree-mode", "direct", "Directas", treeMode === "direct")}${chip("tree-mode", "branches", "Todas las ramas", treeMode === "branches")}</div>`;
}

function branchSheet(card, tree, plural) {
  const auto = branchDepthWithin(tree.root, TREE_NODE_BUDGET);
  const isOpen = branch => treeFolds.get(branch.card.id) ??
    (treeFoldDefault === "open" ? true : treeFoldDefault === "closed" ? false : branch.depth <= auto);
  const layout = branchLayout(tree, isOpen);
  treeView = { focus: layout.focus, top: layout.contentTop };
  const chip = (action, id, label, active) => `<button type="button" class="tree-chip-button" data-action="${action}" data-id="${id}" data-card="${escape(card.id)}" aria-pressed="${active}">${label}</button>`;
  const action = (id, label) => `<button type="button" class="tree-chip-button" data-action="tree-fold-all" data-id="${id}" data-card="${escape(card.id)}">${label}</button>`;
  const { totals, root } = tree;
  const deep = totals.forms && root.pairs.some(pair => pair.branches.some(child => child.pairs.length));
  const summary = tree.limit ? `Generación ${MAX_GENERATION}: el final del linaje, ya no puede fusionarse.`
    : totals.forms ? `${plural(totals.forms, "forma descubierta", "formas descubiertas")} en sus ramas · llegan hasta G${totals.deepest} · ${root.rest ? `${plural(root.rest, "pareja", "parejas")} de esta carta sin probar` : "ya probaste todas sus parejas"}`
      : "Todavía no descubres fusiones con esta carta. En «Directas» ves todas sus parejas posibles.";
  const tokens = hintTokens(state);
  return `<section class="tree-sheet">
    <p class="tree-help">Cada forma que descubriste se despliega hacia la derecha con sus propias fusiones, hasta el final del linaje. Pulsa − o + para plegar una rama y toca una carta para ver su árbol.</p>
    <div class="tree-toolbar">
      ${tree.limit ? "" : treeModeChips(card, chip)}
      ${deep ? `<div class="tree-chips">${action("open", "Desplegar todo")}${action("closed", "Plegar todo")}</div>` : ""}
      <div class="tree-hints"><span>✧ <strong>${tokens}</strong> ${tokens === 1 ? "pista" : "pistas"}</span>
        <button type="button" class="tree-chip-button" data-action="buy-hint" data-card="${escape(card.id)}" ${state.coins < HINT_PRICE ? "disabled" : ""}>Comprar · ${HINT_PRICE} óbolos</button></div>
    </div>
    <p class="tree-summary">${summary}</p>
    ${treeCanvasMarkup(layout, { portrait: treePortrait, sigil: found => sigils[found.category] ?? "✧", hints: tokens, owner: card.id })}
  </section>`;
}

function showMissionCalculation() {
  const preview = previewExpedition(state, missionId, team, getCard);
  if (!preview.ok) return;
  const { route } = preview;
  showModal("Cálculo de la expedición", `<p>${escape(route.name)} · Poder ${preview.power}/${route.recommended}</p>
    <ul>${preview.members.map(member => `<li><strong>${escape(member.card.name)}</strong> · ${Math.round(member.power)} de ${escape(focusLabel(route).toLowerCase())}${member.record.wound || member.record.fatigue >= 25 ? " (reducida por su estado)" : ""}</li>`).join("")}
    ${preview.hasTrait ? `<li>+${Math.round(EXPEDITION_RULES.traitBonus * 100)} % por ${escape(traitLabel(route))}.</li>` : ""}</ul>
    <p>${escape(preview.forecast.label)}. Con poder suficiente el botín crece hasta un 30 %; por debajo del 70 % alguna carta puede volver herida.</p>`);
}

const cycleChoice = createPickCycle();

function choose(id) {
  const card = getCard(id, state);
  if (!isFunctional(card) || !state.inventory[id]) return;
  if (card.generation >= MAX_GENERATION) {
    showToast("Esta quimera alcanzó su límite de fusión.");
    return;
  }
  const step = cycleChoice("forge", selected, id, 2, state.inventory[id]);
  if (step === "remove") {
    const slot = selected.lastIndexOf(id);
    selected.splice(slot,1);
    chosenCopies.splice(slot,1);
  } else if (step === "add") {
    chosenCopies[selected.length] = "";
    selected.push(id);
  } else if (step === "replace") {
    selected[1] = id;
    chosenCopies[1] = "";
  }
  latestFusion = null;
}

function teamPick(id) {
  const slots = expeditionRoute(missionId).slots;
  if (slots === 0 || !isFunctional(getCard(id, state))) return;
  const step = cycleChoice("expedition", team, id, slots, state.inventory[id]);
  if (step === "remove") team.splice(team.lastIndexOf(id), 1);
  else if (step === "add") team.push(id);
  else if (step === "replace") team[slots - 1] = id;
  lastExpedition = null;
}

function reconcileSelections() {
  for (const list of [selected, team, alchemySelection]) {
    const counts = new Map();
    const valid = list.filter(id => {
      const count = (counts.get(id) || 0) + 1;
      counts.set(id, count);
      return count <= (state.inventory[id] || 0);
    });
    if (list===selected && valid.length!==list.length) chosenCopies=[];
    list.splice(0, list.length, ...valid);
  }
}

function refreshSave() {
  if (storageUnavailable) return;
  try {
    const saved = localStorage.getItem(SAVE_KEY);
    if (saved && saved !== persisted) {
      state = loadGame(saved);
      persisted = saved;
      reconcileSelections();
    }
  } catch {
    storageUnavailable = true;
  }
}

async function transact(update, completed = () => {}, { repaint = true, durable = false } = {}) {
  const perform = () => {
    refreshSave();
    const result = update(state);
    const outcome = result.ok ? { ...result, state: trackProgress(state, result.state) } : result;
    if (!outcome.ok) {
      if (repaint) render();
      showToast(outcome.error);
      return outcome;
    }
    if (!storageUnavailable) {
      try {
        const serialized = serializeGame(outcome.state);
        localStorage.setItem(SAVE_KEY, serialized);
        persisted = serialized;
      } catch { storageUnavailable = true; }
    }
    if (storageUnavailable && durable) {
      const error = "El navegador impide guardar cambios. Activa el almacenamiento para continuar.";
      showToast(error);
      return { ok: false, error };
    }
    const waiting = pendingRewards(state);
    state = outcome.state;
    completed(outcome);
    if (pendingRewards(state) > waiting && view !== "objetivos") setTimeout(() => showToast("★ Objetivo cumplido. Reclama tu recompensa en Objetivos."), 1600);
    reconcileSelections();
    if (repaint) render();
    if (storageUnavailable) showToast("El progreso de esta sesión quedará en memoria.");
    return outcome;
  };
  return navigator.locks?.request ? navigator.locks.request(SAVE_KEY, perform) : perform();
}

function materialForRitual(id) {
  const card = getCard(id, state);
  if (!card) return {};
  return { name: card.name, src: getPortrait(card, state).src, accent: energyAccent(card) };
}

async function revealPending() {
  const pending = state.pendingReveal;
  if (!pending || revealRunning) return;
  revealRunning = true;
  revealVisible = false;
  const card = getCard(pending.cardId, state);
  const reveal = () => {
    const failed = card.category === "aberration";
    return {
      title: card.name,
      summary: failed ? card.description : pending.kind === "essence" ? "Los linajes recuperados formaron una carta nueva." : card.description,
      html: cardFace(card, { compact: true, eager: true }) + (failed ? "" : gainsSummary(card)),
      rarity: card.rarity,
      category: card.category,
      traits: card.traits,
      failed
    };
  };
  const expose = () => {
    revealVisible = true;
    latestFusion = { card, portraitLevel: pending.portraitLevel };
    selected = [];
    chosenCopies = [];
    render();
  };
  try {
    await playRitual({
      mode: state.settings.animation === "off" ? "skip" : state.settings.animation,
      kind: pending.kind,
      materials: pending.kind === "fusion" ? pending.parents.map(materialForRitual) : [],
      reveal,
      onReveal: expose
    });
  } catch {
    expose();
    showCard(card.id);
  }
  await transact(game => game.pendingReveal?.id === pending.id
    ? acknowledgeReveal(game, pending.id) : { ok: true, state: game }, undefined, { repaint: false, durable: true });
  revealRunning = false;
  if (!state.pendingReveal) {
    revealVisible = false;
    render();
  }
}

async function runRitual(update, button) {
  button.disabled = true;
  const outcome = await transact(update, undefined, { repaint: false, durable: true });
  if (outcome.ok || state.pendingReveal) await revealPending();
  else render();
}

function scrollToInventory() {
  const inventorySection = document.querySelector("#inventory");
  inventorySection?.focus({ preventScroll: true });
  inventorySection?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
}

function changeView() {
  const destination = currentView();
  if (destination !== view) {
    // Salir de Sobres cierra los resultados ya vistos: al volver se ve la tienda.
    if (view === "sobres" && openingComplete(state.pendingPack)) void closePackResults();
    saveSectionFilters();
    view = destination;
    ({ category,query } = filtersByView[view] ?? { category:"all",query:"" });
    render();
    window.scrollTo({ top: 0 });
  }
}

document.addEventListener("click", async event => {
  const button = event.target.closest("[data-action]");
  if (!button || button.disabled) return;
  const { action, id } = button.dataset;
  if (revealRunning && action !== "close") return;
  if (state.pendingReveal && !revealRunning && action !== "close") {
    void revealPending();
    return;
  }
  const focus = { action, id };
  switch (action) {
    case "rules": showRules(); break;
    case "tutorial-start": {
      modal.close();
      const outcome = await transact(game => startTutorial(game));
      if (outcome.ok) {
        selected = Object.keys(TUTORIAL_GIFT);
        chosenCopies = [];
        location.hash = "forja";
        changeView();
        render();
      }
      break;
    }
    case "tutorial-skip":
      modal.close();
      await transact(game => skipTutorial(game));
      if (!persisted) selected = [];
      render();
      break;
    case "settings": showSettings(); break;
    case "backup-download": {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([exportBackup(state)], { type: "application/json" }));
      link.download = backupFileName();
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 4000);
      showToast("Respaldo descargado.");
      break;
    }
    case "backup-copy":
      try {
        await navigator.clipboard.writeText(backupCode(state));
        showToast("Código copiado. Guárdalo en un lugar seguro.");
      } catch {
        showModal("Código de respaldo", `<p>Copia este código completo y guárdalo:</p><textarea class="backup-output" rows="6" readonly>${escape(backupCode(state))}</textarea>`);
        modalContent.querySelector(".backup-output")?.select();
      }
      break;
    case "backup-import": showRestore(); break;
    case "goal-tab":
      event.preventDefault();
      goalTab = id;
      render();
      break;
    case "claim-mission":
      await transact(game => claimMission(game, id), result => showToast(`Misión reclamada: ${rewardText(result.reward)}.`));
      break;
    case "claim-bonus":
      await transact(game => claimDailyBonus(game), result => showToast(`Día completo: ${rewardText(result.reward)}.`));
      break;
    case "claim-achievement":
      await transact(game => claimAchievement(game, id), result => showToast(`Logro reclamado: ${rewardText(result.reward)}.`));
      break;
    case "claim-all":
      await transact(game => claimAll(game), result => showToast(`${result.totals.count} recompensas: ${rewardText({ coins: result.totals.coins, hints: result.totals.hints })}${result.totals.packs ? ` y ${result.totals.packs} ${result.totals.packs === 1 ? "sobre" : "sobres"} en la tienda` : ""}.`));
      break;
    case "buy-hint":
      await transact(game => buyHint(game), () => showToast("Compraste una pista."), { repaint: true });
      if (modal.open && button.dataset.card) showCard(button.dataset.card, { tab: "arbol" });
      break;
    case "backup-restore": await restoreBackup(); break;
    case "animation-mode":
      await transact(game => setAnimationMode(game, id));
      showSettings();
      break;
    case "close": modal.close(); break;
    case "inventory": scrollToInventory(); break;
    case "explain":
      if (latestFusion) showCard(latestFusion.card.id);
      break;
    case "formula-card": showExplanation(getCard(id, state)); break;
    case "portrait-result": {
      if (latestFusion) showPortrait(latestFusion.card, resultPortrait(latestFusion));
      break;
    }
    case "portrait-card": {
      const card = getCard(id, state);
      if (card) showPortrait(card);
      break;
    }
    case "detail": showCard(id, { tab: "ficha" }); break;
    case "card-tab": showCard(button.dataset.card, { tab: id }); break;
    case "tree-group": treeGroup = id; showCard(button.dataset.card, { tab: "arbol" }); break;
    case "tree-filter": treeFilter = id; showCard(button.dataset.card, { tab: "arbol" }); break;
    case "tree-mode": treeMode = id === "branches" ? "branches" : "direct"; showCard(button.dataset.card, { tab: "arbol", keepScroll: true }); break;
    case "tree-fold": {
      keepTreeView(id, button.closest("[data-node]")?.getBoundingClientRect());
      treeFolds.set(id, button.getAttribute("aria-expanded") !== "true");
      showCard(button.dataset.card, { tab: "arbol", keepScroll: true });
      break;
    }
    case "tree-fold-all": treeFolds.clear(); treeFoldDefault = id; showCard(button.dataset.card, { tab: "arbol", keepScroll: true }); break;
    case "tree-direct": treeMode = "direct"; treeFilter = "missing"; showCard(id, { tab: "arbol" }); break;
    case "card-open": showCard(id, { tab: button.dataset.tab }); break;
    case "use-hint": {
      const cardId = button.dataset.card;
      const outcome = await transact(game => useHint(game, cardId, id), () => showToast("Pista usada: ya sabes con quién combinarla."));
      if (outcome.ok && cardId) showCard(cardId, { tab: "arbol" });
      break;
    }
    case "heal-copy": {
      const cardId = modal.querySelector("#card-health-copy")?.dataset.card;
      const outcome = await transact(game => healCopies(game, [id]), result => showToast(`Ejemplar curado por ${result.cost} óbolos.`));
      if (outcome.ok && cardId) showCard(cardId);
      break;
    }
    case "mission-info": showMissionCalculation(); break;
    case "choose":
      choose(id);
      render(focus);
      break;
    case "remove":
      selected.splice(Number(id), 1);
      chosenCopies.splice(Number(id),1);
      latestFusion = null;
      render();
      document.querySelector(".ingredient-empty")?.focus({ preventScroll: true });
      break;
    case "use":
      modal.close();
      if (selected.filter(cardId => cardId === id).length < state.inventory[id]) choose(id);
      location.hash = "forja";
      changeView();
      render();
      window.scrollTo({ top: 0 });
      break;
    case "filter":
      category = id;
      saveSectionFilters();
      render(focus);
      break;
    case "mode":
      collectionMode = id;
      render(focus);
      break;
    case "fuse": {
      const materials = selected.slice();
      const copies = chooseMaterials(state,materials,chosenCopies)?.map(item=>item.copyId);
      if (!copies || !(await allowSpendingFavorites(materials, "fusionar"))) break;
      await runRitual(game => fuseCards(game, ...materials, Math.random, copies), button);
      break;
    }
    case "favorite": {
      const outcome = await transact(game => toggleFavorite(game, id),
        result => showToast(result.favorite ? "Añadida a favoritas." : "Quitada de favoritas."));
      if (outcome.ok && modal.open) showCard(id);
      break;
    }
    case "alchemy-add":
      if (alchemySelection.length < ALCHEMY.aberrationsPerEssence &&
          getCard(id, state)?.category === "aberration" &&
          alchemySelection.filter(cardId => cardId === id).length < (state.inventory[id] || 0)) alchemySelection.push(id);
      render(focus);
      break;
    case "alchemy-remove": {
      const index = alchemySelection.lastIndexOf(id);
      if (index >= 0) alchemySelection.splice(index, 1);
      render(focus);
      break;
    }
    case "alchemy-clear":
      alchemySelection = [];
      render();
      break;
    case "alchemy-craft": {
      const materials = alchemySelection.slice();
      if (!(await allowSpendingFavorites(materials, "destilar"))) break;
      button.disabled = true;
      const outcome = await transact(game => createEssence(game, materials), () => {
        alchemySelection = [];
        showToast("Esencia quimérica creada.");
      }, { durable: true });
      if (!outcome.ok) render();
      break;
    }
    case "alchemy-use":
      await runRitual(game => useEssence(game, id), button);
      break;
    case "pack-pick":
      shopSound.unlock();
      shopSound.play("arrow");
      shop.id = id;
      render(focus);
      if (matchMedia("(max-width: 720px)").matches) focusShop("pack-checkout");
      break;
    case "pack-quantity":
      shop.quantity = Number(id);
      render(focus);
      break;
    case "pack-catalog": focusShop("pack-catalog"); break;
    case "pack-odds": showModal(packDefinition(id).name,oddsDetails(id)); break;
    case "pack-review": {
      refreshSave();
      const quote = quotePackPurchase(state,id,shop.quantity);
      if (!quote.ok || !quote.affordable) { render(); break; }
      shopSound.unlock();
      showModal(quote.pack.name,purchaseDetails(quote,state.sequence,state.coins));
      break;
    }
    case "pack-confirm": {
      button.disabled = true;
      shopSound.unlock();
      const outcome = await transact(
        game => game.coins === Number(button.dataset.balance)
          ? purchasePackBatch(game,id,Number(button.dataset.quantity),Number(button.dataset.sequence))
          : { ok:false, error:"El saldo cambió. Revisa la compra antes de confirmar." },
        result => {
          shop.batch = result.batchId;
          shop.away = Boolean(state.pendingPack);
          modal.close();
          shopSound.play("shield");
          showToast("Compra guardada. Los sobres siguen sellados.");
        },{ durable:true });
      if (outcome.ok) await transact(game => advanceTutorial(game, "shop", "expedition"));
      if (outcome.ok) focusShop("pack-vault");
      else modal.close();
      break;
    }
    case "pack-mute": {
      const muted = soundPreferences().muted === false;
      setPackSound({ muted, volume: soundPreferences().volume ?? 28 });
      if (muted) shopSound.suspend();
      else shopSound.unlock();
      showSettings();
      break;
    }
    case "pack-mass": {
      pendingStockIds = (state.packStock ?? []).filter(seal => id==="*" || seal.packId===id).map(seal=>seal.id);
      const quote = quotePackOpening(state,pendingStockIds);
      if (quote.ok) showModal("Abrir sobres almacenados",openingDetails(quote));
      break;
    }
    case "pack-mass-confirm": {
      const mode = document.querySelector("#pack-open-mode").value;
      const ids = pendingStockIds;
      modal.close();
      await openSavedPacks(button,ids,null,mode);
      break;
    }
    case "pack-stock-page": shop.stockPage = Number(id); render(); focusShop("pack-vault"); break;
    case "pack-receipt-page": shop.receiptPage = Number(id); render(focus); break;
    case "pack-sheet-step": shop.sheet = Number(id)-1; shop.flip = null; render(); break;
    case "pack-open-one":
    case "pack-open-batch": {
      const batch = (state.packStock ?? []).filter(pack => pack.batchId === id);
      const ids = (action === "pack-open-one" ? batch.slice(0,1) : batch).map(pack => pack.id);
      await openSavedPacks(button,ids);
      break;
    }
    case "pack-speed":
      shop.fast = !shop.fast;
      packMotion?.speed(shop.fast ? 2 : 1);
      button.setAttribute("aria-pressed",String(shop.fast));
      button.textContent = shop.fast ? "Volver a velocidad normal" : "Acelerar apertura";
      break;
    case "pack-skip":
      shop.skipped = true;
      packMotion?.finish();
      break;
    case "pack-reveal": await exposePack(button,id); break;
    case "pack-reveal-all": await exposePack(button); break;
    case "pack-defer":
      shop.away = true;
      render();
      focusShop("pack-vault");
      break;
    case "pack-resume":
      shop.away = false;
      render();
      focusShop("pack-stage");
      break;
    case "pack-next":
      await openSavedPacks(button,[id],state.pendingPack?.id);
      break;
    case "pack-result-leave": {
      const opening = state.pendingPack?.id;
      const outcome = await transact(game => acknowledgePackOpening(game,opening),resetOpening,{ durable:true });
      if (outcome.ok && id !== view) {
        location.hash = id;
        changeView();
        window.scrollTo({ top: 0 });
      } else if (outcome.ok) focusShop("pack-vault");
      break;
    }
    case "mission":
      missionId = id;
      team = [];
      lastExpedition = null;
      render(focus);
      break;
    case "team":
      teamPick(id);
      render(focus);
      break;
    case "run": {
      const routeId = missionId;
      const cards = team.slice();
      const outcome = await transact(game => startExpedition(game, routeId, cards, getCard, { scale: expeditionScale() }), () => {
        team = [];
        lastExpedition = `${expeditionRoute(routeId).name}: el equipo ya salió.`;
      });
      if (outcome.ok) await transact(game => advanceTutorial(game, "expedition", "done"));
      break;
    }
    case "expedition-claim": {
      const outcome = await transact(game => claimExpedition(game, id, getCard), result => {
        const { outcome: loot } = result;
        const parts = [`+${loot.coins} óbolos${loot.firstClear ? ` (incluye ${loot.firstClear} por la primera vez)` : ""}`];
        if (loot.card) parts.push(`una carta nueva: ${getCard(loot.card, state)?.name ?? loot.card}`);
        if (loot.pack) parts.push("un Sobre del Explorador sellado (está en Sobres)");
        if (loot.injuries.length) parts.push(`${loot.injuries.join(", ")} volvió herida`);
        lastExpedition = [`${loot.route.name}: ${parts.join(" · ")}.`, ...[].concat(lastExpedition ?? []).filter(line => !line.endsWith("ya salió."))];
      });
      if (outcome.ok) window.scrollTo({ top: 0, behavior: "smooth" });
      break;
    }
    case "expedition-recall":
      await transact(game => recallExpedition(game, id), () => { lastExpedition = "El equipo volvió sin botín."; });
      break;
  }
});

app.addEventListener("toggle", event => {
  if (event.target.classList.contains("shop-custom")) shop.custom = event.target.open;
  if (event.target.classList.contains("pack-receipts") && event.target.open !== Boolean(shop.showReceipts)) {
    shop.showReceipts = event.target.open;
    if (shop.showReceipts) render();
  }
},true);
modal.addEventListener("input",event => {
  if (event.target.id !== "pack-volume") return;
  setPackSound({ volume:event.target.valueAsNumber });
  if (event.target.valueAsNumber === 0) shopSound.stop();
});
modal.addEventListener("change",event=>{
  const field = event.target;
  if (field.id!=="card-health-copy") return;
  const record = healthFor(state,field.value);
  const status = healthSummary(record,activeCopies(state).has(field.value));
  modal.querySelector("#card-health-details").innerHTML = healthDetails(record,status,
    getCreatureProfiles(getCard(field.dataset.card,state)).combat.stats,{ heal:field.value });
});

app.addEventListener("change", event => {
  if (event.target.dataset.materialCopy!==undefined) {
    const slot = Number(event.target.dataset.materialCopy);
    chosenCopies[slot] = event.target.value;
    render();
    app.querySelector(`[data-material-copy="${slot}"]`)?.focus({ preventScroll:true });
    return;
  }
  if (/^(card|expedition)-(order|direction)$/.test(event.target.id)) {
    const field = event.target.id.endsWith("-order") ? "by" : "direction";
    order = { ...order, [field]:event.target.value };
    writeCardOrder(order);
  } else if (event.target.id === "pack-sheet") { shop.sheet = Math.max(0,(event.target.valueAsNumber || 1)-1); shop.flip = null; }
  else if (event.target.id === "pack-result-filter") shop.filter = event.target.value;
  else return;
  const id = event.target.id;
  render();
  document.getElementById(id)?.focus({ preventScroll:true });
});

app.addEventListener("input", event => {
  if (revealRunning || state.pendingReveal) return;
  if (event.target.id === "expedition-search") {
    query = event.target.value.trim();
    saveSectionFilters();
    const grid = document.querySelector("#expedition-cards");
    portraitObserver?.disconnect();
    grid.innerHTML = expeditionChoices();
    observePortraits(grid);
    return;
  }
  if (event.target.id === "pack-custom-quantity") {
    shop.quantity = event.target.valueAsNumber;
    app.querySelector("#pack-cart").innerHTML = renderCheckoutTotal(state,shop.id,shop.quantity);
    for (const preset of app.querySelectorAll(".shop-quantity")) preset.setAttribute("aria-pressed",String(Number(preset.dataset.id) === shop.quantity));
    return;
  }
  if (event.target.id === "search") { query = event.target.value.trim(); saveSectionFilters(); }
  else if (event.target.id === "collection-group") collectionGroup = event.target.value;
  else return;
  const grid = document.querySelector("#card-grid");
  if (grid) {
    portraitObserver?.disconnect();
    grid.innerHTML = collectionGrid();
    observePortraits(grid);
  }
});

window.addEventListener("hashchange", changeView);
// Tocar fuera de la ventana de resultados o pulsar Escape la cierra.
app.addEventListener("click", event => {
  if (event.target.id === "pack-results-layer") void closePackResults();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !modal.open && app.querySelector("#pack-results-layer")) void closePackResults();
});
window.addEventListener("storage", event => {
  if (event.key !== SAVE_KEY || !event.newValue || event.newValue === persisted) return;
  state = loadGame(event.newValue);
  persisted = event.newValue;
  reconcileSelections();
  if (state.pendingReveal && !revealRunning) void revealPending();
  else render();
});

setInterval(() => {
  if (view !== "expediciones" || modal.open) return;
  const now = Date.now();
  let finished = false;
  for (const bar of app.querySelectorAll(".expedition-bar[data-start]")) {
    const start = Number(bar.dataset.start), end = Number(bar.dataset.end);
    const progress = Math.min(1, (now - start) / Math.max(1, end - start));
    bar.firstElementChild.style.width = (progress * 100).toFixed(1) + "%";
    bar.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
  }
  for (const timer of app.querySelectorAll("[data-ends]")) {
    const left = Number(timer.dataset.ends) - now;
    if (left <= 0) finished = true;
    else timer.textContent = formatDuration(left);
  }
  if (finished) render();
}, 1000);

if (state.pendingReveal) {
  app.innerHTML = `${intro("forja")}<section class="result result-mystery" aria-label="Resultado oculto">
    <div class="mystery-card" aria-hidden="true"><span>?</span></div><span class="mystery-label">Revelación pendiente</span>
  </section>`;
  void revealPending();
} else {
  render();
  if (tutorialStep(state) === "welcome") showWelcome();
}

// El primer acceso del día cuenta para la racha de días y prepara las misiones.
if (!storageUnavailable && state.progress?.lifetime?.lastDay !== localDay()) void transact(game => ({ ok: true, state: game }), () => {}, { repaint: !state.pendingReveal });
