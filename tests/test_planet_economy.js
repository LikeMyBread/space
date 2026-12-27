'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Planetary Economy: Populations, Consumer Goods, Raw Materials & Multi-Step Supply Chains ---');

// 1. Verify HTML overview elements for Population & Industry
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
assert(html.includes('id="planet-modal-population"'), 'index.html must include #planet-modal-population');
assert(html.includes('id="planet-modal-industry"'), 'index.html must include #planet-modal-industry');

// 2. Load data modules
const constantsMod = require('../data/constants.js');
const keybindingsMod = require('../data/keybindings.js');
const hullsMod = require('../data/hulls.js');
const enginesMod = require('../data/engines.js');
const weaponsMod = require('../data/weapons.js');
const outfitsMod = require('../data/outfits.js');
const goodsMod = require('../data/goods.js');
const planetsMod = require('../data/planets.js');
const systemsMod = require('../data/systems.js');
const paintsMod = require('../data/paints.js');
const diplomacyMod = require('../data/diplomacy.js');
const namesMod = require('../data/names.js');
const assetsMod = require('../data/assets.js');

Object.assign(globalThis, constantsMod);
Object.assign(globalThis, keybindingsMod);
Object.assign(globalThis, hullsMod);
Object.assign(globalThis, enginesMod);
Object.assign(globalThis, weaponsMod);
Object.assign(globalThis, outfitsMod);
Object.assign(globalThis, goodsMod);
Object.assign(globalThis, planetsMod);
Object.assign(globalThis, systemsMod);
Object.assign(globalThis, paintsMod);
Object.assign(globalThis, diplomacyMod);
Object.assign(globalThis, namesMod);
Object.assign(globalThis, assetsMod);

// 3. Verify all 6 core consumer goods, raw materials, and supply chain DAG
const expectedConsumerGoods = ['food', 'water_ice', 'household_goods', 'electronics', 'medical', 'luxury_goods'];
for (const gId of expectedConsumerGoods) {
  const g = goodsMod.getGoodById(gId);
  assert(g, `Consumer good ${gId} must exist in GOODS_DATA`);
  assert.strictEqual(g.isConsumerGood, true, `${gId} must be marked isConsumerGood`);
  assert(g.basePrice > 0, `${gId} must define positive basePrice`);
  assert(g.unitMass > 0, `${gId} must define positive unitMass`);
  assert(g.dailyConsumptionKgPerPerson > 0, `${gId} must define positive dailyConsumptionKgPerPerson in kg`);
}
assert.strictEqual(goodsMod.CONSUMER_GOOD_IDS.length, 6, 'Must have exactly 6 core consumer goods');

// Verify every non-consumer good (raw materials & intermediates) eventually reaches a consumer good via INDUSTRIES_DATA
const consumersByInput = new Map();
for (const ind of goodsMod.INDUSTRIES_DATA) {
  assert(ind.id && ind.name && ind.outputGoodId, `Industry ${ind.id} must define id, name, outputGoodId`);
  assert(goodsMod.getGoodById(ind.outputGoodId), `Industry ${ind.id} output ${ind.outputGoodId} must exist`);
  for (const inp of ind.inputs || []) {
    assert(goodsMod.getGoodById(inp.goodId), `Industry ${ind.id} input ${inp.goodId} must exist`);
    if (!consumersByInput.has(inp.goodId)) consumersByInput.set(inp.goodId, []);
    consumersByInput.get(inp.goodId).push(ind.outputGoodId);
  }
}

function reachesConsumerGood(goodId, visited = new Set()) {
  const g = goodsMod.getGoodById(goodId);
  if (!g) return false;
  if (g.isConsumerGood) return true;
  if (visited.has(goodId)) return false;
  visited.add(goodId);
  const nexts = consumersByInput.get(goodId) || [];
  for (const nxt of nexts) {
    if (reachesConsumerGood(nxt, visited)) return true;
  }
  return false;
}

for (const g of goodsMod.GOODS_DATA) {
  assert(
    reachesConsumerGood(g.id),
    `Good ${g.id} must ultimately feed into at least one consumer good`
  );
}
console.log(`✓ 1. All 6 core consumer goods, ${goodsMod.RAW_MATERIAL_IDS.length} raw materials, and ${goodsMod.INDUSTRIES_DATA.length} supply-chain industries verified (all chains lead to consumer goods)`);

// 4. Verify every planet across all settled star systems has a population estimate and a single valid industry
const seenIndustries = new Set();
let totalPlanets = 0;
let settledSystems = 0;
let emptySystems = 0;
for (const sys of systemsMod.SYSTEMS_DATA) {
  if (sys.isEmpty) {
    emptySystems++;
    assert.strictEqual(sys.planets.length, 0, `Empty system ${sys.id} must have 0 planets`);
    continue;
  }
  settledSystems++;
  for (const pl of sys.planets) {
    totalPlanets++;
    assert(typeof pl.population === 'number' && pl.population > 0, `Planet ${pl.name} (${sys.id}) must have a positive population`);
    assert(typeof pl.industry === 'string' && goodsMod.getIndustryById(pl.industry), `Planet ${pl.name} (${sys.id}) must have a valid single industry (got ${pl.industry})`);
    seenIndustries.add(pl.industry);
  }
}
for (const ind of goodsMod.INDUSTRIES_DATA) {
  assert(seenIndustries.has(ind.id), `Industry ${ind.id} must be represented on at least one planet in the galaxy`);
}
console.log(`✓ 2. All ${totalPlanets} planets across ${settledSystems} settled systems (+ ${emptySystems} empty systems) define population estimates and single industries covering all ${goodsMod.INDUSTRIES_DATA.length} industries`);

// 5. Setup headless runtime for live daily economy simulation tests
function createMockEl(tag, id = '') {
  const classes = new Set();
  const listeners = {};
  const el = {
    tagName: String(tag).toUpperCase(),
    id,
    style: {},
    className: '',
    textContent: '',
    disabled: false,
    src: '',
    alt: '',
    value: '',
    children: [],
    parentNode: null,
    _innerHTML: '',
    get innerHTML() { return this._innerHTML; },
    set innerHTML(val) { this._innerHTML = String(val); if (val === '') this.children = []; },
    classList: {
      add: (...n) => n.forEach((x) => classes.add(x)),
      remove: (...n) => n.forEach((x) => classes.delete(x)),
      contains: (x) => classes.has(x),
      toggle: (x, f) => { if (f === undefined) { if (classes.has(x)) classes.delete(x); else classes.add(x); } else if (f) classes.add(x); else classes.delete(x); },
    },
    setAttribute() {},
    getAttribute() { return null; },
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
    addEventListener(t, fn) { if (!listeners[t]) listeners[t] = []; listeners[t].push(fn); },
    dispatch(t, e = {}) { (listeners[t] || []).forEach((fn) => fn({ target: el, stopPropagation() {}, preventDefault() {}, ...e })); },
    click() { this.dispatch('click'); },
    blur() {},
    focus() {},
    querySelector() { return null; },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 640, height: 360 }),
    getContext: () => ({
      clearRect() {}, fillRect() {}, beginPath() {}, arc() {}, stroke() {}, fill() {},
      clip() {}, rect() {}, strokeRect() {}, moveTo() {}, lineTo() {}, closePath() {},
      fillText() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
      drawImage() {}, setLineDash() {}, measureText: () => ({ width: 10 }),
      createRadialGradient: () => ({ addColorStop() {} }),
      getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray((w || 1) * (h || 1) * 4) }),
      putImageData() {}, imageSmoothingEnabled: true,
    }),
    width: 176,
    height: 176,
  };
  return el;
}

const domMap = new Map();
global.document = {
  getElementById: (id) => {
    if (!domMap.has(id)) domMap.set(id, createMockEl('div', id));
    return domMap.get(id);
  },
  createElement: (tag) => createMockEl(tag),
  body: { appendChild() {} },
};
global.window = { addEventListener() {}, innerWidth: 1000, innerHeight: 600 };
global.performance = { now: () => 10000 };
global.Image = class { constructor() { this.width = 30; this.height = 30; } };

class MockContainer {
  constructor() {
    this.children = [];
    this.particleChildren = [];
    this._x = 0; this._y = 0;
    this.destroyed = false;
    const self = this;
    this.position = {
      get x() { return self._x; }, set x(v) { self._x = v; },
      get y() { return self._y; }, set y(v) { self._y = v; },
      set: (x, y) => { this._x = x; this._y = y; },
    };
    this.scale = { x: 1, y: 1, set(sx, sy) { this.x = sx; this.y = sy != null ? sy : sx; } };
    this.pivot = { set: (x, y) => { this.pivot.x = x; this.pivot.y = y; }, x: 0, y: 0 };
    this.rotation = 0;
    this.visible = true;
  }
  get x() { return this._x; } set x(v) { this._x = v; }
  get y() { return this._y; } set y(v) { this._y = v; }
  addChild(c) { c.parent = this; this.children.push(c); return c; }
  addChildAt(c, idx) { c.parent = this; this.children.splice(idx, 0, c); return c; }
  getChildIndex(c) { return this.children.indexOf(c); }
  removeChild(c) { const i = this.children.indexOf(c); if (i !== -1) this.children.splice(i, 1); c.parent = null; }
  addParticle(p) { this.particleChildren.push(p); }
  removeParticle(p) { const i = this.particleChildren.indexOf(p); if (i !== -1) this.particleChildren.splice(i, 1); }
  destroy() { this.destroyed = true; }
}

global.PIXI = {
  Assets: { get: () => ({ width: 30, height: 30 }), load: async () => ({}) },
  Container: MockContainer,
  ParticleContainer: MockContainer,
  Particle: class { constructor(opts = {}) { Object.assign(this, opts); } },
  Sprite: class extends MockContainer { constructor(tex) { super(); this.texture = tex || {}; } },
  Graphics: class extends MockContainer {
    clear() {} circle() { return this; } rect() { return this; }
    moveTo() { return this; } lineTo() { return this; } stroke() { return this; } fill() { return this; }
  },
  Texture: { from: () => ({ width: 30, height: 30 }), WHITE: { width: 3, height: 3 } },
  RenderTexture: { create: () => ({}) },
};

global.app = {
  stage: new MockContainer(),
  ticker: { add: () => {}, FPS: 60 },
  renderer: { resize() {} },
};

let code = fs.readFileSync(path.resolve(__dirname, '../main.js'), 'utf8');
code = code.replace('const rawImages = {};', 'const rawImages = new Proxy({}, { get: () => ({ width: 30, height: 30 }) });');
code = code.replace('let app;', 'var app = global.app;');
code = code.replace(/init\(\)\.catch[\s\S]*$/, '');

const runCode = new Function(`${code}\nreturn { setup };`);
const { setup } = runCode();
setup();

const W = global.window;

// 6. Test daily consumer consumption & met vs unmet price shifting
{
  const testPlanet = {
    name: 'TestConsumerWorld',
    settled: true,
    population: 1000, // Exact daily consumption: food=30u, water_ice=10u, household_goods=10u, electronics=4u, medical=4u, luxury_goods=2u
    industry: 'mining',
    market: [
      { goodId: 'food', price: 100, quantity: 100 }, // met -> price decreases
      { goodId: 'water_ice', price: 40, quantity: 2 }, // unmet (needs 10) -> price increases, stock -> 0
      { goodId: 'household_goods', price: 150, quantity: 50 }, // met -> price decreases
      { goodId: 'electronics', price: 260, quantity: 0 }, // unmet (needs 4) -> price increases
      { goodId: 'medical', price: 220, quantity: 10 }, // met -> price decreases
      { goodId: 'luxury_goods', price: 420, quantity: 1 }, // unmet (needs 2) -> price increases, stock -> 0
      { goodId: 'ore', price: 90, quantity: 50 },
    ],
  };

  const sum = W.simulatePlanetEconomyDay('test_sys', testPlanet);
  const mkt = W.getLivePlanetMarket('test_sys', testPlanet);
  const byId = Object.fromEntries(mkt.map((m) => [m.goodId, m]));

  // Check exact consumption amounts
  assert.strictEqual(sum.consumedByGood.food, 30, '1000 pop must consume 30 units (750 kg) of food/day');
  assert.strictEqual(byId.food.quantity, 70);
  assert(byId.food.price < 100, `Met food demand must decrease price (got ${byId.food.price})`);

  assert.strictEqual(byId.water_ice.quantity, 0, 'Unmet water_ice demand drains remaining stock to 0');
  assert(byId.water_ice.price > 40, `Unmet water_ice demand must increase price (got ${byId.water_ice.price})`);

  assert.strictEqual(sum.consumedByGood.household_goods, 10, '1000 pop must consume 10 units (200 kg) of household goods/day');
  assert.strictEqual(byId.household_goods.quantity, 40);
  assert(byId.household_goods.price < 150, 'Met household_goods demand must decrease price');

  assert(byId.electronics.price > 260, 'Unmet electronics demand must increase price');
  assert.strictEqual(sum.consumedByGood.medical, 4);
  assert(byId.medical.price < 220, 'Met medical demand must decrease price');
  assert.strictEqual(byId.luxury_goods.quantity, 0);
  assert(byId.luxury_goods.price > 420, 'Unmet luxury_goods demand must increase price');

  console.log('✓ 3. Daily consumer goods consumption and met/unmet price shifts verified for all 6 consumer goods');
}

// 7. Test primary extraction proportional to population
{
  const smallMine = { name: 'SmallMine', settled: true, population: 1000, industry: 'mining', market: [{ goodId: 'ore', price: 90, quantity: 0 }] };
  const bigMine = { name: 'BigMine', settled: true, population: 3000, industry: 'mining', market: [{ goodId: 'ore', price: 90, quantity: 0 }] };
  const s1 = W.simulatePlanetEconomyDay('test_sys', smallMine);
  const s2 = W.simulatePlanetEconomyDay('test_sys', bigMine);
  assert.strictEqual(s1.producedGoodId, 'ore');
  assert.strictEqual(s2.producedGoodId, 'ore');
  assert.strictEqual(s2.producedUnits, s1.producedUnits * 3, 'Primary production must scale proportionally with population (3x pop = 3x ore)');
  console.log(`✓ 4. Primary raw material extraction scales proportionally with population (1k -> ${s1.producedUnits} u/day, 3k -> ${s2.producedUnits} u/day)`);
}

// 8. Test secondary manufacturing conversion + supply/demand price shifting on BOTH inputs and outputs
{
  // Electronics Assembly: 1 microchips + 1 refined_metals -> 2 electronics (12 batches / 1000 pop)
  const stockedFactory = {
    name: 'StockedElecWorld',
    settled: true,
    population: 1000, // 12 batches -> needs 12 microchips + 12 refined_metals -> produces 24 electronics (then consumes 4 electronics)
    industry: 'electronics_manufacturing',
    market: [
      { goodId: 'microchips', price: 210, quantity: 40 },
      { goodId: 'refined_metals', price: 180, quantity: 40 },
      { goodId: 'electronics', price: 260, quantity: 20 },
    ],
  };
  const sumFull = W.simulatePlanetEconomyDay('test_sys', stockedFactory);
  const fullMkt = Object.fromEntries(W.getLivePlanetMarket('test_sys', stockedFactory).map((m) => [m.goodId, m]));
  assert.strictEqual(sumFull.actualBatches, 12, 'Stocked factory must run full 12 batches');
  assert.strictEqual(sumFull.producedUnits, 24, '12 batches x 2 = 24 electronics produced');
  assert.strictEqual(fullMkt.microchips.quantity, 40 - 12, 'Factory must consume 12 microchips');
  assert.strictEqual(fullMkt.refined_metals.quantity, 40 - 12, 'Factory must consume 12 refined_metals');
  assert.strictEqual(fullMkt.electronics.quantity, 20 + 24 - 4, 'Net electronics = 20 + 24 produced - 4 consumed = 40');
  assert(fullMkt.microchips.price < 210, 'Met microchips input demand must decrease input price');
  assert(fullMkt.refined_metals.price < 180, 'Met refined_metals input demand must decrease input price');
  assert(fullMkt.electronics.price < 260, 'Abundant electronics output must decrease output price');

  // Starved factory: missing microchips -> cannot run full batches -> input price increases AND output price increases!
  const starvedFactory = {
    name: 'StarvedElecWorld',
    settled: true,
    population: 1000,
    industry: 'electronics_manufacturing',
    market: [
      { goodId: 'microchips', price: 210, quantity: 2 }, // needs 12 -> shortage!
      { goodId: 'refined_metals', price: 180, quantity: 40 }, // needs 12 -> met!
      { goodId: 'electronics', price: 260, quantity: 0 }, // produces 4, consumes 4 -> net 0, factory starved!
    ],
  };
  const sumStarved = W.simulatePlanetEconomyDay('test_sys', starvedFactory);
  const starvedMkt = Object.fromEntries(W.getLivePlanetMarket('test_sys', starvedFactory).map((m) => [m.goodId, m]));
  assert.strictEqual(sumStarved.actualBatches, 2, 'Starved factory limited to 2 batches by microchips');
  assert.strictEqual(sumStarved.producedUnits, 4, '2 batches x 2 = 4 electronics produced');
  assert.strictEqual(starvedMkt.microchips.quantity, 0);
  assert(starvedMkt.microchips.price > 210, 'Unmet microchips input demand must increase input price');
  assert(starvedMkt.refined_metals.price < 180, 'Met refined_metals input demand must decrease input price');
  // Starved luxury factory (where output is not immediately offset by met consumer demand) raises output price
  const starvedSmelter = {
    name: 'StarvedSmelterWorld',
    settled: true,
    population: 1000,
    industry: 'smelting',
    market: [
      { goodId: 'ore', price: 90, quantity: 2 }, // needs 32 -> shortage!
      { goodId: 'refined_metals', price: 180, quantity: 5 },
    ],
  };
  W.simulatePlanetEconomyDay('test_sys', starvedSmelter);
  const smelterMkt = Object.fromEntries(W.getLivePlanetMarket('test_sys', starvedSmelter).map((m) => [m.goodId, m]));
  assert(smelterMkt.ore.price > 90, 'Starved smelter must raise Raw Ore input price');
  assert(smelterMkt.refined_metals.price > 180, 'Starved smelter must raise Refined Metals output price');
  console.log('✓ 5. Secondary manufacturing input conversion, output production, and input/output price shifts verified');
}

// 9. Verify Planet Overview modal displays Population & Industry
{
  const sugar = W.planets[0];
  W.landOnPlanet(sugar);
  const popText = document.getElementById('planet-modal-population').textContent;
  const indText = document.getElementById('planet-modal-industry').textContent;
  assert(popText.includes('2,200'), `Sugar population readout must show 2,200 (got "${popText}")`);
  assert(indText.includes('Ice Harvesting') && indText.includes('Water Ice'), `Sugar industry readout must show Ice Harvesting / Water Ice (got "${indText}")`);
  W.departPlanet();
  console.log(`✓ 6. Planet Overview displays Population (${popText}) and Industry (${indText})`);
}

  // 10. Test uncapped prices (no upper cap; 0 cr lower bound)
{
  const uncappedPlanet = {
    name: 'UncappedPriceWorld',
    settled: true,
    population: 1000,
    industry: 'mining',
    market: [
      { goodId: 'food', price: 85, quantity: 0 }, // persistent shortage -> price rises past 2.2x basePrice (187 cr)
      { goodId: 'water_ice', price: 30, quantity: 100000 }, // persistent surplus -> price drops all the way to 0 cr, never negative
      { goodId: 'household_goods', price: 150, quantity: 10000 },
      { goodId: 'electronics', price: 260, quantity: 10000 },
      { goodId: 'medical', price: 220, quantity: 10000 },
      { goodId: 'luxury_goods', price: 420, quantity: 10000 },
      { goodId: 'ore', price: 90, quantity: 50000 },
    ],
  };

  for (let d = 0; d < 80; d++) {
    W.simulatePlanetEconomyDay('test_sys', uncappedPlanet);
  }
  const mkt = Object.fromEntries(W.getLivePlanetMarket('test_sys', uncappedPlanet).map((m) => [m.goodId, m]));
  const foodBase = goodsMod.getGoodById('food').basePrice;
  assert(
    mkt.food.price > foodBase * 3.0,
    `Sustained shortage must push price above old 2.2x cap (food=${mkt.food.price}, 3x base=${foodBase * 3})`
  );
  assert.strictEqual(
    mkt.water_ice.price,
    0,
    `Sustained surplus must allow price to fall to 0 cr floor without going negative (got ${mkt.water_ice.price})`
  );
  console.log(`✓ 7. Uncapped pricing verified: scarce food rose to ${mkt.food.price} cr (>${foodBase * 3} cr), abundant water_ice bottomed at ${mkt.water_ice.price} cr`);
}

// 11. Test 5-day stockpile pricing target for non-consumer producers (primary & secondary)
{
  // Primary producer: mining at pop 1000 -> dailyTargetOutput = batchesPer1000Pop * outputQuantity (40 ore/day) -> 5-day stockpile target = 200 ore
  const miningInd = goodsMod.getIndustryById('mining');
  const mineDaily = miningInd.batchesPer1000Pop * miningInd.outputQuantity;
  const mineTarget = mineDaily * goodsMod.PLANET_PRODUCER_STOCKPILE_DAYS;

  const mineLow = {
    name: 'MineLowStock',
    settled: true,
    population: 1000,
    industry: 'mining',
    market: [{ goodId: 'ore', price: 100, quantity: mineTarget - mineDaily - 20 }], // after +daily -> < 5-day target -> price rises
  };
  const mineExact = {
    name: 'MineExactStock',
    settled: true,
    population: 1000,
    industry: 'mining',
    market: [{ goodId: 'ore', price: 100, quantity: mineTarget - mineDaily }], // after +daily -> exact 5-day target -> price holds steady
  };
  const mineHigh = {
    name: 'MineHighStock',
    settled: true,
    population: 1000,
    industry: 'mining',
    market: [{ goodId: 'ore', price: 100, quantity: mineTarget - mineDaily + 20 }], // after +daily -> > 5-day target -> price falls
  };

  W.simulatePlanetEconomyDay('test_sys', mineLow);
  W.simulatePlanetEconomyDay('test_sys', mineExact);
  W.simulatePlanetEconomyDay('test_sys', mineHigh);

  const pLow = W.getLivePlanetMarket('test_sys', mineLow).find((m) => m.goodId === 'ore');
  const pExact = W.getLivePlanetMarket('test_sys', mineExact).find((m) => m.goodId === 'ore');
  const pHigh = W.getLivePlanetMarket('test_sys', mineHigh).find((m) => m.goodId === 'ore');

  assert(pLow.price > 100, `Primary producer with <5 days stock (${pLow.quantity} < ${mineTarget}) must raise price (got ${pLow.price})`);
  assert.strictEqual(pExact.price, 100, `Primary producer with exact 5 days stock (${pExact.quantity} === ${mineTarget}) must hold price steady (got ${pExact.price})`);
  assert(pHigh.price < 100, `Primary producer with >5 days stock (${pHigh.quantity} > ${mineTarget}) must lower price (got ${pHigh.price})`);

  // Secondary non-consumer producer: smelting at pop 1000 -> dailyTargetOutput -> 5-day stockpile target
  const smeltingInd = goodsMod.getIndustryById('smelting');
  const smeltDaily = smeltingInd.batchesPer1000Pop * smeltingInd.outputQuantity;
  const smeltTarget = smeltDaily * goodsMod.PLANET_PRODUCER_STOCKPILE_DAYS;

  const smelterLow = {
    name: 'SmelterLowStock',
    settled: true,
    population: 1000,
    industry: 'smelting',
    market: [
      { goodId: 'ore', price: 90, quantity: 200 },
      { goodId: 'refined_metals', price: 180, quantity: smeltTarget - smeltDaily - 20 }, // after +daily -> < 5-day target -> price rises even at full production!
    ],
  };
  const smelterHigh = {
    name: 'SmelterHighStock',
    settled: true,
    population: 1000,
    industry: 'smelting',
    market: [
      { goodId: 'ore', price: 90, quantity: 200 },
      { goodId: 'refined_metals', price: 180, quantity: smeltTarget - smeltDaily + 20 }, // after +daily -> > 5-day target -> price falls
    ],
  };
  W.simulatePlanetEconomyDay('test_sys', smelterLow);
  W.simulatePlanetEconomyDay('test_sys', smelterHigh);
  const sLow = W.getLivePlanetMarket('test_sys', smelterLow).find((m) => m.goodId === 'refined_metals');
  const sHigh = W.getLivePlanetMarket('test_sys', smelterHigh).find((m) => m.goodId === 'refined_metals');
  assert(sLow.price > 180, `Secondary non-consumer producer with <5 days stock (${sLow.quantity} < ${smeltTarget}) must raise price (got ${sLow.price})`);
  assert(sHigh.price < 180, `Secondary non-consumer producer with >5 days stock (${sHigh.quantity} > ${smeltTarget}) must lower price (got ${sHigh.price})`);

  console.log(`✓ 8. Non-consumer 5-day stockpile pricing verified (mine target=${mineTarget}: <5d=${pLow.price}, =5d=${pExact.price}, >5d=${pHigh.price}; smelter target=${smeltTarget}: <5d=${sLow.price}, >5d=${sHigh.price})`);
}

console.log('\nALL PLANETARY ECONOMY TESTS PASSED!');
