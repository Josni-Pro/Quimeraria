import { PROFILE_RULES } from "../creature-profiles.js";

export const TRAINING_RULES = Object.freeze({
  budget: 12, slots: 6, tactics: 3, tacticsPerRound: 1, maxRounds: 30,
  deployment: Object.freeze([...PROFILE_RULES.deploymentByGeneration.slice(0, 4), 6]),
  healthBase: 44, healthPerVitality: 2.2, damageBase: 8, damagePerPower: .52,
  mitigation: 65, variance: .10, shieldCap: .36, interceptShare: .48, stunImmunity: 2,
  guardedReduction: .32, guardedOffense: .72, exposureBonus: .22,
  pressure: Object.freeze({ starts: 8, capRounds: 10, damagePerRound: .044, recoveryPerRound: .033 }),
  terrain: "patio", mode: "training"
});

export function duelPressure(round, { pressure }) {
  if (!pressure) return { damage: 1, recovery: 1 };
  const steps = Math.min(pressure.capRounds,Math.max(0,round - pressure.starts + 1));
  return { damage: 1 + steps * pressure.damagePerRound, recovery: 1 - steps * pressure.recoveryPerRound };
}

export const SLOTS = Object.freeze([
  "Vanguardia izquierda", "Vanguardia central", "Vanguardia derecha",
  "Retaguardia izquierda", "Retaguardia central", "Retaguardia derecha"
]);

// Mandos: decisiones de quien dirige la escuadra. Hay pocos por combate para que cada uno pese.
export const TACTICS = Object.freeze({
  focus: { name: "Asalto concentrado", icon: "⌖", target: "enemy", short: "Toda la escuadra ataca a un rival",
    description: "Esta ronda, tus criaturas que puedan alcanzarlo atacan al rival que elijas y le hacen +25 % de daño. Ideal para rematar a un rival herido o tumbar a su curandero." },
  rescue: { name: "Socorro", icon: "✚", target: "ally", short: "Cura de golpe a un aliado",
    description: "Al empezar la ronda, la criatura aliada que elijas recupera el 35 % de su vitalidad máxima y se libra de venenos, quemaduras, aturdimientos y demás estados negativos." },
  wall: { name: "Muralla", icon: "⬟", target: "none", short: "Escudo para toda la escuadra",
    description: "Al empezar la ronda, cada criatura aliada recibe un escudo del 18 % de su vitalidad máxima. El escudo absorbe daño durante esta ronda y la siguiente." },
  unleash: { name: "Desatar", icon: "✦", target: "ally", short: "Especial potenciada, aunque esté en recarga",
    description: "La criatura aliada que elijas usa su habilidad especial en su turno, aunque esté en recarga o silenciada, con +50 % de potencia y efectos que duran una ronda más. Si cae o queda aturdida antes de actuar, recuperas el mando." }
});
export const TACTIC_POWER = Object.freeze({ focus: .25, rescue: .35, wall: .18, unleash: 1.5 });
export const tacticCharges = rules => rules.tactics ?? 3;
export const tacticsPerRound = rules => rules.tacticsPerRound ?? 1;

export function random(state) {
  state.seed = (Math.imul(state.seed, 1664525) + 1013904223) >>> 0;
  return state.seed / 4294967296;
}

export const alive = unit => Boolean(unit && unit.hp > 0);
export const front = unit => unit.slot < 3;
export const column = unit => unit.slot % 3;
export const fraction = unit => unit.hp / unit.maxHp;
