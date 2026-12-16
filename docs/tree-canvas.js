// Lienzo del árbol de evoluciones: nodos unidos por líneas que se arrastran con
// el ratón o con el dedo, y se acercan con la rueda, con pellizco o con botones.

const NODE = { focus: [150, 168], ancestor: [164, 60], partner: [178, 64], result: [44, 44] };
const COLUMN = { ancestor: 200, partner: 270, result: 228 };
const ROW = 84;
const RESULT_GAP = 52;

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

const anchor = (node, side) => {
  const [width] = NODE[node.kind];
  return { x: node.x + (side === "right" ? width : 0), y: node.y };
};

function path(link) {
  const start = anchor(link.from, "right"), end = anchor(link.to, "left");
  const bend = Math.max(30, (end.x - start.x) * .5);
  return `M${start.x},${start.y} C${start.x + bend},${start.y} ${end.x - bend},${end.y} ${end.x},${end.y}`;
}

function nodeMarkup(node, { portrait, sigil, hints, owner }) {
  const [width, height] = NODE[node.kind];
  const style = `left:${node.x}px;top:${node.y - height / 2}px;width:${width}px;height:${height}px`;
  if (node.kind === "result") {
    const { result } = node;
    if (result.known) {
      const src = portrait(result.id);
      return `<button type="button" class="tree-chip known ${result.quality}" style="${style}" data-action="card-open" data-id="${escape(result.id)}" data-tab="ficha" title="${escape(result.name)}">
        ${src ? `<img src="${escape(src)}" alt="" loading="lazy" draggable="false">` : "✧"}</button>`;
    }
    return `<span class="tree-chip ${result.quality}" style="${style}" title="Forma por descubrir"><i></i></span>`;
  }
  const card = node.kind === "partner" ? node.row.partner : node.card;
  const visible = node.kind !== "partner" || node.row.visible;
  const src = portrait(card.id);
  const face = src ? `<img src="${escape(src)}" alt="" loading="lazy" draggable="false">` : `<span class="tree-sigil">${sigil(card)}</span>`;
  if (node.kind === "partner") {
    const { row } = node;
    const label = visible ? escape(card.name) : "???";
    const meta = `${row.found}/${row.total} formas${row.hinted ? " · pista" : ""}`;
    const inner = `<span class="tree-face${visible ? "" : " hidden"}">${face}</span><span class="tree-label"><strong>${label}</strong><small>${meta}</small></span>`;
    return visible
      ? `<button type="button" class="tree-card partner" style="${style}" data-action="card-open" data-id="${escape(card.id)}" data-tab="arbol">${inner}</button>`
      : `<div class="tree-card partner hidden" style="${style}">${inner}
          <button type="button" class="tree-hint-dot" data-action="use-hint" data-id="${escape(card.id)}" data-card="${escape(owner)}" ${hints ? "" : "disabled"} title="${hints ? "Usar una pista para revelar esta carta" : "No tienes pistas"}" aria-label="Usar pista">✧</button></div>`;
  }
  const action = node.kind === "focus" ? "" : `data-action="card-open" data-id="${escape(card.id)}" data-tab="arbol"`;
  return `<${node.kind === "focus" ? "div" : "button type=\"button\""} class="tree-card ${node.kind}" style="${style}" ${action}>
    <span class="tree-face">${face}</span><span class="tree-label"><strong>${escape(card.name)}</strong><small>G${card.generation}</small></span></${node.kind === "focus" ? "div" : "button"}>`;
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
      <button type="button" data-tree-zoom="center" aria-label="Volver a la carta">◎</button>
    </div>
  </div>`;
}

// Arrastre, rueda, pellizco y botones. Un arrastre de más de 6 px anula el clic.
export function mountTreeCanvas(viewport, focus, contentTop = focus.y) {
  const world = viewport.querySelector(".tree-world");
  if (!world) return () => {};
  const left = Number(world.dataset.left), top = Number(world.dataset.top);
  const view = { x: 0, y: 0, scale: 1 };
  const apply = () => { world.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.scale})`; };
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
  const zoom = (factor, clientX, clientY) => {
    const box = viewport.getBoundingClientRect();
    const px = (clientX ?? box.left + box.width / 2) - box.left, py = (clientY ?? box.top + box.height / 2) - box.top;
    const next = Math.min(2.2, Math.max(.3, view.scale * factor));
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
      if (control.dataset.treeZoom === "center") center();
      else zoom(control.dataset.treeZoom === "in" ? 1.25 : .8);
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
  requestAnimationFrame(center);
  return center;
}
