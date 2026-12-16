import { mountGameNavigation } from "./game-nav.js";
import { commitGame, presentationPreferences, PRESENTATION_KEY as preferenceKey, SAVE_KEY as saveKey } from "./save-store.js";
import { healCopies } from "./health.js";
import { conditionLabel, healthDetails } from "./health-ui.js";
import { readCardOrder, recentCards, sortCardEntries, writeCardOrder } from "./card-order.js";
import { getCard } from "./engine.js";
import { advanceArena, arenaCard, arenaEnemy, arenaOffers, arenaPortraitState, beginArena, recoverArena, rewardQuote, validateArenaTeam, withdrawArena } from "./arena.js";
import { ARENA_RULES } from "./arena-config.js";
import { arenaLobby, arenaReceipt } from "./arena-view.js";
import { prepareCombatant } from "./combat/skills.js";
import { getPortrait } from "./illustrations.js";
import { advanceCombat, AUTO_COMMANDER, DIFFICULTIES, finishCombat, planBot } from "./combat/bots.js";
import { SLOTS, TACTICS, tacticCharges, TRAINING_RULES } from "./combat/config.js";
import { budgetUsed, clearOrders, issueOrder, startCombat, validateFormation } from "./combat/engine.js";
import { EFFECTS } from "./combat/effects.js";
import { availableCopies, opponentPortraitCard, opponentPortraitState, readTrainingGame, SCOUTS, trainingOpponent, trainingRoster } from "./combat/roster.js";
import { SKILLS } from "./combat/skills.js";
import { renameSquad, saveSquad, SQUAD_COUNT, squadPlacement } from "./saved-lists.js";
import { pendingRewards } from "./progression.js";
import { playEvents } from "./training-animation.js";
import { createBattleAudio } from "./training-audio.js";
import { AUTOMATIC_GAP } from "./training-playback.js";
import { arenaSide, battleShell, builderFormation, builderShell, detailMarkup, escape, logLines, squadBar,
  resultView, rosterEntry, tacticNote, tacticPanel, tacticPips, unitPanel, updateBudget } from "./training-view.js";

const root = document.querySelector("#training");
const dialog = document.querySelector("#camp-detail");
const detail = document.querySelector("#detail-body");
const instantDialog = document.querySelector("#camp-instant");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
const pageSize = 14;
const arenaMode = document.body.dataset.mode === "arena";
const squadKey = "quimeraria:arena:formacion:v1";
const activeSquadKey = "quimeraria:arena:escuadron:v1";
const rosterKey = "quimeraria:filtros-escuadra:v1";
function savedRosterFilters() {
  try { return JSON.parse(sessionStorage.getItem(rosterKey)) ?? {}; }
  catch { return {}; }
}
const ordering = readCardOrder();
function savedSquadIndex() {
  try { const value = Number(localStorage.getItem(activeSquadKey)); return Number.isInteger(value) && value >= 0 && value < SQUAD_COUNT ? value : 0; }
  catch { return 0; }
}
const text = value => value.toLocaleLowerCase("es").normalize("NFD").replace(/\p{Diacritic}/gu, "");
let settings;
try { settings = JSON.parse(localStorage.getItem(preferenceKey)); } catch { /* Usa los valores de sesión. */ }
const ui = {
  filters: { search: "", generation: "", role: "", cost: "", affinity: "", family: "", available: "", ...savedRosterFilters(), sort: ordering.by, direction: ordering.direction },
  filtersOpen: false, seedOpen: false, page: 0, seed: 1977, scout: "watch", difficulty: "normal",
  slots: Array(TRAINING_RULES.slots).fill(null), selected: null, squad: savedSquadIndex(), speed: [1,2,4].includes(settings?.speed) ? settings.speed : 1,
  quality: ["full","reduced","minimal"].includes(settings?.quality) ? settings.quality : "reduced",
  volume: Number.isFinite(settings?.volume) ? Math.max(0,Math.min(100,settings.volume)) : 28,
  muted: settings?.muted !== false, auto: false, instant: false, elapsed: 0, armed: null, detailId: null,
  busy: false, affinities: []
};
let screen = arenaMode ? "lobby" : "builder";
let activeArenaId;
let receipt;
let game = readTrainingGame();
const rules = arenaMode ? ARENA_RULES : TRAINING_RULES;
const section = arenaMode ? "arena" : "entrenamiento";
const nav = mountGameNavigation({ section,coins:game.coins,onSaved:latest=>{
  game = latest;
  nav.update(section,game.coins,pendingRewards(game));
  Object.assign(ui,presentationPreferences());
} });
let roster = trainingRoster(game,rules);
let battle = null;
let session = null;
let visualFrames = null;
let message = "";
let opponent = null;
let autoTimer = 0;
let observer;
let resumeOnCancel = false;
const animationQuality = () => reduce.matches || game.settings.animation==="off" ? "minimal" : ui.quality;
const audio = createBattleAudio(() => ui.muted ? 0 : ui.volume);

function savePreferences() {
  const { speed, quality, muted, volume } = ui;
  try { localStorage.setItem(preferenceKey,JSON.stringify({ speed, quality, muted, volume })); }
  catch { /* Las preferencias siguen disponibles en memoria. */ }
}

function portrait(id, side = "player", defer = false) {
  const context = side === "enemy" ? (arenaMode ? arenaPortraitState() : opponentPortraitState()) : game;
  const card = side === "enemy" ? (arenaMode ? arenaCard(id) : opponentPortraitCard(id)) : getCard(id,game);
  if (!card) return null;
  return getPortrait(card, context, undefined, { defer }).src;
}

function setDefaults() {
  if (arenaMode) {
    try {
      const ids = JSON.parse(localStorage.getItem(squadKey));
      if (Array.isArray(ids) && ids.length===ui.slots.length) {
        const byId = new Map(roster.flatMap(entry=>entry.copies.map(copy=>[copy.copyId,copy])));
        ui.slots = ids.map(id=>byId.get(id) ?? null);
        return;
      }
    } catch { /* Recupera la formación inicial. */ }
  }
  for (const [id, slot] of [["lobo", 0], ["mamut", 1], ["alquimista", 4]]) {
    const found = roster.find(entry => entry.card.id === id);
    if (found) ui.slots[slot] = found.copies[0];
  }
}
setDefaults();

function saveFormation() {
  if (!arenaMode) return;
  try { localStorage.setItem(squadKey,JSON.stringify(ui.slots.map(entry=>entry?.copyId ?? null))); }
  catch { /* La formación se mantiene en esta sesión. */ }
}

function freeCopies(entry) {
  const deployed = new Set(ui.slots.filter(Boolean).map(copy=>copy.copyId));
  return entry.copies.filter(copy=>!deployed.has(copy.copyId) && (!arenaMode || copy.condition.available)).length;
}

function filteredRoster() {
  const filters = ui.filters;
  const query = text(filters.search.trim());
  const visible = roster.filter(entry => {
    const unit = entry.profile;
    if (ui.encounter && unit.generation > ui.encounter.generation) return false;
    return (!query || text(entry.card.name).includes(query)) &&
      (!filters.generation || unit.generation === Number(filters.generation)) &&
      (!filters.role || [unit.role, unit.secondaryRole].includes(filters.role)) &&
      (!filters.cost || unit.cost === Number(filters.cost)) &&
      (!filters.affinity || unit.affinities.includes(filters.affinity)) &&
      (!filters.family || [unit.basic, unit.main, unit.special].some(key => SKILLS[key].intent === filters.family)) &&
      (filters.available === "free" ? freeCopies(entry) > 0 : filters.available === "favorites" ? Boolean(game.favorites?.includes(entry.card.id))
        : filters.available !== "deployed" || ui.slots.some(copy=>copy?.profile.cardId===entry.card.id));
  }).map(entry => ({ ...entry,available:freeCopies(entry) }));
  return sortCardEntries(visible,{ by:filters.sort,direction:filters.direction },recentCards(game));
}

function showRoster() {
  observer?.disconnect();
  const available = filteredRoster();
  const pages = Math.max(1, Math.ceil(available.length / pageSize));
  ui.page = Math.min(ui.page, pages - 1);
  const visible = available.slice(ui.page * pageSize, (ui.page + 1) * pageSize);
  const list = root.querySelector("#camp-roster");
  list.innerHTML = visible.map(entry => rosterEntry(entry, freeCopies(entry), portrait(entry.card.id, "player", true),arenaMode,Boolean(game.favorites?.includes(entry.card.id)))).join("")
    || '<p class="tactic">No hay criaturas que coincidan con estos filtros.</p>';
  root.querySelector("#camp-roster-count").textContent = `${available.length} ${available.length === 1 ? "variante disponible" : "variantes disponibles"}`;
  root.querySelector("#camp-pages").innerHTML = pages > 1 ?
    `<button class="icon-btn" data-camp="previous-page" aria-label="Página anterior" ${ui.page ? "" : "disabled"}>‹</button>
      <span>${ui.page + 1} / ${pages}</span>
      <button class="icon-btn" data-camp="next-page" aria-label="Página siguiente" ${ui.page + 1 < pages ? "" : "disabled"}>›</button>` : "";
  observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      const image = entry.target;
      const src = portrait(image.dataset.portrait);
      if (src) image.src = src;
      observer.unobserve(image);
    }
  });
  for (const image of list.querySelectorAll("[data-portrait]")) observer.observe(image);
}

function showFormation() {
  const used = budgetUsed(ui.slots);
  const view = root.querySelector("#camp-formation");
  view.innerHTML = builderFormation(ui.slots, ui.selected, portrait,arenaMode);
  const offer = ui.encounter;
  const maximum = offer?.kind === "challenge" ? offer.budget : TRAINING_RULES.budget;
  updateBudget(root.querySelector("#camp-budget"),ui.slots,maximum);
  const chosen = ui.selected !== null ? ui.slots[ui.selected] : null;
  showSquads();
  const copies = availableCopies(roster);
  const validation = offer ? validateArenaTeam(ui.slots,offer,copies) : validateFormation(ui.slots,TRAINING_RULES,copies);
  root.querySelector("#camp-start").disabled = !validation.ok;
  opponent = offer ? arenaEnemy(offer) : trainingOpponent(ui.scout,ui.difficulty,used);
  const enemyBudget = budgetUsed(opponent);
  const rewards = offer && rewardQuote(offer,used,enemyBudget);
  root.querySelector("#camp-rival-note").textContent = offer ?
    `${enemyBudget} pts rivales · +${rewards.gain} / −${rewards.loss} de rango · ${rewards.coins} óbolos por victoria.` :
    `${SCOUTS[ui.scout].description} ${enemyBudget} pts para este ensayo.`;
  root.querySelector("#camp-rival").innerHTML = opponent.filter(Boolean).map(({ profile }) =>
    `<img src="${escape(portrait(profile.cardId, "enemy"))}" alt="${escape(profile.name)}" title="${escape(profile.name)}" loading="lazy">`).join("");
  const instruction = chosen ? `Elegiste a ${chosen.profile.name}: toca otra plaza para llevarla allí (si está ocupada, se intercambian). Toca de nuevo su carta para soltarla o pulsa × para quitarla de la formación.`
    : ui.selected !== null ? `Elige una criatura de tu colección para la ${SLOTS[ui.selected].toLocaleLowerCase("es")}.`
    : "Toca una criatura para moverla. Para ver su ficha, pulsa ≡ o mantenla presionada.";
  root.querySelector("#camp-formation-hint").textContent = instruction;
  root.querySelector("#camp-feedback").textContent = message || (offer && !validation.ok ? validation.error : "");
}

function renderBuilder() {
  ui.affinities = [...new Set(roster.flatMap(entry => entry.profile.affinities))].sort();
  root.innerHTML = builderShell({ ...ui, squadsEnabled: arenaMode });
  showRoster();
  showFormation();
}

function place(id,copyId) {
  const entry = roster.find(row => row.card.id === id);
  if (!entry) return;
  const used = new Set(ui.slots.map(copy => copy?.copyId));
  const copy = entry.copies.find(candidate=>(!copyId || candidate.copyId===copyId) &&
    !used.has(candidate.copyId) && (!arenaMode || candidate.condition.available));
  if (!copy) return;
  const destination = ui.selected !== null && !ui.slots[ui.selected] ? ui.selected : ui.slots.indexOf(null);
  if (destination < 0) {
    message = "La formación está llena. Retira una criatura para colocar otra.";
    showFormation();
    return;
  }
  ui.slots[destination] = copy;
  saveFormation();
  ui.selected = null;
  message = "";
  showFormation();
  showRoster();
}

// Tocar una criatura la selecciona; tocar otra plaza la mueve allí y la suelta;
// tocarla otra vez la deselecciona. Una plaza vacía seleccionada recibe la próxima carta.
function selectSlot(index) {
  const carrying = ui.selected !== null && ui.slots[ui.selected];
  if (carrying && index !== ui.selected) {
    [ui.slots[index], ui.slots[ui.selected]] = [ui.slots[ui.selected], ui.slots[index]];
    saveFormation();
    ui.selected = null;
  } else ui.selected = ui.selected === index ? null : index;
  message = "";
  showFormation();
  root.querySelector(`[data-slot="${index}"]`)?.focus({ preventScroll: true });
}

function currentSquadSlots() {
  return ui.slots.map(entry => entry ? { cardId: entry.profile.cardId, copyId: entry.copyId } : null);
}

function squadDirty() {
  const saved = game.squads?.[ui.squad];
  if (!saved) return false;
  const current = currentSquadSlots();
  return saved.slots.some((item, index) => (item?.cardId ?? null) !== (current[index]?.cardId ?? null));
}

function showSquads() {
  const bar = root.querySelector("#camp-squads");
  if (!bar || !game.squads) return;
  bar.innerHTML = squadBar(game.squads, ui.squad, squadDirty(), id => portrait(id), ui.squadNote);
  ui.squadNote = "";
}

function loadSquad(index) {
  const squad = game.squads?.[index];
  if (!squad) return;
  ui.squad = index;
  try { localStorage.setItem(activeSquadKey,String(index)); } catch { /* Solo para esta sesión. */ }
  ui.selected = null;
  if (!squad.slots.some(Boolean)) {
    ui.squadNote = `${squad.name} está vacío: arma tu formación y pulsa «Guardar formación aquí».`;
    showFormation();
    return;
  }
  const { slots, missing } = squadPlacement(squad, cardId => roster.find(entry => entry.card.id === cardId)?.copies
    .map(copy => ({ ...copy, available: !arenaMode || copy.condition.available })) ?? []);
  ui.slots = slots;
  saveFormation();
  const names = [...new Set(missing)].map(id => getCard(id,game)?.name ?? id);
  ui.squadNote = names.length ? `Cargado ${squad.name}. Sin ejemplares libres (heridos, ocupados o fusionados): ${names.join(", ")}.` : `Cargado ${squad.name}.`;
  showFormation();
  showRoster();
}

async function storeSquad(name) {
  const result = await saveArena(current => name === undefined
    ? saveSquad(current, ui.squad, currentSquadSlots()) : renameSquad(current, ui.squad, name));
  ui.squadNote = result.ok ? (name === undefined ? `Formación guardada en ${game.squads[ui.squad].name}.` : "Nombre actualizado.") : result.error;
  showFormation();
}

function showDetails(unit,side = "player",copy,withSelection = false) {
  const entry = roster.find(item=>item.card.id===unit.cardId);
  const selected = copy ?? (side==="player" && screen==="builder" ? entry?.copies[0] : null);
  const available = selected && !ui.slots.some(item=>item?.copyId===selected.copyId) &&
    (!arenaMode || selected.condition.available);
  const picker = withSelection && selected && entry ? `<label class="camp-copy-picker">Ejemplar
    <select class="camp-input" id="camp-copy-picker" data-card="${escape(unit.cardId)}">${entry.copies.map(item=>
      `<option value="${escape(item.copyId)}" ${item.copyId===selected.copyId ? "selected" : ""}>Ejemplar ${item.index} · ${conditionLabel(item.health,item.condition)}${item.condition.blocked ? " · "+item.condition.blocked : ""}</option>`).join("")}</select></label>
    <button class="camp-btn gold" type="button" data-exact-copy="${escape(selected.copyId)}" data-card="${escape(unit.cardId)}" ${available ? "" : "disabled"}>Añadir este ejemplar</button>` : "";
  const condition = selected ? healthDetails(selected.health,selected.condition,unit.baseStats ?? unit.stats,
    { heal:"" }) : "";
  detail.innerHTML = detailMarkup(unit,portrait(unit.cardId,side),picker+condition);
  if (!dialog.open) dialog.showModal();
}

function syncRoster() {
  game = readTrainingGame();
  nav.update(section,game.coins,pendingRewards(game));
  roster = trainingRoster(game,rules);
  const latest = new Map(roster.flatMap(entry => entry.copies.map(copy => [copy.copyId, copy])));
  const old = ui.slots.filter(Boolean).length;
  ui.slots = ui.slots.map(copy => latest.get(copy?.copyId) ?? null);
  if (old > ui.slots.filter(Boolean).length) message = "El inventario cambió. Revisa las plazas que quedaron libres.";
}

function interrupt() {
  clearTimeout(autoTimer);
  audio.stop();
  session?.abort();
  session = null;
  ui.auto = false;
  ui.busy = false;
  ui.armed = null;
  observer?.disconnect();
}

async function begin() {
  interrupt();
  syncRoster();
  const offer = ui.encounter;
  if (!offer) opponent = trainingOpponent(ui.scout,ui.difficulty,budgetUsed(ui.slots));
  const result = offer ? await saveArena(current=>beginArena(current,offer.id,ui.slots.map(entry=>entry?.copyId ?? null))) :
    startCombat(ui.slots,opponent,{ seed:ui.seed,available:availableCopies(roster) });
  if (!result.ok) {
    message = result.error;
    screen = "builder";
    renderBuilder();
    return;
  }
  if (offer) {
    acceptArena(result.active,result.battle);
    return;
  }
  battle = result.state;
  ui.elapsed = 0;
  ui.instant = false;
  session = new AbortController();
  screen = "battle";
  ui.detailId = battle.units.find(unit => unit.side === "player")?.id;
  message = "";
  renderBattle();
  window.scrollTo(0,0);
}

function returnToBuilder() {
  interrupt();
  audio.suspend();
  battle = null;
  screen = "builder";
  message = "";
  syncRoster();
  renderBuilder();
  window.scrollTo(0,0);
}

async function saveArena(operation) {
  const result = await commitGame(operation);
  if (result.ok) {
    game = result.state;
    nav.update(section,game.coins,pendingRewards(game));
  }
  return result;
}
function acceptArena(active, snapshot) {
  ui.encounter = active.offer;
  ui.difficulty = active.offer.difficulty;
  ui.slots = active.player.slice();
  opponent = active.enemy;
  activeArenaId = active.id;
  receipt = null;
  ui.careMessage = "";
  battle = snapshot;
  ui.elapsed = 0;
  ui.instant = false;
  session = new AbortController();
  screen = "battle";
  ui.detailId = battle.units.find(unit=>unit.side==="player" && unit.hp>0)?.id;
  message = "";
  renderBattle();
  window.scrollTo(0,0);
}
function renderLobby(focus = true) {
  const feedback = message;
  interrupt();
  audio.suspend();
  ui.encounter = null;
  battle = null;
  game = readTrainingGame();
  nav.update(section,game.coins,pendingRewards(game));
  roster = trainingRoster(game,rules);
  screen = "lobby";
  root.innerHTML = arenaLobby(game,portrait,feedback);
  if (focus) window.scrollTo(0,0);
  message = "";
}
function resumeArena() {
  game = readTrainingGame();
  const active = game.arena?.active;
  if (!active) { message = "Ese encuentro ya se resolvió."; renderLobby(); return; }
  arenaEnemy(active.offer);
  const snapshot = recoverArena(active);
  if (!snapshot) { message = "No se pudo recuperar el encuentro. Puedes cerrarlo desde el registro."; renderLobby(); return; }
  acceptArena(active,snapshot);
}
function chooseArena(id) {
  if (game.arena?.active) { resumeArena(); return; }
  const choices = arenaOffers(game);
  ui.encounter = [...choices.board,...choices.champions,...choices.challenges].find(offer=>offer.id===id && !offer.locked);
  if (!ui.encounter) { renderLobby(); return; }
  ui.difficulty = ui.encounter.difficulty;
  screen = "builder";
  renderBuilder();
  window.scrollTo(0,0);
}
async function arenaRound(instant) {
  const active = activeArenaId;
  const round = battle.round;
  const orders = battle.commands.player.orders;
  const outcome = await saveArena(current=>advanceArena(current,active,round,orders,instant));
  if (outcome.ok) receipt = outcome.receipt;
  else message = outcome.error;
  return outcome.battle;
}

function renderBattle() {
  root.innerHTML = battleShell(battle, ui, portrait);
  root.querySelector("#scene").dataset.quality = animationQuality();
  if (arenaMode && animationQuality() !== "minimal") root.querySelector("#scene").classList.add("arena-entry");
  updateBattlePanels();
}

function updateBattlePanels() {
  const shown = battle.units.find(unit => unit.id === ui.detailId);
  const total = tacticCharges(battle.rules);
  const mine = battle.commands.player, rival = battle.commands.enemy;
  root.querySelector("#camp-unit-panel").innerHTML = unitPanel(battle, shown);
  root.querySelector("#order-points").innerHTML = `<span class="tactic-pips" aria-label="Te quedan ${mine.remaining - mine.orders.length} de ${total} mandos">${tacticPips(mine,total)}</span>
    <small>Rival: ${rival.remaining} de ${total}</small>`;
  root.querySelector("#order-list").innerHTML = tacticPanel(battle, ui);
  root.querySelector("#order-note").textContent = message || tacticNote(battle, ui);
  root.querySelector("#camp-log").innerHTML = logLines(battle.history, battle.units);
  root.querySelector("#arena-round").textContent = battle.round;
  root.querySelector("#duel-pressure").hidden = battle.round < (battle.rules.pressure?.starts ?? Infinity);
  const scene = root.querySelector("#scene");
  scene.dataset.phase = ui.busy ? "playing" : "planning";
  const armed = TACTICS[ui.armed];
  if (armed && !ui.busy) scene.dataset.arming = armed.target;
  else delete scene.dataset.arming;
  root.querySelector('[data-camp="next"]').disabled = ui.busy || ui.auto;
  const automatic = root.querySelector('[data-camp="auto"]');
  automatic.textContent = ui.auto ? "Pausar al acabar la ronda" : "Automático";
  automatic.setAttribute("aria-pressed", String(ui.auto));
  const queued = mine.orders[0];
  for (const element of root.querySelectorAll("[data-unit]")) {
    const marked = queued?.target === element.dataset.unit;
    element.classList.toggle("is-selected", element.dataset.unit === ui.detailId);
    element.classList.toggle("is-focused", marked && queued.type === "focus");
    element.classList.toggle("is-commanded", marked && queued.type !== "focus");
  }
}

function order(type, target) {
  const result = issueOrder(battle, "player", { type, ...(target ? { target } : {}) });
  if (result.ok) {
    battle = result.state;
    message = "";
    ui.armed = null;
  } else message = result.error;
  updateBattlePanels();
}

function arm(key) {
  const tactic = TACTICS[key];
  if (!tactic) return;
  if (battle.commands.player.orders.some(entry => entry.type === key)) {
    battle = clearOrders(battle);
    ui.armed = null;
    message = "Mando cancelado.";
  } else if (tactic.target === "none") {
    order(key);
    return;
  } else if (ui.armed === key) {
    ui.armed = null;
    message = "Selección cancelada.";
  } else {
    ui.armed = key;
    message = "";
  }
  updateBattlePanels();
}

function chooseUnit(id) {
  const unit = battle.units.find(value => value.id === id);
  if (!unit) return;
  const armed = TACTICS[ui.armed];
  if (armed && !ui.busy && unit.hp > 0) {
    const wanted = armed.target === "enemy" ? "enemy" : "player";
    if (unit.side === wanted) { order(ui.armed, id); return; }
    message = armed.target === "enemy" ? `${armed.name} se usa sobre un rival.` : `${armed.name} se usa sobre una criatura aliada.`;
  }
  ui.detailId = id;
  updateBattlePanels();
}

function updatePortrait(unit) {
  const element = root.querySelector(`[data-unit="${CSS.escape(unit.id)}"]`);
  if (!element) return;
  const { hp, maxHp, shield, effects } = unit;
  element.classList.toggle("down", !hp);
  element.querySelector(".life-fill").style.width = `${hp/maxHp*100}%`;
  element.querySelector(".shield-fill").style.width = `${shield/maxHp*100}%`;
  element.querySelector(".hp-text").textContent = `${hp}/${maxHp}${shield ? " · ⬟ " + shield : ""}`;
  element.setAttribute("aria-label",`${unit.name}, ${SLOTS[unit.slot]}, ${hp} de ${maxHp} de vitalidad`);
  const tag = element.querySelector(".unit-states");
  tag.textContent = effects.slice(0,3).map(id => EFFECTS[id].icon).join(" ");
  tag.title = effects.map(id => EFFECTS[id].name).join(", ");
}

function applyFrames(events) {
  const changed = new Map();
  for (const event of events) {
    if (!event.unit) continue;
    const frame = { ...visualFrames.get(event.unit.id), ...event.unit };
    visualFrames.set(frame.id, frame);
    changed.set(frame.id,frame);
  }
  if (events.some(event => event.type === "move")) {
    const layout = root.querySelector(".arena-layout");
    const animated = !ui.instant && animationQuality() === "full";
    const previous = animated && new Map([...layout.querySelectorAll("[data-unit]")].map(node => [node.dataset.unit, node.getBoundingClientRect()]));
    const visual = { ...battle, units: [...visualFrames.values()].map(frame => ({
      ...frame, effects: Array.isArray(frame.effects) ? Object.fromEntries(frame.effects.map(key => [key, {}])) : frame.effects
    })) };
    layout.innerHTML = ["player", "enemy"].map(side => arenaSide(visual, side, ui, portrait)).join("");
    if (previous) for (const node of layout.querySelectorAll("[data-unit]")) {
      const before = previous.get(node.dataset.unit);
      if (!before) continue;
      const after = node.getBoundingClientRect();
      const x = before.left - after.left;
      const y = before.top - after.top;
      if (x || y) node.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: "translate(0,0)" }],
        { duration: 135 / ui.speed, easing: "ease-out" });
    }
  } else for (const frame of changed.values()) updatePortrait(frame);
}

async function nextRound() {
  if (screen !== "battle" || ui.busy || !session) return;
  const token = session;
  const since = performance.now();
  ui.busy = true;
  ui.armed = null;
  // En automático, el estratega decide el mando si no preparaste ninguno.
  if (ui.auto && !battle.commands.player.orders.length) battle = planBot(battle, AUTO_COMMANDER, "player");
  message = "";
  updateBattlePanels();
  const next = arenaMode ? await arenaRound(false) : advanceCombat(battle,ui.difficulty);
  if (session !== token || token.signal.aborted) return;
  if (!next) { ui.busy = false; ui.auto = false; updateBattlePanels(); return; }
  visualFrames = new Map(battle.units.map(unit => [unit.id, unit]));
  await playEvents(root.querySelector("#scene"), next.events,
    { speed: () => ui.speed, quality: animationQuality, skip: () => ui.instant,
      signal: token.signal, sound: audio.play }, applyFrames);
  if (session !== token || token.signal.aborted) return;
  battle = next;
  ui.elapsed += performance.now() - since;
  ui.busy = false;
  message = "";
  if (battle.result) { showResult(); return; }
  if (ui.instant) { resolveInstantly(); return; }
  updateBattlePanels();
  if (ui.auto) autoTimer = setTimeout(nextRound, AUTOMATIC_GAP / ui.speed);
}

function showResult() {
  interrupt();
  screen = "result";
  if (instantDialog.open) instantDialog.close("cancel");
  root.innerHTML = resultView(battle,ui,arenaMode ? arenaReceipt(receipt,{ ...ui,quality:animationQuality() }) : "");
  if (!ui.instant) audio.play(battle.result.winner === "player" ? "victory" : battle.result.winner === "enemy" ? "defeat" : "draw");
  window.scrollTo(0,0);
  root.querySelector(".results h1").focus({ preventScroll: true });
}

async function resolveInstantly() {
  const since = performance.now();
  const token = session;
  ui.busy = true;
  updateBattlePanels();
  const next = arenaMode ? await arenaRound(true) : finishCombat(battle,ui.difficulty,AUTO_COMMANDER);
  if (session !== token || token.signal.aborted) return;
  if (!next) { ui.busy = false; ui.instant = false; updateBattlePanels(); return; }
  battle = next;
  ui.elapsed += performance.now() - since;
  showResult();
}

function exportReport() {
  const url = URL.createObjectURL(new Blob([JSON.stringify({
    seed: battle.initialSeed, difficulty: ui.difficulty, difficultyName: DIFFICULTIES[ui.difficulty], rival: ui.encounter?.id ?? ui.scout,
    deployment: Object.fromEntries([["player", ui.slots], ["enemy", opponent]].map(([side, slots]) =>
      [side, slots.map(entry => entry ? { copyId: entry.copyId, cardId: entry.profile.cardId } : null)])),
    formations: battle.units.map(({ id, cardId, side, name, metrics }) => ({ id, cardId, side, name, metrics })),
    result: battle.result, events: battle.history
  }, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "quimeraria-entrenamiento.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// En pantallas táctiles, mantener pulsada una criatura de la formación abre su ficha.
let pressTimer = null, pressStart = null, pressed = false;
const cancelPress = () => { clearTimeout(pressTimer); pressTimer = null; };
root.addEventListener("pointerdown", event => {
  const slot = event.target.closest(".slot-wrap [data-slot]");
  if (!slot || event.pointerType === "mouse") return;
  pressStart = [event.clientX, event.clientY];
  cancelPress();
  pressTimer = setTimeout(() => {
    const entry = ui.slots[Number(slot.dataset.slot)];
    if (!entry) return;
    pressed = true;
    navigator.vibrate?.(12);
    showDetails(entry.profile,"player",entry);
  }, 480);
});
root.addEventListener("pointermove", event => {
  if (pressTimer && pressStart && Math.hypot(event.clientX - pressStart[0], event.clientY - pressStart[1]) > 10) cancelPress();
});
for (const type of ["pointerup", "pointercancel", "pointerleave"]) root.addEventListener(type, cancelPress);
root.addEventListener("contextmenu", event => { if (event.target.closest(".slot-wrap")) event.preventDefault(); });

root.addEventListener("click", event => {
  const el = event.target.closest("button");
  if (!el) return;
  if (pressed) { pressed = false; if (el.dataset.slot !== undefined) return; }
  if (el.dataset.pick) { place(el.dataset.pick); return; }
  if (el.dataset.details) {
    const entry = roster.find(row => row.card.id === el.dataset.details);
    if (entry) showDetails(entry.copies[0].profile,"player",entry.copies[0],true);
    return;
  }
  if (el.dataset.slot !== undefined) { selectSlot(Number(el.dataset.slot)); return; }
  if (el.dataset.unit) { chooseUnit(el.dataset.unit); return; }
  if (el.dataset.battleSlot !== undefined) return;
  switch (el.dataset.camp) {
    case "arena-lobby": renderLobby(); break;
    case "arena-edit": {
      syncRoster();
      chooseArena(arenaOffers(game).board[0].id);
      break;
    }
    case "arena-care": {
      el.disabled = true;
      const match = el.dataset.id;
      saveArena(current=>{
        const item = current.arena?.history.find(result=>result.id===match);
        return item ? healCopies(current,item.health.map(row=>row.copyId)) : { ok:false,error:"El encuentro ya no está en el historial." };
      }).then(result=>{
        ui.careMessage = result.ok ? `Escuadra curada por ${result.cost} óbolos.` : result.error;
        const status = el.closest(".arena-aftercare")?.querySelector("[role=status]");
        if (status) status.textContent = ui.careMessage;
        if (!result.ok) el.disabled = false;
      });
      break;
    }
    case "arena-pick": chooseArena(el.dataset.id); break;
    case "arena-resume": resumeArena(); break;
    case "arena-foe": {
      const profile = prepareCombatant(arenaCard(el.dataset.id),ARENA_RULES);
      if (profile) showDetails(profile,"enemy");
      break;
    }
    case "arena-withdraw":
      if (confirm("Abandonar cuenta como derrota. ¿Cerrar este encuentro?")) {
        saveArena(current=>withdrawArena(current,activeArenaId)).then(result=>{
          message = result.ok ? "Encuentro cerrado · "+result.receipt.delta+" puntos." : result.error;
          renderLobby();
        });
      }
      break;
    case "slot-remove": {
      const index = Number(el.dataset.index);
      ui.slots[index] = null;
      ui.selected = null;
      saveFormation();
      message = "";
      showFormation();
      showRoster();
      break;
    }
    case "slot-info": {
      const entry = ui.slots[Number(el.dataset.index)];
      if (entry) showDetails(entry.profile,"player",entry);
      break;
    }
    case "squad-load": loadSquad(Number(el.dataset.squad)); break;
    case "squad-save": storeSquad(); break;
    case "squad-rename": {
      const name = prompt("Nombre del escuadrón (máximo 24 letras)", game.squads[ui.squad].name);
      if (name !== null) storeSquad(name);
      break;
    }
    case "previous-page":
    case "next-page":
      ui.page += el.dataset.camp === "previous-page" ? -1 : 1;
      showRoster();
      root.querySelector("#camp-roster").scrollTop = 0;
      break;
    case "start":
    case "reset":
      el.disabled = true;
      begin();
      break;
    case "exit":
      returnToBuilder();
      break;
    case "next":
      audio.unlock();
      nextRound();
      break;
    case "auto":
      audio.unlock();
      ui.auto = !ui.auto;
      if (ui.auto) nextRound();
      else clearTimeout(autoTimer);
      updateBattlePanels();
      break;
    case "instant":
      resumeOnCancel = ui.auto;
      ui.auto = false;
      clearTimeout(autoTimer);
      updateBattlePanels();
      instantDialog.returnValue = "cancel";
      instantDialog.showModal();
      break;
    case "mute":
      ui.muted = !ui.muted;
      if (ui.muted) audio.stop();
      else audio.unlock();
      el.setAttribute("aria-pressed",String(ui.muted));
      el.textContent = ui.muted ? "Activar sonido" : "Silenciar";
      savePreferences();
      break;
    case "tactic":
      if (!ui.busy) arm(el.dataset.tactic);
      break;
    case "clear":
      battle = clearOrders(battle);
      ui.armed = null;
      message = "";
      updateBattlePanels();
      break;
    case "unit-details": {
      const unit = battle.units.find(value => value.id === el.dataset.id);
      if (unit) showDetails(unit, unit.side);
      break;
    }
    case "export":
      exportReport();
      break;
  }
});

function updateFilter(event) {
  const id = event.target.id.replace("camp-", "");
  if (Object.hasOwn(ui.filters, id)) {
    ui.filters[id] = event.target.value;
    if (id === "sort" || id === "direction") writeCardOrder({ by:ui.filters.sort,direction:ui.filters.direction });
    try { sessionStorage.setItem(rosterKey,JSON.stringify(ui.filters)); } catch { /* Sesión sin almacenamiento. */ }
    ui.page = 0;
    showRoster();
  }
}

document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || dialog.open || instantDialog.open) return;
  if (screen === "builder" && ui.selected !== null) {
    ui.selected = null;
    showFormation();
  } else if (screen === "battle" && ui.armed) {
    ui.armed = null;
    message = "Selección cancelada.";
    updateBattlePanels();
  }
});

root.addEventListener("input", event => {
  if (event.target.id === "camp-search") updateFilter(event);
});
root.addEventListener("change", event => {
  const id = event.target.id.replace("camp-", "");
  if (id !== "search") updateFilter(event);
  if (id === "difficulty" || id === "scout") {
    ui[id] = event.target.value;
    showFormation();
  }
  if (id === "seed") ui.seed = Number(event.target.value) >>> 0;
  if (id === "speed") {
    ui.speed = Number(event.target.value);
    root.querySelector("#scene").style.setProperty("--pace", 1 / ui.speed);
    savePreferences();
  }
  if (id === "quality") {
    ui.quality = event.target.value;
    root.querySelector("#scene").dataset.quality = animationQuality();
    savePreferences();
  }
});
root.addEventListener("input",event => {
  if (event.target.id !== "camp-volume") return;
  ui.volume = Number(event.target.value);
  if (ui.volume === 0) audio.stop();
  else audio.unlock();
  savePreferences();
});
instantDialog.addEventListener("close",() => {
  if (screen !== "battle") return;
  if (instantDialog.returnValue === "resolve") {
    ui.instant = true;
    if (!ui.busy) resolveInstantly();
  } else if (resumeOnCancel) {
    ui.auto = true;
    updateBattlePanels();
    nextRound();
  }
});
root.addEventListener("toggle", event => {
  if (event.target.parentElement?.classList.contains("filters-wrap")) ui.filtersOpen = event.target.open;
  if (event.target.classList.contains("seed")) ui.seedOpen = event.target.open;
}, true);
dialog.addEventListener("change",event=>{
  if (event.target.id!=="camp-copy-picker") return;
  const copy = roster.find(item=>item.card.id===event.target.dataset.card)?.copies.find(item=>item.copyId===event.target.value);
  if (copy) {
    showDetails(copy.profile,"player",copy,true);
    dialog.querySelector("#camp-copy-picker")?.focus();
  }
});
dialog.addEventListener("click", event => {
  const exact = event.target.closest("[data-exact-copy]");
  if (exact) {
    dialog.close();
    place(exact.dataset.card,exact.dataset.exactCopy);
  }
  if (event.target.closest('[data-camp="close-detail"]') || event.target === dialog) dialog.close();
});
window.addEventListener("storage", event => {
  if (event.key===saveKey) nav.update(section,readTrainingGame().coins);
  if (event.key===preferenceKey) Object.assign(ui,presentationPreferences());
  if (event.key === saveKey && arenaMode && screen === "lobby") renderLobby(false);
  if (event.key === saveKey && screen === "builder") {
    syncRoster();
    renderBuilder();
  }
});
window.addEventListener("pagehide",() => { interrupt(); audio.suspend(); });
window.addEventListener("pageshow", event => {
  if (!event.persisted) return;
  nav.update(section,readTrainingGame().coins);
  if (screen==="battle") arenaMode ? renderLobby() : returnToBuilder();
  else if (screen==="lobby") renderLobby(false);
  else if (screen==="builder") { syncRoster(); renderBuilder(); }
});
reduce.addEventListener("change", () => {
  const scene = root.querySelector("#scene");
  if (scene) scene.dataset.quality = animationQuality();
});
if (arenaMode) renderLobby(false);
else renderBuilder();
