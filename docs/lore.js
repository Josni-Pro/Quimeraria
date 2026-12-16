// Lore de cada carta: origen, vida y hazañas. Las cartas base y las formas
// reconocidas tienen historias escritas a mano; cada quimera combina los
// fragmentos de sus linajes con plantillas elegidas de forma estable.
import { getCreatureConcept } from "./creature-concepts.js";
import { BASE_LORE, DIVINE_LORE, SPECIAL_LORE } from "./lore-data.js";
import { CARDS } from "./catalog.js";

const BASE_NAMES = new Map(CARDS.map(card => [card.id, card.name]));

const PROFESSIONS = new Set(["civil", "obrero", "alquimista", "mago", "abogado", "medica", "herrera", "cartografa", "musico", "arquitecta"]);
const WINGED = new Set(["buho", "grifo", "dragon", "fenix", "quetzalcoatl"]);
const TRACKERS = new Set(["lobo", "zorro", "buho", "anubis"]);
export const LORE_SECTIONS = Object.freeze([["origin", "Origen"], ["life", "Vida"], ["deeds", "Hazañas"]]);

function hash(text) {
  let value = 2166136261;
  for (const character of text) value = Math.imul(value ^ character.charCodeAt(0), 16777619);
  return value >>> 0;
}
const choose = (list, seed) => list[seed % list.length];
const capitalize = text => text ? text[0].toLocaleUpperCase("es") + text.slice(1) : text;
const lineageOf = card => (card?.lineage?.length ? card.lineage : [card?.id]).filter(id => BASE_LORE[id]);

// Fragmentos heredados por un progenitor: si es una quimera, cada fragmento
// viene de uno de sus linajes, siempre el mismo para esa carta.
function voice(card, salt) {
  const lineage = lineageOf(card);
  return slot => {
    if (!lineage.length) return "";
    const seed = hash(`${card.id}:${salt}:${slot}`);
    const lore = BASE_LORE[choose(lineage, seed)];
    const value = lore[slot];
    return Array.isArray(value) ? choose(value, seed >>> 3) : value;
  };
}

function context(card, parents) {
  const [first, second] = parents;
  const a = voice(first, card.id + "a"), b = voice(second, card.id + "b");
  const seed = hash(card.id);
  const lineage = card.lineage ?? [];
  const jobId = lineage.find(id => PROFESSIONS.has(id));
  const jobFirst = lineageOf(first).some(id => PROFESSIONS.has(id));
  const [job, body] = jobFirst ? [first, second] : [second, first];
  const flyerFirst = lineageOf(first).some(id => WINGED.has(id));
  const [flyer, other] = flyerFirst ? [first, second] : [second, first];
  const guideFirst = lineageOf(first).some(id => TRACKERS.has(id));
  return {
    name: card.name, A: first.name, B: second.name, a, b, seed, jobId,
    place: (seed & 1 ? a : b)("place"),
    job: job.name, body: body.name, jobHook: job === first ? a : b, bodyHook: body === first ? a : b,
    flyer: flyer.name, other: other.name,
    guide: (guideFirst ? first : second).name, carrier: (guideFirst ? second : first).name
  };
}

const ORIGINS = {
  classic: [
    c => `${c.name} salió del crisol una tarde en que nadie vigilaba la temperatura. ${c.A} llevaba días intentando ${c.a("habit")} y ${c.B} solo quería ${c.b("habit")}; el vapor decidió por los dos.`,
    c => `En el Crisol Errante dicen que ${c.A} y ${c.B} ya se conocían de antes, ${c.place}, y que la Forja solo terminó lo que ellos habían empezado. De ahí le vienen ${c.a("gift")} y ${c.b("gift")}.`,
    c => `${c.name} es lo que quedó de una noche de tormenta en la Forja. De ${c.A} recuerda ${c.a("love")}; de ${c.B}, ${c.b("fear")}. Nunca ha sabido cuál de los dos recuerdos es suyo.`,
    c => `Nadie anotó la fórmula de ${c.name}. La primera vez que alguien vio a la criatura estaba ${c.place}, intentando ${c.a("habit")} con ${c.b("gift")}.`
  ],
  people: [
    c => `${c.name} se crio entre gente de oficio, pero nunca escondió su sangre de ${c.body}. Aprendió el trabajo de ${c.job} a su manera: ${c.bodyHook("quirk")}, y aun así nadie lo hace mejor.`,
    c => `Su familia lleva generaciones trabajando ${c.jobHook("place")}. De su abuela, del linaje de ${c.body}, heredó ${c.bodyHook("gift")}; del oficio, ${c.jobHook("gift")}.`,
    c => `${c.name} quería ser como ${c.job}, pero el cuerpo le pedía ${c.bodyHook("habit")}. Acabó haciendo las dos cosas, y ahora en el gremio nadie sabría trabajar sin su ayuda.`
  ],
  guild: [
    c => `El gremio nació en una taberna de Puerto Salobre, cuando ${c.A} y ${c.B} discutieron toda la noche sobre quién hacía el trabajo más difícil. Al amanecer decidieron trabajar juntos para averiguarlo.`,
    c => `${c.A} y ${c.B} se conocieron ${c.place} y descubrieron que sus oficios se completaban. Desde entonces, el gremio admite a cualquiera que sepa ${c.a("habit")} o ${c.b("habit")}.`,
    c => `Nadie recuerda quién fundó el gremio, pero todos saben su lema: «Si no lo resuelve ${c.A}, lo resuelve ${c.B}». Funciona casi siempre.`
  ],
  structure: [
    c => `Todo empezó con una carga demasiado pesada y alguien que no quería hacer dos viajes. ${c.name} fue la solución, y desde entonces nadie ha vuelto a cargar nada a mano.`,
    c => `${c.name} lleva encima el trabajo de ${c.A} y la fuerza de ${c.B}. Al principio crujía a cada paso; ahora cruje solo cuando está de mal humor.`,
    c => `La Forja intentó crear una herramienta y le salió una criatura. ${c.name} todavía no sabe si es lo uno o lo otro, y le da igual mientras alguien le dé trabajo.`
  ],
  elemental: [
    c => `${c.name} apareció cuando el crisol se desbordó y el vapor tomó a la vez la silueta de ${c.A} y la de ${c.B}. Desde entonces cambia de forma según el tiempo que hace.`,
    c => `Los alquimistas todavía discuten si ${c.name} tiene vida propia. Habla poco, brilla mucho y, cuando se dispersa, siempre vuelve a reunirse ${c.place}.`,
    c => `Nació de una chispa que se negó a apagarse. Tiene la silueta de ${c.A} y el carácter de ${c.B}, y si alguien le da un golpe, se ríe y se recompone.`
  ],
  bond: [
    c => `Al principio, ${c.A} y ${c.B} no se soportaban: uno quería ${c.a("habit")} y el otro, ${c.b("habit")}. Una noche de frío compartieron refugio, y el crisol hizo el resto.`,
    c => `En ${c.name} viven dos criaturas que funcionan como una sola. ${c.A} pone ${c.a("gift")}; ${c.B}, ${c.b("gift")}. Discuten a menudo, pero nunca al mismo tiempo.`,
    c => `Se cuenta que ${c.A} salvó una vez a ${c.B} ${c.place}, y que desde entonces no se separaron. La Forja solo hizo oficial lo que ya era un hecho.`
  ],
  winged: [
    c => `A ${c.name} le salieron las alas de ${c.flyer} a destiempo, en plena adolescencia, y tardó un año entero en aprender a aterrizar sin rodar.`,
    c => `${c.other} siempre había mirado al cielo con envidia. Cuando el crisol le dio las alas de ${c.flyer}, lo primero que hizo fue volar ${c.place}, y lo segundo, caerse.`,
    c => `Nadie esperaba que ${c.name} volara, ni siquiera la propia criatura: la primera vez fue por culpa de un estornudo.`
  ],
  scout: [
    c => `${c.name} nació para abrir camino. Con el olfato de ${c.guide} y el cuerpo de ${c.carrier}, va delante de cualquier expedición y protesta si alguien intenta adelantarse.`,
    c => `Una expedición perdida necesitaba a alguien capaz de oler el camino y aguantar la marcha. La Forja le dio ${c.name}, y la expedición volvió a casa.`
  ],
  lineage: [
    c => `Durante generaciones, el linaje de ${c.A} se fue afinando hasta dar con ${c.name}. Conserva ${c.a("gift")}, pero más pulido, como una herramienta usada por muchas manos.`,
    c => `Dos ejemplares de ${c.A} muy distintos se encontraron ${c.place}. Uno sabía ${c.a("habit")} y el otro no paraba de ${c.b("habit")}; de ese contraste salió ${c.name}.`,
    c => `${c.name} es lo que ${c.A} llega a ser cuando nadie le pone límites. Los mayores del linaje miran a la criatura con orgullo y con un poco de envidia.`
  ],
  legend: [
    c => `Los relatos antiguos ya hablaban de algo parecido a ${c.name} mucho antes de que existiera la Forja. Cuando por fin salió del crisol, ${c.A} y ${c.B} reconocieron en sus ojos una historia que conocían de sobra.`,
    c => `${c.name} no se considera una quimera, sino un regreso. Dice que siempre existió y que ${c.A} y ${c.B} solo le abrieron la puerta.`
  ]
};

const LIVES = [
  c => `Vive ${c.place}. Por las mañanas suele ${c.a("habit")}; por las noches, ${c.b("habit")}. Nada le gusta tanto como ${c.a("love")}, y no soporta ${c.b("fear")}.`,
  c => `De ${c.A} sacó una manía: ${c.a("quirk")}. De ${c.B}, otra: ${c.b("quirk")}. Quien convive con ${c.name} tiene que acostumbrarse a las dos.`,
  c => `Su mayor problema es la voz: quiere soltar ${c.a("sound")} y le sale ${c.b("sound")}. En el campamento ya nadie distingue cuándo está de buen humor y cuándo de malo.`,
  c => `Pasa el día ${c.place}, intentando ${c.b("habit")}. Lo consigue a medias, porque una parte de su cuerpo prefiere ${c.a("habit")}.`,
  c => `Sueña con ${c.b("love")} y con ${c.a("love")}, más o menos en ese orden. Lo único que le quita el sueño es pensar en ${c.a("fear")}, aunque nunca lo admitirá en voz alta.`,
  c => `Tiene ${c.a("gift")} y ${c.b("gift")}, pero todavía no ha decidido para qué usarlos. Mientras lo piensa, ${c.b("quirk")}.`,
  c => `Duerme poco y sueña con ${c.a("love")}. Cuando despierta, lo primero que hace es ${c.b("habit")}, y lo segundo, ${c.a("habit")}.`,
  c => `Quien conoce a ${c.name} dice que es buena compañía: ${c.a("quirk")}, pero nunca deja a nadie atrás.`
];

const DEEDS = [
  c => `Su hazaña más famosa: ${c.a("deed")}, igual que hacía ${c.A} en sus mejores tiempos. La diferencia es que, al terminar, ${c.b("quirk")}.`,
  c => `En la Arena todavía se cuenta que una vez ${c.b("deed")}. Nadie sabe cómo lo logró; ${c.name} tampoco, y prefiere no pensarlo mucho.`,
  c => `Una vez ${c.a("deed")}. Otra, ${c.b("deed")}. Nunca se lo cuenta a nadie, así que estas historias se conocen por los testigos.`,
  c => `Una vez ${c.a("deed")}, y ese día estuvo a punto de perderlo todo. Lo salvó lo que había heredado de ${c.B}: ${c.b("gift")}.`,
  c => `Quiso imitar a ${c.B}, que una vez ${c.b("deed")}. Le salió regular, pero de paso ${c.a("deed")}, que tampoco está mal.`,
  c => `Todavía no ha hecho nada legendario y no le preocupa. Asegura que ya ${c.a("deed")} en otra vida, y que en esta prefiere ${c.b("habit")}.`,
  c => `Su gran día llegó ${c.place}: ${c.b("deed")}. Hubo fiesta toda la noche, y ${c.name} se la pasó como ${c.A} pasa todas las fiestas: ${c.a("quirk")}.`
];

// Los gremios son talleres compartidos: su vida y sus hazañas se cuentan en plural.
const GUILD_LIVES = [
  c => `El taller abre al amanecer ${c.place}. A un lado se trabaja a la manera de ${c.A}; al otro, a la de ${c.B}. En medio, una mesa larga donde se discute todo antes de empezar.`,
  c => `En el gremio hay dos normas: ${c.a("quirk")} y ${c.b("quirk")}. Nadie recuerda quién las puso, pero todos las cumplen.`,
  c => `Los aprendices pasan el primer año aprendiendo a ${c.a("habit")} y el segundo a ${c.b("habit")}. Al tercero, si siguen ahí, ya son del gremio.`
];
const GUILD_DEEDS = [
  c => `Su encargo más famoso empezó como dos trabajos separados: uno ${c.a("deed")} y otro ${c.b("deed")}. Lo resolvieron en la misma semana, con la misma cuadrilla.`,
  c => `Una vez les encargaron algo que ni ${c.A} ni ${c.B} habrían aceptado por separado. Lo terminaron a tiempo, y el cliente todavía no sabe cómo.`
];

function group(card) {
  const family = card.family ?? "classic";
  if (["anthropomorphic", "kin"].includes(family)) return "people";
  if (family === "profession") return "guild";
  if (["carrier", "equipment", "construct", "transmutation"].includes(family)) return "structure";
  if (family === "element") return "elemental";
  if (family === "symbiosis") return "bond";
  if (family === "hybrid") return "winged";
  if (family === "adaptation") return "scout";
  if (family === "evolution") return card.lineage?.some(id => PROFESSIONS.has(id)) ? "people" : "lineage";
  if (["mythology", "divine", "ancestral", "convergence"].includes(family)) return "legend";
  return "classic";
}

function fill(text, values) {
  return text.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
}

function written(lore) {
  return LORE_SECTIONS.map(([key, label]) => ({ key, label, text: lore[key] }));
}

// getCard resuelve los progenitores; si falta alguno, la quimera usa sus linajes.
export function loreFor(card, getCard = () => null) {
  if (!card) return null;
  if (BASE_LORE[card.id] && !card.parents?.length) return { sections: written(BASE_LORE[card.id]), source: "base" };
  const parents = (card.parents ?? []).map(id => getCard(id)).filter(Boolean);
  const fallback = (card.lineage ?? []).map(id => ({ id, name: BASE_NAMES.get(id) ?? id, lineage: [id] }));
  const [first, second] = parents.length === 2 ? parents : [fallback[0], fallback[1] ?? fallback[0]];
  if (!first || !second) return null;
  const c = context(card, [first, second]);
  const special = SPECIAL_LORE[card.id] ?? (!["classic", "legacy", "convergence"].includes(card.family ?? "classic") ? SPECIAL_LORE[card.variantKey] : null);
  if (special) return { sections: written(special), source: "special" };
  if (card.category === "aberration") {
    return { source: "aberration", sections: written({
      origin: choose([
        `Algo falló al fusionar a ${c.A} y ${c.B}: el crisol tembló, el vapor se volvió gris y salió esta criatura. Nadie lo planeó; mucho menos ella.`,
        `La fusión de ${c.A} y ${c.B} iba bien hasta el último segundo. Entonces el fuego parpadeó, o alguien estornudó, o simplemente no tenía que ser.`,
        `Del crisol salió algo que no aparece en ningún cuaderno. ${c.A} y ${c.B} siguen ahí dentro, de algún modo, pero no consiguen ponerse de acuerdo sobre cómo ser un solo cuerpo.`
      ], c.seed),
      life: choose([
        `Pasa los días intentando moverse con un cuerpo que no termina de encajar. Aun así, conserva algo de sus progenitores: ${c.a("quirk")}.`,
        `No puede pelear ni viajar, pero escucha. Quien se sienta a su lado descubre que ${c.b("quirk")}, igual que ${c.B}.`
      ], c.seed >>> 5),
      deeds: choose([
        `No tiene hazañas, pero tiene paciencia. Espera en la Alquimia a que la conviertan en esencia, para que ${c.A} y ${c.B} puedan intentarlo otra vez.`,
        `Su única hazaña es seguir aquí. En la Alquimia, cinco aberraciones se convierten en una esencia, y de esa esencia vuelven a nacer sus progenitores.`
      ], c.seed >>> 9)
    }) };
  }
  if (card.family === "convergence") {
    const species = card.name;
    const heir = choose([first, second], c.seed >>> 4);
    const voiceOf = heir === first ? c.a : c.b;
    return { source: "special", sections: written(Object.fromEntries(Object.entries(SPECIAL_LORE.convergence).map(([key, text]) =>
      [key, fill(text, { species: species.toLocaleLowerCase("es"), A: c.A, B: c.B, heir: heir.name, quirk: voiceOf("quirk"), deed: voiceOf("deed") })]))) };
  }
  if (card.family === "divine" && DIVINE_LORE[card.variantKey]) {
    const lore = choose(DIVINE_LORE[card.variantKey], c.seed >>> 2);
    return { source: "special", sections: written(Object.fromEntries(Object.entries(lore).map(([key, text]) => [key, fill(text, { name: c.name, A: c.A, B: c.B })]))) };
  }
  const kind = group(card);
  return { source: "generated", sections: written({
    origin: choose(ORIGINS[kind], c.seed)(c),
    life: choose(kind === "guild" ? GUILD_LIVES : LIVES, c.seed >>> 5)(c),
    deeds: choose(kind === "guild" ? GUILD_DEEDS : DEEDS, c.seed >>> 11)(c)
  }) };
}

// Las quimeras clásicas antiguas guardan una descripción genérica: aquí se
// sustituye por los rasgos visibles de cada progenitor.
export function cardDescription(card, getCard = () => null) {
  const text = card?.description ?? "";
  if (!/^Quimera que combina los rasgos de /.test(text) || !card.parents?.length) return text;
  const [first, second] = card.parents.map(id => getCard(id));
  if (!first || !second) return text;
  const part = parent => {
    const concept = getCreatureConcept(parent);
    if (concept?.features?.[0]) return `${concept.features[0]} de ${parent.name}`;
    return concept?.tools?.length ? `el oficio de ${parent.name} (${concept.tools.slice(0, 2).join(" y ")})` : `la forma de ${parent.name}`;
  };
  const [one, two] = [part(first), part(second)];
  if (!one || !two) return text;
  return first.id === second.id
    ? `${capitalize(one)}, reforzado por la unión de dos ejemplares del mismo linaje.`
    : `${capitalize(one)} y ${two}, unidos en un solo cuerpo por el crisol.`;
}
