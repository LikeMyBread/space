'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Fleet Economy, Crew Wages, Hire Escort, Cargo Pooling, Fuel Transfer & NPC Fleets ---');

// 1. Verify index.html markup & CSS for Hire Escort tab
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
for (const id of [
  'planet-tab-escorts',
  'planet-panel-escorts',
  'escorts-hire-column',
  'escorts-hire-list',
  'escorts-fleet-column',
  'escorts-fleet-summary',
  'escorts-fleet-list',
]) {
  assert(html.includes(`id="${id}"`), `index.html must include #${id}`);
}
assert(html.includes('>Hire Escort<'), 'Planet tab must be labeled "Hire Escort"');
console.log('✓ 1. index.html contains Hire Escort tab, columns, summary, and lists');

// 2. Load data modules into globalThis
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

assert.strictEqual(constantsMod.CREW_DAILY_WAGE, 100);
assert.strictEqual(constantsMod.ESCORT_HIRE_FEE_RATIO, 0.05);
assert.strictEqual(constantsMod.ESCORT_DAILY_FEE_RATIO, 0.005);

// 3. Setup headless mock DOM & PIXI environment
function createMockEl(tag, id = '') {
  const classes = new Set();
  const attrs = new Map();
  const listeners = {};
  const el = {
    tagName: String(tag).toUpperCase(),
    id,
    style: {},
    className: '',
    textContent: '',
    title: '',
    disabled: false,
    src: '',
    alt: '',
    value: '',
    children: [],
    parentNode: null,
    attributes: attrs,
    _innerHTML: '',
    get innerHTML() { return this._innerHTML; },
    set innerHTML(val) {
      this._innerHTML = String(val);
      if (val === '') this.children = [];
    },
    classList: {
      add: (...names) => names.forEach((n) => classes.add(n)),
      remove: (...names) => names.forEach((n) => classes.delete(n)),
      contains: (n) => classes.has(n),
      toggle: (n, force) => {
        if (force === undefined) {
          if (classes.has(n)) classes.delete(n); else classes.add(n);
        } else if (force) classes.add(n); else classes.delete(n);
      },
    },
    setAttribute(k, v) { attrs.set(k, String(v)); },
    getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    },
    addEventListener(type, fn) {
      if (!listeners[type]) listeners[type] = [];
      listeners[type].push(fn);
    },
    dispatch(type, eventObj = {}) {
      (listeners[type] || []).forEach((fn) => fn({
        target: el,
        stopPropagation() {},
        preventDefault() {},
        ...eventObj,
      }));
    },
    click() {
      if (this.disabled) return;
      this.dispatch('click');
    },
    blur() {},
    focus() {},
    querySelector() { return null; },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 640, height: 360 }),
    getContext: () => ({
      clearRect() {}, fillRect() {}, beginPath() {}, arc() {}, stroke() {}, fill() {},
      clip() {}, rect() {}, strokeRect() {},
      moveTo() {}, lineTo() {}, closePath() {}, fillText() {}, save() {}, restore() {},
      translate() {}, rotate() {}, scale() {}, drawImage() {}, setLineDash() {},
      measureText: () => ({ width: 10 }),
      createRadialGradient: () => ({ addColorStop() {} }),
      getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray((w || 1) * (h || 1) * 4) }),
      putImageData() {},
      imageSmoothingEnabled: true,
    }),
    width: 176,
    height: 176,
  };
  return el;
}

const domMap = new Map();
global.document = {
  getElementById: (id) => {
    if (!domMap.has(id)) {
      const el = createMockEl('div', id);
      if (id.endsWith('-modal') || id.startsWith('planet-panel-') || id.startsWith('pause-panel-')) {
        el.classList.add('hidden');
      }
      domMap.set(id, el);
    }
    return domMap.get(id);
  },
  createElement: (tag) => createMockEl(tag),
  body: { appendChild() {} },
};
global.window = { addEventListener() {}, innerWidth: 1000, innerHeight: 600 };
let simNowMs = 10000;
global.performance = { now: () => simNowMs };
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

let tickerCallback = null;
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
  ticker: {
    add: (fn) => { tickerCallback = fn; },
    FPS: 60,
  },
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
const playerShip = W.playerShip;
const notifEl = document.getElementById('game-notification');
const sugar = W.planets[0];

const anvilHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Anvil');
const shadowHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Shadow');
const boatHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Boat');
const avocadoHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Avocado');
const deltaHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Delta');
const shuttleHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Shuttle');

// =========================================================================
// 2. CREW DAILY WAGES ON PLANET DEPARTURE & WORMHOLE EXIT + NOTIFICATIONS
// =========================================================================
{
  // Crew 1 (Anvil) -> 0 cr/day, no crew payment notice
  playerShip.data.hull = anvilHull;
  playerShip.data.credits = 5000;
  W.recalculateShipPhysics(playerShip);
  W.landOnPlanet(sugar);
  W.departPlanet();
  assert.strictEqual(playerShip.data.credits, 5000, 'Crew 1 ship must pay 0 cr daily crew wage');
  assert(!notifEl.textContent.includes('You pay your'), `Crew 1 solo ship should not show wage notice (got "${notifEl.textContent}")`);

  // Crew 2 (Shadow) -> 100 cr/day on departPlanet AND on enterWormhole
  playerShip.data.hull = shadowHull;
  playerShip.data.credits = 5000;
  playerShip.data.hasJumpDrive = true;
  playerShip.data.maxJumpFuel = 4;
  playerShip.data.jumpFuel = 4;
  W.recalculateShipPhysics(playerShip);
  W.landOnPlanet(sugar);
  W.departPlanet();
  assert.strictEqual(playerShip.data.credits, 4900, 'Shadow (crew 2) must pay 100 cr on planet launch');
  assert(notifEl.textContent.includes('You pay your crew 100 cr'), `Launch notice must include "You pay your crew 100 cr" (got "${notifEl.textContent}")`);

  // Wormhole exit also deducts 100 cr
  const wh = W.wormholes[0];
  assert(W.enterWormhole(wh), 'Must enter wormhole');
  assert.strictEqual(playerShip.data.credits, 4800, 'Shadow (crew 2) must pay 100 cr on wormhole exit');
  assert(notifEl.textContent.includes('You pay your crew 100 cr'), `Wormhole notice must include "You pay your crew 100 cr" (got "${notifEl.textContent}")`);

  // Jump back to Spice
  const returnWh = W.wormholes.find((w) => w.data.targetSystemId === 'spice') || W.wormholes[0];
  W.enterWormhole(returnWh);

  // Crew 3 (Boat) -> 200 cr/day on departPlanet
  playerShip.data.hull = boatHull;
  playerShip.data.credits = 5000;
  W.recalculateShipPhysics(playerShip);
  const spiceSugar = W.planets[0];
  W.landOnPlanet(spiceSugar);
  W.departPlanet();
  assert.strictEqual(playerShip.data.credits, 4800, 'Boat (crew 3) must pay 200 cr on planet launch');
  assert(notifEl.textContent.includes('You pay your crew 200 cr'), `Launch notice must include "You pay your crew 200 cr" (got "${notifEl.textContent}")`);

  console.log('✓ 2. Crew daily wages (100 cr/day per crew beyond captain) deducted on launch & wormhole exit with exact notifications');
}

// =========================================================================
// 3. HIRE ESCORT TAB (5% UPFRONT, 0.5%/DAY + CREW), FOLLOWING & COMBAT DEFENSE
// =========================================================================
{
  const spiceSugar = W.planets[0];
  playerShip.data.hull = anvilHull;
  playerShip.data.engine = enginesMod.ENGINES_DATA[0];
  playerShip.data.weapons = W.getStockWeaponsForHull(anvilHull);
  playerShip.data.cargo = {};
  playerShip.data.outfits = { ...anvilHull.defaultOutfits };
  playerShip.data.hasJumpDrive = true;
  playerShip.data.maxJumpFuel = 4;
  playerShip.data.jumpFuel = 4;
  playerShip.data.credits = 50000;
  W.recalculateShipPhysics(playerShip);
  W.landOnPlanet(spiceSugar);

  // Open Hire Escort tab
  document.getElementById('planet-tab-escorts').click();
  assert.strictEqual(W.activePlanetTab, 'escorts', 'Clicking #planet-tab-escorts must activate escorts tab');
  assert(!document.getElementById('planet-panel-escorts').classList.contains('hidden'), '#planet-panel-escorts must be visible');

  // Hire an Anvil escort (5% upfront, 0.5%/day + 100 cr/day crew)
  const anvilStockPrice = W.getHullStockPrice(anvilHull);
  const expectedHireFee = Math.round(anvilStockPrice * 0.05);
  const expectedDailyShipFee = Math.round(anvilStockPrice * 0.005);
  const expectedTotalDaily = expectedDailyShipFee + 100;

  const hireRes = W.hireEscort(spiceSugar, 'Anvil');
  assert.strictEqual(hireRes.ok, true, 'Hiring Anvil escort must succeed');
  assert.strictEqual(hireRes.hireFee, expectedHireFee, 'Hire fee must be 5% of stock purchase price');
  assert.strictEqual(hireRes.dailyShipFee, expectedDailyShipFee, 'Daily ship fee must be 0.5% of stock purchase price');
  assert.strictEqual(hireRes.dailyCrewWage, 100, 'Anvil escort crew wage must be 100 cr/day');
  assert.strictEqual(hireRes.totalDailyCost, expectedTotalDaily);
  assert.strictEqual(playerShip.data.credits, 50000 - expectedHireFee);

  // Also hire a Shuttle escort (adds 1,500 kg cargo capacity to fleet!)
  const shuttleHireRes = W.hireEscort(spiceSugar, 'Shuttle');
  assert.strictEqual(shuttleHireRes.ok, true, 'Hiring Shuttle escort must succeed');
  const combinedDaily = hireRes.totalDailyCost + shuttleHireRes.totalDailyCost;
  const creditsBeforeLaunch = playerShip.data.credits;

  // Launch -> pays fleet and crew daily cost, spawns both escorts taking off alongside player
  W.departPlanet();
  assert.strictEqual(playerShip.data.credits, creditsBeforeLaunch - combinedDaily, 'Launching must deduct total fleet & crew daily cost');
  assert(
    notifEl.textContent.includes(`You pay your fleet and crew ${combinedDaily.toLocaleString()} cr`),
    `Launch notice must say "You pay your fleet and crew ${combinedDaily.toLocaleString()} cr" (got "${notifEl.textContent}")`
  );

  // Finish takeoff animation
  for (let f = 0; f < 55; f++) {
    simNowMs += 16;
    tickerCallback(1);
  }
  const liveEscorts = W.ships.filter((s) => s.data && s.data.escortOwnerId === playerShip.data.id);
  assert.strictEqual(liveEscorts.length, 2, 'Both hired escorts must launch into space alongside player');
  for (const esc of liveEscorts) {
    assert.strictEqual(esc.data.formationLeader, playerShip, 'Escort must treat player lead ship as formationLeader');
    assert(esc.data.combatStrategy, 'Escort must have a defined combat strategy');
  }

  // Test escort combat defense: spawn a pirate targeting player -> escorts engage to defend player!
  const orangePaint = paintsMod.FACTION_PAINTS.find((p) => p.name === 'Orange');
  const attacker = W.buildShip(anvilHull, enginesMod.ENGINES_DATA[0], orangePaint);
  attacker.data.hostileToPlayer = true;
  attacker.data.combatTarget = playerShip;
  attacker.sprite.position.set(playerShip.sprite.x + 120, playerShip.sprite.y);
  W.ships.push(attacker);
  simNowMs += 16;
  tickerCallback(1);
  const defending = liveEscorts.some((esc) => esc.data.combatTarget === attacker);
  assert.strictEqual(defending, true, 'Hired escorts must fight to defend their lead ship from attackers');
  // Remove attacker cleanly
  W.ships.splice(W.ships.indexOf(attacker), 1);
  for (const esc of liveEscorts) {
    esc.data.combatTarget = null;
    esc.data.isRetreating = false;
  }

  console.log(`✓ 3. Hire Escort tab, 5% upfront + 0.5%/day + crew, leader following, and combat defense verified`);
}

// =========================================================================
// 4. POOLED FLEET CARGO (LEAD SHIP FIRST, THEN ESCORTS) & ESCORT REFUELING
// =========================================================================
{
  const spiceSugar = W.planets[0];
  // Drain one escort's fuel before landing so we verify settled-planet refueling at leader's expense
  const liveEscorts = W.ships.filter((s) => s.data && s.data.escortOwnerId === playerShip.data.id);
  const anvilEscort = liveEscorts.find((s) => s.data.hull.name === 'Anvil');
  const shuttleEscort = liveEscorts.find((s) => s.data.hull.name === 'Shuttle');
  anvilEscort.data.jumpFuel = 0; // needs 2 fuel units (maxJumpFuel = 2)
  const fuelPrice = spiceSugar.data.fuelPrice;
  const creditsBeforeLand = playerShip.data.credits;

  W.landOnPlanet(spiceSugar);
  // Escort should have been refueled automatically on settled planet at player's expense!
  const dockedEscorts = W.getFleetEscortsForLeader(playerShip.data.id, W.currentSystemId, true);
  const dockedAnvil = dockedEscorts.find((e) => (e.data ? e.data.id : e.id) === anvilEscort.data.id);
  assert.strictEqual(dockedAnvil.jumpFuel, dockedAnvil.maxJumpFuel, 'Escort must fill its fuel tank on settled planet');
  assert.strictEqual(playerShip.data.credits, creditsBeforeLand - 2 * fuelPrice, 'Escort refueling must be paid at fleet leader expense');

  // Test pooled cargo: player (Anvil: 200 kg) + Anvil escort (200 kg) + Shuttle escort (1,500 kg) = 1,900 kg total!
  const pooledCap = W.getFleetCargoCapacity(playerShip, dockedEscorts);
  assert.strictEqual(pooledCap, 200 + 200 + 1500, `Pooled fleet cargo capacity must be 1,900 kg (got ${pooledCap})`);

  // Ensure Sugar has plenty of Water Ice (50 kg each)
  const waterItem = spiceSugar.data.market.find((m) => m.goodId === 'water_ice');
  waterItem.quantity = 200;
  // Buy 10 units (500 kg) -> 4 units (200 kg) must load onto playerShip FIRST, remaining 6 units (300 kg) onto escorts!
  const buyRes = W.buyCargo(spiceSugar, 'water_ice', 10);
  assert.strictEqual(buyRes.ok, true, 'Buying 500 kg using pooled fleet space (lead 200 kg + escorts) must succeed');
  assert.strictEqual(playerShip.data.cargo.water_ice.quantity, 4, 'Lead ship must fill first (4 units = 200 kg)');
  const escortWaterTotal = dockedEscorts.reduce((sum, e) => {
    const c = e.data ? e.data.cargo : e.cargo;
    return sum + ((c && c.water_ice && c.water_ice.quantity) || 0);
  }, 0);
  assert.strictEqual(escortWaterTotal, 6, 'Overflow 6 units (300 kg) must load onto escorts');

  // Selling all 10 units clears both lead ship and escorts
  const sellRes = W.sellCargo(spiceSugar, 'water_ice', 10);
  assert.strictEqual(sellRes.ok, true, 'Selling pooled fleet cargo must succeed');
  assert.strictEqual(W.getFleetCargoMass(playerShip, dockedEscorts), 0, 'Fleet cargo must be empty after selling all 10 units');

  console.log('✓ 4. Pooled fleet cargo (lead ship first, then escorts) and planet escort refueling at leader expense verified');
}

// =========================================================================
// 5. WORMHOLE JUMP WITH ESCORTS & MID-SPACE FUEL TRANSFER (0 FUEL <- >=2 FUEL)
// =========================================================================
{
  const spiceSugar = W.planets[0];
  // Also hire a Delta (NO jump drive) to confirm it does NOT jump through the wormhole
  const deltaRes = W.hireEscort(spiceSugar, 'Delta');
  assert.strictEqual(deltaRes.ok, true);

  W.departPlanet();
  for (let f = 0; f < 55; f++) {
    simNowMs += 16;
    tickerCallback(1);
  }

  // Set player fuel = 1 (will become 0 after jump!), Shuttle escort fuel = 4 (will become 3 >= 2 after jump!)
  const liveEscorts = W.ships.filter((s) => s.data && s.data.escortOwnerId === playerShip.data.id);
  const shuttleEsc = liveEscorts.find((s) => s.data.hull.name === 'Shuttle');
  const anvilEsc = liveEscorts.find((s) => s.data.hull.name === 'Anvil');
  playerShip.data.jumpFuel = 1;
  shuttleEsc.data.jumpFuel = 4;
  anvilEsc.data.jumpFuel = 1; // will also be 0 after jump!

  const wh = W.wormholes[0];
  const destId = wh.data.targetSystemId;
  assert.strictEqual(W.enterWormhole(wh), true, 'Player + jump-capable escorts must enter wormhole');
  assert.strictEqual(W.currentSystemId, destId);

  // Delta (no jump drive) must stay behind in Spice; Anvil & Shuttle must emerge in destId
  const emergedEscorts = W.ships.filter((s) => s.data && s.data.escortOwnerId === playerShip.data.id);
  assert.strictEqual(emergedEscorts.length, 2, 'Only the 2 jump-capable escorts must emerge in destination system');
  const emergedShuttle = emergedEscorts.find((s) => s.data.hull.name === 'Shuttle');
  assert.strictEqual(playerShip.data.jumpFuel, 0, 'Player is at 0 jump fuel right after wormhole exit');
  assert.strictEqual(emergedShuttle.data.jumpFuel, 3, 'Shuttle has 3 jump fuel (>= 2) after wormhole exit');
  assert.strictEqual(
    emergedShuttle.data.fuelTransferTarget,
    playerShip,
    '0-fuel fleet member must ask >=2-fuel fleetmate to dock and transfer fuel'
  );

  // Move donor close & matched speed to player, tick gameLoop -> transfers 1 jump fuel!
  emergedShuttle.sprite.position.set(playerShip.sprite.x + 2, playerShip.sprite.y);
  emergedShuttle.data.vx = playerShip.data.vx;
  emergedShuttle.data.vy = playerShip.data.vy;
  simNowMs += 16;
  tickerCallback(1);
  assert.strictEqual(playerShip.data.jumpFuel, 1, 'Player must receive 1 jump fuel upon escort docking');
  assert.strictEqual(emergedShuttle.data.jumpFuel, 2, 'Donor escort must spend 1 jump fuel');

  // Verify offscreen fuel transfer too
  const offLeader = { id: 88001, hasJumpDrive: true, jumpFuel: 0, maxJumpFuel: 4, isDestroyed: false, isDisabled: false };
  const offEscort = { id: 88002, hasJumpDrive: true, jumpFuel: 3, maxJumpFuel: 4, isDestroyed: false, isDisabled: false };
  const offTransfers = W.resolveOffscreenFleetFuelTransfer(offLeader, [offEscort]);
  assert.strictEqual(offTransfers, 1, 'Offscreen fuel transfer must transfer 1 fuel from >=2-fuel fleetmate to 0-fuel member');
  assert.strictEqual(offLeader.jumpFuel, 1);
  assert.strictEqual(offEscort.jumpFuel, 2);

  console.log('✓ 5. Wormhole transit with jump-capable escorts and mid-space fuel transfer (live docking + offscreen) verified');
}

// =========================================================================
// 6. ESCORT ABANDONMENT & CAPTAIN CREW DEBT + PURCHASE BLOCKING
// =========================================================================
{
  const destPlanet = W.planets[0];
  playerShip.data.hull = shadowHull; // crew = 2 -> 100 cr/day
  playerShip.data.credits = 50; // Too poor to pay escorts, AND less than own 100 cr crew wage!
  W.recalculateShipPhysics(playerShip);

  // Land & depart -> escorts cannot be paid so they abandon; Shadow's crew lets player go into debt (-50 cr)!
  W.setFactionRelation('Player', W.getPlanetGoverningFaction(destPlanet, W.currentSystemId) || 'Gold', 0, 'unknown');
  W.landOnPlanet(destPlanet);
  W.departPlanet();

  const remainingEscorts = W.getFleetEscortsForLeader(playerShip.data.id, null, true);
  assert.strictEqual(remainingEscorts.length, 0, 'All unaffordable escorts must abandon the fleet');
  assert.strictEqual(playerShip.data.credits, -50, 'Captain crew must allow negative credit balance (debt: 50 - 100 = -50 cr)');
  assert(notifEl.textContent.includes('abandoned your fleet'), `Notice should report abandonment (got "${notifEl.textContent}")`);

  // While in debt (-50 cr), purchases must be blocked (cargo, outfit, weapon, engine, ship, fuel, escort)
  W.landOnPlanet(destPlanet);
  const firstGood = destPlanet.data.market.find((m) => m.quantity > 0) || destPlanet.data.market[0];
  firstGood.quantity = Math.max(firstGood.quantity || 0, 5);
  assert.strictEqual(W.buyCargo(destPlanet, firstGood.goodId, 1).reason, 'debt', 'Buying cargo must be blocked in debt');
  assert.strictEqual(W.buyOutfit(destPlanet, 'jump_fuel_cell', 1).reason, 'debt', 'Buying outfit must be blocked in debt');
  assert.strictEqual(W.buyWeapon(destPlanet, 'light_blaster').reason, 'debt', 'Buying weapon must be blocked in debt');
  assert.strictEqual(W.buyEngine(destPlanet, 'turbo_thruster').reason, 'debt', 'Buying engine must be blocked in debt');
  assert.strictEqual(W.buyShip(destPlanet, 'Delta').reason, 'debt', 'Buying ship must be blocked in debt (even with trade-in)');
  assert.strictEqual(W.hireEscort(destPlanet, 'Anvil').reason, 'debt', 'Hiring escort must be blocked in debt');
  if (destPlanet.data.settled) {
    assert.strictEqual(W.refuelShip(destPlanet).reason, 'debt', 'Refueling must be blocked in debt');
  }

  // Selling cargo still works while in debt to climb back out!
  playerShip.data.cargo = {
    ore: { goodId: 'ore', name: 'Raw Ore', unitMass: 100, quantity: 2, avgPrice: 50 },
  };
  const sellInDebt = W.sellCargo(destPlanet, 'ore', 2);
  assert.strictEqual(sellInDebt.ok, true, 'Selling cargo must still work while in debt');
  assert(playerShip.data.credits > 0, 'Selling cargo lifts captain out of debt');
  W.departPlanet();

  console.log('✓ 6. Escort abandonment on insufficient funds, crew debt allowance, and debt purchase blocking verified');
}

// =========================================================================
// 7. NPC FLEET BUILDING (GUNS/CARGO RATIO, JUMP DRIVES ONLY) & WAGE-AWARE ROUTING / CASH RESERVE
// =========================================================================
{
  const spiceSys = systemsMod.SYSTEMS_DATA.find((s) => s.id === 'spice');
  const spiceSugarDef = spiceSys.planets[0];

  // Verify seeded merchants have varied idealGunsPerCargo ratios
  const ratios = [];
  for (const rec of W.galaxyNpcRegistry.values()) {
    if (rec && rec.npcRole === 'merchant' && rec.idealGunsPerCargo != null) {
      ratios.push(rec.idealGunsPerCargo);
    }
  }
  assert(ratios.length >= 10, 'Seeded merchants must have idealGunsPerCargo ratios');
  assert(new Set(ratios).size > 3, 'idealGunsPerCargo ratios must vary across NPCs');

  // 7A. Low guns/cargo ratio (Boat = 0.077 guns/1000kg) with high ideal ratio (1.2) -> hires a JUMP-CAPABLE COMBAT escort (never Delta!)
  const richBoat = {
    id: 97001,
    shipName: 'MV Golden Armada',
    npcRole: 'merchant',
    escortOwnerId: null,
    idealGunsPerCargo: 1.2,
    systemId: 'spice',
    hullName: 'Boat',
    engineName: 'thruster',
    paintName: 'Gold',
    weapons: [{ weaponId: 'light_blaster_turret', hardpointIndex: 0 }],
    outfits: { ...boatHull.defaultOutfits },
    credits: 120000,
    cargo: {},
    cargoCapacity: W.getHullStockStats(boatHull).cargoCapacity,
    cargoMass: 0,
    hasJumpDrive: true,
    jumpFuel: 8,
    maxJumpFuel: 8,
    isDisabled: false,
    isDestroyed: false,
    tradeState: { activity: 'LANDED', landedPlanetName: spiceSugarDef.name },
  };
  W.galaxyNpcRegistry.set(richBoat.id, richBoat);

  const hiredCombat = W.tryNpcHireEscortOnPlanet(richBoat, spiceSugarDef, 'spice');
  assert(hiredCombat, 'Rich Boat below ideal guns/cargo ratio must hire a combat escort');
  const hiredCombatHull = hullsMod.HULLS_DATA.find((h) => h.name === hiredCombat.hullName);
  assert.strictEqual(W.isMerchantHull(hiredCombatHull), false, `Boat wanting more guns must hire a combat ship (got ${hiredCombat.hullName})`);
  assert.strictEqual(hiredCombat.hasJumpDrive, true, 'Merchants must NOT hire ships without jump drives');
  assert.notStrictEqual(hiredCombat.hullName, 'Delta', 'Merchants must never hire non-jump-capable Delta');

  // 7B. High guns/cargo ratio (Crab = 0.83 guns/1000kg) with low ideal ratio (0.25) -> hires a JUMP-CAPABLE MERCHANT escort!
  const richCrab = {
    id: 97002,
    shipName: 'MV Cargo Baron',
    npcRole: 'merchant',
    escortOwnerId: null,
    idealGunsPerCargo: 0.25,
    systemId: 'spice',
    hullName: 'Crab',
    engineName: 'thruster',
    paintName: 'Gold',
    weapons: [
      { weaponId: 'light_blaster', hardpointIndex: 0 },
      { weaponId: 'light_blaster', hardpointIndex: 1 },
    ],
    outfits: { ...hullsMod.HULLS_DATA.find((h) => h.name === 'Crab').defaultOutfits },
    credits: 120000,
    cargo: {},
    cargoCapacity: W.getHullStockStats(hullsMod.HULLS_DATA.find((h) => h.name === 'Crab')).cargoCapacity,
    cargoMass: 0,
    hasJumpDrive: true,
    jumpFuel: 4,
    maxJumpFuel: 4,
    isDisabled: false,
    isDestroyed: false,
    tradeState: { activity: 'LANDED', landedPlanetName: spiceSugarDef.name },
  };
  W.galaxyNpcRegistry.set(richCrab.id, richCrab);

  const hiredCargo = W.tryNpcHireEscortOnPlanet(richCrab, spiceSugarDef, 'spice');
  assert(hiredCargo, 'Rich Crab above ideal guns/cargo ratio must hire a merchant escort');
  const hiredCargoHull = hullsMod.HULLS_DATA.find((h) => h.name === hiredCargo.hullName);
  assert.strictEqual(W.isMerchantHull(hiredCargoHull), true, `Crab wanting more cargo must hire a merchant ship (got ${hiredCargo.hullName})`);
  assert.strictEqual(hiredCargo.hasJumpDrive, true, 'Hired merchant escort must have a jump drive');

  // 7C. Cash reserve & wage-aware route planning: Boat (crew 3 -> 200 cr/day) + combat escort must keep >= expectedRouteCost in cash when buying cargo!
  richBoat.credits = 6000;
  richBoat.cargo = {};
  const tradeRes = W.executeNpcPlanetTrade(richBoat, spiceSugarDef, 'spice', null);
  if (tradeRes.boughtTotal > 0 && tradeRes.plan && tradeRes.plan.expectedRouteCost > 0) {
    assert(
      richBoat.credits >= tradeRes.plan.expectedRouteCost,
      `NPC merchant must keep at least expectedRouteCost (${tradeRes.plan.expectedRouteCost} cr) in cash after buying cargo (remaining=${richBoat.credits} cr)`
    );
  }
  // Verify route planner accounts for wages: with huge daily wages and tiny credits, unprofitable low-margin route is rejected
  const tinyMarginMerchant = {
    ...richBoat,
    id: 97003,
    credits: 150, // less than Boat's 200 cr/day crew wage!
    cargo: {},
  };
  const outboundPoor = W.findBestOutboundGoodFromPlanet(tinyMarginMerchant, 'spice', spiceSugarDef);
  assert.strictEqual(outboundPoor, null, 'NPC with less cash than its daily crew wage reserve must not buy cargo');

  console.log('✓ 7. NPC fleet building (guns/cargo ratio, combat & merchant hiring, jump-drive filter), wage-aware routing, and cash reserve verified');
}

console.log('\nALL FLEET ECONOMY TESTS PASSED!');
