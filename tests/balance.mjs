import assert from 'node:assert/strict'
import {
  ABILITIES, CARDS, CATEGORIES, PACKS, RARITIES, RECIPES, STARTER, STATS, TRAITS,
} from '../docs/catalog.js'
import {
  acknowledgeReveal, createGame, fuseCards, getCard,
  getPackOdds, loadGame, openPack, previewFusion, serializeGame,
} from '../docs/engine.js'
import {
  claimExpedition, EXPEDITION_ROUTES, previewExpedition as previewTrip, startExpedition,
} from '../docs/expeditions.js'
import { getCreatureProfiles } from '../docs/creature-profiles.js'

const byRarity = () => Array(RARITIES.length).fill(0)
const budget = card => Object.values(card.stats).reduce((total, value) => total + value, 0)
const pairKey = (first, second) => [first, second].sort().join('|')
const power = card => Object.values(getCreatureProfiles(card).combat.stats).reduce((sum, value) => sum + value, 0)

// Hace una expedición completa en tiempo simulado: sale y se recoge al volver.
function trip(state, routeId, ids, seed = 1) {
  const started = startExpedition(state, routeId, ids, getCard, { now: 0, seed })
  assert.ok(started.ok, started.error)
  const claimed = claimExpedition(started.state, started.entry.id, getCard, { now: started.entry.endsAt })
  assert.ok(claimed.ok, claimed.error)
  return { ...claimed, entry: started.entry }
}
const quantum = 0.000001
const certainSuccess = () => 0

function settle(result) {
  assert.ok(result.ok, result.error)
  const finalized = acknowledgeReveal(result.state, result.reveal.id)
  assert.ok(finalized.ok, finalized.error)
  return finalized.state
}

function richGame(inventory) {
  return { ...createGame(), coins: 1_000_000, inventory }
}

function randomFrom(seed) {
  let number = seed >>> 0
  return () => {
    number = (Math.imul(number, 1_664_525) + 1_013_904_223) >>> 0
    return number / 4_294_967_296
  }
}

function verifyCatalog() {
  const ids = new Set(CARDS.map(card => card.id))
  assert.equal(ids.size, CARDS.length, 'Los identificadores de cartas deben ser únicos')
  assert.ok(CARDS.length >= 12, 'El catálogo inicial necesita variedad')
  assert.ok(new Set(CARDS.map(card => card.category)).size >= 5, 'El catálogo debe cubrir las cinco familias anunciadas')
  assert.ok(Object.keys(STARTER).every(id => ids.has(id)), 'El grupo inicial solo admite cartas del catálogo')
  for (const [id, ability] of Object.entries(ABILITIES)) {
    assert.ok(STATS[ability.stat], `Atributo de habilidad inválido: ${id}`)
    assert.ok(Number.isInteger(ability.bonus) && ability.bonus > 0 && ability.bonus <= 3, `Bono de habilidad inválido: ${id}`)
  }
  const pairs = new Set()
  for (const recipe of RECIPES) {
    assert.equal(recipe.parents.length, 2, recipe.name)
    assert.ok(recipe.parents.every(id => ids.has(id)), `Receta con progenitor desconocido: ${recipe.name}`)
    const key = pairKey(...recipe.parents)
    assert.ok(!pairs.has(key), `La receta ${recipe.name} duplica un par`)
    pairs.add(key)
    if (recipe.traits) assert.ok(recipe.traits.every(trait => TRAITS[trait]), recipe.name)
    if (recipe.specialization) {
      const { stat, weight } = recipe.specialization
      assert.ok(STATS[stat] && Number.isFinite(weight) && weight >= 0 && weight <= 6, recipe.name)
    }
  }
  for (const card of CARDS) {
    assert.match(card.id, /^[a-z0-9_-]+$/)
    assert.ok(CATEGORIES[card.category] && card.category !== 'fusion', card.name)
    assert.ok(RARITIES[card.rarity], `Rareza inválida: ${card.name}`)
    assert.ok(budget(card) <= RARITIES[card.rarity].budget, `Presupuesto excedido: ${card.name}`)
    assert.deepEqual(Object.keys(card.stats).sort(), Object.keys(STATS).sort(), card.name)
    assert.ok(Object.values(card.stats).every(value => Number.isInteger(value) && value > 0), card.name)
    assert.ok(card.traits.every(trait => TRAITS[trait]), `Rasgo desconocido: ${card.name}`)
    assert.ok(ABILITIES[card.ability], `Habilidad desconocida: ${card.name}`)
  }
  for (const pack of PACKS) {
    assert.equal(pack.weights.length, RARITIES.length, pack.name)
    for (const [rarity, weight] of pack.weights.entries()) {
      assert.ok(Number.isFinite(weight) && weight >= 0, pack.name)
      assert.ok(!weight || CARDS.some(card =>
        card.rarity === rarity && (!pack.categories || pack.categories.includes(card.category))),
      `El sobre ${pack.name} ofrece una rareza sin cartas`)
    }
  }
  assert.ok(EXPEDITION_ROUTES.some(route => route.slots === 0), 'Hace falta una expedición sin cartas para no quedarse bloqueado')
}

function verifyFusions() {
  const inventory = Object.fromEntries(CARDS.map(card => [card.id, 2]))
  const recipes = new Map(RECIPES.map(recipe => [pairKey(...recipe.parents), recipe]))
  const state = richGame(inventory)
  const snapshot = serializeGame(state)
  let pairCount = 0
  let secondGenerationCount = 0
  const fusionsByRarity = byRarity()
  let recipeCount = 0

  for (const [index, first] of CARDS.entries()) {
    for (const second of CARDS.slice(index)) {
      const label = `${first.name} + ${second.name}`
      const preview = previewFusion(state, first.id, second.id)
      const reversed = previewFusion(state, second.id, first.id)
      assert.ok(preview.ok && reversed.ok, `La pareja debe poder fusionarse: ${label}`)
      assert.deepEqual(preview, reversed, `El orden cambió el presupuesto de fusión: ${label}`)

      const fusion = fuseCards(state, first.id, second.id, certainSuccess)
      const reversedFusion = fuseCards(state, second.id, first.id, certainSuccess)
      assert.ok(fusion.ok && reversedFusion.ok, label)
      const { card } = fusion
      assert.deepEqual(card, reversedFusion.card, `El orden cambió la carta: ${label}`)
      assert.equal(card.generation, 1, label)
      assert.equal(budget(card), RARITIES[card.rarity].budget, `Presupuesto incumplido: ${label}`)
      assert.ok(card.rarity <= Math.max(first.rarity, second.rarity) + 1, `Salto de rareza inesperado: ${label}`)
      if (card.rarity === 4) {
        assert.ok(Math.min(first.rarity, second.rarity) >= 3, `Una mítica exige dos progenitores de rareza épica: ${label}`)
      }
      assert.ok(card.traits.every(trait => TRAITS[trait]), label)
      assert.ok(ABILITIES[card.ability], label)
      assert.equal(fusion.state.coins, state.coins - preview.cost, label)
      assert.equal(fusion.state.inventory[card.id], 1, label)
      assert.equal(fusion.state.inventory[first.id] || 0, first.id === second.id ? 0 : 1, label)
      if (first.id !== second.id) {
        assert.equal(fusion.state.inventory[second.id], 1, label)
      }
      assert.ok(fusion.state.discovered.includes(card.id), label)
      assert.deepEqual(getCard(card.id, loadGame(serializeGame(fusion.state))), card, `La quimera cambió al cargar: ${label}`)

      const afterReveal = settle(fusion)
      const fresh = CARDS.find(card => card.id !== first.id && card.id !== second.id)
      const secondFusion = fuseCards(afterReveal, card.id, fresh.id, certainSuccess)
      const secondReversed = fuseCards(afterReveal, fresh.id, card.id, certainSuccess)
      assert.ok(secondFusion.ok && secondReversed.ok, `Fusión de segunda generación rechazada: ${label}`)
      assert.deepEqual(secondFusion.card, secondReversed.card, label)
      assert.equal(secondFusion.card.generation, 2, label)
      assert.equal(budget(secondFusion.card), RARITIES[secondFusion.card.rarity].budget, label)
      const reopened = loadGame(serializeGame(secondFusion.state))
      assert.deepEqual(getCard(secondFusion.card.id, reopened), secondFusion.card, label)
      assert.deepEqual(getCard(card.id, reopened), card, label)
      assert.ok(reopened.discovered.includes(card.id) && reopened.discovered.includes(secondFusion.card.id), label)

      const crossedLineage = previewFusion(afterReveal, card.id, first.id)
      assert.equal(crossedLineage.ok, false, `Se permitió reincorporar un ancestro: ${label}`)

      const recipe = recipes.get(pairKey(first.id, second.id))
      if (recipe) {
        assert.equal(card.name, recipe.name, label)
        if (recipe.rarity !== undefined) assert.equal(card.rarity, recipe.rarity, label)
        if (recipe.ability) assert.equal(card.ability, recipe.ability, label)
        recipeCount += 1
      }

      pairCount += 1
      secondGenerationCount += 1
      fusionsByRarity[card.rarity] += 1
    }
  }

  const baseId = CARDS[0].id
  const singleCopy = richGame({ [baseId]: 1 })
  assert.equal(fuseCards(singleCopy, baseId, baseId, certainSuccess).ok, false, 'Una sola copia no debe duplicarse al fusionar')
  assert.equal(fuseCards({ ...state, coins: 0 }, CARDS[0].id, CARDS[1].id, certainSuccess).ok, false, 'La fusión requiere moneda')
  assert.equal(serializeGame(state), snapshot, 'Las acciones deben preservar el estado que reciben')
  assert.equal(recipeCount, RECIPES.length, 'Cada receta debe ser alcanzable')
  return { pares: pairCount, segundaGeneracion: secondGenerationCount, recetas: recipeCount, rarezas: fusionsByRarity }
}

function verifyPack(pack, seed) {
  const rolls = 4_000
  let state = richGame({})
  const random = randomFrom(seed)
  const normalSlotsByRarity = byRarity()
  let forced = 0
  let misses = 0
  let worstStreak = 0
  let nativeSlots = 0
  const normal = getPackOdds(state, pack.id)
  assert.ok(normal.ok)
  assert.ok(Math.abs(normal.odds.reduce((sum, weight) => sum + weight, 0) - 100) < quantum, pack.name)
  for (let roll = 0; roll < rolls; roll += 1) {
    const odds = getPackOdds(state, pack.id)
    const result = openPack(state, pack.id, random)
    assert.ok(result.ok, pack.name)
    assert.equal(result.cards.length, pack.slots, pack.name)
    const resolved = result.cards.map(card => typeof card === 'string' ? getCard(card, result.state) : card)
    for (const card of resolved) {
      assert.ok(CARDS.some(base => base.id === card.id), `El sobre contiene una quimera: ${pack.name}`)
      assert.ok(!pack.categories || pack.categories.includes(card.category), `Carta fuera de la temática del sobre: ${card.name}`)
      assert.ok(result.state.inventory[card.id] > (state.inventory[card.id] || 0), card.name)
    }
    if (odds.pityActive) forced += 1
    for (const [slot, card] of resolved.entries()) {
      if (!odds.pityActive || slot < resolved.length - 1) {
        normalSlotsByRarity[card.rarity] += 1
        nativeSlots += 1
      }
    }
    if (pack.pityAt) {
      const qualified = resolved.some(card => card.rarity >= pack.pityRarity)
      misses = qualified ? 0 : misses + 1
      worstStreak = Math.max(worstStreak, misses)
      assert.equal(odds.pityActive, Boolean(state.pity[pack.id] >= pack.pityAt - 1), pack.name)
      assert.equal(result.state.pity[pack.id] || 0, misses, pack.name)
      assert.ok(misses < pack.pityAt, `Racha por encima de la garantía: ${pack.name}`)
    }
    assert.equal(result.state.coins, state.coins - pack.cost, pack.name)
    state = result.state
  }
  const observed = normalSlotsByRarity.map(count => count / nativeSlots)
  for (const [rarity, count] of normalSlotsByRarity.entries()) {
    const expected = normal.odds[rarity] / 100
    if (!expected) {
      assert.equal(count, 0, `Rareza con peso cero obtenida: ${pack.name}`)
    } else {
      const std = Math.sqrt(nativeSlots * expected * (1 - expected))
      assert.ok(Math.abs(count - nativeSlots * expected) < 6 * std + 1, `Frecuencia fuera del margen: ${pack.name}, rareza ${rarity}`)
    }
  }
  assert.equal(openPack({ ...state, coins: pack.cost - 1 }, pack.id, random).ok, false, 'El sobre requiere su costo completo')
  return {
    sobre: pack.name,
    aperturas: rolls,
    sobresConGarantiaActiva: forced,
    peorRacha: worstStreak,
    frecuenciaNatural: observed.map(value => Number((value * 100).toFixed(1))),
  }
}

function verifyRecovery() {
  const cheapest = Math.min(...PACKS.map(pack => pack.cost))
  let state = { ...createGame(), coins: 0, inventory: {} }
  let runs = 0
  while (state.coins < cheapest) {
    const run = trip(state, 'senda', [], runs + 1)
    assert.ok(run.state.coins > state.coins, 'La Senda siempre paga')
    state = run.state
    runs += 1
    assert.ok(runs <= 6, 'La recuperación sin cartas tarda demasiado')
  }
  return runs
}

function combinations(ids, size, start = 0, group = []) {
  if (group.length === size) return [group]
  const result = []
  for (let index = start; index < ids.length; index += 1) result.push(...combinations(ids, size, index + 1, [...group, ids[index]]))
  return result
}

function bestTeam(state, route) {
  const ids = Object.keys(state.inventory).filter(id => state.inventory[id] > 0 && getCard(id, state)?.category !== 'aberration')
  const ranked = ids.sort((a, b) => (getCreatureProfiles(getCard(b, state)).combat.stats[route.focus] ?? 0)
    - (getCreatureProfiles(getCard(a, state)).combat.stats[route.focus] ?? 0)).slice(0, 8)
  let best = null
  for (const team of combinations(ranked, route.slots)) {
    const preview = previewTrip(state, route.id, team, getCard)
    if (preview.ok && (!best || preview.power > best.power)) best = { ...preview, team }
  }
  return best
}

function verifyStarterFusion() {
  const initial = createGame()
  const fused = fuseCards(initial, 'alquimista', 'lobo', certainSuccess)
  assert.ok(fused.ok, 'Arcanolobo debe poder descubrirse con la colección inicial')
  const parents = ['alquimista', 'lobo'].map(id => getCard(id))
  assert.ok(power(fused.card) > Math.max(...parents.map(power)), 'La quimera debe superar en poder a sus progenitores')
  const route = EXPEDITION_ROUTES.find(entry => entry.id === 'observatorio')
  const before = bestTeam(initial, route).power
  const after = bestTeam(settle(fused), route).power
  assert.ok(after > before, 'Arcanolobo debe mejorar el mejor equipo en el Observatorio')
  return { carta: fused.card.name, ruta: route.name, poderAntes: before, poderDespues: after }
}

function verifyChimerasImprove() {
  const state = createGame()
  let checked = 0
  for (const [index, first] of CARDS.entries()) {
    for (const second of CARDS.slice(index)) {
      const result = fuseCards({ ...state, coins: 1000, inventory: { [first.id]: 2, [second.id]: 2 } }, first.id, second.id, certainSuccess)
      assert.ok(result.ok)
      assert.ok(power(result.card) > Math.max(power(first), power(second)), `${result.card.name} no supera a sus progenitores`)
      checked += 1
    }
  }
  return checked
}

function verifyExpeditionScoring() {
  const state = richGame(Object.fromEntries(CARDS.map(card => [card.id, 2])))
  const reachable = []
  for (const route of EXPEDITION_ROUTES.filter(entry => entry.focus)) {
    const team = bestTeam(state, route)
    assert.ok(team, route.name)
    const reversed = previewTrip(state, route.id, [...team.team].reverse(), getCard)
    assert.equal(reversed.power, team.power, `${route.name}: el orden del equipo no importa`)
    if (team.ratio >= 1) reachable.push(route.name)
    const first = trip(state, route.id, team.team, 7)
    const again = trip(first.state, route.id, team.team, 7)
    assert.ok(first.outcome.coins >= route.coins[0] * 0.3, route.name)
    if (team.ratio >= 1) assert.ok(first.outcome.coins >= again.outcome.coins, `${route.name}: la primera vez paga un extra`)
    for (const member of first.entry.members) assert.ok(first.state.health[member.copyId]?.fatigue > 0, 'El viaje cansa')
  }
  const initial = createGame()
  const starter = EXPEDITION_ROUTES.filter(route => route.focus && bestTeam(initial, route)?.ratio >= 1)
  assert.ok(starter.length >= 2, 'La colección inicial debe poder completar alguna ruta')
  assert.ok(starter.length < EXPEDITION_ROUTES.length - 1, 'Las rutas largas deben pedir mejores cartas')
  return { rutasConCatalogoBase: reachable, rutasIniciales: starter.map(route => route.name) }
}

function pickFusion(state) {
  const ids = Object.keys(state.inventory)
    .filter(id => state.inventory[id] > 0 && getCard(id, state).category !== 'aberration')
    .sort((first, second) => budget(getCard(second, state)) - budget(getCard(first, state)))
    .slice(0, 10)
  const options = []
  for (const [index, first] of ids.entries()) {
    for (const second of ids.slice(index)) {
      const preview = previewFusion(state, first, second)
      if (preview.ok && preview.affordable) {
        const firstCard = getCard(first, state)
        const secondCard = getCard(second, state)
        const copies = state.inventory[first] + state.inventory[second]
        const score = copies * 6 + budget(firstCard) + budget(secondCard)
        options.push({ first, second, score, cost: preview.cost })
      }
    }
  }
  return options.sort((a, b) => b.score - a.score || a.cost - b.cost)[0]
}

function bestPaying(state) {
  let best = { route: EXPEDITION_ROUTES[0], team: [], rate: (EXPEDITION_ROUTES[0].coins[0]) / EXPEDITION_ROUTES[0].minutes }
  for (const route of EXPEDITION_ROUTES.filter(entry => entry.focus)) {
    const team = bestTeam(state, route)
    if (!team || team.ratio < 1) continue
    const rate = route.coins[0] / route.minutes
    if (route.coins[0] > best.route.coins[0]) best = { route, team: team.team, rate }
  }
  return best
}

function simulateProgression(pack) {
  const campaigns = 12
  const purchases = 4
  let totalRuns = 0
  let totalHours = 0
  let maximumRuns = 0
  let totalDiscoveries = 0
  let totalFusions = 0
  for (let seed = 1; seed <= campaigns; seed += 1) {
    const random = randomFrom(seed * 777)
    let state = createGame()
    let expeditions = 0
    let minutes = 0
    for (let purchase = 0; purchase < purchases; purchase += 1) {
      if (purchase > 0) {
        const choice = pickFusion(state)
        if (choice) state = settle(fuseCards(state, choice.first, choice.second, random))
      }
      while (state.coins < pack.cost) {
        const { route, team } = bestPaying(state)
        const run = trip(state, route.id, team, Math.floor(random() * 2 ** 32))
        assert.ok(run.state.coins > state.coins)
        state = run.state
        expeditions += 1
        minutes += route.minutes
        assert.ok(expeditions < 60, `Partida ${seed}: economía lenta`)
      }
      const opened = openPack(state, pack.id, random)
      assert.ok(opened.ok)
      state = opened.state
    }
    totalRuns += expeditions
    totalHours += minutes / 60
    maximumRuns = Math.max(maximumRuns, expeditions)
    totalDiscoveries += state.discovered.length
    totalFusions += state.stats.fusions
  }
  return {
    sobre: pack.name,
    partidas: campaigns,
    sobresPorPartida: purchases,
    expedicionesPromedio: Number((totalRuns / campaigns).toFixed(1)),
    expedicionesMaximas: maximumRuns,
    horasDeExpedicionPromedio: Number((totalHours / campaigns).toFixed(1)),
    descubrimientosPromedio: Number((totalDiscoveries / campaigns).toFixed(1)),
    fusionesPromedio: Number((totalFusions / campaigns).toFixed(1)),
  }
}

verifyCatalog()
const summary = {
  cartasBase: CARDS.length,
  fusiones: verifyFusions(),
  fusionInicial: verifyStarterFusion(),
  expedicionesParaRecuperarse: verifyRecovery(),
  quimerasQueMejoran: verifyChimerasImprove(),
  expediciones: verifyExpeditionScoring(),
  sobres: PACKS.map((pack, index) => verifyPack(pack, 1_117 + index * 17)),
  progresion: PACKS.map(pack => simulateProgression(pack)),
}
console.log(JSON.stringify(summary, null, 2))
