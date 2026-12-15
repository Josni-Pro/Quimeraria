import { applyPlaybackClip, playbackPlan } from "./training-playback.js";

import { drawImpact, drawStatusMarks, drawTactic, drawTravel, resolveVfx, secondaryVfx, VFX_COLORS } from "./arena-vfx.js";
import { TACTICS } from "./combat/config.js";

const descriptors = { intercept: "Intercepción", cleanse: "Purificación", down: "Incapacitada" };
const ease = t => 1 - (1 - t) ** 3;

function card(scene, id) {
  return id ? scene.querySelector(`[data-unit="${CSS.escape(id)}"]`) : null;
}

function point(stage, element) {
  const at = element?.getBoundingClientRect();
  return at ? { x: at.left + at.width / 2 - stage.left, y: at.top + at.height * .43 - stage.top }
    : { x: stage.width / 2, y: stage.height * .5 };
}

function float(scene, stage, event, duration, motions, quality) {
  const target = card(scene, event.target);
  if (!target) return;
  const location = point(stage,target);
  const type = event.type;
  const number = ["damage", "heal", "shield"].includes(type);
  if (!number && !descriptors[type]) return;
  const node = document.createElement("span");
  node.className = "float-number " + (number ? type : "state");
  node.textContent = type === "damage" ? (event.amount ? "−" + event.amount : "⬟ " + event.absorbed)
    : type === "heal" ? "+" + event.amount : type === "shield" ? "⬟ " + event.amount : descriptors[type];
  node.style.left = `${location.x}px`;
  node.style.top = `${location.y}px`;
  scene.querySelector(".scene-floats").append(node);
  const animation = node.animate(quality === "minimal" ? [
    { opacity: 1 }, { opacity: 1, offset: .72 }, { opacity: 0 }
  ] : [
    { opacity: 0, transform: "translate(-50%, 4px) scale(.88)" },
    { opacity: 1, transform: "translate(-50%, -13px) scale(1.07)", offset: .2 },
    { opacity: 1, transform: "translate(-50%, -26px)", offset: .65 },
    { opacity: 0, transform: "translate(-50%, -43px)" }
  ], { duration, easing: "ease-out" });
  motions.add(animation);
  const clear = () => { node.remove(); motions.delete(animation); };
  animation.finished.then(clear,clear);
}

function floatingChanges(changes) {
  const shown = new Map();
  const numeric = ["damage","heal","shield"];
  for (const event of changes) {
    if (!numeric.includes(event.type) && !descriptors[event.type]) continue;
    const previous = shown.get(event.target);
    if (!previous || numeric.includes(event.type) && !numeric.includes(previous.type)) shown.set(event.target,event);
    else if (previous.type === event.type && typeof event.amount === "number") {
      shown.set(event.target, { ...event, amount: previous.amount + event.amount,
        absorbed: (previous.absorbed ?? 0) + (event.absorbed ?? 0) });
    }
  }
  return shown.values();
}

function visuals(scene, stage, clip) {
  if (clip.tactic) {
    const { tactic, side, target } = clip.tactic;
    const targets = tactic === "wall" ? [...scene.querySelectorAll(`.arena-group.${side} [data-unit]:not(.down)`)]
      : [card(scene,target)].filter(Boolean);
    return { tactic, side, targets, to: targets.map(node => point(stage,node)), visuals: [] };
  }
  if (clip.skill) {
    const actor = card(scene,clip.action.actor);
    const targets = clip.action.targets.map(id => card(scene,id)).filter(Boolean);
    const from = point(stage,actor);
    const to = targets.map(target => point(stage,target));
    const selfTarget = targets.length === 1 && targets[0] === actor;
    const vfx = resolveVfx(clip.skill, actor?.dataset ?? {}, clip.changes, selfTarget);
    return { actor, targets, from, to: to.length ? to : [from], vfx, visual: vfx.impact };
  }
  const byTarget = new Map();
  for (const event of clip.changes) {
    const vfx = secondaryVfx(event);
    const target = card(scene,event.target ?? event.actor);
    if (vfx && target) byTarget.set(target,{ vfx, to: point(stage,target) });
  }
  return { visuals: [...byTarget.values()].slice(0,6), targets: [] };
}

function animateBody(actor, track, quality, duration) {
  if (!actor || quality !== "full" || track.targets[0] === actor) return null;
  const first = track.to[0];
  const from = track.from;
  const length = Math.hypot(first.x - from.x, first.y - from.y) || 1;
  const { vfx } = track;
  const lunge = vfx.glow === "attack" && vfx.travel === "none";
  const force = vfx.travel === "dash" ? 24 : lunge ? (vfx.heavy ? 16 : { claws: 13, bite: 12, horn: 15, lash: 9, blade: 12 }[vfx.impact] ?? 10)
    : vfx.travel === "potion" ? 7 : 4;
  const x = (first.x - from.x) / length * force;
  const y = (first.y - from.y) / length * force;
  const motion = actor.animate([
    { transform:"translate(0,0)" },
    { transform:`translate(${-x*.31}px,${-y*.31}px) scale(.985)`, offset:.26, easing:"cubic-bezier(.65,.03,.32,1)" },
    { transform:`translate(${x}px,${y}px) scale(1.025)`, offset:.49, easing:"cubic-bezier(.15,.52,.22,1)" },
    { transform:"translate(0,0)" }
  ], { duration });
  motion.pause();
  return motion;
}

function drawClip(ctx, clip, current, quality) {
  const { track, start, end, impact, skill } = clip;
  if (!track) return;
  const local = (current - start) / (end - start || 1);
  const landed = current >= impact;
  const after = Math.min(1, (current - impact) / (end - impact || 1));
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (track.tactic) {
    ctx.shadowColor = "#000";
    ctx.shadowBlur = 0;
    track.to.forEach((target, index) => drawTactic(ctx,track.tactic,target,local,after,landed,quality,index));
    return;
  }
  if (!skill) {
    if (landed) for (const { vfx, to } of track.visuals) {
      ctx.shadowBlur = 0;
      drawImpact(ctx,vfx,to,after,"reduced",.74);
    }
    return;
  }
  const { vfx, from, to } = track;
  ctx.shadowColor = vfx.color;
  ctx.shadowBlur = quality === "full" ? 12 : 3;
  const travelStart = (impact - start) * .2 + start;
  if (!landed && vfx.travel !== "none" && current >= travelStart) {
    const t = ease(Math.min(1, (current - travelStart) / (impact - travelStart || 1)));
    for (const target of (vfx.travel === "rally" ? [from] : to)) drawTravel(ctx,vfx,from,target,t,quality);
  }
  if (!landed && clip.action.special && quality !== "minimal") {
    const grow = clip.action.unleashed ? 1.8 : 1;
    ctx.strokeStyle = clip.action.unleashed ? "#ffd66b" : vfx.color;
    ctx.globalAlpha = Math.min(clip.action.unleashed ? .85 : .48,local*.9);
    ctx.lineWidth = clip.action.unleashed ? 2.6 : 1.4;
    ctx.beginPath();
    ctx.ellipse(from.x,from.y,(13+local*35)*grow,(7+local*11)*grow,0,local*4,Math.PI*1.85+local);
    ctx.stroke();
    if (clip.action.unleashed) drawTactic(ctx,"unleash",from,local,0,false,quality);
    ctx.globalAlpha = 1;
  }
  if (landed) {
    const scale = clip.action.unleashed ? 1.7 : clip.action.special ? 1.2 : 1;
    to.forEach((target, index) => {
      drawImpact(ctx,vfx,target,after,quality,scale,index);
      if (vfx.double && after > .18) drawImpact(ctx,vfx,{ x:target.x+8, y:target.y+6 },Math.min(1,(after-.18)/.82),quality,scale*.9,index+1);
      if (vfx.statuses.length) drawStatusMarks(ctx,vfx.statuses,target,after);
    });
  }
  if (landed && vfx.glow !== "shield" && clip.shields.length) {
    for (const target of clip.shields) drawImpact(ctx,{ impact:"shield", color:VFX_COLORS.shield },target,after,"reduced",.7);
  }
  if (landed && after < .45) for (const event of clip.intercepts) {
    ctx.strokeStyle = VFX_COLORS.shield;
    ctx.globalAlpha = (1 - after / .45) * .87;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(event.from.x,event.from.y);
    ctx.quadraticCurveTo((event.from.x+event.to.x)/2,(event.from.y+event.to.y)/2+24,event.to.x,event.to.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

export function playEvents(scene, events, options, apply) {
  const canvas = scene.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const caption = scene.querySelector(".scene-caption");
  const captionActor = caption.querySelector("span");
  const captionSkill = caption.querySelector("strong");
  const signal = options.signal;
  const clips = playbackPlan(events, options.quality());
  const motions = new Set();
  const active = [];
  let starting = 0, landing = 0, frame, previous, current = 0, visible = true;
  let stage = scene.getBoundingClientRect();
  const size = new ResizeObserver(() => { stage = scene.getBoundingClientRect(); });
  const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; },{ rootMargin:"30px" });
  visibility.observe(scene);
  size.observe(scene);
  const glowClasses = ["vfx-cast","vfx-heal","vfx-shield","vfx-buff","vfx-attack","vfx-glow"];
  const cleanup = clip => {
    clip.motion?.cancel();
    clip.track?.actor?.classList.remove("active",...glowClasses);
    for (const target of clip.track?.targets ?? []) target.classList.remove("hitting","tactic-mark",...glowClasses);
    if (clip.tactic) delete scene.dataset.tactic;
  };
  return new Promise(resolve => {
    function stop() {
      cancelAnimationFrame(frame);
      visibility.disconnect();
      size.disconnect();
      signal.removeEventListener("abort", stop);
      active.forEach(cleanup);
      for (const motion of motions) motion.cancel();
      ctx.clearRect(0,0,canvas.width,canvas.height);
      caption.hidden = true;
      delete scene.dataset.vfx;
      delete scene.dataset.impact;
      delete scene.dataset.impactSkill;
      delete scene.dataset.impactEvents;
      delete scene.dataset.special;
      delete scene.dataset.unleash;
      delete scene.dataset.tactic;
      resolve();
    }

    function tick(now) {
      if (signal.aborted) { stop(); return; }
      if (options.skip()) {
        for (; landing < clips.length; landing++) applyPlaybackClip(clips[landing],apply);
        stop();
        return;
      }
      // Si el navegador suspendió rAF, se conserva el orden y se evita un salto de varias acciones.
      current += Math.min(54,now - (previous ?? now)) * options.speed();
      previous = now;
      const quality = options.quality();
      for (; starting < clips.length && clips[starting].start <= current; starting++) {
        const clip = clips[starting];
        clip.track = visible ? visuals(scene,stage,clip) : null;
        clip.intercepts = [];
        clip.shields = [];
        if (!clip.end && !clip.skill) continue;
        active.push(clip);
        if (clip.tactic && clip.track) {
          const info = TACTICS[clip.tactic.tactic];
          captionActor.textContent = clip.tactic.side === "player" ? "Tu mando" : "Mando rival";
          captionSkill.textContent = `${info.icon} ${info.name}`;
          caption.hidden = false;
          caption.className = `scene-caption tactic ${clip.tactic.side}`;
          scene.dataset.tactic = clip.tactic.tactic;
          for (const target of clip.track.targets) target.classList.add("tactic-mark");
          options.sound?.({ focus: "strike", rescue: "heal", wall: "shield", unleash: "magic" }[clip.tactic.tactic]);
          continue;
        }
        if (!clip.skill || !clip.track) continue;
        clip.track.actor?.classList.add("active");
        if (quality !== "minimal") clip.track.actor?.classList.add("vfx-cast","vfx-"+clip.track.vfx.glow);
        if (clip.track.actor) captionActor.textContent = clip.track.actor.dataset.name + (clip.action.unleashed ? " · desata su especial" : "");
        captionSkill.textContent = (clip.action.unleashed ? "✦ " : "") + clip.skill.name;
        caption.hidden = false;
        caption.className = "scene-caption" + (clip.action.special ? " special" : "") + (clip.action.unleashed ? " unleash" : "");
        scene.dataset.vfx = clip.track.visual;
        scene.dataset.special = String(clip.action.special);
        scene.dataset.unleash = String(Boolean(clip.action.unleashed));
        clip.motion = animateBody(clip.track.actor,clip.track,quality,clip.end-clip.start);
      }
      for (; landing < clips.length && clips[landing].impact <= current; landing++) {
        const clip = clips[landing];
        applyPlaybackClip(clip,apply);
        if (!visible || !clip.track) continue;
        if (clip.skill) {
          scene.dataset.impact = clip.track.visual;
          scene.dataset.impactSkill = clip.skill.id;
          scene.dataset.impactEvents = [...new Set(clip.changes.map(event => event.type))].join(" ");
          options.sound?.(clip.track.vfx.sound);
          if (quality !== "minimal" && clip.track.vfx.glow !== "attack") {
            for (const target of clip.track.targets) target.classList.add("vfx-glow","vfx-"+clip.track.vfx.glow);
          }
        }
        for (const event of floatingChanges(clip.changes)) {
          float(scene,stage,event,Math.max(165,(clip.end-clip.impact)*1.46/options.speed()),motions,quality);
        }
        for (const event of clip.changes) {
          const target = card(scene,event.target);
          if (event.type === "damage" && target && !target.classList.contains("hitting")) {
            target.classList.add("hitting");
            if (quality === "full") {
              const direction = target.closest(".player") ? -3 : 3;
              const rebound = target.querySelector(".unit-fig").animate([
                { transform:"translateX(0)", filter:"brightness(1.28)" },
                { transform:`translateX(${direction}px)`, filter:"brightness(1.06)", offset:.24 },
                { transform:"translateX(0)", filter:"brightness(1)" }
              ], { duration:139/options.speed(), easing:"ease-out" });
              motions.add(rebound);
              rebound.finished.then(() => motions.delete(rebound),() => motions.delete(rebound));
            }
          }
          if (event.type === "shield" && target) clip.shields.push(point(stage,target));
          if (event.type === "intercept" && target && clip.intercepts.length < 2) {
            clip.intercepts.push({ from:point(stage,card(scene,event.actor)), to:point(stage,target) });
          }
        }
      }
      while (active.length && active[0].end <= current) cleanup(active.shift());
      if (visible && quality !== "minimal") {
        const scale = Math.min(devicePixelRatio || 1,quality === "full" ? 1.55 : 1.25);
        const width = Math.round(stage.width*scale), height = Math.round(stage.height*scale);
        if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
        ctx.setTransform(scale,0,0,scale,0,0);
        ctx.clearRect(0,0,stage.width,stage.height);
        for (const clip of active) drawClip(ctx,clip,current,quality);
      } else if (canvas.width > 1) { canvas.width = 1; }
      for (const clip of active) if (clip.motion) clip.motion.currentTime = current-clip.start;
      if (landing >= clips.length && !active.length) stop();
      else frame = requestAnimationFrame(tick);
    }
    signal.addEventListener("abort",stop,{ once:true });
    if (signal.aborted) stop();
    else frame = requestAnimationFrame(tick);
  });
}
