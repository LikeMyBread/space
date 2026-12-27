'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Cargo Trading System, Hull Capacities, Cargo Mass Physics, and Refueling ---');

// 1. Verify index.html contains required Planet Trade/Refuel and Ship Cargo UI elements
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
assert(html.includes('id="trade-player-credits"'), 'index.html must include #trade-player-credits in Planet Trade UI');
assert(html.includes('id="pause-ship-cargo"'), 'index.html must include #pause-ship-cargo in Ship tab');
assert(html.includes('id="pause-ship-cargo-list"'), 'index.html must include #pause-ship-cargo-list in Ship tab');
assert(html.includes('id="planet-tab-overview"'), 'index.html must include #planet-tab-overview');
assert(html.includes('id="planet-tab-trade"'), 'index.html must include #planet-tab-trade');
assert(html.includes('id="planet-panel-trade"'), 'index.html must include #planet-panel-trade');
assert(html.includes('id="trade-planet-list"'), 'index.html must include #trade-planet-list');
assert(html.includes('id="trade-player-list"'), 'index.html must include #trade-player-list');
assert(html.includes('id="planet-refuel-btn"'), 'index.html must include #planet-refuel-btn');
assert(html.includes('.price-rating-low') && html.includes('.price-rating-medium') && html.includes('.price-rating-high'), 'index.html must style Low, Medium, and High price rating badges');
assert(html.includes('data/goods.js'), 'index.html must include data/goods.js script');
console.log('✓ index.html Ship System Readout and Planet Trade/Refuel UI verified');

// 2. Load data modules & verify exact hull cargo mass limits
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
Object.assign(globalThis, assetsMod);

const expectedStockCargoLimits = {
  Shuttle: 1500,
  Protogon: 2000,
  Delta: 200,
  Anvil: 200,
  Avocado: 4500,
  Crab: 2400,
  Skate: 150,
  Hammer: 100,
  Shadow: 200,
  Boat: 13000,
};

const stdEngine = enginesMod.ENGINES_DATA[0];
for (const [hullName, expectedStockCargo] of Object.entries(expectedStockCargoLimits)) {
  const hull = hullsMod.HULLS_DATA.find((h) => h.name === hullName);
  assert(hull, `Hull ${hullName} must exist`);
  assert.strictEqual(hull.cargoCapacity, undefined, `Hull ${hullName} should replace static cargoCapacity with massLimit`);
  const engCount = (hull.engine_mounts || [hull.engine_mount]).length;
  const engMass = stdEngine.mass * engCount;
  const outfitsMass = outfitsMod.computeOutfitsStats(hull.defaultOutfits).mass;
  const weaponsMass = (hull.hardpoints || []).reduce(
    (sum, hp) => sum + (hp.allowsTurret ? weaponsMod.WEAPONS_DATA.light_blaster_turret.mass : weaponsMod.WEAPONS_DATA.light_blaster.mass),
    0
  );
  const expectedMassLimit = hull.mass + engMass + outfitsMass + weaponsMass + expectedStockCargo;
  assert.strictEqual(
    hull.massLimit,
    expectedMassLimit,
    `Hull ${hullName} massLimit must equal stock dry mass + ${expectedStockCargo} kg (${expectedMassLimit} kg, got ${hull.massLimit})`
  );
}
console.log('✓ All 10 hulls define exact massLimit (replacing static cargoCapacity) matching default loadout + cargo capacity');

// 3. Verify settled trait, fuel prices, and planet markets
assert(goodsMod.GOODS_DATA.length >= 5, 'GOODS_DATA must define multiple tradable commodities');
for (const sys of systemsMod.SYSTEMS_DATA) {
  for (const p of sys.planets) {
    assert.strictEqual(typeof p.settled, 'boolean', `Planet ${p.name} must define boolean settled trait`);
    if (p.settled) {
      assert(typeof p.fuelPrice === 'number' && p.fuelPrice > 0, `Settled planet ${p.name} must have a positive fuelPrice`);
    }
    assert(Array.isArray(p.market) && p.market.length > 0, `Planet ${p.name} must define market goods`);
  }
}
const sugarDef = planetsMod.PLANETS_DATA.find((p) => p.name === 'Sugar');
const pepperDef = planetsMod.PLANETS_DATA.find((p) => p.name === 'Pepper');
const pepper2Def = planetsMod.PLANETS_DATA.find((p) => p.name === 'Pepper II');
assert.strictEqual(sugarDef.settled, true, 'Sugar must be settled');
assert.strictEqual(pepperDef.settled, true, 'Pepper must be settled');
assert.strictEqual(pepper2Def.settled, false, 'Pepper II must be unsettled');
console.log('✓ Planet settled traits, fuel prices, and regional markets verified');

// 4. Mock DOM & PIXI for full integration tests with main.js
const mockElement = (tagOrId = '') => {
  const initialClasses = [];
  if (tagOrId === 'pause-modal' || tagOrId === 'planet-modal' || tagOrId === 'pause-panel-map' || tagOrId === 'planet-panel-trade' || tagOrId === 'planet-refuel-btn') {
    initialClasses.push('hidden');
  }
  if (tagOrId === 'pause-tab-controls' || tagOrId === 'planet-tab-overview') {
    initialClasses.push('active');
  }
  const el = {
    id: tagOrId,
    tagName: tagOrId.toUpperCase(),
    style: {},
    children: [],
    disabled: false,
    classList: {
      _classes: new Set(initialClasses),
      add(c) { this._classes.add(c); },
      remove(c) { this._classes.delete(c); },
      contains(c) { return this._classes.has(c); },
      toggle(c, force) {
        if (force === true) this._classes.add(c);
        else if (force === false) this._classes.delete(c);
        else if (this._classes.has(c)) this._classes.delete(c);
        else this._classes.add(c);
      },
    },
    _listeners: {},
    addEventListener(event, fn) {
      if (!this._listeners[event]) this._listeners[event] = [];
      this._listeners[event].push(fn);
    },
    click(evt = {}) {
      if (this.disabled) return;
      if (this._listeners['click']) {
        for (const fn of this._listeners['click']) {
          fn({
            target: this,
            stopPropagation: () => {},
            ...evt,
          });
        }
      }
    },
    appendChild(child) {
      this.children.push(child);
      return child;
    },
    get textContent() { return this._textContent || ''; },
    set textContent(v) { this._textContent = String(v); },
    get innerHTML() { return this._innerHTML || ''; },
    set innerHTML(v) {
      this._innerHTML = String(v);
      if (v === '') this.children.length = 0;
    },
    getAllText() {
      let txt = this._textContent || '';
      for (const ch of this.children) {
        if (ch && typeof ch.getAllText === 'function') {
          txt += ' ' + ch.getAllText();
        }
      }
      return txt;
    },
    findButtons(label) {
      const found = [];
      const walk = (node) => {
        if (node.tagName === 'BUTTON' && (!label || node.textContent === label)) {
          found.push(node);
        }
        for (const ch of (node.children || [])) walk(ch);
      };
      walk(this);
      return found;
    },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 600 }),
    getContext: () => ({
      clearRect: () => {},
      fillRect: () => {},
      beginPath: () => {},
      arc: () => {},
      rect: () => {},
      strokeRect: () => {},
      clip: () => {},
      stroke: () => {},
      fill: () => {},
      moveTo: () => {},
      lineTo: () => {},
      fillText: () => {},
      save: () => {},
      restore: () => {},
      translate: () => {},
      rotate: () => {},
      scale: () => {},
      drawImage: () => {},
      setLineDash: () => {},
      createRadialGradient: () => ({ addColorStop: () => {} }),
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      getImageData: () => ({ data: new Uint8ClampedArray(400) }),
      putImageData: () => {},
    }),
    className: '',
    value: '',
    src: '',
    blur: () => {},
    width: 1000,
    height: 600,
  };
  return el;
};

const domMap = new Map();
global.document = {
  getElementById: (id) => {
    if (!domMap.has(id)) domMap.set(id, mockElement(id));
    return domMap.get(id);
  },
  createElement: (tag) => mockElement(tag),
};

global.window = {
  addEventListener: () => {},
  removeEventListener: () => {},
};
global.window.window = global.window;
global.setTimeout = () => 1;
global.clearTimeout = () => {};

class MockContainer {
  constructor() {
    this.children = [];
    this.x = 0;
    this.y = 0;
    this.rotation = 0;
    this.alpha = 1;
    this.visible = true;
    this.parent = null;
    this.scale = { x: 1, y: 1, set: (v) => { this.scale.x = v; this.scale.y = v; } };
    this.pivot = { x: 0, y: 0, set: (x, y) => { this.pivot.x = x; this.pivot.y = y; } };
    this.position = {
      get x() { return this._owner.x; },
      set x(v) { this._owner.x = v; },
      get y() { return this._owner.y; },
      set y(v) { this._owner.y = v; },
      set: (x, y) => { this.x = x; this.y = y; },
      _owner: this,
    };
  }
  addChild(child) {
    this.children.push(child);
    if (child && typeof child === 'object') child.parent = this;
    return child;
  }
  removeChild(child) {
    const idx = this.children.indexOf(child);
    if (idx !== -1) this.children.splice(idx, 1);
    if (child && typeof child === 'object') child.parent = null;
    return child;
  }
  destroy() { this.children.length = 0; }
}

class MockSprite extends MockContainer {
  constructor(texture) {
    super();
    this.texture = texture;
    this.anchor = { x: 0.5, y: 0.5, set: (x, y) => { this.anchor.x = x; this.anchor.y = y != null ? y : x; } };
  }
}

class MockGraphics extends MockContainer {
  clear() { return this; }
  moveTo() { return this; }
  lineTo() { return this; }
  circle() { return this; }
  rect() { return this; }
  stroke() { return this; }
  fill() { return this; }
}

global.PIXI = {
  Application: class {
    constructor() {
      this.canvas = mockElement('canvas');
      this.stage = new MockContainer();
      this.ticker = { add: () => {}, FPS: 60 };
    }
    init() { return Promise.resolve(); }
  },
  Container: MockContainer,
  Sprite: MockSprite,
  Graphics: MockGraphics,
  Assets: { load: async () => {}, get: () => ({ width: 200, height: 200 }) },
  Texture: { from: () => ({ width: 200, height: 200 }), WHITE: { width: 3, height: 3 } },
};

let code = fs.readFileSync(path.resolve(__dirname, '../main.js'), 'utf-8');
code = code.replace('const rawImages = {};', 'const rawImages = new Proxy({}, { get: () => ({ width: 200, height: 200 }) });');
code = code.replace('let app;', 'var app = global.app;');
code = code.replace(/init\(\)\.catch[\s\S]*$/, '');

global.app = {
  canvas: mockElement('canvas'),
  stage: new PIXI.Container(),
  ticker: { add: () => {}, FPS: 60 },
};

const runCode = new Function(`
  ${code}
  return { setup, applyThrust };
`);
const exp = runCode();
exp.setup();

// Browser-equivalent aliasing safety check (window === globalThis)
globalThis.getGoodById = global.window.getGoodById;
globalThis.getGalacticPriceRating = global.window.getGalacticPriceRating;

// Verify galactic price rating helper (Low / Medium / High)
assert.strictEqual(global.window.getGalacticPriceRating('water_ice', 25).label, 'Low', 'Water Ice at 25 cr (base 40) must be Low');
assert.strictEqual(global.window.getGalacticPriceRating('water_ice', 40).label, 'Medium', 'Water Ice at 40 cr (base 40) must be Medium');
assert.strictEqual(global.window.getGalacticPriceRating('water_ice', 70).label, 'High', 'Water Ice at 70 cr (base 40) must be High');
assert.strictEqual(global.window.getGalacticPriceRating('electronics', 250).label, 'Medium', 'Electronics at 250 cr (base 260) must be Medium');
assert.strictEqual(global.window.getGalacticPriceRating('ore', 125).label, 'High', 'Raw Ore at 125 cr (base 90) must be High');
console.log('✓ Galactic price rating helper (Low / Medium / High) verified');

const playerShip = global.window.playerShip;
const planets = global.window.planets;
const sugar = planets.find((p) => p.data.name === 'Sugar');
const pepper = planets.find((p) => p.data.name === 'Pepper');
const pepper2 = planets.find((p) => p.data.name === 'Pepper II');

const statusCreditsEl = document.getElementById('status-credits-val');
const statusCargoValEl = document.getElementById('status-cargo-val');
const statusCargoListEl = document.getElementById('status-cargo-list');
const statusMassEl = document.getElementById('status-mass-val');
const tradeTabBtn = document.getElementById('planet-tab-trade');
const tradePanel = document.getElementById('planet-panel-trade');
const overviewPanel = document.getElementById('planet-panel-overview');
const planetMarketList = document.getElementById('trade-planet-list');
const playerInvList = document.getElementById('trade-player-list');
const refuelBtn = document.getElementById('planet-refuel-btn');

// 5. Verify Ship System Readout initial credits & empty cargo
console.log('Testing Ship System Readout credits & cargo manifest...');
assert.strictEqual(playerShip.data.credits, constantsMod.STARTING_CREDITS, 'Player starts with STARTING_CREDITS');
assert(statusCreditsEl.textContent.includes('2,000'), `Ship readout must show credit balance (got "${statusCreditsEl.textContent}")`);
assert(statusCargoListEl.getAllText().includes('Empty'), 'Empty cargo manifest must display Empty');

// Switch player hull to Shuttle + Standard Thruster (1500 kg stock cargo) so we can test cargo & mass physics deterministically
const bodySelect = document.getElementById('body-select');
bodySelect.value = 'Shuttle';
if (bodySelect._listeners['change']) {
  for (const fn of bodySelect._listeners['change']) fn({ target: bodySelect });
}
const engineSelect = document.getElementById('engine-select');
engineSelect.value = 'thruster';
if (engineSelect._listeners['change']) {
  for (const fn of engineSelect._listeners['change']) fn({ target: engineSelect });
}
assert.strictEqual(global.window.getShipCargoCapacity(playerShip), 1500, 'Stock Shuttle cargo capacity must be 1500 kg');
// Verify lighter Turbo Thruster dynamically increases Shuttle cargo capacity (+300 kg -> 1800 kg)
engineSelect.value = 'turbo_thruster';
if (engineSelect._listeners['change']) {
  for (const fn of engineSelect._listeners['change']) fn({ target: engineSelect });
}
assert.strictEqual(global.window.getShipCargoCapacity(playerShip), 1800, 'Shuttle with lighter Turbo Thruster must have 1800 kg cargo capacity');
engineSelect.value = 'thruster';
if (engineSelect._listeners['change']) {
  for (const fn of engineSelect._listeners['change']) fn({ target: engineSelect });
}
assert.strictEqual(global.window.getShipCargoCapacity(playerShip), 1500, 'Switching back to Standard Thruster restores 1500 kg cargo capacity');
const emptyMass = global.window.getShipTotalMass(playerShip);
const emptyAccel = playerShip.data.accel;
const emptyMaxSpeed = playerShip.data.maxSpeed;
console.log('✓ Ship System Readout initialized with credits, empty cargo, and Shuttle capacity');

// 6. Land on Sugar, open Trade tab, buy cargo & verify cargo mass physics + weighted average price
console.log('Testing Trade tab, buying cargo, cargo mass physics, and weighted average price paid...');
global.window.landOnPlanet(sugar);
assert.strictEqual(global.window.activePlanetTab, 'overview', 'Planet modal opens to Overview tab');
tradeTabBtn.click();
assert.strictEqual(global.window.activePlanetTab, 'trade', 'Clicking Trade tab switches to Trade view');
assert(!tradePanel.classList.contains('hidden'), 'Trade panel must be visible');
assert(overviewPanel.classList.contains('hidden'), 'Overview panel must be hidden');
assert(planetMarketList.children.length > 0, 'Left column must list goods available on Sugar');

// Verify Sugar's Planet Market rows display Low, Medium, and High galactic price indicators
const sugarMarketRows = planetMarketList.children.map((row) => row.getAllText());
const sugarWaterRow = sugarMarketRows.find((t) => t.includes('Water Ice'));
const sugarElecRow = sugarMarketRows.find((t) => t.includes('Electronics'));
const sugarOreRow = sugarMarketRows.find((t) => t.includes('Raw Ore'));
assert(sugarWaterRow && sugarWaterRow.includes('Low'), `Water Ice on Sugar should be rated Low (got "${sugarWaterRow}")`);
assert(sugarElecRow && sugarElecRow.includes('Medium'), `Electronics on Sugar should be rated Medium (got "${sugarElecRow}")`);
assert(sugarOreRow && sugarOreRow.includes('High'), `Raw Ore on Sugar should be rated High (got "${sugarOreRow}")`);
console.log('✓ Planet Market displays Low, Medium, and High galactic price badges');

// Buy 10 units of Water Ice at Sugar (25 cr each, 50 kg each -> 500 kg, 250 cr)
const buyRes1 = global.window.buyCargo(sugar, 'water_ice', 10);
assert.strictEqual(buyRes1.ok, true, 'Buying 10 Water Ice on Sugar should succeed');
assert.strictEqual(buyRes1.avgPrice, 25, 'Average paid price for 10 Water Ice at 25 cr must be 25');
assert.strictEqual(playerShip.data.credits, 2000 - 250, 'Credits must decrease by 250');
assert.strictEqual(global.window.getShipCargoMass(playerShip), 500, 'Cargo mass must be 500 kg');

// Verify physics mass effect: adding 500 kg cargo must increase totalMass and reduce accel & maxSpeed
const loadedMass = global.window.getShipTotalMass(playerShip);
assert.strictEqual(loadedMass, emptyMass + 500, 'Total mass must include 500 kg cargo');
assert(playerShip.data.accel < emptyAccel, 'Acceleration must decrease when carrying cargo');
assert(playerShip.data.maxSpeed < emptyMaxSpeed, 'Max speed must decrease when carrying cargo');
const expectedLoadedAccel = (playerShip.data.engine.thrust * 1000) / loadedMass;
assert(Math.abs(playerShip.data.accel - expectedLoadedAccel) < 1e-6, 'Accel must equal thrust / (hull + engine + cargo mass)');

// Verify Ship System Readout shows updated credits, mass, and cargo list (Water Ice x10)
assert(statusCreditsEl.textContent.includes('1,750'), 'Ship readout credits must update to 1,750 cr');
assert(statusMassEl.textContent.includes(loadedMass.toLocaleString()), 'Ship readout total mass must include cargo mass');
assert(statusCargoValEl.textContent.includes('500 / 1,500'), 'Ship readout cargo bar must show 500 / 1,500 kg');
const manifestText = statusCargoListEl.getAllText();
assert(manifestText.includes('Water Ice') && manifestText.includes('x10'), `Ship readout cargo list must show Water Ice x10 (got "${manifestText}")`);

// Verify cargo capacity limit enforcement (1000 kg left -> buying 25 Water Ice = 1250 kg must fail)
const overCapRes = global.window.buyCargo(sugar, 'water_ice', 25);
assert.strictEqual(overCapRes.ok, false, 'Cannot buy cargo exceeding hull cargo capacity');
assert.strictEqual(overCapRes.reason, 'capacity', 'Rejection reason must be capacity');

// Verify right column displays Avg Paid & Profit/Loss
const invTextAtSugar = playerInvList.getAllText();
assert(invTextAtSugar.includes('Water Ice') && invTextAtSugar.includes('Avg Paid: 25 cr'), 'Inventory column must show good name and Avg Paid');

// Depart Sugar (advances 1 galactic day & runs daily planet economy) and land on Pepper
global.window.departPlanet();
global.window.landOnPlanet(pepper);
tradeTabBtn.click();

const pepperIceEntry = pepper.data.market.find((m) => m.goodId === 'water_ice');
const pepperIcePrice = pepperIceEntry.price;
pepperIceEntry.quantity = Math.max(pepperIceEntry.quantity, 20);
const expectedProfit = pepperIcePrice - 25;
const invTextAtPepper = playerInvList.getAllText();
assert(invTextAtPepper.includes('Avg Paid: 25 cr'), 'Avg Paid must persist at 25 cr on Pepper');
assert(invTextAtPepper.includes(`Sell: ${pepperIcePrice} cr`), `Sell price must show Pepper price (${pepperIcePrice} cr)`);
assert(invTextAtPepper.includes(`+${expectedProfit} cr`), `Profit indicator must show +${expectedProfit} cr per unit`);

// Buy 10 MORE units of Water Ice at Pepper -> new weighted avg = (10*25 + 10*pepperIcePrice)/20
const expectedAvg = (10 * 25 + 10 * pepperIcePrice) / 20;
const expectedAvgStr = expectedAvg % 1 === 0 ? String(expectedAvg) : expectedAvg.toFixed(1);
const buyRes2 = global.window.buyCargo(pepper, 'water_ice', 10);
assert.strictEqual(buyRes2.ok, true, 'Buying 10 more Water Ice at Pepper should succeed');
assert.strictEqual(buyRes2.avgPrice, expectedAvg, `Weighted average price paid must update to ${expectedAvg} cr`);
assert(playerInvList.getAllText().includes(`Avg Paid: ${expectedAvgStr} cr`), `Inventory column must show updated Avg Paid: ${expectedAvgStr} cr`);

// Sell 5 units of Water Ice at Pepper -> remaining 15 units keep avgPrice
const creditsBeforeSell = playerShip.data.credits;
const sellRes = global.window.sellCargo(pepper, 'water_ice', 5);
assert.strictEqual(sellRes.ok, true, 'Selling 5 Water Ice should succeed');
assert.strictEqual(playerShip.data.credits, creditsBeforeSell + 5 * pepperIcePrice, `Credits must increase by 5 * ${pepperIcePrice}`);
assert.strictEqual(playerShip.data.cargo.water_ice.quantity, 15, '15 Water Ice should remain');
assert.strictEqual(playerShip.data.cargo.water_ice.avgPrice, expectedAvg, `Avg paid price remains ${expectedAvg} after partial sale`);

// Sell remaining 15 units -> cargo empty, physics return to empty mass/accel/maxSpeed!
global.window.sellCargo(pepper, 'water_ice', 15);
assert.strictEqual(global.window.getShipCargoMass(playerShip), 0, 'Cargo mass must be 0 after selling all cargo');
assert.strictEqual(global.window.getShipTotalMass(playerShip), emptyMass, 'Total mass must return to empty mass');
assert(Math.abs(playerShip.data.accel - emptyAccel) < 1e-6, 'Accel must return to empty-ship accel');
assert(Math.abs(playerShip.data.maxSpeed - emptyMaxSpeed) < 1e-6, 'Max speed must return to empty-ship maxSpeed');
console.log('✓ Buying/selling cargo updates weighted avg price, profit/loss UI, cargo mass physics, and Ship Readout');

// 7. Test Refuel button on Settled vs Unsettled planets
console.log('Testing Refuel button on settled vs unsettled planets...');
// Still on Pepper (settled: true, fuelPrice: 65) in Shuttle (4 Jump Fuel Cells -> maxJumpFuel = 4)
const shuttleMaxFuel = playerShip.data.maxJumpFuel;
assert.strictEqual(shuttleMaxFuel, 4, 'Shuttle must have maxJumpFuel of 4 from 4 Jump Fuel Cells');
playerShip.data.jumpFuel = shuttleMaxFuel - 2;
global.window.renderPlanetModal();
assert(!refuelBtn.classList.contains('hidden'), 'Refuel button must be visible on settled planet Pepper');
assert(refuelBtn.textContent.includes('Refuel') && refuelBtn.textContent.includes('65 cr'), `Refuel button must display price (got "${refuelBtn.textContent}")`);
assert.strictEqual(refuelBtn.disabled, false, 'Refuel button must be enabled when fuel < max and credits sufficient');

const credsBeforeFuel = playerShip.data.credits;
refuelBtn.click();
assert.strictEqual(playerShip.data.jumpFuel, shuttleMaxFuel - 1, 'Refuel click must add 1 jump fuel');
assert.strictEqual(playerShip.data.credits, credsBeforeFuel - 65, 'Refuel click must deduct 65 cr');

// Refuel to full (4/4), button should disable
refuelBtn.click();
assert.strictEqual(playerShip.data.jumpFuel, shuttleMaxFuel, 'Second refuel click brings fuel to max (4)');
assert.strictEqual(refuelBtn.disabled, true, 'Refuel button must be disabled when fuel is full');

// Land on unsettled planet Pepper II -> Refuel button must be hidden and refuelShip rejected
global.window.departPlanet();
playerShip.data.jumpFuel = 1;
global.window.landOnPlanet(pepper2);
assert(refuelBtn.classList.contains('hidden'), 'Refuel button must be hidden on unsettled planet Pepper II');
const unsettledRefuel = global.window.refuelShip(pepper2);
assert.strictEqual(unsettledRefuel.ok, false, 'Refueling on unsettled planet must fail');
assert.strictEqual(unsettledRefuel.reason, 'unsettled', 'Failure reason must be unsettled');
assert.strictEqual(playerShip.data.jumpFuel, 1, 'Fuel must remain unchanged on unsettled planet');

console.log('✓ Settled planets provide paid Refuel button; unsettled planets do not');
console.log('\n--- All Cargo Trading, Physics, and Refueling tests passed! ---');
