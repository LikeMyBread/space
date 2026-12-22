'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Planet Outfitter & Shipyard Tabs ---');

// 1. Verify index.html contains Outfitter and Shipyard tab/panel markup
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
assert(html.includes('id="planet-tab-outfitter"'), 'index.html must include #planet-tab-outfitter');
assert(html.includes('id="planet-tab-shipyard"'), 'index.html must include #planet-tab-shipyard');
assert(html.includes('id="planet-panel-outfitter"'), 'index.html must include #planet-panel-outfitter');
assert(html.includes('id="planet-panel-shipyard"'), 'index.html must include #planet-panel-shipyard');
assert(html.includes('id="outfitter-shop-list"'), 'index.html must include #outfitter-shop-list');
assert(html.includes('id="outfitter-installed-list"'), 'index.html must include #outfitter-installed-list');
assert(html.includes('id="shipyard-list"'), 'index.html must include #shipyard-list');
assert(!html.includes('id="shipyard-detail"'), 'Shipyard must use inline expandable list instead of separate #shipyard-detail column');

// Verify responsive planet menu CSS: wrapping tabs + single-column trade/outfitter wrapping (buying on top, selling on bottom)
const styleBlock = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
const planetTabsCss = styleBlock.match(/\.planet-tabs\s*\{[^}]*\}/);
assert(planetTabsCss && planetTabsCss[0].includes('flex-wrap: wrap'), '.planet-tabs must wrap onto multiple lines when needed');
const tradeColsCss = styleBlock.match(/\.trade-columns\s*\{[^}]*\}/);
assert(tradeColsCss && tradeColsCss[0].includes('auto-fit'), '.trade-columns must responsively wrap to 1 column when narrow');
const compactMediaBlock = styleBlock.slice(styleBlock.indexOf('@media (max-width: 799px)'));
const compactTradeColsCss = compactMediaBlock.match(/\.trade-columns\s*\{[^}]*\}/);
assert(compactTradeColsCss && compactTradeColsCss[0].includes('grid-template-columns: 1fr'), 'Compact (<800px) .trade-columns must stack into 1 column');
const shipyardItemCss = styleBlock.match(/\.shipyard-item\s*\{[^}]*\}/);
assert(shipyardItemCss && shipyardItemCss[0].includes('flex-shrink: 0'), '.shipyard-item must set flex-shrink: 0 so wide-screen scrollable list does not squish items');
// Verify DOM order puts Buying on top and Selling on bottom for both Trade and Outfitter
assert(html.indexOf('id="trade-planet-column"') < html.indexOf('id="trade-player-column"'), 'Trade buying column must precede selling column');
assert(html.indexOf('id="outfitter-shop-column"') < html.indexOf('id="outfitter-installed-column"'), 'Outfitter buying column must precede selling column');
console.log('✓ index.html Outfitter, expandable Shipyard, and responsive Planet menu CSS verified');

// 2. Load data modules & verify pricing metadata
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
Object.assign(globalThis, assetsMod);

for (const [id, spec] of Object.entries(outfitsMod.OUTFITS_DATA)) {
  assert(typeof spec.price === 'number' && spec.price > 0, `Outfit ${id} must define positive price`);
}
for (const [id, w] of Object.entries(weaponsMod.WEAPONS_DATA)) {
  assert(typeof w.price === 'number' && w.price > 0, `Weapon ${id} must define positive price`);
}
for (const eng of enginesMod.ENGINES_DATA) {
  assert(typeof eng.price === 'number' && eng.price > 0, `Engine ${eng.name} must define positive price`);
}
for (const hull of hullsMod.HULLS_DATA) {
  assert(typeof hull.price === 'number' && hull.price > 0, `Hull ${hull.name} must define positive price`);
}
console.log('✓ All outfits, weapons, engines, and hulls define positive credit prices');

// 3. Setup headless DOM + PIXI mock for main.js integration testing
const mockElement = (tagOrId = '') => {
  const initialClasses = [];
  if (
    tagOrId === 'pause-modal' ||
    tagOrId === 'planet-modal' ||
    tagOrId === 'hail-modal' ||
    tagOrId === 'pause-panel-map' ||
    tagOrId === 'pause-panel-ship' ||
    tagOrId === 'pause-panel-diplomacy' ||
    tagOrId === 'planet-panel-trade' ||
    tagOrId === 'planet-panel-outfitter' ||
    tagOrId === 'planet-panel-shipyard' ||
    tagOrId === 'planet-refuel-btn'
  ) {
    initialClasses.push('hidden');
  }
  if (tagOrId === 'pause-tab-controls' || tagOrId === 'planet-tab-overview') {
    initialClasses.push('active');
  }
  const attrs = new Map();
  const el = {
    id: tagOrId,
    tagName: String(tagOrId).toUpperCase(),
    style: {},
    children: [],
    disabled: false,
    value: '',
    src: '',
    alt: '',
    title: '',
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
    setAttribute(k, v) { attrs.set(k, String(v)); },
    getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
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
    focus() {},
    blur() {},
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
    findByAttr(attrName, attrVal) {
      const results = [];
      const walk = (node) => {
        if (node && typeof node.getAttribute === 'function' && node.getAttribute(attrName) === attrVal) {
          results.push(node);
        }
        for (const ch of (node && node.children) || []) walk(ch);
      };
      walk(this);
      return results;
    },
    findButtons(label) {
      const found = [];
      const walk = (node) => {
        if (node && node.tagName === 'BUTTON' && (!label || node.textContent === label)) {
          found.push(node);
        }
        for (const ch of (node && node.children) || []) walk(ch);
      };
      walk(this);
      return found;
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
    getContext: () => ({
      save: () => {},
      restore: () => {},
      clearRect: () => {},
      fillRect: () => {},
      beginPath: () => {},
      arc: () => {},
      stroke: () => {},
      fill: () => {},
      moveTo: () => {},
      lineTo: () => {},
      closePath: () => {},
      translate: () => {},
      rotate: () => {},
      scale: () => {},
      drawImage: () => {},
      fillText: () => {},
      strokeRect: () => {},
      createRadialGradient: () => ({ addColorStop: () => {} }),
      getImageData: () => ({ data: new Uint8ClampedArray(64) }),
      putImageData: () => {},
      setLineDash: () => {},
    }),
    width: 176,
    height: 176,
  };
  return el;
};

const elements = {};
const getOrCreateEl = (id) => {
  if (!elements[id]) elements[id] = mockElement(id);
  return elements[id];
};

const windowListeners = {};
global.window = {
  innerWidth: 1200,
  innerHeight: 800,
  addEventListener: (ev, fn) => {
    if (!windowListeners[ev]) windowListeners[ev] = [];
    windowListeners[ev].push(fn);
  },
};

global.document = {
  activeElement: null,
  getElementById: (id) => getOrCreateEl(id),
  createElement: (tag) => mockElement(tag),
  querySelector: () => null,
  querySelectorAll: () => [],
};

const mockImg = { width: 32, height: 32 };
global.PIXI = {
  Application: class {
    constructor() {
      this.stage = {
        children: [],
        addChild(c) { this.children.push(c); return c; },
        removeChild(c) {
          const i = this.children.indexOf(c);
          if (i >= 0) this.children.splice(i, 1);
          return c;
        },
      };
      this.canvas = mockElement('canvas');
      this.ticker = { add() {}, remove() {} };
      this.screen = { width: 800, height: 600 };
    }
    async init() {}
  },
  Assets: {
    async load() {},
    get() { return { source: { resource: mockImg }, width: 32, height: 32 }; },
  },
  Container: class {
    constructor() {
      this.children = [];
      this.position = { x: 0, y: 0, set(x, y) { this.x = x; this.y = y; } };
      this.pivot = { x: 0, y: 0, set(x, y) { this.x = x; this.y = y; } };
      this.scale = { x: 1, y: 1, set(x, y) { this.x = x; this.y = y != null ? y : x; } };
      this.rotation = 0;
      this.visible = true;
      this.alpha = 1;
    }
    addChild(c) { c.parent = this; this.children.push(c); return c; }
    removeChild(c) {
      const i = this.children.indexOf(c);
      if (i >= 0) this.children.splice(i, 1);
      c.parent = null;
      return c;
    }
    addChildAt(c, idx) { c.parent = this; this.children.splice(idx, 0, c); return c; }
    getChildIndex(c) { return this.children.indexOf(c); }
    destroy() {}
  },
  Sprite: class {
    constructor(tex) {
      this.texture = tex;
      this.position = { x: 0, y: 0, set(x, y) { this.x = x; this.y = y; } };
      this.pivot = { x: 0, y: 0, set(x, y) { this.x = x; this.y = y; } };
      this.anchor = { x: 0, y: 0, set(x, y) { this.x = x; this.y = y != null ? y : x; } };
      this.scale = { x: 1, y: 1, set(x, y) { this.x = x; this.y = y != null ? y : x; } };
      this.rotation = 0;
      this.visible = true;
      this.alpha = 1;
      this.tint = 0xffffff;
    }
    destroy() {}
  },
  Graphics: class {
    constructor() { this.visible = true; }
    clear() { return this; }
    circle() { return this; }
    rect() { return this; }
    moveTo() { return this; }
    lineTo() { return this; }
    stroke() { return this; }
    fill() { return this; }
  },
  ParticleContainer: class {
    constructor() { this.particles = []; }
    addParticle(p) { this.particles.push(p); }
    removeParticle(p) {
      const i = this.particles.indexOf(p);
      if (i >= 0) this.particles.splice(i, 1);
    }
    removeParticles() { this.particles.length = 0; }
  },
  Particle: class {
    constructor(opts = {}) { Object.assign(this, opts); }
  },
  Texture: {
    from(src) { return { source: { resource: src || mockImg }, width: 32, height: 32 }; },
  },
};

global.Image = class {
  constructor() {
    this.width = 32;
    this.height = 32;
    this.complete = true;
  }
  set src(val) {
    this._src = val;
    if (typeof this.onload === 'function') {
      setTimeout(() => this.onload(), 0);
    }
  }
  get src() { return this._src; }
};

global.requestAnimationFrame = () => {};

function dispatchKeyDown(code, key, keyCode) {
  let prevented = false;
  const evt = {
    code,
    key,
    keyCode,
    target: { tagName: 'BODY' },
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    preventDefault() { prevented = true; },
  };
  for (const fn of (windowListeners['keydown'] || [])) {
    fn(evt);
  }
  return prevented;
}

(async () => {
  require('../main.js');
  await new Promise((r) => setTimeout(r, 80));

  const w = global.window;
  const playerShip = w.playerShip;
  assert(playerShip && playerShip.data, 'playerShip must be initialized');

  // Land on a settled planet and verify all 4 planet tabs & hotkeys
  const settledPlanet = w.planets.find((p) => p && p.data && p.data.settled);
  const unsettledPlanet = w.planets.find((p) => p && p.data && p.data.settled === false);
  assert(settledPlanet, 'Starting system must have a settled planet');
  assert(unsettledPlanet, 'Starting system must have an unsettled planet');

  // Availability everywhere check (both settled and unsettled planets offer full catalog for now)
  for (const p of [settledPlanet, unsettledPlanet]) {
    const availOut = w.getPlanetAvailableOutfits(p);
    assert.strictEqual(availOut.outfits.length, Object.keys(outfitsMod.OUTFITS_DATA).length, 'All outfits available everywhere');
    assert.strictEqual(availOut.weapons.length, Object.keys(weaponsMod.WEAPONS_DATA).length, 'All weapons available everywhere');
    assert.strictEqual(availOut.engines.length, enginesMod.ENGINES_DATA.length, 'All engines available everywhere');

    const availShips = w.getPlanetAvailableShips(p);
    assert.strictEqual(availShips.length, hullsMod.HULLS_DATA.length, 'All 10 hulls available everywhere');
  }
  console.log('✓ Everything available everywhere (settled & unsettled planets)');

  w.landOnPlanet(settledPlanet);
  assert.strictEqual(w.activePlanetTab, 'overview', 'Landing opens on overview tab');

  // Tab switching via clicks
  document.getElementById('planet-tab-outfitter').click();
  assert.strictEqual(w.activePlanetTab, 'outfitter', 'Clicking Outfitter tab activates outfitter');
  assert.strictEqual(document.getElementById('planet-panel-outfitter').classList.contains('hidden'), false);
  assert.strictEqual(document.getElementById('planet-panel-overview').classList.contains('hidden'), true);
  assert.strictEqual(document.getElementById('planet-panel-shipyard').classList.contains('hidden'), true);

  document.getElementById('planet-tab-shipyard').click();
  assert.strictEqual(w.activePlanetTab, 'shipyard', 'Clicking Shipyard tab activates shipyard');
  assert.strictEqual(document.getElementById('planet-panel-shipyard').classList.contains('hidden'), false);
  assert.strictEqual(document.getElementById('planet-panel-outfitter').classList.contains('hidden'), true);

  // Tab switching via landed hotkeys (F -> Outfitter, S -> Shipyard, O -> Overview)
  assert.strictEqual(dispatchKeyDown('KeyF', 'f', 70), true, 'KeyF should switch to Outfitter when landed');
  assert.strictEqual(w.activePlanetTab, 'outfitter');
  assert.strictEqual(dispatchKeyDown('KeyS', 's', 83), true, 'KeyS should switch to Shipyard when landed');
  assert.strictEqual(w.activePlanetTab, 'shipyard');
  assert.strictEqual(dispatchKeyDown('KeyO', 'o', 79), true, 'KeyO should switch to Overview when landed');
  assert.strictEqual(w.activePlanetTab, 'overview');
  console.log('✓ All 4 planet tabs (Overview, Trade, Outfitter, Shipyard) switch via clicks and hotkeys');

  // 4. Test Outfitter: System Outfits (buy, sell, maxPerShip, dynamic massLimit/cargoCapacity, physics update, credits check)
  playerShip.data.credits = 50000;
  const startFuelCap = playerShip.data.maxJumpFuel;
  const startMass = w.getShipTotalMass(playerShip);
  const startCargoCap = w.getShipCargoCapacity(playerShip);
  const startAccel = playerShip.data.accel;
  const fuelCellPrice = outfitsMod.OUTFITS_DATA.jump_fuel_cell.price;

  const buyCellRes = w.buyOutfit(settledPlanet, 'jump_fuel_cell', 1);
  assert.strictEqual(buyCellRes.ok, true, 'Buying Jump Fuel Cell should succeed');
  assert.strictEqual(playerShip.data.credits, 50000 - fuelCellPrice, 'Credits must decrease by outfit price');
  assert.strictEqual(playerShip.data.maxJumpFuel, startFuelCap + 1, 'maxJumpFuel must increase by 1');
  assert.strictEqual(w.getShipTotalMass(playerShip), startMass + 100, 'Total mass must increase by 100 kg');
  assert.strictEqual(w.getShipCargoCapacity(playerShip), startCargoCap - 100, 'Cargo capacity must shrink by 100 kg when adding 100 kg outfit');
  assert(playerShip.data.accel < startAccel, 'Increased mass must reduce acceleration');

  // Jump Drive maxPerShip: 1
  if (playerShip.data.outfits.jump_drive >= 1) {
    const dupJump = w.buyOutfit(settledPlanet, 'jump_drive', 1);
    assert.strictEqual(dupJump.ok, false, 'Buying a second Jump Drive must fail');
    assert.strictEqual(dupJump.reason, 'max_installed');
  }

  // Sell Jump Fuel Cell back (75% refund)
  const expectedCellRefund = w.getOutfitSellPrice('jump_fuel_cell');
  const creditsBeforeSell = playerShip.data.credits;
  const sellCellRes = w.sellOutfit(settledPlanet, 'jump_fuel_cell', 1);
  assert.strictEqual(sellCellRes.ok, true, 'Selling Jump Fuel Cell should succeed');
  assert.strictEqual(sellCellRes.totalRevenue, expectedCellRefund);
  assert.strictEqual(playerShip.data.credits, creditsBeforeSell + expectedCellRefund);
  assert.strictEqual(playerShip.data.maxJumpFuel, startFuelCap, 'maxJumpFuel restored after sell');
  assert.strictEqual(w.getShipTotalMass(playerShip), startMass, 'Total mass restored after sell');
  assert.strictEqual(w.getShipCargoCapacity(playerShip), startCargoCap, 'Cargo capacity restored after sell');

  // Insufficient credits check
  playerShip.data.credits = 10;
  const brokeRes = w.buyOutfit(settledPlanet, 'medium_reactor', 1);
  assert.strictEqual(brokeRes.ok, false);
  assert.strictEqual(brokeRes.reason, 'credits');
  console.log('✓ Outfitter system outfit buy/sell, maxPerShip, dynamic cargo capacity, credits, and physics updates verified');

  // 5. Test Outfitter: Weapons (sell, buy, hardpoint compatibility, dynamic massLimit cargo capacity)
  playerShip.data.credits = 100000;
  // Ensure player starts on Anvil (1 Light fixed hardpoint, 200 kg stock cargo capacity)
  const anvilBuy = w.buyShip(settledPlanet, 'Anvil');
  assert.strictEqual(anvilBuy.ok, true, 'Switching to Anvil via Shipyard should succeed');
  assert.strictEqual(playerShip.data.hull.name, 'Anvil');
  assert.strictEqual(playerShip.data.weapons.length, 1, 'Anvil starts with 1 Light Blaster');
  assert.strictEqual(w.getShipCargoCapacity(playerShip), 200, 'Stock Anvil cargo capacity = massLimit - stock dry mass = 200 kg');

  // Mass limit enforcement: buying 600 kg Medium Reactor on Anvil with only 200 kg free fails with mass_limit
  const overMassOutfit = w.buyOutfit(settledPlanet, 'medium_reactor', 1);
  assert.strictEqual(overMassOutfit.ok, false, 'Buying 600 kg outfit on Anvil with 200 kg free must fail');
  assert.strictEqual(overMassOutfit.reason, 'mass_limit');

  // Trying to buy another weapon when hardpoint is full fails with no_hardpoint
  const fullHpRes = w.buyWeapon(settledPlanet, 'light_blaster');
  assert.strictEqual(fullHpRes.ok, false);
  assert.strictEqual(fullHpRes.reason, 'no_hardpoint');

  // Selling 50 kg Light Blaster frees +50 kg cargo capacity (200 -> 250 kg)
  const sellBlasterRes = w.sellWeapon(settledPlanet, 'light_blaster');
  assert.strictEqual(sellBlasterRes.ok, true, 'Selling Light Blaster should succeed');
  assert.strictEqual(playerShip.data.weapons.length, 0, 'Weapon slot must be empty after sell');
  assert.strictEqual(w.getShipCargoCapacity(playerShip), 250, 'Removing 50 kg weapon must expand cargo capacity by +50 kg');

  const turretOnAnvil = w.buyWeapon(settledPlanet, 'light_blaster_turret');
  assert.strictEqual(turretOnAnvil.ok, false, 'Turret cannot mount on fixed-only Light hardpoint');
  assert.strictEqual(turretOnAnvil.reason, 'incompatible_hardpoint');

  // Re-buy Light Blaster on open hardpoint -> cargo capacity returns to 200 kg
  const rebuyBlaster = w.buyWeapon(settledPlanet, 'light_blaster');
  assert.strictEqual(rebuyBlaster.ok, true, 'Re-buying Light Blaster on open hardpoint should succeed');
  assert.strictEqual(playerShip.data.weapons.length, 1);
  assert.strictEqual(w.getShipCargoCapacity(playerShip), 200, 'Re-mounting 50 kg weapon returns cargo capacity to 200 kg');
  console.log('✓ Outfitter weapon buy/sell, hardpoint compatibility, and massLimit enforcement verified');

  // 6. Test Outfitter: Engine swapping (lighter Turbo Thruster adds +300 kg cargo capacity; heavier Standard Thruster blocked if cargo occupies it)
  playerShip.data.credits = 50000;
  assert.strictEqual(playerShip.data.engine.name, 'thruster', 'Stock Anvil uses Standard Thruster');
  const dupEng = w.buyEngine(settledPlanet, 'thruster');
  assert.strictEqual(dupEng.ok, false);
  assert.strictEqual(dupEng.reason, 'already_installed');

  const accelStd = playerShip.data.accel;
  const expectedSwap = w.getEngineSwapCost(enginesMod.ENGINES_DATA.find((e) => e.name === 'turbo_thruster'), playerShip);
  const swapRes = w.buyEngine(settledPlanet, 'turbo_thruster');
  assert.strictEqual(swapRes.ok, true, 'Swapping to Turbo Thruster should succeed');
  assert.strictEqual(playerShip.data.engine.name, 'turbo_thruster');
  assert.strictEqual(playerShip.data.credits, 50000 - expectedSwap.netCost);
  assert(playerShip.data.accel > accelStd, 'Turbo Thruster must increase acceleration');
  assert.strictEqual(w.getShipCargoCapacity(playerShip), 500, 'Swapping 1500 kg Std Thruster -> 1200 kg Turbo Thruster must add +300 kg cargo capacity (200 -> 500 kg)');
  assert.strictEqual(document.getElementById('engine-select').value, 'turbo_thruster', 'Sidebar engine dropdown synced');

  // Loading 400 kg of cargo onto Turbo Anvil (500 kg cap) blocks swapping back to heavier Std Thruster (+300 kg > 100 kg free)
  playerShip.data.cargo = { ore: { goodId: 'ore', name: 'Raw Ore', unitMass: 100, quantity: 4, avgPrice: 90 } };
  w.recalculateShipPhysics(playerShip);
  const blockedEngSwap = w.buyEngine(settledPlanet, 'thruster');
  assert.strictEqual(blockedEngSwap.ok, false, 'Swapping to heavier engine that would exceed massLimit with cargo aboard must fail');
  assert.strictEqual(blockedEngSwap.reason, 'mass_limit');
  playerShip.data.cargo = {};
  w.recalculateShipPhysics(playerShip);

  // Swapping back from Turbo Thruster to Standard Thruster refunds net difference and restores 200 kg cargo capacity
  const creditsBeforeDowngradeEng = playerShip.data.credits;
  const swapBackRes = w.buyEngine(settledPlanet, 'thruster');
  assert.strictEqual(swapBackRes.ok, true);
  assert(swapBackRes.netCost < 0, 'Downgrading from Turbo to Standard Thruster should have negative netCost (refund)');
  assert.strictEqual(playerShip.data.credits, creditsBeforeDowngradeEng - swapBackRes.netCost);
  assert.strictEqual(w.getShipCargoCapacity(playerShip), 200, 'Swapping back to Std Thruster restores 200 kg cargo capacity');
  console.log('✓ Outfitter engine swap, dynamic cargo capacity, massLimit guard, physics recalculation, and dropdown sync verified');

  // 7. Test Shipyard: Ship purchase, 75% trade-in, cargo preservation & overflow guard, UI clicks
  playerShip.data.credits = 200000;
  const savedPaint = playerShip.data.paint;
  const crabHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Crab');
  const expectedCrabPrice = w.getHullStockPrice(crabHull);
  const expectedTradeIn = w.getShipTradeInValue(playerShip);
  const expectedNet = expectedCrabPrice - expectedTradeIn;
  const creditsBeforeShip = playerShip.data.credits;

  // Buy Crab via expandable accordion selection & Buy button click
  w.setPlanetTab('shipyard');
  const shipyardList = document.getElementById('shipyard-list');
  // Ships start collapsed until clicked
  assert.strictEqual(shipyardList.findByAttr('data-shipyard-detail-for', 'Crab').length, 0, 'Crab details must start collapsed before clicking');

  const crabRows = shipyardList.findByAttr('data-hull-name', 'Crab');
  assert.strictEqual(crabRows.length, 1, 'Shipyard list must render Crab row');
  assert.strictEqual(crabRows[0].getAttribute('aria-expanded'), 'false');
  crabRows[0].click();

  // Clicking Crab expands inline detail panel with full specs & Buy button
  const crabExpandedPanels = shipyardList.findByAttr('data-shipyard-detail-for', 'Crab');
  assert.strictEqual(crabExpandedPanels.length, 1, 'Clicking Crab must expand its inline details panel');
  assert(crabExpandedPanels[0].getAllText().includes('Stock Loadout:'), 'Expanded panel must show full ship info and stock loadout');
  const buyShipBtn = crabExpandedPanels[0].findButtons('Buy Crab')[0];
  assert(buyShipBtn && !buyShipBtn.disabled, 'Expanded Crab panel must expose enabled Buy Crab button');

  // Clicking Crab row again collapses it; clicking once more re-expands it
  shipyardList.findByAttr('data-hull-name', 'Crab')[0].click();
  assert.strictEqual(shipyardList.findByAttr('data-shipyard-detail-for', 'Crab').length, 0, 'Clicking expanded Crab row must collapse it');
  shipyardList.findByAttr('data-hull-name', 'Crab')[0].click();
  const buyCrabBtnAgain = shipyardList.findByAttr('data-shipyard-detail-for', 'Crab')[0].findButtons('Buy Crab')[0];
  buyCrabBtnAgain.click();

  assert.strictEqual(playerShip.data.hull.name, 'Crab', 'Player hull must switch to Crab');
  assert.strictEqual(playerShip.data.credits, creditsBeforeShip - expectedNet, 'Credits adjusted by stockPrice - 75% tradeIn');
  assert.strictEqual(playerShip.data.paint, savedPaint, 'Player faction paint preserved on ship purchase');
  assert.strictEqual(playerShip.data.hasJumpDrive, true, 'Crab includes Jump Drive');
  assert.strictEqual(playerShip.data.maxJumpFuel, 4, 'Crab includes 4 Jump Fuel Cells');
  assert.strictEqual(playerShip.data.jumpFuel, 4, 'New Crab starts with full jump fuel');
  assert.strictEqual(playerShip.data.weapons.length, 2, 'New Crab includes 2 Light Blasters');
  assert.strictEqual(document.getElementById('body-select').value, 'Crab', 'Sidebar hull dropdown synced');

  // Load 500 kg of cargo onto Crab, verify cargo transfers to Avocado (4500 kg) but blocks Hammer (100 kg)
  playerShip.data.cargo = {
    ore: { goodId: 'ore', name: 'Raw Ore', unitMass: 100, quantity: 5, avgPrice: 90 },
  };
  w.recalculateShipPhysics(playerShip);
  assert.strictEqual(w.getShipCargoMass(playerShip), 500);

  const hammerBlocked = w.buyShip(settledPlanet, 'Hammer');
  assert.strictEqual(hammerBlocked.ok, false, 'Cannot buy Hammer when carrying 500 kg cargo (exceeds 100 kg hold)');
  assert.strictEqual(hammerBlocked.reason, 'cargo_overflow');

  // Verify Shipyard expandable UI also disables Buy Hammer button when cargo overflows
  const hammerRow = document.getElementById('shipyard-list').findByAttr('data-hull-name', 'Hammer')[0];
  assert(hammerRow, 'Hammer row must exist in shipyard list');
  hammerRow.click();
  const hammerExpanded = document.getElementById('shipyard-list').findByAttr('data-shipyard-detail-for', 'Hammer')[0];
  assert(hammerExpanded, 'Clicking Hammer must expand its inline detail panel');
  const buyHammerBtn = hammerExpanded.findButtons('Buy Hammer')[0];
  assert.strictEqual(buyHammerBtn.disabled, true, 'Buy Hammer button must be disabled when cargo exceeds capacity');

  // Buying Avocado (4,500 kg hold, Light Turret hardpoint) succeeds, transfers cargo, and mounts Light Blaster Turret
  const avocadoBuy = w.buyShip(settledPlanet, 'Avocado');
  assert.strictEqual(avocadoBuy.ok, true, 'Buying Avocado with 500 kg cargo must succeed');
  assert.strictEqual(playerShip.data.hull.name, 'Avocado');
  assert.strictEqual(w.getShipCargoMass(playerShip), 500, 'Cargo must transfer seamlessly to new ship');
  assert.strictEqual(playerShip.data.weapons.length, 1);
  assert.strictEqual(playerShip.data.weapons[0].weapon.name, 'Light Blaster Turret', 'Stock Avocado mounts Light Blaster Turret');

  // Outfitter UI button click test: sell turret and buy it back on Avocado
  w.setPlanetTab('outfitter');
  const installedList = document.getElementById('outfitter-installed-list');
  const turretRow = installedList.findByAttr('data-installed-weapon', 'light_blaster_turret')[0];
  assert(turretRow, 'Installed list must show Light Blaster Turret row');
  turretRow.findButtons('Sell 1')[0].click();
  assert.strictEqual(playerShip.data.weapons.length, 0, 'Clicking Sell 1 in Outfitter UI removes turret');

  const shopList = document.getElementById('outfitter-shop-list');
  const shopTurretRow = shopList.findByAttr('data-weapon-id', 'light_blaster_turret')[0];
  assert(shopTurretRow, 'Shop list must show Light Blaster Turret row');
  shopTurretRow.findButtons('Buy')[0].click();
  assert.strictEqual(playerShip.data.weapons.length, 1, 'Clicking Buy in Outfitter UI re-mounts turret on Avocado');
  assert.strictEqual(playerShip.data.weapons[0].weapon.name, 'Light Blaster Turret');

  // Downgrading to Delta after emptying cargo gives net credit refund
  playerShip.data.cargo = {};
  w.recalculateShipPhysics(playerShip);
  const creditsBeforeDowngrade = playerShip.data.credits;
  const deltaBuy = w.buyShip(settledPlanet, 'Delta');
  assert.strictEqual(deltaBuy.ok, true, 'Downgrading from Avocado to Delta should succeed');
  assert(deltaBuy.netCost < 0, 'Downgrading from Avocado to Delta should yield net credit refund');
  assert.strictEqual(playerShip.data.credits, creditsBeforeDowngrade - deltaBuy.netCost);
  assert.strictEqual(playerShip.data.hull.name, 'Delta');
  assert.strictEqual(playerShip.data.hasJumpDrive, false, 'Stock Delta has no Jump Drive');
  console.log('✓ Shipyard trade-in, cargo transfer/overflow protection, downgrade refunds, and UI button interactions verified');

  console.log('\nALL OUTFITTER & SHIPYARD TESTS PASSED!');
  process.exit(0);
})().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
