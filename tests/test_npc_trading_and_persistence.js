'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Non-Combat NPC Trading, Persistence, Day Pause, and Talk Shop ---');

// 1. Verify index.html & data/names.js wiring
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
assert(html.includes('id="hail-talk-shop-btn"'), 'index.html must include #hail-talk-shop-btn in Hail modal');
assert(html.includes('data/names.js'), 'index.html must include data/names.js script');
console.log('✓ index.html includes Talk Shop button and data/names.js');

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

// Verify merchant hull classes
const expectedMerchants = new Set(['Avocado', 'Crab', 'Protogon', 'Boat', 'Shuttle']);
for (const hull of hullsMod.HULLS_DATA) {
  const shouldBeMerchant = expectedMerchants.has(hull.name);
  assert.strictEqual(
    namesMod.isMerchantHullClass(hull.hullClass),
    shouldBeMerchant,
    `Hull ${hull.name} (${hull.hullClass}) merchant check must be ${shouldBeMerchant}`
  );
}
console.log('✓ Merchant hull classes (Utility, Courier, Light Freighter, Light Shuttle) match exact 5 merchant hulls');

// 2. Headless DOM + PIXI mock
const mockElement = (tagOrId = '') => {
  const initialClasses = [];
  if (tagOrId.includes('modal') || tagOrId.includes('panel-trade') || tagOrId.includes('panel-outfitter') || tagOrId.includes('panel-shipyard')) {
    initialClasses.push('hidden');
  }
  const attrs = new Map();
  return {
    id: tagOrId,
    tagName: String(tagOrId).toUpperCase(),
    style: {},
    children: [],
    disabled: false,
    value: '',
    src: '',
    alt: '',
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
    addEventListener(ev, fn) {
      if (!this._listeners[ev]) this._listeners[ev] = [];
      this._listeners[ev].push(fn);
    },
    click(evt = {}) {
      if (this.disabled) return;
      for (const fn of (this._listeners['click'] || [])) {
        fn({ target: this, stopPropagation: () => {}, ...evt });
      }
    },
    focus() {},
    blur() {},
    appendChild(child) { this.children.push(child); return child; },
    get textContent() { return this._textContent || ''; },
    set textContent(v) { this._textContent = String(v); },
    get innerHTML() { return this._innerHTML || ''; },
    set innerHTML(v) {
      this._innerHTML = String(v);
      if (v === '') this.children.length = 0;
    },
    getContext: () => ({
      save: () => {}, restore: () => {}, clearRect: () => {}, fillRect: () => {},
      beginPath: () => {}, arc: () => {}, stroke: () => {}, fill: () => {},
      moveTo: () => {}, lineTo: () => {}, closePath: () => {}, translate: () => {},
      rotate: () => {}, scale: () => {}, drawImage: () => {}, fillText: () => {},
      strokeRect: () => {}, rect: () => {}, clip: () => {},
      createRadialGradient: () => ({ addColorStop: () => {} }),
      getImageData: () => ({ data: new Uint8ClampedArray(64) }),
      putImageData: () => {}, setLineDash: () => {},
    }),
    width: 176,
    height: 176,
  };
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
global.Image = class {
  constructor() { this.width = 32; this.height = 32; this.complete = true; }
  set src(val) {
    this._src = val;
    if (typeof this.onload === 'function') setTimeout(() => this.onload(), 0);
  }
  get src() { return this._src; }
};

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
      this._position = { x: 0, y: 0, set(x, y) { this.x = x; this.y = y; } };
      this.pivot = { x: 0, y: 0, set(x, y) { this.x = x; this.y = y; } };
      this.scale = { x: 1, y: 1, set(x, y) { this.x = x; this.y = y != null ? y : x; } };
      this.rotation = 0;
      this.visible = true;
      this.alpha = 1;
      this.destroyed = false;
    }
    get position() { return this._position; }
    get x() { return this._position.x; }
    set x(v) { this._position.x = v; }
    get y() { return this._position.y; }
    set y(v) { this._position.y = v; }
    addChild(c) { c.parent = this; this.children.push(c); return c; }
    removeChild(c) {
      const i = this.children.indexOf(c);
      if (i >= 0) this.children.splice(i, 1);
      c.parent = null;
      return c;
    }
    addChildAt(c, idx) { c.parent = this; this.children.splice(idx, 0, c); return c; }
    getChildIndex(c) { return this.children.indexOf(c); }
    destroy() {
      this._position = null;
      this.destroyed = true;
    }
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
    get x() { return this.position.x; }
    set x(v) { this.position.x = v; }
    get y() { return this.position.y; }
    set y(v) { this.position.y = v; }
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

global.requestAnimationFrame = () => {};

(async () => {
  require('../main.js');
  await new Promise((r) => setTimeout(r, 80));

  const W = global.window;
  const playerShip = W.playerShip;
  assert(playerShip && playerShip.data, 'playerShip initialized');

  // 3. Verify seeded persistent galaxy merchant fleet & unique names
  assert(W.galaxyNpcRegistry.size >= 50, `Expected seeded persistent merchants across galaxy, got ${W.galaxyNpcRegistry.size}`);
  assert(W.ships.length >= 3, `Expected starting system merchants materialized, got ${W.ships.length}`);
  const seenNames = new Set();
  for (const rec of W.galaxyNpcRegistry.values()) {
    assert(typeof rec.shipName === 'string' && rec.shipName.length > 3, 'Persistent NPC must have generated shipName');
    assert(!seenNames.has(rec.shipName), `Duplicate ship name generated: ${rec.shipName}`);
    seenNames.add(rec.shipName);
    assert(typeof rec.credits === 'number' && rec.credits >= 0, 'Persistent NPC must track individual credits');
    assert(rec.cargo && typeof rec.cargo === 'object', 'Persistent NPC must track individual cargo map');
  }
  console.log(`✓ Seeded ${W.galaxyNpcRegistry.size} uniquely named persistent merchants across the galaxy (${W.ships.length} active in Spice)`);

  // 4. Test landing rules (same speed < 10 & radius check as player), shrink animation, live market buy, and day-pause!
  const bluePaint = paintsMod.FACTION_PAINTS.find((p) => p.name === 'Blue');
  const crabHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Crab');
  const sugarPlanet = W.planets.find((p) => p && p.data && p.data.name === 'Sugar');
  const pepperPlanet = W.planets.find((p) => p && p.data && p.data.name === 'Pepper');
  assert(sugarPlanet && pepperPlanet, 'Spice system must have Sugar and Pepper');

  // Clear active ships in Spice to isolate our test merchant cleanly
  for (let i = W.ships.length - 1; i >= 0; i--) {
    W.galaxyNpcRegistry.delete(W.ships[i].data.id);
  }
  W.ships.length = 0;

  W.spawnNpcShips(1, { hull: crabHull, paint: bluePaint });
  const merchant = W.ships[0];
  const merchantId = merchant.data.id;
  const merchantName = merchant.data.shipName;
  merchant.data.credits = 15000;
  merchant.data.cargo = {};
  merchant.data.tradeState.plan = {
    action: 'BUY',
    targetSystemId: 'spice',
    destSystemName: 'Spice',
    targetPlanetName: 'Sugar',
    nextHopSystemId: null,
    goodId: 'water_ice',
    goodName: 'Water Ice',
  };

  // Place merchant right over Sugar moving TOO FAST (speed = 45 >= 10)
  const sugarX = sugarPlanet.sprite.x;
  const sugarY = sugarPlanet.sprite.y;
  merchant.sprite.position.set(sugarX, sugarY);
  merchant.data.vx = 45;
  merchant.data.vy = 0;

  W.gameLoop(1);
  assert.notStrictEqual(
    merchant.data.tradeState.activity,
    'LANDING',
    'Merchant moving >= 10 px/s must NOT initiate landing (must obey player speed rule)'
  );

  // Record Sugar's live market stock before merchant lands
  const sugarStockBefore = sugarPlanet.data.market.reduce((sum, m) => sum + m.quantity, 0);

  // Place merchant over Sugar slowed below 10 px/s -> must begin shrinking (LANDING)
  merchant.sprite.position.set(sugarX + 10, sugarY);
  merchant.data.vx = 4;
  merchant.data.vy = 0;
  W.gameLoop(1);
  assert.strictEqual(merchant.data.tradeState.activity, 'LANDING', 'Merchant inside radius with speed < 10 must begin LANDING');

  // Step halfway through landing animation -> scale must shrink between 0 and 1
  for (let f = 0; f < 20; f++) W.gameLoop(1);
  assert(
    merchant.sprite.scale.x > 0 && merchant.sprite.scale.x < 1,
    `Merchant sprite must smoothly shrink during landing (got scale=${merchant.sprite.scale.x})`
  );

  // Finish landing animation (~0.75s = 45 ticks total)
  for (let f = 0; f < 35; f++) W.gameLoop(1);

  assert.strictEqual(W.ships.some((s) => s.data.id === merchantId), false, 'Landed merchant must leave active space once shrunk to 0');
  const dockedRec = W.galaxyNpcRegistry.get(merchantId);
  assert(dockedRec, 'Landed merchant must persist in galaxyNpcRegistry');
  assert.strictEqual(dockedRec.tradeState.activity, 'LANDED', 'Persisted merchant must be LANDED');
  assert.strictEqual(dockedRec.tradeState.landedPlanetName, 'Sugar');
  assert.strictEqual(dockedRec.tradeState.pausedUntilDay, W.getGalacticDayCount() + 1, 'Taking off must be paused until next galactic day');

  // Verify merchant actually bought cheap cargo from Sugar's live market!
  const boughtKeys = Object.keys(dockedRec.cargo).filter((k) => dockedRec.cargo[k].quantity > 0);
  assert(boughtKeys.length > 0, 'Merchant must buy cheap cargo when landing on Sugar');
  const sugarStockAfter = sugarPlanet.data.market.reduce((sum, m) => sum + m.quantity, 0);
  assert(sugarStockAfter < sugarStockBefore, 'Buying cargo must reduce live shared Sugar planet market stock');
  assert(dockedRec.credits < 15000, 'Merchant credits must decrease after buying cargo');
  assert.strictEqual(dockedRec.tradeState.plan.action, 'SELL', 'After buying cargo, merchant must plan a profitable SELL destination');
  console.log(`✓ Merchant ${merchantName} obeyed landing speed rule, shrank to 0, bought cargo from live market, and paused until next day`);

  // 5. Verify day-pause enforcement: running frames on the SAME day does NOT wake the merchant
  for (let f = 0; f < 60; f++) W.gameLoop(1);
  assert.strictEqual(W.ships.some((s) => s.data.id === merchantId), false, 'Merchant must remain docked while galactic day has not advanced');

  // Advance galactic day by 1 -> merchant wakes into TAKING_OFF, grows from 0 -> 1, and resumes flight!
  const stockBeforeReplenish = sugarPlanet.data.market.reduce((sum, m) => sum + m.quantity, 0);
  W.advanceGalacticDate(1);
  const awakeMerchant = W.ships.find((s) => s.data.id === merchantId);
  assert(awakeMerchant, 'Advancing galactic date must wake landed merchant into active space');
  assert.strictEqual(awakeMerchant.data.tradeState.activity, 'TAKING_OFF', 'Woken merchant must start in TAKING_OFF');
  assert.strictEqual(awakeMerchant.sprite.scale.x, 0, 'Takeoff must begin at scale 0');

  // Verify daily planet market replenishment ran!
  const stockAfterReplenish = sugarPlanet.data.market.reduce((sum, m) => sum + m.quantity, 0);
  assert(stockAfterReplenish > stockBeforeReplenish, 'Advancing galactic date must replenish depleted planet market stock');

  // Finish takeoff grow animation (~45 ticks)
  for (let f = 0; f < 50; f++) W.gameLoop(1);
  assert.strictEqual(awakeMerchant.data.tradeState.activity, 'IN_FLIGHT', 'Merchant must enter IN_FLIGHT after takeoff animation');
  assert.strictEqual(awakeMerchant.sprite.scale.x, 1, 'Merchant scale must return to 1 after takeoff');
  console.log('✓ Day-pause enforced, date advance wakes merchant into TAKING_OFF (scale 0->1), and planet markets replenish daily');

  // 6. Verify Talk Shop hailing for merchant (loaded), merchant (empty), combat ship, and hostile ship
  W.currentTargetId = awakeMerchant.data.id;
  assert.strictEqual(W.openHailModal(awakeMerchant), true);
  assert.strictEqual(document.getElementById('hail-ship-title').textContent, merchantName, 'Hail title must show generated ship name');
  document.getElementById('hail-talk-shop-btn').click();
  const talkShopLoaded = document.getElementById('hail-message').textContent;
  const carriedGoodName = awakeMerchant.data.cargo[boughtKeys[0]].name;
  const destPlanetName = awakeMerchant.data.tradeState.plan.targetPlanetName;
  assert(
    talkShopLoaded.includes(carriedGoodName) && talkShopLoaded.includes(destPlanetName),
    `Talk Shop must state cargo (${carriedGoodName}) and destination (${destPlanetName}), got: "${talkShopLoaded}"`
  );
  W.closeHailModal();

  // Talk Shop on merchant with empty hold
  const savedCargo = { ...awakeMerchant.data.cargo };
  const savedPlan = { ...awakeMerchant.data.tradeState.plan };
  awakeMerchant.data.cargo = {};
  awakeMerchant.data.tradeState.plan = W.planMerchantRoute(awakeMerchant.data, 'spice');
  const talkShopEmpty = W.getTalkShopMessage(awakeMerchant);
  assert(
    talkShopEmpty.toLowerCase().includes('empty') && talkShopEmpty.includes(awakeMerchant.data.tradeState.plan.targetPlanetName),
    `Empty merchant Talk Shop must state empty hold and target port, got: "${talkShopEmpty}"`
  );
  awakeMerchant.data.cargo = savedCargo;
  awakeMerchant.data.tradeState.plan = savedPlan;

  // Talk Shop on combat ship (Anvil)
  const anvilHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Anvil');
  const fighter = W.buildShip(anvilHull, null, bluePaint);
  const talkShopFighter = W.getTalkShopMessage(fighter);
  assert(talkShopFighter.toLowerCase().includes('not hauling cargo'), `Combat ship Talk Shop should explain non-merchant role, got: "${talkShopFighter}"`);

  // Talk Shop on hostile ship
  fighter.data.hostileToPlayer = true;
  const talkShopHostile = W.getTalkShopMessage(fighter);
  assert(talkShopHostile.toLowerCase().includes("don't talk trade"), `Hostile Talk Shop should refuse, got: "${talkShopHostile}"`);
  console.log('✓ Talk Shop hailing verified for loaded merchants, empty merchants, combat ships, and hostiles');

  // 7. Verify profitable sale on destination planet
  const sellDestSysId = awakeMerchant.data.tradeState.plan.targetSystemId;
  const sellDestPlanetName = awakeMerchant.data.tradeState.plan.targetPlanetName;
  const sellSys = systemsMod.SYSTEMS_DATA.find((s) => s.id === sellDestSysId);
  const sellPlanetData = sellSys.planets.find((p) => p.name === sellDestPlanetName);
  const creditsBeforeSell = awakeMerchant.data.credits;
  const tradeRes = W.executeNpcPlanetTrade(awakeMerchant.data, sellPlanetData, sellDestSysId, awakeMerchant);
  assert(tradeRes.soldTotal > 0, 'Merchant must sell its cargo at the planned profit destination');
  const netValueAfterSale = awakeMerchant.data.credits + Object.values(awakeMerchant.data.cargo).reduce((s, c) => s + c.quantity * c.avgPrice, 0);
  assert(netValueAfterSale > 15000, `Merchant net worth must grow via profitable trade (started 15000, now ${netValueAfterSale})`);
  console.log(`✓ Merchant completed profitable trade cycle (net worth grew from 15,000 cr -> ${Math.round(netValueAfterSale).toLocaleString()} cr)`);

  // 8. Test wormhole entry + day-pause + cross-system persistence when player follows merchant through wormhole!
  const wh = W.wormholes[0];
  assert(wh && wh.data && wh.data.targetSystemId, 'Spice must have a wormhole');
  const destSysId = wh.data.targetSystemId;
  const destSysObj = systemsMod.SYSTEMS_DATA.find((s) => s.id === destSysId);

  awakeMerchant.data.jumpFuel = 4;
  awakeMerchant.data.tradeState.activity = 'IN_FLIGHT';
  awakeMerchant.data.tradeState.plan = {
    action: 'SELL',
    targetSystemId: destSysId,
    destSystemName: destSysObj.name,
    targetPlanetName: destSysObj.planets[0].name,
    nextHopSystemId: destSysId,
    goodId: 'water_ice',
    goodName: 'Water Ice',
  };
  awakeMerchant.sprite.position.set(wh.sprite.x, wh.sprite.y);
  awakeMerchant.data.vx = 0;
  awakeMerchant.data.vy = 0;

  W.gameLoop(1);
  assert.strictEqual(W.ships.some((s) => s.data.id === merchantId), false, 'Merchant entering wormhole must leave Spice active space');
  const jumpingRec = W.galaxyNpcRegistry.get(merchantId);
  assert.strictEqual(jumpingRec.systemId, destSysId, 'Persistent record must move to destination system');
  assert.strictEqual(jumpingRec.jumpFuel, 3, 'Wormhole jump must consume 1 jump fuel');
  assert.strictEqual(jumpingRec.tradeState.activity, 'JUMPING');
  assert.strictEqual(jumpingRec.tradeState.pausedUntilDay, W.getGalacticDayCount() + 1, 'Wormhole exit must pause until next galactic day');

  // Player jumps through the same wormhole -> loadSystem + advanceGalacticDate(1) wakes merchant at return wormhole!
  playerShip.data.hasJumpDrive = true;
  playerShip.data.jumpFuel = 4;
  const jumped = W.enterWormhole(wh);
  assert.strictEqual(jumped, true);
  assert.strictEqual(W.currentSystemId, destSysId);

  const arrivedMerchant = W.ships.find((s) => s.data.id === merchantId);
  assert(arrivedMerchant, 'Persistent merchant must materialize in destination system on day advance');
  assert.strictEqual(arrivedMerchant.data.shipName, merchantName, 'Ship name must persist across wormhole jumps');
  assert.strictEqual(arrivedMerchant.data.tradeState.activity, 'IN_FLIGHT', 'Merchant must emerge IN_FLIGHT from wormhole');
  assert(Math.hypot(arrivedMerchant.data.vx, arrivedMerchant.data.vy) > 10, 'Merchant must emerge from wormhole moving inward at speed');
  console.log(`✓ Wormhole jump, day-pause on exit, and cross-system persistence verified (${merchantName} arrived in ${destSysObj.name})`);

  // 9. Verify off-screen 1-day abstract simulation advances remote merchants as days pass
  const remoteSnapshot = new Map();
  for (const rec of W.galaxyNpcRegistry.values()) {
    if (rec.systemId !== W.currentSystemId && rec.npcRole === 'merchant') {
      remoteSnapshot.set(rec.id, {
        systemId: rec.systemId,
        credits: rec.credits,
        cargoCount: Object.keys(rec.cargo).length,
      });
    }
  }
  assert(remoteSnapshot.size >= 30, 'Must have remote persistent merchants to simulate off-screen');

  W.advanceGalacticDate(3);
  let progressedCount = 0;
  for (const [id, before] of remoteSnapshot.entries()) {
    const after = W.galaxyNpcRegistry.get(id);
    if (!after) continue;
    if (after.systemId !== before.systemId || after.credits !== before.credits || Object.keys(after.cargo).length !== before.cargoCount) {
      progressedCount++;
    }
  }
  assert(progressedCount >= 10, `Off-screen merchants must progress across 3 galactic days (only ${progressedCount}/${remoteSnapshot.size} changed)`);
  console.log(`✓ Off-screen 1-day abstract simulation progressed ${progressedCount}/${remoteSnapshot.size} remote merchants over 3 days`);

  // 10. Verify combat takes priority over trading for merchant ships
  const orangePaint = paintsMod.FACTION_PAINTS.find((p) => p.name === 'Orange');
  W.spawnNpcShips(1, { hull: crabHull, paint: bluePaint });
  const combatTestMerchant = W.ships[W.ships.length - 1];
  W.spawnNpcShips(1, { hull: anvilHull, paint: orangePaint });
  W.gameLoop(1);
  assert.strictEqual(combatTestMerchant.data.aiState, 'COMBAT', 'Merchant must enter COMBAT when a hostile faction ship is present');
  console.log('✓ Combat takes priority over trading when hostiles are present');

  // 11. Regression test: targeting a ship near another ship entering a wormhole with >32 ships & active projectiles
  // must NOT crash drawTargetView / drawNearbyShipsOnTargetCtx when PixiJS destroys the exiting ship's sprite
  const whHere = W.wormholes[0];
  assert(whHere && whHere.sprite && whHere.data && whHere.data.targetSystemId, 'Current system must have a wormhole');
  const nextDestId = whHere.data.targetSystemId;
  const nextDestSys = systemsMod.SYSTEMS_DATA.find((s) => s.id === nextDestId);

  // Clear hostiles and spawn 36 peaceful ships so ships.length > 32 triggers collisionGrid fast path
  W.ships.length = 0;
  W.spawnNpcShips(36, { hull: anvilHull, paint: bluePaint });
  const watchedTarget = W.ships[0];
  watchedTarget.sprite.position.set(whHere.sprite.x + 15, whHere.sprite.y);
  W.currentTargetId = watchedTarget.data.id;

  // Spawn a merchant right next to the targeted ship entering the wormhole on this exact frame
  W.spawnNpcShips(1, { hull: crabHull, paint: bluePaint });
  const jumpingNeighbor = W.ships[W.ships.length - 1];
  jumpingNeighbor.data.jumpFuel = 4;
  jumpingNeighbor.data.tradeState.activity = 'IN_FLIGHT';
  jumpingNeighbor.data.tradeState.plan = {
    action: 'SELL',
    targetSystemId: nextDestId,
    destSystemName: nextDestSys ? nextDestSys.name : nextDestId,
    targetPlanetName: nextDestSys && nextDestSys.planets[0] ? nextDestSys.planets[0].name : 'Port',
    nextHopSystemId: nextDestId,
  };
  jumpingNeighbor.sprite.position.set(whHere.sprite.x, whHere.sprite.y);
  jumpingNeighbor.data.vx = 0;
  jumpingNeighbor.data.vy = 0;

  // Fire a weapon so projectiles.length > 0 forces buildShipCollisionGrid() on this exact frame
  W.fireShipWeapons(playerShip, performance.now());

  // Move player near the wormhole so target is well inside wraparound safeDist
  playerShip.sprite.position.set(whHere.sprite.x - 40, whHere.sprite.y);
  playerShip.data.vx = 0;
  playerShip.data.vy = 0;

  // Run gameLoop(1) + drawTargetView() — previously crashed with "Cannot read properties of null (reading 'x')"!
  W.gameLoop(1);
  W.drawTargetView();
  assert.strictEqual(jumpingNeighbor.sprite, null, 'Exited ship sprite must be nulled after destroy()');
  assert.strictEqual(W.ships.includes(jumpingNeighbor), false, 'Exited ship must be removed from active space');
  console.log('✓ Regression test passed: nearby wormhole entry with >32 ships & active projectiles does not crash Target Monitor');

  // 12. Verify in-system merchants finish what they were doing when the player advances time by a day
  // (e.g., repeatedly landing and taking off before a merchant finishes crossing to a wormhole or planet)
  W.loadSystem('spice');
  W.ships.length = 0;
  const spiceWh = W.wormholes[0];
  const spiceNeighborId = spiceWh.data.targetSystemId;
  const spiceNeighborSys = systemsMod.SYSTEMS_DATA.find((s) => s.id === spiceNeighborId);
  const spiceSugar = W.planets.find((p) => p && p.data && p.data.name === 'Sugar');
  const spicePepper = W.planets.find((p) => p && p.data && p.data.name === 'Pepper');

  // Merchant A: far from wormhole, heading out-of-system via spiceWh
  W.spawnNpcShips(1, { hull: crabHull, paint: bluePaint });
  const whMerchant = W.ships[W.ships.length - 1];
  const whMerchantId = whMerchant.data.id;
  whMerchant.sprite.position.set(spiceSugar.sprite.x, spiceSugar.sprite.y); // ~10,000m away from wormhole!
  whMerchant.data.jumpFuel = 4;
  whMerchant.data.credits = 15000;
  whMerchant.data.tradeState.activity = 'IN_FLIGHT';
  whMerchant.data.tradeState.plan = {
    action: 'BUY',
    targetSystemId: spiceNeighborId,
    destSystemName: spiceNeighborSys.name,
    targetPlanetName: spiceNeighborSys.planets[0].name,
    nextHopSystemId: spiceNeighborId,
  };

  // Merchant B: far from Pepper, heading to Pepper to buy/trade
  W.spawnNpcShips(1, { hull: crabHull, paint: bluePaint });
  const planetMerchant = W.ships[W.ships.length - 1];
  const planetMerchantId = planetMerchant.data.id;
  planetMerchant.sprite.position.set(spiceSugar.sprite.x, spiceSugar.sprite.y);
  planetMerchant.data.credits = 15000;
  planetMerchant.data.cargo = {};
  planetMerchant.data.tradeState.activity = 'IN_FLIGHT';
  planetMerchant.data.tradeState.plan = {
    action: 'BUY',
    targetSystemId: 'spice',
    destSystemName: 'Spice',
    targetPlanetName: 'Pepper',
    nextHopSystemId: null,
  };

  // Player lands on Sugar and immediately takes off (+1 day)
  const dayStart = W.getGalacticDayCount();
  W.landOnPlanet(spiceSugar);
  W.departPlanet();
  assert.strictEqual(W.getGalacticDayCount(), dayStart + 1);

  // Merchant A must have completed its flight to the wormhole, jumped to spiceNeighborId, and landed/traded on that day (no 1-day lag!)
  assert.strictEqual(W.ships.some((s) => s.data.id === whMerchantId), false, 'Wormhole-bound merchant must leave Spice when day advances');
  const whRecAfterDay1 = W.galaxyNpcRegistry.get(whMerchantId);
  assert.strictEqual(whRecAfterDay1.systemId, spiceNeighborId, 'Wormhole-bound merchant must move to destination system');
  assert.strictEqual(whRecAfterDay1.tradeState.activity, 'LANDED', 'Off-screen jumped merchant must complete arrival in neighbor system on Day 1');
  assert.strictEqual(whRecAfterDay1.tradeState.pausedUntilDay, dayStart + 2);

  // Merchant B must have completed its flight to Pepper, traded, and docked until next day
  assert.strictEqual(W.ships.some((s) => s.data.id === planetMerchantId), false, 'Planet-bound merchant must complete landing when day advances');
  const planetRecAfterDay1 = W.galaxyNpcRegistry.get(planetMerchantId);
  assert.strictEqual(planetRecAfterDay1.tradeState.activity, 'LANDED');
  assert.strictEqual(planetRecAfterDay1.tradeState.landedPlanetName, 'Pepper');
  assert.strictEqual(planetRecAfterDay1.tradeState.pausedUntilDay, dayStart + 2);

  // Player lands on Sugar and immediately takes off AGAIN (+1 day -> dayStart + 2)
  W.landOnPlanet(spiceSugar);
  W.departPlanet();
  assert.strictEqual(W.getGalacticDayCount(), dayStart + 2);

  // Merchant B (in Spice) must now wake up into TAKING_OFF from Pepper!
  const awakePlanetMerchant = W.ships.find((s) => s.data.id === planetMerchantId);
  assert(awakePlanetMerchant, 'Docked merchant on Pepper must launch on dayStart + 2');
  assert.strictEqual(awakePlanetMerchant.data.tradeState.activity, 'TAKING_OFF');
  console.log('✓ In-system merchants finish reaching wormholes/planets when player advances time by a day (never get stuck)');

  // 13. Player and NPC merchant both heading to the SAME wormhole — player goes through FIRST:
  // NPC must come through the wormhole into the destination system on the EXACT SAME day alongside the player!
  W.ships.length = 0;
  W.galaxyNpcRegistry.clear();
  W.spawnNpcShips(1, { hull: crabHull, paint: bluePaint });
  const racingMerchant = W.ships[W.ships.length - 1];
  const racingMerchantId = racingMerchant.data.id;
  const racingMerchantName = racingMerchant.data.shipName;
  racingMerchant.sprite.position.set(spiceWh.sprite.x - 1200, spiceWh.sprite.y); // still approaching the wormhole behind player!
  racingMerchant.data.jumpFuel = 4;
  racingMerchant.data.credits = 15000;
  racingMerchant.data.tradeState.activity = 'IN_FLIGHT';
  racingMerchant.data.tradeState.plan = {
    action: 'SELL',
    targetSystemId: spiceNeighborId,
    destSystemName: spiceNeighborSys.name,
    targetPlanetName: spiceNeighborSys.planets[0].name,
    nextHopSystemId: spiceNeighborId,
  };

  // Player enters the wormhole FIRST!
  playerShip.data.hasJumpDrive = true;
  playerShip.data.jumpFuel = 4;
  const dayBeforeRaceJump = W.getGalacticDayCount();
  const raceJumped = W.enterWormhole(spiceWh);
  assert.strictEqual(raceJumped, true, 'Player jump through wormhole must succeed');
  assert.strictEqual(W.currentSystemId, spiceNeighborId);
  assert.strictEqual(W.getGalacticDayCount(), dayBeforeRaceJump + 1);

  // Racing NPC must have emerged in spiceNeighborId on THIS SAME DAY right alongside the player!
  const emergedCompanion = W.ships.find((s) => s.data.id === racingMerchantId);
  assert(emergedCompanion, 'NPC heading for the same wormhole must emerge on the same day when player jumps first');
  assert.strictEqual(emergedCompanion.data.shipName, racingMerchantName);
  assert.strictEqual(emergedCompanion.data.jumpFuel, 3, 'NPC must have spent 1 jump fuel');
  assert.strictEqual(emergedCompanion.data.tradeState.activity, 'IN_FLIGHT', 'Emerged NPC must be IN_FLIGHT');
  assert(Math.hypot(emergedCompanion.data.vx, emergedCompanion.data.vy) > 10, 'Emerged NPC must exit moving inward at speed');
  console.log(`✓ Same-wormhole race verified: player jumped first and ${racingMerchantName} emerged in ${spiceNeighborSys.name} on the exact same day`);

  console.log('\nALL NPC TRADING & PERSISTENCE TESTS PASSED!');
  process.exit(0);
})().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
