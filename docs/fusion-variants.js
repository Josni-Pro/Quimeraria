import { CARDS } from "./catalog.js";
import { getCreatureConcept, inheritCreatureConcept } from "./creature-concepts.js";

import { additionalSpecies, divineOption, FEMININE_CARDS, VOCATION_TITLES, VOCATIONS } from "./fusion-interpretations.js";
import { cardEpithet } from "./fusion-names.js";
import { artStatus, buildArtBrief, resolvePortraitAsset } from "./fusion-art-registry.js";
import { expansionOptions } from "./fusion-expansion.js";

export const FUSION_RULES_VERSION = 3;

export const VARIANT_FAMILIES = Object.freeze({
  classic: "Quimérica", hybrid: "Hibridación", anthropomorphic: "Antropomorfización",
  kin: "Linaje humanoide", profession: "Transferencia de profesión",
  equipment: "Equipamiento", carrier: "Portadora de estructuras", transmutation: "Transmutación",
  construct: "Construcción viviente", element: "Manifestación elemental", symbiosis: "Simbiosis",
  divine: "Manifestación divina", evolution: "Evolutiva", ancestral: "Ancestral",
  mythology: "Mitológica", adaptation: "Adaptación funcional", convergence: "Convergente", legacy: "Histórica"
});
export const VARIANT_QUALITY_WEIGHTS = Object.freeze({
  common: 55, uncommon: 30, rare: 12, exceptional: 3
});
export const VARIANT_QUALITY_LABELS = Object.freeze({
  common: "Común", uncommon: "Poco común", rare: "Rara", exceptional: "Excepcional"
});

const species = new Map(CARDS.map(card => [card.id, card]));

// Los ID base no admiten paréntesis ni separadores. Los ID generados tienen
// paréntesis balanceados, por lo que sus pares siguen siendo inequívocos.
export function variantIdentity(parents, key) {
  const combinationId = `fusion(${[...parents].sort().join("+")})`;
  const id = ["classic", "legacy"].includes(key) ? combinationId : `variant(${combinationId};${key})`;
  return { id, combinationId, variantId: id };
}

function variant(key, family, quality, shape, name, description, spec, visual = description) {
  return { key, family, quality, shape, name, description, spec, visual };
}

function fromClassic(card) {
  return variant("classic", "classic", "common", "classic", card.name, card.description, {}, null);
}

function buildCard(classic, parents, option, probability) {
  const ids = variantIdentity(classic.parents, option.key);
  const concept = inheritCreatureConcept(...parents, option.spec);
  concept.speciesId ??= ids.variantId;
  const final = option.key === "classic" ? classic.art : option.spec.final ?? null;
  const card = {
    ...classic, ...ids, variantKey: option.key, fusionRulesVersion: FUSION_RULES_VERSION,
    name: option.name, description: option.description, art: final,
    family: option.family, quality: option.quality, probability, concept,
    identity: {
      shape: option.shape, accent: option.spec.accent ?? null,
      bodySource: option.spec.bodySource ?? null, anatomy: concept.anatomy, speciesId: concept.speciesId, visual: option.visual,
      materials: concept.materials, accessories: concept.tools, powers: concept.capabilities,
      illustration: { reference: ids.variantId, final }
    }
  };
  const asset = resolvePortraitAsset(card);
  const brief = buildArtBrief(card, parents);
  card.identity.visual ??= brief.silhouette;
  card.identity.brief = brief;
  card.identity.illustration = {
    reference: ids.variantId,
    final: asset?.kind === "painted" ? asset.key : null,
    provisional: asset?.kind === "baked" ? asset.key : null,
    status: artStatus(asset?.kind, option.shape === "classic" ? "canvas" : "svg")
  };
  return card;
}

export function decorateClassicFusion(card, a, b) {
  const option = { ...fromClassic(card), key: "legacy", family: "legacy" };
  const decorated = buildCard(card, [a, b], option, null);
  return { ...decorated, art: card.art };
}

const ALCHEMICAL_MAMMOTH = [
  variant("laboratory", "carrier", "common", "laboratory", "Laboratorio alquímico ambulante",
    "El lomo del mamut sostiene un laboratorio suspendido. Su trompa alcanza las válvulas que mantienen estables los reactivos en marcha.",
    { role: "support", secondaryRole: "logistics", anatomy: "quadruped", size: "colossal", intelligence: "sapient",
      structure: "laboratory", tools: ["retortas suspendidas", "arnés de válvulas"], materials: ["cobre", "reactivos"],
      tags: ["carrier", "alchemy"], utility: ["craft", "supply", "research", "transport"], accent: "#61d8b3" },
    "Mamut lanudo con colmillos curvos, arnés de cobre y retortas suspendidas sobre la espalda."),
  variant("siege", "equipment", "rare", "artillery", "Bastión de pólvora verde",
    "Un mamut acciona con la trompa una pieza de asedio alquímica. Sus patas y su arnés ancho absorben el retroceso sin bloquearle el paso.",
    { role: "artillery", secondaryRole: "guardian", anatomy: "quadruped", size: "colossal", intelligence: "sapient",
      structure: "artillery", tools: ["cañón alquímico", "arnés de retroceso"], materials: ["acero", "reactivos"],
      tags: ["carrier", "alchemy"], capabilities: ["area", "piercing"], accent: "#dfad70" },
    "Mamut con plataforma baja, pesado cañón de cobre y refuerzos de acero sobre los hombros."),
  variant("settlement", "carrier", "exceptional", "settlement", "Asentamiento del Crisol Errante",
    "El mamut colosal transporta viviendas, depósitos y talleres alquímicos. Contrapesos suspendidos mantienen nivelado el asentamiento al caminar.",
    { role: "logistics", secondaryRole: "support", anatomy: "quadruped", size: "colossal", intelligence: "sapient",
      structure: "settlement", tools: ["talleres", "contrapesos", "depósitos"], materials: ["madera", "cobre"],
      tags: ["carrier", "alchemy"], utility: ["transport", "logistics", "supply", "craft"], accent: "#d8ba7c" },
    "Mamut gigantesco con caserío fortificado sobre el lomo y depósitos colgantes a ambos lados."),
  variant("transmuted", "transmutation", "common", "transmuted", "Mamut de Vetaclara",
    "La alquimia convirtió la dentina del mamut en cristal y su pelaje almacena calor. Las vetas descargan la presión hacia los colmillos.",
    { role: "guardian", secondaryRole: "fighter", anatomy: "quadruped", size: "colossal",
      materials: ["cristal", "marfil"], features: ["colmillos cristalizados", "pelaje térmico"],
      tags: ["carrier", "alchemy", "armored"], capabilities: ["resist", "shield"], accent: "#78c7f7" }),
  variant("practitioner", "anthropomorphic", "uncommon", "humanoid", "Destilador de Marfil",
    "Un mamut bípedo practica la alquimia con manos articuladas. Su trompa sirve de tercera pinza para sujetar los recipientes.",
    { role: "support", secondaryRole: "fighter", anatomy: "humanoid", intelligence: "sapient",
      profession: "alquimia", features: ["trompa prensil", "manos articuladas"], tools: ["retorta", "mortero"],
      tags: ["alchemy", "manipulator"], utility: ["craft", "research"], accent: "#e3a973" }),
  variant("kin", "kin", "uncommon", "kin", "Alquimista de Linaje Mamut",
    "Alquimista humanoide de constitución robusta. El plumón invernal y los colmillos cortos conservan el linaje del mamut sin entorpecer el oficio.",
    { role: "support", secondaryRole: "guardian", anatomy: "humanoid", intelligence: "sapient",
      profession: "alquimia", features: ["colmillos cortos", "cabello abundante"], tools: ["mortero", "manto invernal"],
      tags: ["alchemy", "burly"], utility: ["craft", "supply"], accent: "#f3c994" }),
  variant("colossus", "construct", "exceptional", "construct", "Coloso Alquímico",
    "Un núcleo de reactivos mueve placas minerales articuladas siguiendo la estructura de carga del mamut. Las patas de piedra descargan el peso hacia el suelo.",
    { role: "guardian", secondaryRole: "mage", anatomy: "construct", nature: "artificial", size: "colossal",
      features: ["núcleo alquímico", "patas columnares"], materials: ["piedra", "cristal"],
      tags: ["alchemy", "armored", "carrier"], capabilities: ["shield", "area"], accent: "#b0abfe" })
];

const has = (concept, tag) => concept.tags.includes(tag);
const epithet = card => cardEpithet(card, id => species.get(id));
const capitalize = text => text ? text[0].toLocaleUpperCase("es") + text.slice(1) : text;
// Cada fuente da un nombre propio a su elemento: la brasa del dragón no es el
// ascua del fénix aunque ambas sean fuego.
const ELEMENT_NOUNS = { dragon: "Brasa", fenix: "Ascua", herrera: "Chispa", thor: "Centella", quetzalcoatl: "Céfiro",
  sirena: "Marea", pulpo: "Tinta", megalodon: "Abismo", mago: "Runa", ajolote: "Manantial", anubis: "Sombra", atenea: "Égida" };
const PROFESSION_IDS = new Set(["civil", "obrero", "alquimista", "mago", "abogado", "medica", "herrera", "cartografa", "musico", "arquitecta"]);
function feminine(card) {
  if (FEMININE_CARDS.has(card.id)) return true;
  const job = (card.lineage ?? []).find(id => PROFESSION_IDS.has(id));
  return Boolean(job && FEMININE_CARDS.has(job));
}
function vocationTitle(vocation, jobCard) {
  const entry = VOCATION_TITLES[vocation];
  if (!entry) return capitalize(`especialista en ${vocation}`);
  return feminine(jobCard) ? entry[1] : entry[0];
}
// "su hocico rastreador" / "sus colmillos curvos"
function lineageMark(feature) {
  const plural = /s$/.test(feature.split(" ")[0]);
  return `${plural ? "Sus" : "Su"} ${feature} ${plural ? "delatan" : "delata"} de qué linaje viene.`;
}
function bodyNote(body, bodyCard) {
  if (has(body, "winged")) return "Si hace falta, despliega las alas y llega antes que nadie.";
  if (AQUATIC_BODIES.has(body.anatomy)) return "Trabaja igual de bien bajo el agua que en tierra.";
  if (["large", "colossal"].includes(body.size)) return `Con la fuerza de ${bodyCard.name}, carga con el equipo de todo el grupo.`;
  if (has(body, "stealth") || has(body, "tracker")) return "Se mueve sin ruido y encuentra caminos que otros no ven.";
  return "";
}
const any = (concepts, tag) => concepts.some(concept => has(concept, tag));
const form = (concept, fields) => ({
  anatomy: concept.anatomy, size: concept.size, intelligence: concept.intelligence, ...fields
});

function vocationalOptions(jobCard, bodyCard, job, body) {
  const vocation = job.profession ?? jobCard.name.toLowerCase();
  const [, role, , tradeGear, utility] = VOCATIONS[vocation] ??
    [null, job.role ?? "logistics", null, job.tools.join(", "), job.utility];
  const activity = VOCATION_TITLES[vocation]?.[2] ?? `aplica su oficio de ${vocation} en terreno difícil`;
  const feature = body.features[0] ?? "la constitución de su linaje";
  const beastkin = has(body, "canid") && ["medicina", "cartografía", "oficios civiles"].includes(vocation);
  const flyingRescue = vocation === "medicina" && has(body, "winged");
  const title = flyingRescue ? "Rescatista" : vocationTitle(vocation, jobCard);
  const where = epithet(bodyCard);
  const aid = flyingRescue ? "vuela hasta los heridos aislados y los baja en un arnés de evacuación" : activity;
  const tools = flyingRescue ? ["arnés de evacuación","vendas"] : job.tools;
  const note = flyingRescue ? "" : bodyNote(body, bodyCard);
  const results = [
    variant(flyingRescue ? "air-rescue" : beastkin ? "field-kin" : "trade-specialist",
      beastkin ? "kin" : "anthropomorphic", "uncommon", flyingRescue ? "winged-medic" : beastkin ? "kin" : "humanoid",
      `${title} ${where}`,
      `${flyingRescue ? `${feminine(jobCard) ? "Esta descendiente" : "Este descendiente"} de ${bodyCard.name} ${aid}` : `${feminine(jobCard) ? "Esta descendiente" : "Este descendiente"} de ${bodyCard.name} camina ${feminine(jobCard) ? "erguida" : "erguido"} y ${aid}`}. ${lineageMark(feature)}${note ? " " + note : ""}`,
      { anatomy: "humanoid", intelligence: "sapient", profession: vocation, role,
        features: [feature, "manos articuladas"], tools, utility: flyingRescue ? ["heal","transport","survival"] : utility,
        tags: ["profession", "manipulator", ...(flyingRescue ? ["winged"] : [])] },
      `Figura bípeda de ${bodyCard.name} con ${feature}, manos articuladas y ${flyingRescue ? "alas extendidas y arnés de evacuación" : tradeGear}. En escena ${aid}.`)
  ];
  const groundCarrier = has(body, "carrier") && ["large", "colossal"].includes(body.size) &&
    ["quadruped", "reptilian"].includes(body.anatomy);
  if (groundCarrier && ["equipment", "construction", "alchemy"].some(tag => has(job, tag))) {
    const tools = job.tools.length ? job.tools.join(" y ") : "herramientas de campaña";
    results.push(variant("workshop", "carrier", "rare", "laboratory", `${bodyCard.name} taller ${epithet(jobCard)}`,
      `${bodyCard.name} lleva sobre el lomo una plataforma con ${tools}. En cada parada, el equipo de ${jobCard.name} monta el taller entre sus patas y trabaja hasta que vuelve a ponerse en marcha.`,
      form(body, { structure: "workshop", role: "logistics", secondaryRole: role, tools: job.tools,
        tags: ["carrier", "profession"], utility: ["transport", ...job.utility, "logistics"] })));
  }
  if (has(job, "smithing") && has(body, "armored")) {
    results.push(variant("living-alloy", "construct", "rare", "construct", `Yunque viviente ${where}`,
      `Las placas de ${bodyCard.name} se fundieron en articulaciones de acero. Usa el lomo como yunque y la cola deja caer escoria todavía al rojo.`,
      { anatomy:"construct", nature:"artificial", role:"guardian", materials:["acero","escoria"],
        features:["lomo de yunque","articulaciones laminadas"], utility:["craft","protect"], capabilities:["shield"] }));
  }
  if (vocation === "arquitectura" && body.size === "colossal" && has(body, "carrier")) {
    results.push(variant("mobile-borough", "carrier", "rare", "settlement", `Barrio errante ${where}`,
      `Sobre el lomo de ${bodyCard.name} hay una hilera de casas diseñadas por ${jobCard.name}. Las pasarelas solo se despliegan cuando el animal se arrodilla.`,
      form(body,{role:"logistics",structure:"settlement",tools:["pasarelas","contrapesos"],utility:["transport","supply","logistics"]})));
  }
  if (has(job, "magic") && ["quadruped", "avian", "reptilian", "serpentine"].includes(body.anatomy)) {
    results.push(variant("enchanted", "transmutation", "rare", "transmuted", `${bodyCard.name} ${feminine(bodyCard) ? "rúnica" : "rúnico"} ${epithet(jobCard)}`,
      `Las runas de ${jobCard.name} quedaron grabadas en el cuerpo de ${bodyCard.name}. Se encienden cuando se mueve y desvían parte de los golpes que recibe.`,
      form(body, { nature: "mythic", role: "guardian", secondaryRole: "mage",
        materials: ["runas minerales"], tags: ["magic", "armored"], capabilities: ["shield"], utility: ["protect"] })));
  }
  return results;
}

const AQUATIC_BODIES = new Set(["aquatic", "amphibian", "cephalopod"]);

function sameSpeciesOption(card, concept) {
  if (AQUATIC_BODIES.has(concept.anatomy)) {
    return variant("evolution", "evolution", "uncommon", "symbiotic", `${card.name} de las Corrientes`,
      `Dos ejemplares de ${card.name} dan origen a un linaje que percibe las vibraciones del agua. Se orienta en la oscuridad y evita que la corriente arrastre a su grupo.`,
      form(concept, { role: "controller", features: ["órganos sensibles a vibraciones"],
        tags: ["aquatic"], capabilities: ["slow"], utility: ["explore", "protect"] }));
  }
  if (has(concept, "winged")) {
    return variant("evolution", "evolution", "uncommon", "aerial", `${card.name} de las Alturas`,
      `Del linaje de ${card.name} nace un volador de alas más largas que utiliza las corrientes ascendentes para cubrir grandes distancias.`,
      form(concept, { role: "marksman", features: ["alas de gran envergadura"],
        tags: ["winged"], capabilities: ["piercing"], utility: ["explore", "survival"] }));
  }
  if (concept.profession && VOCATIONS[concept.profession]) {
    const [, role, , gear, utility] = VOCATIONS[concept.profession];
    const activity = VOCATION_TITLES[concept.profession]?.[2] ?? "domina su oficio";
    return variant("mastery", "evolution", "uncommon", "humanoid", `${vocationTitle(concept.profession, card)} de las Dos Escuelas`,
      `Aprendió el oficio de ${card.name} con dos maestros que nunca estaban de acuerdo y se quedó con lo mejor de cada uno. Ahora ${activity}.`,
      form(concept, { profession: concept.profession, role, utility, tools: concept.tools,
        features: ["manos articuladas"] }),
      `Maestro de ${concept.profession} con ${gear}. Representar cómo ${activity}.`);
  }
  if (has(concept, "tracker")) {
    return variant("trail-evolution", "evolution", "uncommon", "spectral", `${card.name} de Huella Fría`,
      `Un linaje de ${card.name} distingue rastros bajo una costra de hielo. Abre una ruta segura incluso cuando ya no se ven huellas en la superficie.`,
      form(concept, { role:"assassin", tags:["tracker"], features:["hocico sensible al hielo"], utility:["explore","survival"] }));
  }
  const robust = has(concept, "armored") || has(concept, "burly") || concept.nature === "artificial";
  if (!robust) return null;
  return variant("evolution", "evolution", "uncommon", "colossal", `${card.name} del Bastión`,
    `La coraza y los apoyos de ${card.name} se ensanchan para sostener el cuerpo al defender un paso estrecho.`,
    form(concept, { role:"guardian", features:["apoyos reforzados"], tags:["armored"],
      capabilities:["intercept","resist"], utility:["protect"] }));
}

function symbioticOption(a, b, ac, bc) {
  const mixedHabitat = AQUATIC_BODIES.has(ac.anatomy) !== AQUATIC_BODIES.has(bc.anatomy);
  if (mixedHabitat) {
    const [water, land] = AQUATIC_BODIES.has(ac.anatomy) ? [a, b] : [b, a];
    return variant("shore-carrier", "symbiosis", "uncommon", "shore-carrier", `${land.name} ${epithet(water)}`,
      `${water.name} vive en una cámara húmeda dentro del cuerpo de ${land.name}. Desde ahí siente cada vibración del suelo, y su portador cruza tierra firme sin que se seque.`,
      { anatomy: (land === a ? ac : bc).anatomy, bodySource: land.lineage[0], nature: "symbiotic", role: "logistics", secondaryRole: "controller",
        features: ["cámara húmeda protegida"], tags: ["symbiosis", "amphibious"],
        capabilities: ["empower", "slow"], utility: ["explore", "protect"] });
  }
  if (AQUATIC_BODIES.has(ac.anatomy) && AQUATIC_BODIES.has(bc.anatomy)) {
    return variant("reef-colony", "symbiosis", "uncommon", "symbiotic", `Colonia de ${a.name} y ${b.name}`,
      `Una colonia enlaza ${ac.features[0] ?? a.name} con ${bc.features[0] ?? b.name}. Los organismos se alternan al vigilar el refugio sumergido.`,
      { anatomy: ac.anatomy === bc.anatomy ? ac.anatomy : "aquatic", nature:"symbiotic", role:"controller",
        tags:["aquatic","symbiosis"], features:["anillos sensoriales"], capabilities:["slow"], utility:["survival","protect"] });
  }
  const sharedAnatomy = ac.anatomy === bc.anatomy ? ac.anatomy : "hybrid";
  return variant("symbiosis", "symbiosis", "uncommon", "symbiotic", `Pacto de ${a.name} y ${b.name}`,
    `Dos órganos vinculados conservan ${ac.features[0] ?? "la constitución del primer linaje"} y ${bc.features[0] ?? "la del segundo"}. Intercambian alertas y coordinan la retirada antes de abandonar el refugio.`,
    { anatomy: sharedAnatomy, nature: "symbiotic", role: "support", secondaryRole: "controller",
      features: ["órganos de enlace"], tags: ["symbiosis"], capabilities: ["empower", "slow"],
      utility: ["explore", "protect"] });
}

function recognizedOptions(a, b, ac, bc) {
  const variants = [];
  if (ac.speciesId === bc.speciesId && has(ac, "canid")) {
    if (ac.speciesId === "zorro") {
      variants.push(variant("kitsune", "mythology", "rare", "kitsune", "Kitsune",
        "El zorro de la tradición japonesa confunde a sus perseguidores con colas ilusorias. Conserva el oído agudo del linaje y desvía los rastros hacia caminos falsos.",
        { speciesId: "kitsune", nature: "spiritual", anatomy: "quadruped", intelligence: "sapient",
          culture: "tradición japonesa", features: ["colas ilusorias", "orejas sensibles"], tags: ["canid", "magic"],
          role: "controller", secondaryRole: "assassin", capabilities: ["slow", "weaken"], utility: ["events", "explore"] }));
    }
    if (ac.speciesId === "lobo") {
      variants.push(variant("dire-wolf", "ancestral", "rare", "colossal", "Lobo terrible",
        "Forma ancestral inspirada en el cánido extinto. Combina las tácticas de manada con una mandíbula ancha que sostiene a la presa.",
        { speciesId: "lobo_terrible", nature: "biological", anatomy: "quadruped", size: "large", intelligence: "animal",
          features: ["mandíbula ancha"], tags: ["canid", "ancestral", "pack"], role: "striker",
          capabilities: ["direct", "multi"], utility: ["survival"] }));
      variants.push(variant("orthros", "mythology", "exceptional", "orthros", "Ortro",
        "Sabueso bicéfalo de la tradición griega. Las dos cabezas comparten el paso de una misma manada y vigilan entradas opuestas sin estorbarse.",
        { speciesId: "ortro", nature: "mythic", anatomy: "quadruped", size: "large", intelligence: "sapient",
          culture: "tradición griega", features: ["dos cabezas coordinadas"], tags: ["canid", "guardian"],
          role: "guardian", secondaryRole: "fighter", capabilities: ["intercept", "multi"], utility: ["protect"] }));
    }
  }
  const airborneReptile = (has(ac, "reptile") && has(bc, "winged")) || (has(bc, "reptile") && has(ac, "winged"));
  if (a.id !== b.id && airborneReptile && any([ac, bc], "fire")) {
    const dragon = species.get("dragon");
    const native = getCreatureConcept(dragon);
    variants.push(variant("dragon", "convergence", "rare", "convergent", dragon.name,
      `El linaje reptiliano y el vuelo se estabilizan como los de un dragón. El fuego heredado de ${has(ac, "fire") ? a.name : b.name} alimenta su aliento ígneo.`,
      { ...native, speciesId: dragon.id, final: dragon.art }));
  }
  return variants;
}

const JOINT_ROLE_PRIORITY = { healer: 0, guardian: 1, logistics: 2, mage: 3, controller: 4, fighter: 5, support: 6 };

function jointProfession(a, b, ac, bc) {
  const vocations = [[a, ac], [b, bc]].map(([card, concept]) => {
    const data = VOCATIONS[concept.profession];
    return { card, concept, activity: VOCATION_TITLES[concept.profession]?.[2] ?? data?.[2] ?? "aplica " + concept.profession,
      infinitive: VOCATION_TITLES[concept.profession]?.[3] ?? "practicar " + concept.profession,
      role: data?.[1] ?? concept.role ?? "logistics" };
  }).sort((first, second) => (JOINT_ROLE_PRIORITY[first.role] ?? 7) - (JOINT_ROLE_PRIORITY[second.role] ?? 7));
  const [primary, secondary] = vocations;
  const profession = `${ac.profession} y ${bc.profession}`;
  return variant("joint-workshop", "profession", "uncommon", "humanoid", `Gremio ${epithet(primary.card)} y ${epithet(secondary.card).replace(/^de(l)? /, (m, l) => l ? "del " : "de ")}`,
    `Un taller donde ${primary.card.name} y ${secondary.card.name} comparten oficio. De uno aprendió a ${primary.infinitive}; del otro, a ${secondary.infinitive}. Juntos resuelven encargos que ninguno aceptaría por separado.`,
    { anatomy: "humanoid", intelligence: "sapient", role: primary.role, secondaryRole: secondary.role,
      profession, tools: [...primary.concept.tools.slice(0, 1), ...secondary.concept.tools.slice(0, 1)],
      knowledge: [...primary.concept.knowledge.slice(0, 1), ...secondary.concept.knowledge.slice(0, 1)],
      utility: [...primary.concept.utility, ...secondary.concept.utility] });
}

function interpretations(a, b, classic) {
  const results = [fromClassic(classic)];
  const parents = [a, b];
  const concepts = parents.map(getCreatureConcept);
  const [ac, bc] = concepts;
  if (a.id === "alquimista" && b.id === "mamut") return [...results, ...ALCHEMICAL_MAMMOTH];

  if (a.id === b.id || ac.speciesId === bc.speciesId && !ac.profession && !bc.profession) {
    const evolution = sameSpeciesOption(a, ac);
    if (evolution) results.push(evolution);
  } else if (ac.profession && bc.profession) {
    results.push(jointProfession(a, b, ac, bc));
  } else if (ac.profession || bc.profession) {
    const job = ac.profession ? 0 : 1;
    results.push(...vocationalOptions(parents[job], parents[1 - job], concepts[job], concepts[1 - job]));
  } else {
    const marine = AQUATIC_BODIES.has(ac.anatomy) || AQUATIC_BODIES.has(bc.anatomy);
    const sharedHabitat = ac.habitat.some(place => bc.habitat.includes(place));
    if (marine || (sharedHabitat && ac.anatomy === bc.anatomy)) results.push(symbioticOption(a, b, ac, bc));
  }
  if (a.id !== b.id && !ac.profession && !bc.profession && any(concepts, "winged")
      && has(ac, "winged") !== has(bc, "winged")
      && concepts.some(concept => has(concept, "reptile") || has(concept, "tracker"))) {
    const flyer = has(ac, "winged") ? a : b;
    const other = flyer === a ? b : a;
    results.push(variant("aerial", "hybrid", "uncommon", "aerial", `${other.name} ${feminine(other) ? "alada" : "alado"} ${epithet(flyer)}`,
      `${feminine(other) ? "Una" : "Un"} ${other.name} de huesos ligeros que heredó las alas de ${flyer.name}. Planea entre riscos y las pliega pegadas al cuerpo justo antes de aterrizar.`,
      { anatomy: "avian", size: "medium", features: ["tendones de ala reforzados", "huesos ligeros"],
        tags: ["winged"], role: "marksman", utility: ["explore"], capabilities: ["piercing"] }));
  }
  const element = concepts.flatMap(concept => concept.affinities)[0];
  if (element && any(concepts, "magic")) {
    const source = concepts[0].affinities.includes(element) ? a : b;
    const other = source === a ? b : a;
    const noun = ELEMENT_NOUNS[source.lineage?.[0] ?? source.id] ?? capitalize(element);
    results.push(variant("elemental", "element", "rare", "elemental", `${noun} viviente ${epithet(other)}`,
      `Un núcleo de ${element} con la silueta de ${a.name} y ${b.name}. Si un golpe lo dispersa, vuelve a reunirse alrededor del núcleo en pocos segundos.`,
      { nature: "elemental", anatomy: "construct", role: "mage", secondaryRole: "controller",
        affinities: [element], features: ["núcleo de cohesión"], tags: ["magic"],
        materials: [element], capabilities: ["area", "weaken"], utility: ["events", "research"] }));
  }
  const divine = divineOption(a, b, variant);
  if (divine) results.push(divine);
  results.push(...recognizedOptions(a, b, ac, bc),
    ...additionalSpecies(a, b, id => species.get(id), getCreatureConcept, variant),
    ...expansionOptions(a, b, ac, bc, id => species.get(id), getCreatureConcept, variant));
  return results;
}

// Los registros reutilizados por la galería y la Forja contienen solo datos.
function freeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

const CACHE_LIMIT = 128;
const cache = new Map();

export function variantsFor(a, b, classicCard) {
  const parents = a.id <= b.id ? [a, b] : [b, a];
  const { combinationId } = variantIdentity(parents.map(card => card.id), "classic");
  const entry = cache.get(combinationId);
  if (entry && entry.parents.every((parent, index) => parent === parents[index])) return entry.cards;

  const options = interpretations(...parents, classicCard);
  const groupSizes = new Map();
  for (const { quality } of options) groupSizes.set(quality, (groupSizes.get(quality) ?? 0) + 1);
  const total = [...groupSizes.keys()].reduce((sum, quality) => sum + VARIANT_QUALITY_WEIGHTS[quality], 0);
  const cards = freeze(options.map(option => buildCard(classicCard, parents, option,
    VARIANT_QUALITY_WEIGHTS[option.quality] / (total * groupSizes.get(option.quality)))));
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value);
  cache.set(combinationId, { parents, cards });
  return cards;
}

export function selectVariant(variants, roll) {
  let threshold = roll;
  for (const variant of variants) {
    if (threshold < variant.probability) return variant;
    threshold -= variant.probability;
  }
  return variants.at(-1);
}
