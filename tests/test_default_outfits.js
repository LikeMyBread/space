'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Default Hull Outfits, Jump Drives, Fuel Cells, Reactors & Shield Generators ---');

// 1. Verify data/outfits.js definitions directly
const constantsMod = require('../data/constants.js');
const keybindingsMod = require('../data/keybindings.js');
const outfitsMod = require('../data/outfits.js');
const hullsMod = require('../data/hulls.js');
const enginesMod = require('../data/engines.js');
const weaponsMod = require('../data/weapons.js');
const goodsMod = require('../data/goods.js');
const planetsMod = require('../data/planets.js');
const systemsMod = require('../data/systems.js');
const paintsMod = require('../data/paints.js');
const diplomacyMod = require('../data/diplomacy.js');
const assetsMod = require('../data/assets.js');

Object.assign(globalThis, constantsMod, keybindingsMod, outfitsMod, hullsMod, enginesMod, weaponsMod, goodsMod, planetsMod, systemsMod, paintsMod, diplomacyMod, assetsMod);

const { OUTFITS_DATA, computeOutfitsStats } = outfitsMod;

assert.strictEqual(OUTFITS_DATA.jump_drive.mass, 800, 'Jump Drive must weigh 800 kg');
assert.strictEqual(OUTFITS_DATA.jump_drive.enablesJump, true, 'Jump Drive must enable wormhole jumps');

assert.strictEqual(OUTFITS_DATA.jump_fuel_cell.mass, 100, 'Jump Fuel Cell must weigh 100 kg');
assert.strictEqual(OUTFITS_DATA.jump_fuel_cell.fuelCapacity, 1, 'Jump Fuel Cell must hold 1 jump of fuel');

assert.strictEqual(OUTFITS_DATA.small_reactor.mass, 180, 'Small Reactor must weigh 180 kg');
assert.strictEqual(OUTFITS_DATA.small_reactor.energyGeneration, 300, 'Small Reactor must generate 300 W');
assert.strictEqual(OUTFITS_DATA.small_reactor.energyCapacity, 10000, 'Small Reactor must hold 10 kJ (10000 J)');

assert.strictEqual(OUTFITS_DATA.medium_reactor.mass, 600, 'Medium Reactor must weigh 600 kg');
assert.strictEqual(OUTFITS_DATA.medium_reactor.energyGeneration, 1000, 'Medium Reactor must generate 1000 W');
assert.strictEqual(OUTFITS_DATA.medium_reactor.energyCapacity, 80000, 'Medium Reactor must hold 80 kJ (80000 J)');

assert.strictEqual(OUTFITS_DATA.small_shield_generator.mass, 80, 'Small Shield Generator must weigh 80 kg');
assert.strictEqual(OUTFITS_DATA.small_shield_generator.shieldCapacity, 20, 'Small Shield Generator must provide 20 max shields');
assert.strictEqual(OUTFITS_DATA.small_shield_generator.shieldRegenRate, 0.1, 'Small Shield Generator must restore 0.1 shield/s');
assert.strictEqual(OUTFITS_DATA.small_shield_generator.shieldEnergyCost, 1000, 'Small Shield Generator must consume 1000 J per shield point');

assert.strictEqual(OUTFITS_DATA.medium_shield_generator.mass, 300, 'Medium Shield Generator must weigh 300 kg');
assert.strictEqual(OUTFITS_DATA.medium_shield_generator.shieldCapacity, 100, 'Medium Shield Generator must provide 100 max shields');
assert.strictEqual(OUTFITS_DATA.medium_shield_generator.shieldRegenRate, 1, 'Medium Shield Generator must restore 1 shield/s');
assert.strictEqual(OUTFITS_DATA.medium_shield_generator.shieldEnergyCost, 800, 'Medium Shield Generator must consume 800 J per shield point');
console.log('✓ All 6 outfit specifications verified in data/outfits.js');

// 2. Verify exact default outfit table for all 10 hulls
const expectedHullTable = {
  Shuttle:  { jumpDrive: 1, fuelCells: 4, reactor: 'small_reactor',  shield: 'small_shield_generator',  outfitMass: 1460 },
  Protogon: { jumpDrive: 1, fuelCells: 6, reactor: 'medium_reactor', shield: 'medium_shield_generator', outfitMass: 2300 },
  Delta:    { jumpDrive: 0, fuelCells: 0, reactor: 'small_reactor',  shield: 'small_shield_generator',  outfitMass: 260 },
  Anvil:    { jumpDrive: 1, fuelCells: 2, reactor: 'small_reactor',  shield: 'medium_shield_generator', outfitMass: 1480 },
  Avocado:  { jumpDrive: 1, fuelCells: 6, reactor: 'small_reactor',  shield: 'small_shield_generator',  outfitMass: 1660 },
  Crab:     { jumpDrive: 1, fuelCells: 4, reactor: 'medium_reactor', shield: 'small_shield_generator',  outfitMass: 1880 },
  Skate:    { jumpDrive: 1, fuelCells: 3, reactor: 'small_reactor',  shield: 'small_shield_generator',  outfitMass: 1360 },
  Hammer:   { jumpDrive: 1, fuelCells: 3, reactor: 'small_reactor',  shield: 'medium_shield_generator', outfitMass: 1580 },
  Shadow:   { jumpDrive: 1, fuelCells: 4, reactor: 'medium_reactor', shield: 'medium_shield_generator', outfitMass: 2100 },
  Boat:     { jumpDrive: 1, fuelCells: 8, reactor: 'medium_reactor', shield: 'medium_shield_generator', outfitMass: 2500 },
};

assert.strictEqual(hullsMod.HULLS_DATA.length, 10, 'Expected 10 hulls');
for (const [hullName, spec] of Object.entries(expectedHullTable)) {
  const hull = hullsMod.HULLS_DATA.find((h) => h.name === hullName);
  assert(hull, `Hull ${hullName} must exist`);
  const d = hull.defaultOutfits || {};
  assert.strictEqual(d.jump_drive || 0, spec.jumpDrive, `${hullName} jump_drive count`);
  assert.strictEqual(d.jump_fuel_cell || 0, spec.fuelCells, `${hullName} jump_fuel_cell count`);
  assert.strictEqual(d[spec.reactor] || 0, 1, `${hullName} must have 1 ${spec.reactor}`);
  assert.strictEqual(d[spec.shield] || 0, 1, `${hullName} must have 1 ${spec.shield}`);

  const stats = computeOutfitsStats(d);
  assert.strictEqual(stats.mass, spec.outfitMass, `${hullName} outfit mass must be ${spec.outfitMass} kg, got ${stats.mass}`);
  assert.strictEqual(stats.hasJumpDrive, spec.jumpDrive > 0, `${hullName} hasJumpDrive`);
  assert.strictEqual(stats.maxJumpFuel, spec.fuelCells, `${hullName} maxJumpFuel`);
  assert.strictEqual(stats.energyGeneration, OUTFITS_DATA[spec.reactor].energyGeneration, `${hullName} energyGeneration`);
  assert.strictEqual(stats.maxEnergy, OUTFITS_DATA[spec.reactor].energyCapacity, `${hullName} maxEnergy`);
  assert.strictEqual(stats.maxShield, OUTFITS_DATA[spec.shield].shieldCapacity, `${hullName} maxShield`);
  assert.strictEqual(stats.shieldRegenRate, OUTFITS_DATA[spec.shield].shieldRegenRate, `${hullName} shieldRegenRate`);
  assert.strictEqual(stats.shieldEnergyCost, OUTFITS_DATA[spec.shield].shieldEnergyCost, `${hullName} shieldEnergyCost`);
}
console.log('✓ All 10 hulls match the exact default outfit table, capacities, power, shield regen, and masses');

// 3. Setup headless main.js runtime to test physics, wormholes, refueling, reactor/shield regen, and UI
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
    click() { this.dispatch('click'); },
    blur() {},
    focus() {},
    querySelector() { return null; },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 632, height: 295 }),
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
    width: 64,
    height: 64,
    value: '',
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
global.performance = { now: () => 1000 };
global.setTimeout = () => 0;
global.clearTimeout = () => {};
global.Image = class { constructor() { this.width = 30; this.height = 30; } };

class MockContainer {
  constructor() {
    this.children = [];
    this.particleChildren = [];
    this._x = 0; this._y = 0;
    const self = this;
    this.position = {
      get x() { return self._x; }, set x(v) { self._x = v; },
      get y() { return self._y; }, set y(v) { self._y = v; },
      set: (x, y) => { this._x = x; this._y = y; },
    };
    this.scale = { set() {} };
    this.pivot = { set: (x, y) => { this.pivot.x = x; this.pivot.y = y; }, x: 0, y: 0 };
    this.rotation = 0;
    this.visible = true;
  }
  get x() { return this._x; } set x(v) { this._x = v; }
  get y() { return this._y; } set y(v) { this._y = v; }
  addChild(c) { this.children.push(c); return c; }
  addChildAt(c, idx) { this.children.splice(idx, 0, c); return c; }
  getChildIndex(c) { return this.children.indexOf(c); }
  removeChild(c) { const i = this.children.indexOf(c); if (i !== -1) this.children.splice(i, 1); }
  addParticle(p) { this.particleChildren.push(p); }
  removeParticle(p) { const i = this.particleChildren.indexOf(p); if (i !== -1) this.particleChildren.splice(i, 1); }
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

const runCode = new Function(`
  ${code}
  return { setup, setPauseTab, projectiles };
`);
const { setup, setPauseTab, projectiles } = runCode();
setup();

const playerShip = global.window.playerShip;
const buildShip = global.window.buildShip;
const regenerateShields = global.window.regenerateShields;
const enterWormhole = global.window.enterWormhole;
const bodySelectEl = document.getElementById('body-select');
const notifEl = document.getElementById('game-notification');

// 4. Verify Jump Drive requirement for wormholes (Delta blocked, Crab & Anvil allowed)
const firstWh = global.window.wormholes[0];
assert(firstWh, 'Starting system must have at least one wormhole');
const startSystemId = global.window.currentSystemId;

for (const nonJumpHull of ['Delta']) {
  bodySelectEl.value = nonJumpHull;
  bodySelectEl.dispatch('change');
  assert.strictEqual(playerShip.data.hasJumpDrive, false, `${nonJumpHull} must not have a Jump Drive`);
  assert.strictEqual(playerShip.data.maxJumpFuel, 0, `${nonJumpHull} must have 0 max jump fuel`);
  assert.strictEqual(playerShip.data.jumpFuel, 0, `${nonJumpHull} must have 0 current jump fuel`);
  assert.strictEqual(domMap.get('fuel-val').textContent, '0 / 0', `${nonJumpHull} HUD must show 0 / 0 fuel`);

  // Even if jumpFuel is forced to 5, missing Jump Drive must block wormhole entry
  playerShip.data.jumpFuel = 5;
  const jumped = enterWormhole(firstWh);
  assert.strictEqual(jumped, false, `${nonJumpHull} without Jump Drive must NOT be allowed to enter wormhole`);
  assert.strictEqual(global.window.currentSystemId, startSystemId, 'System must not change without Jump Drive');
  assert(
    notifEl.textContent.toLowerCase().includes('jump drive'),
    `Expected Jump Drive requirement notification, got "${notifEl.textContent}"`
  );

  // Refueling on settled planet must fail cleanly with no_capacity
  const settledPlanet = global.window.planets.find((p) => p.data && p.data.settled);
  playerShip.data.jumpFuel = 0;
  const refuelRes = global.window.refuelShip(settledPlanet);
  assert.strictEqual(refuelRes.ok, false, `Refueling ${nonJumpHull} must fail`);
  assert.strictEqual(refuelRes.reason, 'no_capacity', `Refueling ${nonJumpHull} failure reason must be no_capacity`);
}
bodySelectEl.value = 'Crab';
bodySelectEl.dispatch('change');
assert.strictEqual(playerShip.data.hasJumpDrive, true, 'Crab must have a Jump Drive');
assert.strictEqual(playerShip.data.maxJumpFuel, 4, 'Crab must have 4 max jump fuel');
assert.strictEqual(playerShip.data.jumpFuel, 4, 'Crab must start with 4 jump fuel');
assert.strictEqual(domMap.get('fuel-val').textContent, '4 / 4', 'Crab HUD must show 4 / 4 fuel');
console.log('✓ Delta lacks Jump Drive & Fuel Cells (blocked from wormholes/refuel); Crab has Jump Drive & 4 Fuel Cells');

// 5. Verify reactor energy generation, capacitor storage, 20/100 max shields, and 10x shield energy draw
// 5a. Small Reactor (300W, 10kJ) + Small Shield Generator (20 max shields, 0.1/s, 1000 J/pt = 100W draw)
const shuttleHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Shuttle');
const shuttleShip = buildShip(shuttleHull, enginesMod.ENGINES_DATA[0], paintsMod.FACTION_PAINTS[0]);
assert.strictEqual(shuttleShip.data.maxShield, 20, 'Shuttle (Small Shield Generator) maxShield must be 20');
assert.strictEqual(shuttleShip.data.shield, 20, 'Shuttle must start at 20 shields');
shuttleShip.data.shield = 10;
shuttleShip.data.energy = 10000;
shuttleShip.data.shieldDownDelay = 0;
global.window.ships.push(shuttleShip);

// 10s with capacitor charged: restores +1.0 shield (costs 1000 J), reactor produces 3000 J -> capacitor stays capped at 10000 J
regenerateShields(10.0);
assert(Math.abs(shuttleShip.data.shield - 11.0) < 1e-6, `Shuttle shield should regen +1.0 in 10s (got ${shuttleShip.data.shield})`);
assert(Math.abs(shuttleShip.data.energy - 10000) < 1e-6, `Shuttle capacitor should stay capped at 10000 J (300W gen > 100W draw, got ${shuttleShip.data.energy})`);

// Empty capacitor: reactor produces 300W (3000 J in 10s) -> restores +1.0 shield (1000 J) and charges capacitor to 2000 J
shuttleShip.data.energy = 0;
regenerateShields(10.0);
assert(Math.abs(shuttleShip.data.shield - 12.0) < 1e-6, `Shuttle should restore +1.0 in 10s (got ${shuttleShip.data.shield})`);
assert(Math.abs(shuttleShip.data.energy - 2000) < 1e-6, `Shuttle capacitor should charge to 2000 J (+200W surplus, got ${shuttleShip.data.energy})`);

// Verify Small Shield Generator caps strictly at 20 shields (not 100)
shuttleShip.data.shield = 19.5;
shuttleShip.data.energy = 10000;
regenerateShields(20.0);
assert.strictEqual(shuttleShip.data.shield, 20, 'Small Shield Generator must cap at 20 max shields');

// 5b. Small Reactor (300W, 10kJ) + Medium Shield Generator (100 max shields, 1.0/s, 800 J/pt = 800W draw) -> Anvil
const anvilHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Anvil');
const anvilShip = buildShip(anvilHull, enginesMod.ENGINES_DATA[0], paintsMod.FACTION_PAINTS[0]);
assert.strictEqual(anvilShip.data.maxShield, 100, 'Anvil (Medium Shield Generator) maxShield must be 100');
anvilShip.data.shield = 0;
anvilShip.data.shieldDownDelay = 0;
anvilShip.data.energy = 10000;
global.window.ships.push(anvilShip);

// For 2 seconds with capacitor energy available: restores 2 shield (1600 J cost), reactor generates 600 J -> energy drops to 9000 J
regenerateShields(2.0);
assert(Math.abs(anvilShip.data.shield - 2.0) < 1e-6, `Anvil shield should restore 2.0 in 2s while capacitor has charge (got ${anvilShip.data.shield})`);
assert(Math.abs(anvilShip.data.energy - 9000) < 1e-6, `Anvil capacitor should drain by 1000 J (1600 - 600) to 9000 J (got ${anvilShip.data.energy})`);

// When capacitor is empty (0 J): Anvil regenerates at sustained reactor-limited rate: 300W / 800 J/pt = 0.375 shield/s!
anvilShip.data.energy = 0;
const shieldBeforeEmpty = anvilShip.data.shield;
regenerateShields(8.0); // 8s * 300W = 2400 J -> 2400 / 800 = +3.0 shield
assert(Math.abs(anvilShip.data.shield - (shieldBeforeEmpty + 3.0)) < 1e-6,
  `Anvil with empty capacitor should sustain 0.375/s (+3.0 in 8s), got ${anvilShip.data.shield - shieldBeforeEmpty}`);
assert.strictEqual(anvilShip.data.energy, 0, 'Anvil capacitor stays at 0 J while shield demand exceeds reactor output');

// Once shields are full, Small Reactor recharges capacitor at +300 W
anvilShip.data.shield = 100;
regenerateShields(10.0); // +3000 J
assert(Math.abs(anvilShip.data.energy - 3000) < 1e-6, `Full-shield Anvil should recharge capacitor by 3000 J in 10s (got ${anvilShip.data.energy})`);

// 5c. Medium Reactor (1000W, 80kJ) + Medium Shield Generator (100 cap, 1.0/s, 800 J/pt = 800W draw) -> Protogon has +200W surplus!
const protogonHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Protogon');
const protogonShip = buildShip(protogonHull, enginesMod.ENGINES_DATA[0], paintsMod.FACTION_PAINTS[0]);
assert.strictEqual(protogonShip.data.maxShield, 100, 'Protogon maxShield must be 100');
protogonShip.data.shield = 20;
protogonShip.data.energy = 70000;
protogonShip.data.shieldDownDelay = 0;
global.window.ships.push(protogonShip);

regenerateShields(10.0); // +10 shield (8000 J), +10000 J generated -> net +2000 J -> 72,000 J
assert(Math.abs(protogonShip.data.shield - 30.0) < 1e-6, 'Protogon restores 10 shield in 10s');
assert(Math.abs(protogonShip.data.energy - 72000) < 1e-6, `Protogon capacitor should charge to 72,000 J (got ${protogonShip.data.energy})`);

// Protogon with empty capacitor: 1000W > 800W -> restores full 1.0/s (+8.0 in 8s) and charges capacitor by 1,600 J
protogonShip.data.energy = 0;
regenerateShields(8.0);
assert(Math.abs(protogonShip.data.shield - 38.0) < 1e-6, `Protogon restores full 1.0/s (+8.0 in 8s, got ${protogonShip.data.shield})`);
assert(Math.abs(protogonShip.data.energy - 1600) < 1e-6, `Protogon capacitor should charge to 1,600 J (got ${protogonShip.data.energy})`);
console.log('✓ Reactor generation (W), capacitor storage (kJ), 20/100 max shields, 10x energy cost (1000/800 J/pt), and steady-state throttling verified');

// 6. Verify Pause Menu Ship Tab outfits list & HUD energy display for Boat and Delta
setPauseTab('ship');

bodySelectEl.value = 'Boat';
bodySelectEl.dispatch('change');
const boatOutfits = global.window.getShipOutfitsList(playerShip);
const findOutfit = (list, name) => list.find((o) => o.name === name);
assert.strictEqual(findOutfit(boatOutfits, 'Jump Drive').quantity, 1, 'Boat Ship tab must list Jump Drive ×1');
assert.strictEqual(findOutfit(boatOutfits, 'Jump Fuel Cell').quantity, 8, 'Boat Ship tab must list Jump Fuel Cell ×8');
assert.strictEqual(findOutfit(boatOutfits, 'Medium Reactor').quantity, 1, 'Boat Ship tab must list Medium Reactor ×1');
assert.strictEqual(findOutfit(boatOutfits, 'Medium Shield Generator').quantity, 1, 'Boat Ship tab must list Medium Shield Generator ×1');
assert.strictEqual(domMap.get('shield-val').textContent, '100 / 100 kJ', 'Boat HUD shield readout must display 100 / 100 kJ');
assert.strictEqual(domMap.get('energy-val').textContent, '80.0 / 80.0 kJ', 'Boat HUD energy readout must display 80.0 / 80.0 kJ');
assert.strictEqual(domMap.get('pause-ship-fuel').textContent, 'Jump Fuel: 8 / 8');

bodySelectEl.value = 'Delta';
bodySelectEl.dispatch('change');
const deltaOutfits = global.window.getShipOutfitsList(playerShip);
assert(!findOutfit(deltaOutfits, 'Jump Drive'), 'Delta Ship tab must NOT list a Jump Drive');
assert(!findOutfit(deltaOutfits, 'Jump Fuel Cell'), 'Delta Ship tab must NOT list Jump Fuel Cells');
assert.strictEqual(findOutfit(deltaOutfits, 'Small Reactor').quantity, 1, 'Delta Ship tab must list Small Reactor ×1');
assert.strictEqual(findOutfit(deltaOutfits, 'Small Shield Generator').quantity, 1, 'Delta Ship tab must list Small Shield Generator ×1');
assert.strictEqual(domMap.get('shield-val').textContent, '20 / 20 kJ', 'Delta HUD shield readout must display 20 / 20 kJ');
assert.strictEqual(domMap.get('energy-val').textContent, '10.0 / 10.0 kJ', 'Delta HUD energy readout must display 10.0 / 10.0 kJ');
assert.strictEqual(domMap.get('pause-ship-fuel').textContent, 'No Jump Drive (0 / 0)');
console.log('✓ Ship pause tab and HUD accurately display installed outfits, kJ energy, and Jump Drive/Fuel Cell status');

// 7. Verify Light Blaster consumes 200 J per shot and will not fire below minimum energy
assert.strictEqual(weaponsMod.WEAPONS_DATA.light_blaster.energyCost, 200, 'Light Blaster energyCost must be 200 J');

let mockNow = 10000;
global.performance = { now: () => mockNow };

const shooter = buildShip(anvilHull, enginesMod.ENGINES_DATA[0], paintsMod.FACTION_PAINTS[0]);
shooter.data.energy = 450; // enough for 2 shots (200 J each), leaving 50 J (< 200 J)
const projStartCount = projectiles.length;

// Shot 1: 450 J -> 250 J
global.window.fireShipWeapons(shooter);
assert.strictEqual(projectiles.length, projStartCount + 1, 'Shot 1 must fire when ship has 450 J (>= 200 J)');
assert.strictEqual(shooter.data.energy, 250, 'Shot 1 must deduct 200 J (450 -> 250)');

// Shot 2 (after 500ms cooldown): 250 J -> 50 J
mockNow += 600;
global.window.fireShipWeapons(shooter);
assert.strictEqual(projectiles.length, projStartCount + 2, 'Shot 2 must fire when ship has 250 J (>= 200 J)');
assert.strictEqual(shooter.data.energy, 50, 'Shot 2 must deduct 200 J (250 -> 50)');

// Shot 3 attempt with 50 J (< 200 J): must NOT fire and must NOT consume energy
mockNow += 600;
global.window.fireShipWeapons(shooter);
assert.strictEqual(projectiles.length, projStartCount + 2, 'Weapon must NOT fire when energy (50 J) < energyCost (200 J)');
assert.strictEqual(shooter.data.energy, 50, 'Blocked shot must not change energy');

// Edge check: 199 J (< 200 J) still blocked
shooter.data.energy = 199;
mockNow += 600;
global.window.fireShipWeapons(shooter);
assert.strictEqual(projectiles.length, projStartCount + 2, 'Weapon must NOT fire at 199 J (< 200 J)');
assert.strictEqual(shooter.data.energy, 199, 'Energy must remain 199 J when blocked');

// Once reactor generates enough energy to reach >= 200 J (e.g. Small Reactor 300W * 0.5s from 50 J -> 200 J), weapon fires cleanly
shooter.data.energy = 50;
shooter.data.shield = shooter.data.maxShield; // full shields so all reactor output goes to capacitor
global.window.ships.push(shooter);
regenerateShields(0.5); // 50 + 300W * 0.5s = 200 J
assert.strictEqual(shooter.data.energy, 200, 'Reactor must recharge capacitor from 50 J to 200 J in 0.5s');
global.window.fireShipWeapons(shooter);
assert.strictEqual(projectiles.length, projStartCount + 3, 'Weapon must fire immediately once energy reaches 200 J');
assert.strictEqual(shooter.data.energy, 0, 'Firing at exactly 200 J leaves 0 J');
console.log('✓ Light Blaster consumes 200 J per shot, blocks firing below minimum energy, and resumes once recharged');

console.log('\nALL DEFAULT HULL OUTFITS TESTS PASSED! ⚡🛡️🚀');
