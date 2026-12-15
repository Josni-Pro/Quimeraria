import { test } from "node:test";
import assert from "node:assert/strict";
import { getCard } from "../docs/engine.js";
import { prepareCombatant, SKILLS } from "../docs/combat/skills.js";
import { resolveVfx } from "../docs/arena-vfx.js";

const flavor = id => prepareCombatant(getCard(id)).flavor;
const vfx = (id, skill, self = false) => resolveVfx(SKILLS[skill], flavor(id), [], self);

test("Las curaciones y los escudos cambian según quién los lanza", () => {
  assert.equal(vfx("alquimista", "heal").travel, "potion");
  assert.equal(vfx("mago", "heal").travel, "beam");
  assert.equal(vfx("medica", "heal").travel, "bandage");
  assert.equal(vfx("medica", "heal").impact, "bandage");
  assert.equal(vfx("fenix", "feathers").travel, "embers");
  assert.equal(vfx("ajolote", "water").travel, "droplets");
  assert.equal(vfx("mago", "heal").impact, "cross");
  assert.equal(vfx("medica", "heal", true).travel, "none");
  assert.equal(vfx("mamut", "protect").impact, "wall");
  assert.equal(vfx("alquimista", "shield").impact, "bubble");
  assert.equal(vfx("mago", "shield").impact, "hex");
  assert.equal(vfx("herrera", "forge").impact, "forge");
  assert.equal(vfx("musico", "empower").travel, "notes");
  for (const id of ["alquimista", "mago", "medica"]) assert.equal(vfx(id, "heal").glow, "heal");
});

test("Los ataques físicos dependen de la anatomía del atacante", () => {
  assert.equal(vfx("lobo", "multi").impact, "claws");
  assert.equal(vfx("oso", "strike").impact, "claws");
  assert.equal(vfx("triceratops", "push").impact, "horn");
  assert.equal(vfx("megalodon", "strike").impact, "bite");
  assert.equal(vfx("pulpo", "strike").impact, "lash");
  assert.equal(vfx("obrero", "strike").impact, "impact");
  assert.equal(vfx("anquilosaurio", "strike").impact, "impact");
  assert.ok(vfx("rinoceronte_lanudo", "stun").heavy);
  assert.equal(vfx("zorro", "piercing").travel, "arrow");
  assert.equal(vfx("dragon", "fire").impact, "flame");
  assert.equal(vfx("thor", "lightning").impact, "lightning");
  assert.equal(vfx("anubis", "judgment").impact, "holy");
});
