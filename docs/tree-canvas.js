// Lienzo del árbol de evoluciones: nodos unidos por líneas que se arrastran con
// el ratón o con el dedo, y se acercan con la rueda, con pellizco o con botones.

const NODE = { focus: [150, 168], ancestor: [164, 60], partner: [178, 64], result: [44, 44],
  form: [178, 60], pending: [136, 40], rest: [190, 44] };
const COLUMN = { ancestor: 200, partner: 270, result: 228 };
const ROW = 84;
const RESULT_GAP = 52;
// Modo «Todas las ramas»: columnas en cascada y filas que crecen con cada rama.
const BRANCH_GAP = 64;
const BRANCH_ROW = 72;
const SMALL_ROW = 54;

const escape = value => String(value ?? "").replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);

// Calcula las posiciones: antepasados a la izquierda, la carta en el centro,
// las parejas en columna y sus formas posibles a la derecha.
export function treeLayout(tree, rows) {
  const nodes = [];
  const links = [];
  const height = Math.max(1, rows.length) * ROW;
  // La carta queda cerca de las primeras parejas, que son las ya descubiertas.
  const focusY = Math.max(Math.min(height / 2, ROW * 2.5), NODE.focus[1] / 2 + 10);
  const focus = { id: "focus", kind: "focus", card: tree.card, x: 0, y: focusY };
  nodes.push(focus);
  const ancestors = (list, child, depth, span) => {
    if (!list?.length || depth > 3) return;
    list.forEach((entry, index) => {
      const offset = list.length === 1 ? 0 : (index - (list.length - 1) / 2) * span;
      const node = { id: `ancestor-${depth}-${child.id}-${index}`, kind: "ancestor", card: entry.card,
        x: -depth * COLUMN.ancestor - NODE.ancestor[0] / 2, y: child.y + offset };
      nodes.push(node);
      links.push({ from: node, to: child, kind: "ancestry" });
      ancestors(entry.parents, node, depth + 1, Math.max(36, span / 2));
    });
  };
  ancestors(tree.ancestors, focus, 1, 150);
  rows.forEach((row, index) => {
    const y = ROW / 2 + index * ROW;
    const partner = { id: `partner-${index}`, kind: "partner", row, x: COLUMN.partner, y };
    nodes.push(partner);
    links.push({ from: focus, to: partner, kind: row.found ? "found" : row.visible ? "hinted" : "hidden" });
    row.results.forEach((result, position) => {
      const node = { id: `result-${index}-${position}`, kind: "result", result, row, x: COLUMN.partner + NODE.partner[0] + COLUMN.result / 2 + position * RESULT_GAP, y };
      nodes.push(node);
      if (!position) links.push({ from: partner, to: node, kind: result.known ? "found" : "hidden" });
    });
  });
  const xs = nodes.map(node => node.x), widths = nodes.map(node => node.x + NODE[node.kind][0]);
  const bounds = { left: Math.min(...xs) - 40, right: Math.max(...widths) + 40, top: -20,
    bottom: Math.max(height, focusY + NODE.focus[1] / 2) + 40 };
  const contentTop = Math.min(...nodes.map(node => node.y - NODE[node.kind][1] / 2));
  return { nodes, links, bounds, focus, contentTop };
}

// Cada forma ocupa un bloque tan alto como sus ramas abiertas; la forma queda
// centrada en su bloque, y sus parejas y resultados se apilan a la derecha.
export function branchLayout(tree, isOpen = () => true) {
  const nodes = [];
  const links = [];
  const heights = new Map();
  const open = branch => branch.depth === 0 || (branch.pairs.length > 0 && isOpen(branch));
  const pairHeight = pair => Math.max(BRANCH_ROW,
    pair.branches.reduce((sum, child) => sum + measure(child), 0) + (pair.pending ? SMALL_ROW : 0));
  const children = branch => open(branch)
    ? branch.pairs.reduce((sum, pair) => sum + pairHeight(pair), 0) + (branch.rest ? SMALL_ROW : 0) : 0;
  function measure(branch) {
    if (!heights.has(branch)) heights.set(branch, Math.max(branch.depth ? BRANCH_ROW : NODE.focus[1] + 24, children(branch)));
    return heights.get(branch);
  }
  const rootHeight = measure(tree.root);
  const focus = { id: "focus", kind: "focus", card: tree.card, x: 0, y: rootHeight / 2 };
  nodes.push(focus);
  const place = (branch, node, top) => {
    if (!open(branch)) return;
    const x = node.x + NODE[node.kind][0] + BRANCH_GAP;
    let y = top + (measure(branch) - children(branch)) / 2;
    branch.pairs.forEach((pair, index) => {
      const height = pairHeight(pair);
      const partner = { id: `pair-${branch.card.id}-${index}`, kind: "partner", row: pair, x, y: y + height / 2, owner: branch.card.id };
      nodes.push(partner);
      links.push({ from: node, to: partner, kind: "found" });
      const inner = pair.branches.reduce((sum, child) => sum + measure(child), 0) + (pair.pending ? SMALL_ROW : 0);
      let cursor = y + (height - inner) / 2;
      const column = x + NODE.partner[0] + BRANCH_GAP;
      for (const child of pair.branches) {
        const block = measure(child);
        const form = { id: `form-${child.card.id}`, kind: "form", branch: child, open: open(child), x: column, y: cursor + block / 2 };
        nodes.push(form);
        links.push({ from: partner, to: form, kind: "found" });
        place(child, form, cursor);
        cursor += block;
      }
      if (pair.pending) {
        const pending = { id: `pending-${branch.card.id}-${index}`, kind: "pending", row: pair, x: column, y: cursor + SMALL_ROW / 2 };
        nodes.push(pending);
        links.push({ from: partner, to: pending, kind: "hidden" });
      }
      y += height;
    });
    if (branch.rest) {
      const rest = { id: `rest-${branch.card.id}`, kind: "rest", branch, x, y: y + SMALL_ROW / 2 };
      nodes.push(rest);
      links.push({ from: node, to: rest, kind: "hidden" });
    }
  };
  place(tree.root, focus, 0);
  const ancestors = (list, child, depth, span) => {
    if (!list?.length || depth > 3) return;
    list.forEach((entry, index) => {
      const offset = list.length === 1 ? 0 : (index - (list.length - 1) / 2) * span;
      const node = { id: `ancestor-${depth}-${child.id}-${index}`, kind: "ancestor", card: entry.card,
        x: -depth * COLUMN.ancestor - NODE.ancestor[0] / 2, y: child.y + offset };
      nodes.push(node);
      links.push({ from: node, to: child, kind: "ancestry" });
      ancestors(entry.parents, node, depth + 1, Math.max(36, span / 2));
    });
  };
  ancestors(tree.ancestors, focus, 1, 150);
  const xs = nodes.map(node => node.x), widths = nodes.map(node => node.x + NODE[node.kind][0]);
  const tops = nodes.map(node => node.y - NODE[node.kind][1] / 2), bottoms = nodes.map(node => node.y + NODE[node.kind][1] / 2);
  const bounds = { left: Math.min(...xs) - 40, right: Math.max(...widths) + 40, top: Math.min(...tops) - 30, bottom: Math.max(...bottoms) + 40 };
  // Al centrar, la vista empieza en la carta aunque el árbol sea muy alto.
  return { nodes, links, bounds, focus, contentTop: focus.y - NODE.focus[1] / 2 };
}

const anchor = (node, side) => {
  const [width] = NODE[node.kind];
  return { x: node.x + (side === "right" ? width : 0), y: node.y };
};

function path(link) {
  const start = anchor(link.from, "right"), end = anchor(link.to, "left");
  const bend = Math.max(30, (end.x - start.x) * .5);
  return `M${start.x},${start.y} C${start.x + bend},${start.y} ${end.x - bend},${end.y} ${end.x},${end.y}`;
}

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

// Los retratos generados cuestan pintarlos; «portrait» devuelve { deferred }
// para ellos y el lienzo los pinta cuando entran en la vista.
function face(card, node, { portrait, sigil }, fallback = `<span class="tree-sigil">${sigil(card)}</span>`) {
  const src = portrait(card.id);
  if (src && typeof src === "object") {
    const [width] = NODE[node.kind];
    return { attr: ` data-tree-portrait="${escape(card.id)}" data-wx="${Math.round(node.x + width / 2)}" data-wy="${Math.round(node.y)}"`, inner: fallback };
  }
  return { attr: "", inner: src ? `<img src="${escape(src)}" alt="" loading="lazy" draggable="false">` : fallback };
}

function nodeMarkup(node, options) {
  const { hints, owner } = options;
  const [width, height] = NODE[node.kind];
  const style = `left:${node.x}px;top:${node.y - height / 2}px;width:${width}px;height:${height}px`;
  if (node.kind === "form") {
    const { card, pairs, descendants, final, rest } = node.branch;
    const art = face(card, node, options);
    const meta = final ? `G${card.generation} · final del linaje` : pairs.length
      ? `G${card.generation} · ${plural(descendants, "descendiente", "descendientes")}` : `G${card.generation} · ${rest} por probar`;
    const fold = pairs.length ? `<button type="button" class="tree-fold" data-action="tree-fold" data-id="${escape(card.id)}" data-card="${escape(owner)}" aria-expanded="${node.open}"
      title="${node.open ? "Plegar esta rama" : "Desplegar esta rama"}" aria-label="${node.open ? "Plegar" : "Desplegar"} la rama de ${escape(card.name)}">${node.open ? "−" : `+${descendants}`}</button>` : "";
    return `<div class="tree-card form${pairs.length && !node.open ? " folded" : ""}" style="${style}" data-node="${escape(card.id)}">
      <button type="button" class="tree-form-open" data-action="card-open" data-id="${escape(card.id)}" data-tab="arbol" title="Ver el árbol de ${escape(card.name)}">
        <span class="tree-face"${art.attr}>${art.inner}</span><span class="tree-label"><strong>${escape(card.name)}</strong><small>${meta}</small></span></button>${fold}</div>`;
  }
  if (node.kind === "pending") {
    const dots = node.row.results.filter(result => !result.known).map(result => `<i class="${result.quality}"></i>`).join("");
    return `<span class="tree-pending" style="${style}" title="Formas de esta pareja que aún no descubres"><span class="tree-dots">${dots}</span>${node.row.pending} por descubrir</span>`;
  }
  if (node.kind === "rest") {
    const { card, rest } = node.branch;
    return `<button type="button" class="tree-rest" style="${style}" data-action="tree-direct" data-id="${escape(card.id)}" title="Ver todas las parejas posibles en «Directas»">
      <strong>+${rest}</strong> ${rest === 1 ? "pareja" : "parejas"} por descubrir</button>`;
  }
  if (node.kind === "result") {
    const { result } = node;
    if (result.known) {
      const art = face({ id: result.id }, node, options, "✧");
      return `<button type="button" class="tree-chip known ${result.quality}" style="${style}" data-action="card-open" data-id="${escape(result.id)}" data-tab="ficha" title="${escape(result.name)}"${art.attr}>
        ${art.inner}</button>`;
    }
    return `<span class="tree-chip ${result.quality}" style="${style}" title="Forma por descubrir"><i></i></span>`;
  }
  const card = node.kind === "partner" ? node.row.partner : node.card;
  const visible = node.kind !== "partner" || node.row.visible;
  const art = face(card, node, options);
  if (node.kind === "partner") {
    const { row } = node;
    const label = visible ? escape(card.name) : "???";
    const meta = `${row.found}/${row.total} formas${row.hinted ? " · pista" : ""}`;
    const inner = `<span class="tree-face${visible ? "" : " hidden"}"${art.attr}>${art.inner}</span><span class="tree-label"><strong>${label}</strong><small>${meta}</small></span>`;
    return visible
      ? `<button type="button" class="tree-card partner" style="${style}" data-action="card-open" data-id="${escape(card.id)}" data-tab="arbol">${inner}</button>`
      : `<div class="tree-card partner hidden" style="${style}">${inner}
          <button type="button" class="tree-hint-dot" data-action="use-hint" data-id="${escape(card.id)}" data-card="${escape(owner)}" ${hints ? "" : "disabled"} title="${hints ? "Usar una pista para revelar esta carta" : "No tienes pistas"}" aria-label="Usar pista">✧</button></div>`;
  }
  const action = node.kind === "focus" ? "" : `data-action="card-open" data-id="${escape(card.id)}" data-tab="arbol"`;
  return `<${node.kind === "focus" ? "div" : "button type=\"button\""} class="tree-card ${node.kind}" style="${style}" ${action}>
    <span class="tree-face"${art.attr}>${art.inner}</span><span class="tree-label"><strong>${escape(card.name)}</strong><small>G${card.generation}</small></span></${node.kind === "focus" ? "div" : "button"}>`;
}

export function treeCanvasMarkup(layout, options) {
  const { bounds } = layout;
  const width = bounds.right - bounds.left, height = bounds.bottom - bounds.top;
  return `<div class="tree-viewport" tabindex="0" aria-label="Árbol de evoluciones. Arrastra para moverte y usa la rueda o pellizca para acercar.">
    <div class="tree-world" style="width:${width}px;height:${height}px" data-left="${bounds.left}" data-top="${bounds.top}">
      <svg class="tree-links" width="${width}" height="${height}" viewBox="${bounds.left} ${bounds.top} ${width} ${height}" aria-hidden="true">
        ${layout.links.map(link => `<path class="tree-link ${link.kind}" d="${path(link)}"/>`).join("")}
      </svg>
      <div class="tree-nodes" style="transform:translate(${-bounds.left}px,${-bounds.top}px)">${layout.nodes.map(node => nodeMarkup(node, options)).join("")}</div>
    </div>
    <div class="tree-zoom" role="group" aria-label="Zoom">
      <button type="button" data-tree-zoom="in" aria-label="Acercar">+</button>
      <button type="button" data-tree-zoom="out" aria-label="Alejar">−</button>
      <button type="button" data-tree-zoom="center" aria-label="Volver a la carta" title="Volver a la carta">◎</button>
      <button type="button" data-tree-zoom="fit" aria-label="Ver todo el árbol" title="Ver todo el árbol">⤢</button>
    </div>
  </div>`;
}

// Arrastre, rueda, pellizco y botones. Un arrastre de más de 6 px anula el clic.
// Con «restore» se conserva la vista anterior y, si se indica, el nodo tocado
// queda en el mismo sitio de la pantalla aunque el árbol cambie de forma.
export function mountTreeCanvas(viewport, focus, contentTop = focus.y, { restore = null, paint = null } = {}) {
  const world = viewport.querySelector(".tree-world");
  if (!world) return null;
  const left = Number(world.dataset.left), top = Number(world.dataset.top);
  const view = { x: 0, y: 0, scale: 1 };
  // Retratos pendientes: se pintan los que están a la vista, unos pocos por
  // cuadro para no congelar la pantalla. Muy alejado no se pinta ninguno.
  const pending = paint ? [...viewport.querySelectorAll("[data-tree-portrait]")] : [];
  let painting = false;
  const visible = target => {
    const x = view.x + (Number(target.dataset.wx) - left) * view.scale;
    const y = view.y + (Number(target.dataset.wy) - top) * view.scale;
    const margin = 120;
    return x > -margin && y > -margin && x < viewport.clientWidth + margin && y < viewport.clientHeight + margin;
  };
  const paintStep = () => {
    painting = false;
    if (!pending.length || view.scale < .3 || !viewport.isConnected) return;
    const started = performance.now();
    let waiting = false;
    for (let index = 0; index < pending.length; index += 1) {
      if (!visible(pending[index])) continue;
      if (performance.now() - started > 12) { waiting = true; break; }
      paint(pending[index]);
      pending.splice(index, 1);
      index -= 1;
    }
    if (waiting) schedulePaint();
  };
  const schedulePaint = () => {
    if (painting || !pending.length) return;
    painting = true;
    requestAnimationFrame(paintStep);
  };
  const apply = () => { world.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.scale})`; schedulePaint(); };
  // Deja la carta a un tercio del ancho para ver a la vez antepasados y parejas.
  const center = () => {
    const box = viewport.getBoundingClientRect();
    view.scale = Math.min(1, Math.max(.5, box.width / 820));
    // Si hay antepasados, el más lejano queda visible en el borde izquierdo.
    view.x = Math.max(box.width * .3 - (focus.x - left + NODE.focus[0] / 2) * view.scale, 16 - 40 * view.scale);
    // La primera fila siempre queda a la vista.
    view.y = Math.max(Math.min(box.height * .4, 150) - (focus.y - top) * view.scale, 12 - (contentTop - top) * view.scale);
    apply();
  };
  // Encuadra el árbol completo dentro de la ventana.
  const fit = () => {
    const box = viewport.getBoundingClientRect();
    const width = world.offsetWidth, height = world.offsetHeight;
    view.scale = Math.min(1, Math.max(.15, Math.min((box.width - 24) / width, (box.height - 24) / height)));
    view.x = (box.width - width * view.scale) / 2;
    view.y = Math.max(12, (box.height - height * view.scale) / 2);
    apply();
  };
  const zoom = (factor, clientX, clientY) => {
    const box = viewport.getBoundingClientRect();
    const px = (clientX ?? box.left + box.width / 2) - box.left, py = (clientY ?? box.top + box.height / 2) - box.top;
    const next = Math.min(2.2, Math.max(.15, view.scale * factor));
    view.x = px - (px - view.x) * next / view.scale;
    view.y = py - (py - view.y) * next / view.scale;
    view.scale = next;
    apply();
  };
  const pointers = new Map();
  let start = null, moved = false, pinch = null;
  const down = event => {
    if (event.target.closest(".tree-zoom")) return;
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
    if (pointers.size === 1) { start = { x: event.clientX, y: event.clientY, vx: view.x, vy: view.y }; moved = false; }
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { distance: Math.hypot(a[0] - b[0], a[1] - b[1]), scale: view.scale };
    }
  };
  const move = event => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
    if (pointers.size === 2 && pinch) {
      const [a, b] = [...pointers.values()];
      const distance = Math.hypot(a[0] - b[0], a[1] - b[1]);
      zoom(pinch.scale * distance / pinch.distance / view.scale, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      moved = true;
      return;
    }
    if (!start) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (!moved && Math.hypot(dx, dy) > 6) {
      moved = true;
      try { viewport.setPointerCapture(event.pointerId); } catch { /* El puntero ya se soltó. */ }
      viewport.classList.add("dragging");
    }
    if (moved) { view.x = start.vx + dx; view.y = start.vy + dy; apply(); }
  };
  const up = event => {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) pinch = null;
    if (!pointers.size) { start = null; viewport.classList.remove("dragging"); }
  };
  const click = event => {
    const control = event.target.closest("[data-tree-zoom]");
    if (control) {
      event.stopPropagation();
      const kind = control.dataset.treeZoom;
      if (kind === "center") center();
      else if (kind === "fit") fit();
      else zoom(kind === "in" ? 1.25 : .8);
      return;
    }
    if (moved) { event.stopPropagation(); event.preventDefault(); moved = false; }
  };
  const wheel = event => {
    event.preventDefault();
    zoom(event.deltaY < 0 ? 1.12 : .89, event.clientX, event.clientY);
  };
  const keys = event => {
    const step = 60;
    const moves = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (moves[event.key]) { view.x += moves[event.key][0]; view.y += moves[event.key][1]; apply(); event.preventDefault(); }
    if (event.key === "+" || event.key === "=") zoom(1.2);
    if (event.key === "-") zoom(.83);
  };
  viewport.addEventListener("pointerdown", down);
  viewport.addEventListener("pointermove", move);
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) viewport.addEventListener(type, up);
  viewport.addEventListener("click", click, true);
  viewport.addEventListener("wheel", wheel, { passive: false });
  viewport.addEventListener("keydown", keys);
  const restoreView = () => {
    Object.assign(view, restore.view);
    apply();
    const anchorNode = restore.anchor && viewport.querySelector(`[data-node="${CSS.escape(restore.anchor.id)}"]`);
    if (anchorNode) {
      const box = anchorNode.getBoundingClientRect();
      view.x += restore.anchor.left - box.left;
      view.y += restore.anchor.top - box.top;
      apply();
    }
  };
  requestAnimationFrame(restore?.view ? restoreView : center);
  return { center, fit, view: () => ({ ...view }) };
}
