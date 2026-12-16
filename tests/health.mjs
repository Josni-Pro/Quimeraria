import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { advanceArena, arenaOffers, beginArena, withdrawArena } from "../docs/arena.js";
import { ARENA_RULES } from "../docs/arena-config.js";
import { chooseMaterials, creatureCopies, removeInstances } from "../docs/creature-instances.js";
import { getCard, createGame, fuseCards, loadGame, previewFusion, SAVE_VERSION, serializeGame } from "../docs/engine.js";
import { claimExpedition, startExpedition } from "../docs/expeditions.js";
import { GAME_SECTIONS } from "../docs/game-nav.js";
import { arenaExposure, effectiveStats, healCopies, healCost, HEALTHY, healthFor, healthSummary, normalizeHealth, REST_RULES, restedHealth, rollWound, woundFamily } from "../docs/health.js";
import { trainingRoster, trainingOpponent } from "../docs/combat/roster.js";
import { startCombat } from "../docs/combat/engine.js";
import { finishCombat } from "../docs/combat/bots.js";

const copy = (id,index=0)=>`legacy:${id}:${index}`;
const gameWith = (health={})=>({ ...createGame(), coins:120, health,
  inventory:{lobo:3,mamut:2,alquimista:2,medica:2,herrera:2,obrero:2,ajolote:1,fenix:1} });
const reload = game=>loadGame(serializeGame(game));
const ok = result=>{ assert.ok(result.ok,result.error); return result; };
const squad = [copy("lobo"),copy("mamut"),null,null,copy("alquimista"),null];
const begin = (game,team=squad)=>beginArena(game,arenaOffers(game).board[0].id,team);

test("La migración v6 conserva identificadores y crea estados sanos separados por ejemplar",()=>{
  const initial = { ...gameWith(),version:6,baseCopies:{lobo:[{id:"base-copy-19",packId:"explorador",sequence:19}]} };
  delete initial.health;
  const migrated = loadGame(JSON.stringify(initial));
  assert.equal(migrated.version,SAVE_VERSION);
  assert.deepEqual(creatureCopies(migrated,"lobo").map(row=>row.id),["base-copy-19",copy("lobo"),copy("lobo",1)]);
  for (const id of Object.keys(migrated.inventory)) for (const row of creatureCopies(migrated,id)) assert.deepEqual(healthFor(migrated,row.id),HEALTHY);
  const damaged = reload({ ...migrated,health:{ [copy("lobo",1)]:{fatigue:43,wound:1,family:"bio"},unknown:{fatigue:60} } });
  assert.deepEqual(healthFor(damaged,copy("lobo")),HEALTHY);
  assert.equal(healthFor(damaged,copy("lobo",1)).fatigue,43);
  assert.equal(damaged.health.unknown,undefined);
});

test("Una pila histórica conserva los ordinales extremos al consumir huecos y al volver a cargar",()=>{
  const initial = { ...gameWith(),inventory:{lobo:24_000} };
  const tail = copy("lobo",23_999);
  const middle = copy("lobo",12_000);
  const chosen = chooseMaterials(initial,["lobo","lobo"],[tail,middle]);
  assert.deepEqual(chosen.map(row=>row.copyId),[tail,middle]);
  const older = reload({ ...initial,...removeInstances(initial,chosen),inventory:{lobo:23_998} });
  assert.deepEqual(older.legacyCopies.lobo,{head:0,removed:[12_000,23_999]});
  assert.equal(chooseMaterials(older,["lobo"],[tail]),null);
  assert.equal(chooseMaterials(older,["lobo"],[middle]),null);
  assert.equal(chooseMaterials(older,["lobo"],[copy("lobo",12_001)])[0].copyId,copy("lobo",12_001));
  const next = chooseMaterials(older,["lobo","lobo"]);
  const after = { ...older,...removeInstances(older,next),inventory:{lobo:23_996} };
  assert.equal(after.legacyCopies.lobo.head,2);
  assert.equal(chooseMaterials(after,["lobo"])[0].copyId,copy("lobo",2));
});

test("Límites, umbrales, atributos originales y bloqueos se aplican de forma independiente",()=>{
  assert.deepEqual(normalizeHealth({fatigue:-5,wound:-1,family:"bio"}),HEALTHY);
  assert.deepEqual(normalizeHealth({fatigue:999,wound:999,family:"arcane",reserve:999}),{fatigue:100,wound:3,family:"arcane",reserve:6});
  const stats = {vitality:100,strength:100,agility:100,magic:100,defense:100,resistance:100};
  assert.deepEqual(effectiveStats(stats,normalizeHealth({fatigue:24})).stats,stats);
  assert.equal(effectiveStats(stats,normalizeHealth({fatigue:25})).stats.agility,95);
  assert.equal(effectiveStats(stats,normalizeHealth({fatigue:50})).stats.magic,90);
  const effective = effectiveStats(stats,{fatigue:91,wound:2,family:"bio"});
  assert.deepEqual(effective.stats,{vitality:85,strength:70,agility:70,magic:80,defense:100,resistance:100});
  assert.equal(stats.agility,100);
  assert.ok(healthSummary(normalizeHealth({fatigue:99})).available);
  assert.equal(healthSummary(normalizeHealth({fatigue:100})).blocked,"Agotada");
  assert.equal(healthSummary(normalizeHealth({wound:3})).blocked,"Herida grave");
  assert.equal(healthSummary(HEALTHY,true).blocked,"Ocupada");
  assert.equal(healthSummary(HEALTHY,"En Arena").blocked,"En Arena");
});

test("Exposición, incapacidad, regeneración y protección afectan fatiga y heridas reproducibles",()=>{
  const unit = {stats:{resistance:48},hp:180,maxHp:200,metrics:{received:20}};
  const lobo = getCard("lobo");
  const noRisk = arenaExposure(lobo,unit,{actions:6});
  assert.equal(noRisk.chance,0);
  const hurt = { ...unit,hp:0,metrics:{received:225} };
  const exposure = arenaExposure(lobo,hurt,{actions:6,specials:2});
  const briefer = arenaExposure(lobo,hurt,{actions:1});
  const protectedUnit = arenaExposure(lobo,hurt,{actions:6,specials:2,absorbed:160});
  const regenerative = arenaExposure(getCard("ajolote"),hurt,{actions:6,specials:2});
  assert.ok(exposure.fatigue>briefer.fatigue && exposure.fatigue<=22);
  assert.ok(exposure.chance>.5 && exposure.severe>0 && exposure.moderate>0);
  assert.ok(regenerative.chance<exposure.chance && regenerative.fatigue<exposure.fatigue);
  assert.ok(protectedUnit.chance<exposure.chance);
  for (const [random,severity] of [[[0,0],3],[[0,.2],2],[[0,.95],1],[[.99],0]]) {
    assert.equal(rollWound(exposure,()=>random.shift()),severity);
  }
  assert.equal(woundFamily(getCard("lobo")),"bio");
  assert.equal(woundFamily(getCard("thor")),"arcane");
});

test("La Arena liquida consecuencias y recompensas una vez y conserva todas las criaturas",()=>{
  const bench=copy("lobo",1);
  const initial = gameWith({ [bench]:{fatigue:16,wound:1,family:"bio"} });
  const match = ok(begin(initial));
  const turn = ok(advanceArena(match.state,match.active.id,1,[]));
  const resumed = reload(turn.state);
  const plain = health => Object.fromEntries(Object.entries(health ?? {}).map(([id,{ at,...record }])=>[id,record]));
  assert.deepEqual(plain(resumed.health),plain(initial.health));
  const settled = ok(advanceArena(resumed,match.active.id,2,[],true));
  assert.equal(settled.receipt.health.length,3);
  assert.notEqual(new Set(settled.receipt.health.map(row=>row.after.fatigue)).size,1);
  assert.equal(settled.receipt.rested,1);
  assert.equal(healthFor(settled.state,bench).fatigue,10);
  assert.equal(healthFor(settled.state,bench).wound,1);
  assert.deepEqual(settled.state.inventory,initial.inventory);
  assert.deepEqual(reload(settled.state).arena.history[0].health,settled.receipt.health);
  assert.equal(advanceArena(reload(settled.state),match.active.id,2,[],true).ok,false);
});

test("Un abandono vacío no recupera la reserva y uno posterior aplica el desgaste ya confirmado",()=>{
  const bench=copy("lobo",1);
  const initial = gameWith({ [bench]:{fatigue:16,wound:0,family:null} });
  const match = ok(begin(initial));
  const early = ok(withdrawArena(match.state,match.active.id));
  assert.deepEqual(early.state.health,initial.health);
  assert.equal(early.receipt.rested,0);
  const afterRound = ok(advanceArena(match.state,match.active.id,1,[]));
  const withdrawn = ok(withdrawArena(reload(afterRound.state),match.active.id));
  assert.equal(withdrawn.receipt.rested,0);
  assert.ok(healthFor(withdrawn.state,copy("lobo")).fatigue>0);
  assert.equal(healthFor(withdrawn.state,bench).fatigue,16);
});

test("La Arena excluye gravedad y agotamiento. El entrenamiento usa atributos originales incluso en combate activo",()=>{
  const health = { [copy("lobo")]:{fatigue:79,wound:3,family:"bio"},[copy("mamut")]:{fatigue:100,wound:0,family:null} };
  const game = gameWith(health);
  assert.match(begin(game).error,/Herida grave/);
  assert.match(begin(game,[null,copy("mamut"),null,null,null,null]).error,/Agotada/);
  const other = ok(begin(game,[copy("lobo",1),null,null,null,null,null]));
  const occupied = reload(other.state);
  const roster = trainingRoster(occupied);
  const lobo = roster[0].copies[0];
  const arenaLobo = trainingRoster(occupied,ARENA_RULES)[0].copies[0];
  assert.ok(lobo.profile.stats.agility>arenaLobo.profile.stats.agility);
  assert.ok(lobo.profile.maxHp>arenaLobo.profile.maxHp);
  assert.equal(roster[0].copies[1].condition.blocked,"En Arena");
  const mock = ok(startCombat([lobo,roster[0].copies[1],null,null,null,null],trainingOpponent("watch","beginner",2),{seed:42}));
  assert.ok(finishCombat(mock.state,"beginner").result);
  assert.deepEqual(Object.fromEntries(Object.entries(occupied.health).map(([id,{ at,...record }])=>[id,record])),health);
});

test("Las criaturas se recuperan solas con el tiempo y curar al instante cuesta óbolos",()=>{
  const at = 1_000_000;
  const record = normalizeHealth({ fatigue:80,wound:3,family:"bio",at });
  assert.equal(restedHealth(record,at).wound,3);
  assert.equal(restedHealth(record,at+REST_RULES.minutesPerWound*60000).wound,2);
  assert.equal(restedHealth(record,at+10*60000).fatigue,80-10*REST_RULES.fatiguePerMinute);
  assert.deepEqual(restedHealth(record,at+4*60*60000),{ fatigue:0,wound:0,family:null,at });
  const game = gameWith({ [copy("lobo")]:{ fatigue:40,wound:2,family:"bio",at:Date.now() } });
  const cost = healCost(healthFor(game,copy("lobo")));
  assert.ok(cost > 0);
  assert.ok(!healCopies({ ...game,coins:cost-1 },[copy("lobo")]).ok);
  const healed = ok(healCopies(game,[copy("lobo")]));
  assert.equal(healed.state.coins,game.coins-cost);
  assert.deepEqual(healthFor(healed.state,copy("lobo")),HEALTHY);
  assert.ok(!healCopies(healed.state,[copy("lobo")]).ok);
});

test("Una carta de expedición no puede fusionarse ni ir a la Arena y vuelve cansada",()=>{
  const game = gameWith();
  const trip = ok(startExpedition(game,"puente",["mamut","mamut"],getCard,{ now:0,seed:3 }));
  const away = trip.entry.members.map(member=>member.copyId);
  assert.deepEqual(away,[copy("mamut"),copy("mamut",1)]);
  assert.ok(!previewFusion(trip.state,"mamut","lobo").ok);
  assert.ok(!begin(trip.state,[copy("lobo"),copy("mamut"),null,null,null,null]).ok);
  assert.ok(!claimExpedition(trip.state,trip.entry.id,getCard,{ now:trip.entry.endsAt-1 }).ok);
  const back = ok(claimExpedition(trip.state,trip.entry.id,getCard,{ now:trip.entry.endsAt }));
  assert.ok(back.state.coins > game.coins);
  for (const id of away) assert.ok(back.state.health[id].fatigue > 0);
  assert.ok(previewFusion(back.state,"mamut","lobo").ok);
  assert.deepEqual(reload(trip.state).expeditions,trip.state.expeditions);
});

test("La Forja consume la instancia herida exacta, preserva otras copias y rechaza a quien está en Arena",()=>{
  const hurt=copy("lobo",1), remains=copy("lobo",2);
  const game=gameWith({[hurt]:{fatigue:63,wound:2,family:"bio"},[remains]:{fatigue:11,wound:0,family:null}});
  const originals=previewFusion(game,"lobo","alquimista");
  assert.deepEqual(previewFusion(game,"lobo","alquimista",[hurt,copy("alquimista")]),originals);
  const active=ok(begin(game)).state;
  assert.ok(!fuseCards(active,"lobo","alquimista",()=>0,[copy("lobo"),copy("alquimista",1)]).ok);
  const achieved=ok(fuseCards(active,"lobo","alquimista",()=>0,[hurt,copy("alquimista",1)]));
  assert.deepEqual(creatureCopies(achieved.state,"lobo").map(row=>row.id),[copy("lobo"),remains]);
  assert.equal(achieved.state.health[hurt],undefined);
  assert.equal(healthFor(reload(achieved.state),remains).fatigue,11);
  assert.deepEqual(healthFor(achieved.state,creatureCopies(achieved.state,achieved.card.id)[0].id),HEALTHY);
});

test("Las páginas principales montan las mismas cinco secciones con la misma cabecera",()=>{
  assert.deepEqual(GAME_SECTIONS.map(([id])=>id),["forja","coleccion","sobres","expediciones","arena","objetivos"]);
  for (const file of ["index","arena"]) {
    const html=readFileSync(new URL(`../docs/${file}.html`,import.meta.url),"utf8");
    assert.match(html,/<header id="game-nav"><\/header>/);
    assert.match(html,/href="\.\/game-nav\.css"/);
  }
});

test("Curar cobra por heridas reales y por fatiga que ya penaliza; quien terminó sano no se hiere",()=>{
  assert.equal(healCost({ fatigue:24,wound:0 }),0);
  assert.equal(healCost({ fatigue:25,wound:0 }),1);
  assert.deepEqual([1,2,3].map(wound=>healCost({ fatigue:0,wound })),REST_RULES.woundPrices.slice(1));
  const game = gameWith({ [copy("lobo")]:{ fatigue:12,wound:0,at:Date.now() } });
  const tired = healCopies(game,[copy("lobo")]);
  assert.equal(tired.ok,false);
  assert.match(tired.error,/se les pasa solo/i);
  // Recibió más del doble de su vida, pero sus aliados la curaron y terminó entera.
  const card = getCard("lobo",game);
  const healed = arenaExposure(card,{ hp:100,maxHp:100,metrics:{ received:240 },stats:{ resistance:10 } },{ actions:4 });
  assert.equal(healed.chance,0);
  const battered = arenaExposure(card,{ hp:30,maxHp:100,metrics:{ received:240 },stats:{ resistance:10 } },{ actions:4 });
  assert.ok(battered.chance > 0);
});
