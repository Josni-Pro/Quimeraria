// Efectos visuales de la Arena. Cada habilidad elige qué se lanza (trayecto) y
// qué aparece sobre el blanco (impacto) según su intención y según quién la usa:
// un alquimista lanza pociones, un hechicero un rayo, una médica vendas, una
// bestia deja zarpazos y un guerrero un golpe seco.

export const VFX_COLORS = Object.freeze({
  heal: "#7dffa8", cleanse: "#f2f7c4", shield: "#8fc8ff", forge: "#ffc27a", buff: "#ffd77a", reagent: "#d4f27a",
  claws: "#ff7a7a", bite: "#ff9a86", horn: "#ffd2a0", impact: "#ffe3b0", lash: "#c79bff", blade: "#f4f2ff",
  arrow: "#fadc9e", fire: "#ff9e54", water: "#8de4ef", wind: "#a5ecb7", lightning: "#b6d6ff", divine: "#ffe79e",
  arcane: "#d5b3ff", earth: "#c9a46a", ink: "#9a7fd6", poison: "#a7e86f", alchemy: "#c78bff", stun: "#ffe680"
});

const HEAVY = new Set(["stun", "guardBreak", "direct", "push"]);
const RANGED = new Set(["bolt", "piercing", "volley"]);

const healTravel = { alchemy: "potion", magic: "beam", medic: "bandage", water: "droplets", embers: "embers", song: "notes" };
const guardTravel = { alchemy: "potion", magic: "beam", song: "notes", water: "droplets", embers: "embers" };

// actor: { caster, strike, element } leído de la carta en la escena.
export function resolveVfx(skill, actor = {}, changes = [], selfTarget = false) {
  const caster = actor.caster ?? "mundane";
  const strike = actor.strike ?? "impact";
  const element = actor.element || null;
  const statuses = changes.filter(event => event.type === "status").map(event => event.effect);
  const base = { travel: "none", impact: "impact", color: VFX_COLORS.impact, glow: "attack", heavy: false, sound: skill.visual, statuses };

  if (skill.intent === "heal" || skill.intent === "cleanse") {
    const cleanse = skill.intent === "cleanse" || skill.effects.some(effect => effect.type === "cleanse");
    const mundane = !healTravel[caster] || caster === "medic";
    return { ...base, glow: "heal", sound: "heal",
      color: caster === "embers" ? "#ffcf7a" : VFX_COLORS.heal,
      travel: selfTarget ? "none" : healTravel[caster] ?? "bandage",
      impact: cleanse ? "sparkle" : mundane ? "bandage" : "cross" };
  }

  if (skill.intent === "guard") {
    const forge = skill.id === "forge";
    const wall = ["protect", "intercept", "mass"].includes(skill.id);
    const travel = selfTarget ? "none" : guardTravel[caster] ?? (wall ? "none" : "rally");
    const impact = caster === "alchemy" || caster === "song" ? "bubble"
      : caster === "magic" ? (skill.id === "strategy" ? "shield" : "hex")
      : wall ? "wall" : "shield";
    return { ...base, glow: "shield", sound: "shield", color: forge ? VFX_COLORS.forge : VFX_COLORS.shield,
      travel: forge && !selfTarget ? "none" : travel, impact: forge ? "forge" : impact };
  }

  if (skill.intent === "buff") {
    return { ...base, glow: "buff", sound: "heal", color: skill.id === "reagent" ? VFX_COLORS.reagent : VFX_COLORS.buff,
      travel: selfTarget ? "none" : { alchemy: "potion", magic: "beam", song: "notes" }[caster] ?? "rally", impact: "buff" };
  }

  // Ataques y control.
  const physical = skill.effects.some(effect => effect.type === "damage" && effect.kind === "physical");
  if (physical && RANGED.has(skill.id)) {
    const travel = element === "fire" ? "fireball" : caster === "magic" ? "orb" : "arrow";
    return { ...base, travel, impact: travel === "fireball" ? "flame" : travel === "orb" ? "burst" : "arrowhit",
      color: travel === "fireball" ? VFX_COLORS.fire : travel === "orb" ? VFX_COLORS.arcane : VFX_COLORS.arrow,
      sound: travel === "arrow" ? "arrow" : "magic" };
  }
  if (physical) {
    const heavy = HEAVY.has(skill.id);
    const impact = skill.id === "periodic" && strike !== "lash" ? "bite" : strike;
    const sound = impact === "claws" || impact === "blade" || impact === "lash" ? "slash" : heavy ? "heavy" : "strike";
    return { ...base, travel: skill.visual === "charge" ? "dash" : "none", impact, heavy,
      color: VFX_COLORS[impact] ?? VFX_COLORS.impact, sound,
      double: skill.id === "multi" || skill.id === "volley", element: strike === "impact" && element === "lightning" ? "lightning" : null };
  }

  const visual = skill.visual;
  if (caster === "alchemy" && skill.id === "spark") {
    return { ...base, travel: "potion", impact: "splash", color: VFX_COLORS.alchemy, sound: "magic" };
  }
  if (visual === "fire") return { ...base, travel: "fireball", impact: "flame", color: VFX_COLORS.fire, sound: "fire" };
  if (visual === "lightning") return { ...base, travel: "lightning", impact: "lightning", color: VFX_COLORS.lightning, sound: "lightning" };
  if (visual === "wind") return { ...base, travel: "wind", impact: "swirl", color: VFX_COLORS.wind, sound: "magic" };
  if (visual === "water") {
    const ink = skill.id === "mantle";
    return { ...base, travel: ink ? "none" : "wave", impact: ink ? "ink" : "splash", color: ink ? VFX_COLORS.ink : VFX_COLORS.water, sound: "magic" };
  }
  if (visual === "divine") return { ...base, travel: "none", impact: "holy", color: VFX_COLORS.divine, sound: "magic" };
  if (visual === "earth") return { ...base, travel: "none", impact: "roots", color: VFX_COLORS.earth, sound: "heavy" };
  if (skill.id === "area") return { ...base, travel: "none", impact: "shockwave", color: element ? VFX_COLORS[element] : VFX_COLORS.arcane, sound: "magic" };
  // Pulso y brecha arcana: un orbe del color del elemento de quien lo lanza.
  const color = element ? VFX_COLORS[element] : VFX_COLORS.arcane;
  return { ...base, travel: element === "fire" ? "fireball" : "orb", impact: skill.id === "weaken" ? "arcane" : "burst", color, sound: "magic" };
}

// Efectos de ronda sin habilidad: venenos, quemaduras, regeneración, aturdimiento.
export function secondaryVfx(event) {
  if (event.type === "heal") return { impact: "cross", color: VFX_COLORS.heal };
  if (event.type === "damage") {
    if (event.kind === "burn") return { impact: "flame", color: VFX_COLORS.fire };
    if (event.kind === "poison") return { impact: "bubbles", color: VFX_COLORS.poison };
    return { impact: "impact", color: VFX_COLORS.impact };
  }
  if (event.type === "shield" || event.effect === "guard") return { impact: "shield", color: VFX_COLORS.shield };
  if (event.type === "skip" || event.effect === "stun") return { impact: "stars", color: VFX_COLORS.stun };
  if (event.type === "move") return { impact: "move", color: "#b5d8c6" };
  return null;
}

/* ---------- Dibujo ---------- */

const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => 1 - (1 - t) ** 3;
const pop = t => t < .3 ? ease(t / .3) * 1.12 : 1.12 - .12 * ease((t - .3) / .7);

function line(ctx, points, width) {
  ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
}

function ring(ctx, x, y, rx, ry, width, start = 0, end = Math.PI * 2) {
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, start, end);
  ctx.stroke();
}

function glowDisc(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "transparent");
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function arcPoint(from, to, t, lift) {
  return { x: lerp(from.x, to.x, t), y: lerp(from.y, to.y, t) - Math.sin(Math.PI * t) * lift };
}

function flask(ctx, x, y, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(1.7, 1.7);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 3, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e9f4ff";
  ctx.fillRect(-2.2, -7, 4.4, 6);
  ctx.fillStyle = "#b07a4a";
  ctx.fillRect(-2.8, -9.5, 5.6, 3);
  ctx.fillStyle = "#ffffffaa";
  ctx.beginPath();
  ctx.arc(-2.2, 1.2, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function note(ctx, x, y, size) {
  ctx.beginPath();
  ctx.ellipse(x, y, size, size * .72, -.4, 0, Math.PI * 2);
  ctx.fill();
  line(ctx, [[x + size * .9, y], [x + size * .9, y - size * 3.2], [x + size * 2.2, y - size * 2.4]], 1.6);
}

export function drawTravel(ctx, vfx, from, to, t, quality) {
  const { travel, color } = vfx;
  const x = lerp(from.x, to.x, t), y = lerp(from.y, to.y, t);
  ctx.strokeStyle = ctx.fillStyle = color;
  if (travel === "potion") {
    const at = arcPoint(from, to, t, 46);
    for (let i = 1; i <= 3 && quality === "full"; i++) {
      const trail = arcPoint(from, to, Math.max(0, t - i * .06), 46);
      ctx.globalAlpha = .45 - i * .1;
      ctx.beginPath();
      ctx.arc(trail.x, trail.y + 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    flask(ctx, at.x, at.y, t * Math.PI * 3, color);
  } else if (travel === "beam") {
    ctx.globalAlpha = .55;
    line(ctx, [[from.x, from.y], [x, y]], 9);
    ctx.globalAlpha = .95;
    ctx.strokeStyle = "#ffffff";
    line(ctx, [[from.x, from.y], [x, y]], 2.2);
    glowDisc(ctx, x, y, 16, color, .8);
  } else if (travel === "bandage") {
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    const nx = -(to.y - from.y) / length, ny = (to.x - from.x) / length;
    const points = Array.from({ length: 18 }, (_, i) => {
      const k = i / 17 * t;
      const wave = Math.sin(k * 16) * 8;
      return [lerp(from.x, to.x, k) + nx * wave, lerp(from.y, to.y, k) + ny * wave];
    });
    ctx.strokeStyle = "#f6f1e4";
    line(ctx, points, 6);
    ctx.strokeStyle = color;
    ctx.setLineDash([3, 6]);
    line(ctx, points, 1.6);
    ctx.setLineDash([]);
  } else if (travel === "droplets" || travel === "embers" || travel === "notes") {
    for (let i = 0; i < 6; i++) {
      const k = Math.max(0, Math.min(1, t * 1.3 - i * .1));
      const at = arcPoint(from, to, k, 30 + (i % 3) * 10);
      const side = (i % 2 ? 1 : -1) * (4 + i * 1.5);
      ctx.globalAlpha = .95 - i * .09;
      if (travel === "notes") note(ctx, at.x + side, at.y, 4.4);
      else if (travel === "embers") {
        glowDisc(ctx, at.x + side, at.y, 9, color, .6);
        ctx.beginPath();
        ctx.arc(at.x + side, at.y, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(at.x + side, at.y - 7);
        ctx.quadraticCurveTo(at.x + side + 5, at.y + 1, at.x + side, at.y + 4);
        ctx.quadraticCurveTo(at.x + side - 5, at.y + 1, at.x + side, at.y - 7);
        ctx.fill();
      }
    }
  } else if (travel === "arrow") {
    const back = Math.max(0, t - .22);
    line(ctx, [[lerp(from.x, to.x, back), lerp(from.y, to.y, back)], [x, y]], 2.6);
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    line(ctx, [[x - Math.cos(angle - .5) * 8, y - Math.sin(angle - .5) * 8], [x, y], [x - Math.cos(angle + .5) * 8, y - Math.sin(angle + .5) * 8]], 2.6);
  } else if (travel === "orb" || travel === "fireball") {
    const at = arcPoint(from, to, t, 14);
    glowDisc(ctx, at.x, at.y, travel === "fireball" ? 20 : 16, color, .9);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(at.x, at.y, travel === "fireball" ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (quality === "full") for (let i = 1; i < 6; i++) {
      const trail = arcPoint(from, to, Math.max(0, t - i * .05), 14);
      glowDisc(ctx, trail.x, trail.y, 10 - i, color, .45 - i * .07);
    }
  } else if (travel === "lightning") {
    const zig = Array.from({ length: 9 }, (_, i) => [lerp(from.x, to.x, i / 8 * t),
      lerp(from.y, to.y, i / 8 * t) + (i % 2 ? -9 : 9) * Math.sin(i * 1.7)]);
    line(ctx, zig, 4);
    ctx.strokeStyle = "#fff4d2";
    line(ctx, zig, 1.3);
  } else if (travel === "wave" || travel === "wind") {
    for (let i = 0; i < 3; i++) {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y + i * 5);
      ctx.quadraticCurveTo((from.x + x) / 2, (from.y + y) / 2 - 24 - i * 9, x, y + i * 4);
      ctx.stroke();
    }
  } else if (travel === "rally") {
    for (let i = 0; i < 3; i++) {
      const k = (t * 1.4 + i * .3) % 1;
      ctx.globalAlpha = (1 - k) * .8;
      ring(ctx, from.x, from.y, 12 + k * 34, 7 + k * 16, 2);
    }
  } else if (travel === "dash") {
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    ctx.globalAlpha = .6 * (1 - t);
    for (let i = -2; i <= 2; i++) {
      const ox = Math.cos(angle + Math.PI / 2) * i * 7, oy = Math.sin(angle + Math.PI / 2) * i * 7;
      line(ctx, [[from.x + ox - Math.cos(angle) * 30, from.y + oy - Math.sin(angle) * 30], [from.x + ox - Math.cos(angle) * 8, from.y + oy - Math.sin(angle) * 8]], 1.6);
    }
  }
  ctx.globalAlpha = 1;
}

function cross(ctx, x, y, size, color) {
  const arm = size * .32;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x - arm, y - size, arm * 2, size * 2, arm * .5);
  ctx.roundRect(x - size, y - arm, size * 2, arm * 2, arm * .5);
  ctx.fill();
  ctx.fillStyle = "#ffffffcc";
  ctx.beginPath();
  ctx.roundRect(x - arm * .35, y - size * .78, arm * .7, size * 1.56, arm * .3);
  ctx.fill();
}

function heater(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x - r * .78, y - r * .8);
  ctx.lineTo(x + r * .78, y - r * .8);
  ctx.lineTo(x + r * .78, y - r * .05);
  ctx.quadraticCurveTo(x + r * .7, y + r * .65, x, y + r);
  ctx.quadraticCurveTo(x - r * .7, y + r * .65, x - r * .78, y - r * .05);
  ctx.closePath();
}

function star(ctx, x, y, r, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 ? r * .45 : r;
    const angle = i * Math.PI / points - Math.PI / 2;
    ctx[i ? "lineTo" : "moveTo"](x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  ctx.closePath();
  ctx.fill();
}

// p va de 0 (impacto) a 1 (fin del efecto).
export function drawImpact(ctx, vfx, to, p, quality, scale = 1, index = 0) {
  const { impact, color } = vfx;
  const { x, y } = to;
  const fade = 1 - p;
  const s = scale * (vfx.heavy ? 1.3 : 1);
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.globalAlpha = Math.max(0, fade);

  if (impact === "cross" || impact === "bandage" || impact === "sparkle") {
    glowDisc(ctx, x, y, 44 * s, color, .55 * fade);
    if (impact === "bandage") {
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.strokeStyle = "#f6f1e4";
      const reach = 30 * s * Math.min(1, p * 3);
      line(ctx, [[x - reach, y - reach * .6], [x + reach, y + reach * .6]], 7);
      line(ctx, [[x - reach, y + reach * .6], [x + reach, y - reach * .6]], 7);
      ctx.strokeStyle = "#d9cfb8";
      ctx.setLineDash([2, 5]);
      line(ctx, [[x - reach, y - reach * .6], [x + reach, y + reach * .6]], 1);
      ctx.setLineDash([]);
      ctx.restore();
    }
    ctx.globalAlpha = fade;
    cross(ctx, x, y - p * 18, (impact === "bandage" ? 9 : 14) * s * pop(Math.min(1, p * 1.4)), color);
    if (quality === "full") for (let i = 0; i < 4; i++) {
      ctx.globalAlpha = fade * .8;
      cross(ctx, x + (i - 1.5) * 15 * s, y + 18 - p * (30 + i * 9), 3.2, color);
    }
    if (impact === "sparkle") for (let i = 0; i < 6; i++) {
      const angle = i * 1.05 + p * 2;
      ctx.globalAlpha = fade * (.5 + .5 * Math.sin(p * 12 + i));
      ctx.fillStyle = "#ffffff";
      star(ctx, x + Math.cos(angle) * 28 * s, y + Math.sin(angle) * 20 * s, 4, 4);
    }
  } else if (impact === "shield" || impact === "forge") {
    const r = 26 * s * pop(Math.min(1, p * 1.6));
    glowDisc(ctx, x, y, 46 * s, color, .45 * fade);
    ctx.save();
    ctx.globalAlpha = .35 * fade;
    heater(ctx, x, y, r);
    ctx.fill();
    ctx.globalAlpha = fade;
    heater(ctx, x, y, r);
    ctx.lineWidth = 3;
    ctx.stroke();
    line(ctx, [[x, y - r * .62], [x, y + r * .7]], 1.6);
    ctx.restore();
    if (impact === "forge" && quality !== "minimal") for (let i = 0; i < 8; i++) {
      const angle = i * .8 + 1;
      ctx.globalAlpha = fade;
      ctx.fillRect(x + Math.cos(angle) * (r + p * 20), y + Math.sin(angle) * (r + p * 16) - p * 10, 2, 2);
    }
  } else if (impact === "wall") {
    const rise = ease(Math.min(1, p * 2.2));
    const w = 56 * s, h = 46 * s * rise;
    const top = y + 30 * s - h;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = "#6b5a4acc";
    ctx.fillRect(x - w / 2, top, w, h);
    ctx.strokeStyle = "#d8c3a2";
    ctx.lineWidth = 1.4;
    for (let row = 0; row * 11 < h; row++) {
      const yy = y + 30 * s - row * 11;
      line(ctx, [[x - w / 2, yy], [x + w / 2, yy]], 1.2);
      for (let col = (row % 2) * 9; col < w; col += 18) line(ctx, [[x - w / 2 + col, yy], [x - w / 2 + col, Math.max(top, yy - 11)]], 1.2);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(x - w / 2, top, w, h);
    ctx.restore();
  } else if (impact === "hex" || impact === "bubble") {
    const r = 34 * s * pop(Math.min(1, p * 1.5));
    glowDisc(ctx, x, y, r * 1.2, color, .35 * fade);
    ctx.globalAlpha = fade;
    if (impact === "hex") {
      line(ctx, Array.from({ length: 7 }, (_, i) => [x + Math.cos(i * Math.PI / 3 + Math.PI / 6) * r, y + Math.sin(i * Math.PI / 3 + Math.PI / 6) * r]), 2.6);
      ctx.globalAlpha = fade * .5;
      line(ctx, Array.from({ length: 7 }, (_, i) => [x + Math.cos(i * Math.PI / 3 + Math.PI / 6) * r * .6, y + Math.sin(i * Math.PI / 3 + Math.PI / 6) * r * .6]), 1.4);
    } else {
      ring(ctx, x, y, r, r, 2.4);
      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = fade * .7;
      ctx.beginPath();
      ctx.ellipse(x - r * .38, y - r * .42, r * .16, r * .09, -.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (impact === "buff") {
    glowDisc(ctx, x, y, 40 * s, color, .4 * fade);
    ctx.globalAlpha = fade;
    for (let i = 0; i < 3; i++) {
      const yy = y + 16 - p * 34 - i * 11;
      line(ctx, [[x - 11, yy + 7], [x, yy - 3], [x + 11, yy + 7]], 3.2);
    }
  } else if (impact === "claws") {
    // Tres zarpazos paralelos que se trazan rápido y se desvanecen.
    const draw = Math.min(1, p * 4);
    const len = 40 * s;
    for (let i = -1; i <= 1; i++) {
      const ox = i * 11 * s + (index % 2 ? 6 : 0), offY = i * 4;
      const sx = x - len * .45 + ox, sy = y - len * .55 + offY;
      const ex = sx + len * .7 * draw, ey = sy + len * 1.05 * draw;
      ctx.globalAlpha = fade;
      ctx.strokeStyle = "#5a0b12cc";
      line(ctx, [[sx + 1.5, sy + 1.5], [ex + 1.5, ey + 1.5]], 5.5);
      ctx.strokeStyle = color;
      line(ctx, [[sx, sy], [ex, ey]], 3.6);
      ctx.strokeStyle = "#fff4f0";
      line(ctx, [[sx, sy], [lerp(sx, ex, .7), lerp(sy, ey, .7)]], 1.2);
    }
  } else if (impact === "bite") {
    const close = ease(Math.min(1, p * 3));
    ctx.globalAlpha = fade;
    for (const sign of [-1, 1]) {
      const yy = y + sign * (26 - close * 15) * s;
      const teeth = [];
      for (let i = 0; i <= 6; i++) teeth.push([x - 28 * s + i * 9.3 * s, yy + (i % 2 ? -sign * 9 * s : 0)]);
      line(ctx, teeth, 3);
    }
    glowDisc(ctx, x, y, 22 * s * close, color, .5 * fade);
  } else if (impact === "horn") {
    const thrust = ease(Math.min(1, p * 3));
    ctx.globalAlpha = fade;
    ctx.beginPath();
    ctx.moveTo(x - 30 * s, y + 10 * s);
    ctx.quadraticCurveTo(x - 6 * s, y - 2 * s, x + 10 * s * thrust, y - 22 * s * thrust);
    ctx.quadraticCurveTo(x - 2 * s, y + 4 * s, x - 30 * s, y + 18 * s);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      const angle = -1.2 + i * .45;
      line(ctx, [[x + 8 * s, y - 14 * s], [x + 8 * s + Math.cos(angle) * 26 * s * thrust, y - 14 * s + Math.sin(angle) * 26 * s * thrust]], 1.8);
    }
  } else if (impact === "impact" || impact === "burst" || impact === "arrowhit") {
    const r = (impact === "arrowhit" ? 16 : 26) * s * ease(Math.min(1, p * 2.2));
    glowDisc(ctx, x, y, r * 1.6, color, .55 * fade);
    ctx.globalAlpha = fade;
    ctx.fillStyle = impact === "burst" ? color : "#fff3dc";
    star(ctx, x, y, r, impact === "arrowhit" ? 4 : 8);
    ctx.strokeStyle = color;
    ring(ctx, x, y, r * 1.5 + p * 18, (r * 1.5 + p * 18) * .55, 2);
    if (vfx.heavy) {
      ctx.strokeStyle = "#ffe8c2";
      for (let i = 0; i < 6; i++) {
        const angle = i * 1.04 + .3;
        line(ctx, [[x + Math.cos(angle) * r * .4, y + Math.sin(angle) * r * .4],
          [x + Math.cos(angle) * r * 1.3, y + Math.sin(angle) * r * 1.1], [x + Math.cos(angle + .2) * r * 1.8, y + Math.sin(angle + .2) * r * 1.5]], 1.6);
      }
    }
    if (vfx.element === "lightning") {
      ctx.strokeStyle = VFX_COLORS.lightning;
      line(ctx, [[x - 10, y - 34], [x - 2, y - 14], [x + 8, y - 20], [x - 2, y + 4]], 3);
    }
  } else if (impact === "blade") {
    const draw = Math.min(1, p * 4);
    ctx.globalAlpha = fade;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 34 * s, y - 20 * s);
    ctx.quadraticCurveTo(x, y - 30 * s, x - 34 * s + 70 * s * draw, y + 22 * s * draw);
    ctx.stroke();
  } else if (impact === "lash") {
    const draw = Math.min(1, p * 3);
    ctx.globalAlpha = fade;
    line(ctx, Array.from({ length: 12 }, (_, i) => {
      const k = i / 11 * draw;
      return [x - 36 * s + 72 * s * k, y - 10 + Math.sin(k * 10) * 9 * s];
    }), 4);
  } else if (impact === "flame") {
    glowDisc(ctx, x, y, 40 * s, color, .5 * fade);
    ctx.globalAlpha = fade;
    for (let i = -2; i <= 2; i++) {
      const h = (26 + (2 - Math.abs(i)) * 9) * s * ease(Math.min(1, p * 2));
      ctx.beginPath();
      ctx.moveTo(x + i * 9 - 6, y + 16);
      ctx.quadraticCurveTo(x + i * 9 - 8, y + 16 - h * .6, x + i * 9 + Math.sin(p * 9 + i) * 4, y + 16 - h);
      ctx.quadraticCurveTo(x + i * 9 + 8, y + 16 - h * .5, x + i * 9 + 6, y + 16);
      ctx.fill();
    }
  } else if (impact === "splash" || impact === "ink") {
    ctx.globalAlpha = fade;
    for (let i = 0; i < 3; i++) ring(ctx, x, y + 10, (14 + p * 30) * s + i * 6, (5 + p * 9) * s + i * 2, 2);
    for (let i = 0; i < 7; i++) {
      const angle = -Math.PI * (.15 + i * .1);
      const d = 30 * s * ease(Math.min(1, p * 2));
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * d, y + 4 + Math.sin(angle) * d + p * p * 30, impact === "ink" ? 5 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (impact === "lightning") {
    glowDisc(ctx, x, y, 40 * s, color, .6 * fade);
    ctx.globalAlpha = fade;
    line(ctx, [[x - 6, y - 70], [x + 8, y - 40], [x - 6, y - 30], [x + 10, y - 2], [x - 2, y + 8]], 4.4);
    ctx.strokeStyle = "#ffffff";
    line(ctx, [[x - 6, y - 70], [x + 8, y - 40], [x - 6, y - 30], [x + 10, y - 2], [x - 2, y + 8]], 1.4);
  } else if (impact === "swirl") {
    ctx.globalAlpha = fade;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 40; i++) {
      const angle = i * .4 + p * 8;
      const r = i * .9 * s;
      ctx[i ? "lineTo" : "moveTo"](x + Math.cos(angle) * r, y + Math.sin(angle) * r * .6 - p * 10);
    }
    ctx.stroke();
  } else if (impact === "holy") {
    const g = ctx.createLinearGradient(x, y - 120, x, y + 20);
    g.addColorStop(0, "transparent");
    g.addColorStop(.6, color);
    g.addColorStop(1, "#ffffff");
    ctx.save();
    ctx.globalAlpha = fade * .75;
    ctx.fillStyle = g;
    const w = 26 * s * (1 - p * .4);
    ctx.fillRect(x - w / 2, y - 120, w, 140);
    ctx.restore();
    ctx.globalAlpha = fade;
    ring(ctx, x, y + 18, 30 * s, 8 * s, 2.2);
  } else if (impact === "roots") {
    ctx.globalAlpha = fade;
    for (let i = -2; i <= 2; i++) {
      const h = 40 * s * ease(Math.min(1, p * 2));
      ctx.lineWidth = 3.4 - Math.abs(i) * .5;
      ctx.beginPath();
      ctx.moveTo(x + i * 10, y + 28);
      ctx.bezierCurveTo(x + i * 16, y + 18 - h * .4, x + i * 4, y + 10 - h * .7, x + i * 12, y + 26 - h);
      ctx.stroke();
    }
  } else if (impact === "shockwave") {
    glowDisc(ctx, x, y, 36 * s, color, .4 * fade);
    ctx.globalAlpha = fade;
    for (let i = 0; i < 3; i++) ring(ctx, x, y, (12 + p * 44) * s - i * 8, ((12 + p * 44) * s - i * 8) * .5, 2.6 - i * .6);
  } else if (impact === "arcane") {
    const r = 24 * s * pop(Math.min(1, p * 1.5));
    ctx.globalAlpha = fade;
    line(ctx, [[x, y - r], [x + r * .83, y], [x, y + r], [x - r * .83, y], [x, y - r]], 2.2);
    ring(ctx, x, y, r + 7, r + 4, 1.3);
    for (let i = 0; i < 3; i++) line(ctx, [[x - 12 + i * 10, y - 6], [x - 6 + i * 10, y + 8]], 1.4);
  } else if (impact === "bubbles") {
    ctx.globalAlpha = fade;
    for (let i = 0; i < 5; i++) ring(ctx, x + (i - 2) * 9, y + 10 - p * (20 + i * 7), 3 + i % 2, 3 + i % 2, 1.5);
  } else if (impact === "stars") {
    ctx.globalAlpha = fade;
    for (let i = 0; i < 3; i++) {
      const angle = p * 9 + i * 2.1;
      star(ctx, x + Math.cos(angle) * 18, y - 30 + Math.sin(angle) * 6, 5);
    }
  } else if (impact === "move") {
    ctx.globalAlpha = fade;
    ring(ctx, x, y + 20, 26 * s, 7, 2);
  }
  ctx.globalAlpha = 1;
}

// Marcas de estado que acompañan al impacto: aturdimiento, veneno, quemadura, silencio.
export function drawStatusMarks(ctx, statuses, to, p) {
  for (const status of statuses) {
    if (status === "stun") drawImpact(ctx, { impact: "stars", color: VFX_COLORS.stun }, to, p, "reduced");
    else if (status === "poison") drawImpact(ctx, { impact: "bubbles", color: VFX_COLORS.poison }, to, p, "reduced");
    else if (status === "burn") drawImpact(ctx, { impact: "flame", color: VFX_COLORS.fire }, to, Math.min(1, p + .35), "reduced", .55);
    else if (status === "silence") {
      ctx.strokeStyle = VFX_COLORS.divine;
      ctx.globalAlpha = 1 - p;
      ring(ctx, to.x + 20, to.y - 30, 7, 7, 2);
      line(ctx, [[to.x + 15, to.y - 35], [to.x + 25, to.y - 25]], 2);
      ctx.globalAlpha = 1;
    }
  }
}

// Mandos: cada uno tiene una marca propia y más grande que una habilidad normal.
export const TACTIC_COLORS = Object.freeze({ focus: "#ff6f61", rescue: VFX_COLORS.heal, wall: "#d9c19a", unleash: "#ffd66b" });

// local: 0→1 durante todo el mando; after: 0→1 desde que aterriza.
export function drawTactic(ctx, tactic, to, local, after, landed, quality, index = 0) {
  const { x, y } = to;
  const color = TACTIC_COLORS[tactic];
  ctx.strokeStyle = ctx.fillStyle = color;
  if (tactic === "focus") {
    // Retícula que se cierra sobre el rival marcado.
    const close = ease(Math.min(1, local * 1.8));
    const r = 46 - close * 18;
    ctx.globalAlpha = landed ? Math.max(0, 1 - after * .8) : Math.min(1, local * 3);
    ctx.lineWidth = 2.6;
    ring(ctx, x, y, r, r, 2.6);
    ring(ctx, x, y, r * .45, r * .45, 1.6);
    const spin = local * Math.PI;
    for (let i = 0; i < 4; i++) {
      const a = spin + i * Math.PI / 2;
      line(ctx, [[x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4)], [x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9)]], 2.6);
    }
  } else if (tactic === "rescue") {
    if (!landed) {
      // Columna de luz que baja sobre el aliado.
      ctx.globalAlpha = Math.min(.55, local * 1.6);
      const grad = ctx.createLinearGradient(x, y - 120, x, y + 30);
      grad.addColorStop(0, "#7dffa800");
      grad.addColorStop(1, "#7dffa866");
      ctx.fillStyle = grad;
      ctx.fillRect(x - 18, y - 120, 36, 150);
    } else {
      drawImpact(ctx, { impact: "cross", color }, to, after, quality, 1.75);
      ctx.globalAlpha = Math.max(0, 1 - after);
      ring(ctx, x, y + 6, 22 + after * 40, 9 + after * 14, 2);
    }
  } else if (tactic === "wall") {
    if (landed) {
      drawImpact(ctx, { impact: "wall", color }, to, Math.min(1, after * .85), quality, 1.05);
      drawImpact(ctx, { impact: "shield", color: VFX_COLORS.shield }, to, after, "reduced", 1.1, index);
    } else {
      ctx.globalAlpha = Math.min(.7, local * 2);
      line(ctx, [[x - 34, y + 32], [x + 34, y + 32]], 3);
    }
  } else if (tactic === "unleash") {
    // Aura dorada que crece alrededor de quien va a desatar su especial.
    for (let i = 0; i < 3; i++) {
      const t = (local * 1.4 + i / 3) % 1;
      ctx.globalAlpha = (1 - t) * .8;
      ctx.lineWidth = 2.2;
      ring(ctx, x, y + 14, 16 + t * 44, 6 + t * 16, 2.2);
    }
    if (quality !== "minimal") for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2 + local * 3;
      ctx.globalAlpha = .8 * (1 - local);
      star(ctx, x + Math.cos(a) * 34, y - 10 + Math.sin(a) * 18 - local * 22, 4, 4);
    }
  }
  ctx.globalAlpha = 1;
}
