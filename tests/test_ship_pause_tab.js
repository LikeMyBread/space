'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Pause Menu Ship Tab ---');

// 1. Verify index.html structure
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
const requiredIds = [
  'pause-tab-ship',
  'pause-panel-ship',
  'pause-ship-preview-canvas',
  'pause-ship-name',
  'pause-ship-faction',
  'pause-ship-hull-type',
  'pause-ship-hull-class',
  'pause-ship-hardpoints',
  'pause-ship-speed',
  'pause-ship-thrust',
  'pause-ship-accel',
  'pause-ship-reverse',
  'pause-ship-total-mass',
  'pause-ship-mass-breakdown',
  'pause-ship-cargo',
  'pause-ship-fuel',
  'pause-ship-outfits-list',
  'pause-ship-cargo-list',
];
for (const id of requiredIds) {
  assert(html.includes(`id="${id}"`), `index.html must include #${id}`);
}
console.log('✓ index.html contains Ship tab button, panel, stats, outfits, and cargo elements');

// 2. Load data modules into globalThis
const constantsMod = require('../data/constants.js');
const keybindingsMod = require('../data/keybindings.js');
const hullsMod = require('../data/hulls.js');
const enginesMod = require('../data/engines.js');
const weaponsMod = require('../data/weapons.js');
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
Object.assign(globalThis, goodsMod);
Object.assign(globalThis, planetsMod);
Object.assign(globalThis, systemsMod);
Object.assign(globalThis, paintsMod);
Object.assign(globalThis, diplomacyMod);
Object.assign(globalThis, assetsMod);

// Verify every hull defines a hullClass and spot-check updated classifications
for (const hull of hullsMod.HULLS_DATA) {
  assert(typeof hull.hullClass === 'string' && hull.hullClass.length > 0, `Hull ${hull.name} must define hullClass`);
}
assert.strictEqual(hullsMod.HULLS_DATA.find((h) => h.name === 'Avocado').hullClass, 'Utility', 'Avocado hullClass must be Utility');
assert.strictEqual(hullsMod.HULLS_DATA.find((h) => h.name === 'Crab').hullClass, 'Utility', 'Crab hullClass must be Utility');
assert.strictEqual(hullsMod.HULLS_DATA.find((h) => h.name === 'Boat').hullClass, 'Light Freighter', 'Boat hullClass must be Light Freighter');
console.log('✓ All 10 hulls define hullClass metadata (Avocado & Crab: Utility, Boat: Light Freighter)');

// 3. Setup headless mock DOM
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
      this.dispatch('click');
    },
    blur() {},
    focus() {},
    querySelector(sel) {
      if (sel === '.pause-modal-content' && el._modalContent) return el._modalContent;
      return null;
    },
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
const pauseModalEl = createMockEl('div', 'pause-modal');
pauseModalEl.classList.add('hidden');
const pauseModalContentEl = createMockEl('div', '');
pauseModalEl._modalContent = pauseModalContentEl;
domMap.set('pause-modal', pauseModalEl);

const controlsTabBtn = createMockEl('button', 'pause-tab-controls');
controlsTabBtn.classList.add('active');
domMap.set('pause-tab-controls', controlsTabBtn);

const shipTabBtn = createMockEl('button', 'pause-tab-ship');
domMap.set('pause-tab-ship', shipTabBtn);

const mapTabBtn = createMockEl('button', 'pause-tab-map');
domMap.set('pause-tab-map', mapTabBtn);

const diplomacyTabBtn = createMockEl('button', 'pause-tab-diplomacy');
domMap.set('pause-tab-diplomacy', diplomacyTabBtn);

const controlsPanel = createMockEl('div', 'pause-panel-controls');
domMap.set('pause-panel-controls', controlsPanel);

const shipPanel = createMockEl('div', 'pause-panel-ship');
shipPanel.classList.add('hidden');
domMap.set('pause-panel-ship', shipPanel);

const mapPanel = createMockEl('div', 'pause-panel-map');
mapPanel.classList.add('hidden');
domMap.set('pause-panel-map', mapPanel);

const diplomacyPanel = createMockEl('div', 'pause-panel-diplomacy');
diplomacyPanel.classList.add('hidden');
domMap.set('pause-panel-diplomacy', diplomacyPanel);

const bodySelectEl = createMockEl('select', 'body-select');
bodySelectEl.value = 'Anvil';
domMap.set('body-select', bodySelectEl);

const engineSelectEl = createMockEl('select', 'engine-select');
engineSelectEl.value = 'thruster';
domMap.set('engine-select', engineSelectEl);

const paintSelectEl = createMockEl('select', 'paint-select');
paintSelectEl.value = 'Neutral';
domMap.set('paint-select', paintSelectEl);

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
  return { setup, setPauseTab, pauseGame, unpauseGame };
`);
const { setup, setPauseTab, pauseGame } = runCode();
setup();

// 4. Switch to Ship tab via click and verify initial default ship details
pauseGame('controls');
assert.strictEqual(global.window.activePauseTab, 'controls');
assert(shipPanel.classList.contains('hidden'), 'Ship panel should be hidden initially');

shipTabBtn.click();
assert.strictEqual(global.window.activePauseTab, 'ship', 'Clicking Ship tab must switch activePauseTab to ship');
assert(shipTabBtn.classList.contains('active'), 'Ship tab button must be active');
assert(!controlsTabBtn.classList.contains('active'), 'Controls tab button must not be active');
assert(!mapTabBtn.classList.contains('active'), 'Map tab button must not be active');
assert(!diplomacyTabBtn.classList.contains('active'), 'Diplomacy tab button must not be active');
assert(!shipPanel.classList.contains('hidden'), 'Ship panel must be visible');
assert(controlsPanel.classList.contains('hidden'), 'Controls panel must be hidden');
assert(mapPanel.classList.contains('hidden'), 'Map panel must be hidden');
assert(diplomacyPanel.classList.contains('hidden'), 'Diplomacy panel must be hidden');

const playerShip = global.window.playerShip;
const initialHull = playerShip.data.hull;
const initialEngine = playerShip.data.engine;
const expectedInitialMass = global.window.getShipTotalMass(playerShip);
const expectedInitialSpeed = Math.round(playerShip.data.maxSpeed);
const expectedInitialAccel = Number(playerShip.data.accel).toFixed(1);

assert.strictEqual(domMap.get('pause-ship-name').textContent, constantsMod.DEFAULT_PLAYER_SHIP_NAME);
assert.strictEqual(domMap.get('pause-ship-faction').textContent, 'Neutral');
assert.strictEqual(domMap.get('pause-ship-hull-type').textContent, initialHull.name);
assert.strictEqual(domMap.get('pause-ship-hull-class').textContent, initialHull.hullClass);
assert.strictEqual(domMap.get('pause-ship-speed').textContent, `${expectedInitialSpeed} px/s`);
assert.strictEqual(domMap.get('pause-ship-accel').textContent, `${expectedInitialAccel} px/s²`);
assert.strictEqual(domMap.get('pause-ship-total-mass').textContent, `${Math.round(expectedInitialMass).toLocaleString()} kg`);
assert.strictEqual(domMap.get('pause-ship-cargo').textContent, `0 / ${Math.round(global.window.getShipCargoCapacity(playerShip)).toLocaleString()} kg`);

const outfitsListEl = domMap.get('pause-ship-outfits-list');
assert(outfitsListEl.children.length >= 4, 'Installed outfits must include engine, weapon(s), reactor, shield generator, and navigation outfits');
const outfitNames = outfitsListEl.children.map((row) => row.getAttribute('data-outfit'));
const expectedEngineName = initialEngine.name === 'turbo_thruster' ? 'Turbo Thruster' : 'Standard Thruster';
assert(outfitNames.includes(expectedEngineName), 'Outfits list must display installed engine');
const expectedInitialWeaponName = playerShip.data.weapons[0] && playerShip.data.weapons[0].weapon
  ? playerShip.data.weapons[0].weapon.name
  : 'Light Blaster';
assert(
  outfitNames.includes(expectedInitialWeaponName) &&
    (expectedInitialWeaponName === 'Light Blaster' || expectedInitialWeaponName === 'Light Blaster Turret'),
  'Outfits list must display installed weapons'
);
assert(
  outfitNames.includes('Small Reactor') || outfitNames.includes('Medium Reactor'),
  'Outfits list must display installed Reactor'
);
assert(
  outfitNames.includes('Small Shield Generator') || outfitNames.includes('Medium Shield Generator'),
  'Outfits list must display installed Shield Generator'
);
if (initialHull.defaultOutfits && initialHull.defaultOutfits.jump_drive > 0) {
  assert(outfitNames.includes('Jump Drive'), 'Jump-capable hull outfits list must display Jump Drive');
}

const cargoListEl = domMap.get('pause-ship-cargo-list');
assert.strictEqual(cargoListEl.children.length, 1);
assert.strictEqual(cargoListEl.children[0].textContent, 'Cargo hold empty');
console.log('✓ Ship tab activates cleanly and renders default name, hull type/class, computed stats, outfits, and empty cargo hold');

// 5. Rename player ship and verify live UI update
const updatedName = global.window.setPlayerShipName('HMS Starlight');
assert.strictEqual(updatedName, 'HMS Starlight');
assert.strictEqual(domMap.get('pause-ship-name').textContent, 'HMS Starlight');
console.log('✓ Renaming ship updates Ship tab header live');

// 6. Switch hull to Hammer (Heavy Fighter, 4 hardpoints) and verify outfits & stats update live
bodySelectEl.value = 'Hammer';
bodySelectEl.dispatch('change');

assert.strictEqual(domMap.get('pause-ship-hull-type').textContent, 'Hammer');
assert.strictEqual(domMap.get('pause-ship-hull-class').textContent, 'Heavy Fighter');
assert.strictEqual(domMap.get('pause-ship-hardpoints').textContent, '4× Light');

// Verify Avocado and Boat display Light Turret hardpoints in Ship tab
bodySelectEl.value = 'Avocado';
bodySelectEl.dispatch('change');
assert.strictEqual(domMap.get('pause-ship-hull-type').textContent, 'Avocado');
assert.strictEqual(domMap.get('pause-ship-hull-class').textContent, 'Utility');
assert.strictEqual(domMap.get('pause-ship-hardpoints').textContent, '1× Light Turret');

bodySelectEl.value = 'Boat';
bodySelectEl.dispatch('change');
assert.strictEqual(domMap.get('pause-ship-hull-type').textContent, 'Boat');
assert.strictEqual(domMap.get('pause-ship-hull-class').textContent, 'Light Freighter');
assert.strictEqual(domMap.get('pause-ship-hardpoints').textContent, '1× Light Turret');

// Switch back to Hammer for remaining assertions
bodySelectEl.value = 'Hammer';
bodySelectEl.dispatch('change');
const hammerOutfits = global.window.getShipOutfitsList(playerShip);
const hammerWeapon = hammerOutfits.find((o) => o.name === 'Light Blaster');
assert(hammerWeapon && hammerWeapon.quantity === 4, 'Hammer should list Light Blaster ×4');
const hammerWeaponRow = outfitsListEl.children.find((r) => r.getAttribute('data-outfit') === 'Light Blaster');
assert(hammerWeaponRow && hammerWeaponRow.children[1].textContent === '×4', 'Rendered outfits list must show ×4 for Hammer weapons');
assert.strictEqual(domMap.get('pause-ship-name').textContent, 'HMS Starlight', 'Ship name must be preserved across hull switches');
console.log('✓ Switching to Hammer updates hull type/class, stats, and Light Blaster ×4 live');

// 7. Switch to Shadow (Heavy Interceptor, 2 engine mounts) + Turbo Thruster + Blue paint
bodySelectEl.value = 'Shadow';
bodySelectEl.dispatch('change');
engineSelectEl.value = 'turbo_thruster';
engineSelectEl.dispatch('change');
paintSelectEl.value = 'Blue';
paintSelectEl.dispatch('change');

assert.strictEqual(domMap.get('pause-ship-hull-type').textContent, 'Shadow');
assert.strictEqual(domMap.get('pause-ship-hull-class').textContent, 'Heavy Interceptor');
const bluePaint = paintsMod.FACTION_PAINTS.find((p) => p.name === 'Blue');
assert.strictEqual(domMap.get('pause-ship-faction').textContent, bluePaint.label || bluePaint.name);
assert.strictEqual(domMap.get('pause-ship-thrust').textContent, '160 kN thrust');
assert.strictEqual(domMap.get('pause-ship-reverse').textContent, 'Forward Only');
const shadowOutfits = global.window.getShipOutfitsList(playerShip);
const shadowEngine = shadowOutfits.find((o) => o.name === 'Turbo Thruster');
assert(shadowEngine && shadowEngine.quantity === 2, 'Shadow with Turbo Thruster should list quantity 2');
const shadowEngineRow = outfitsListEl.children.find((r) => r.getAttribute('data-outfit') === 'Turbo Thruster');
assert(shadowEngineRow && shadowEngineRow.children[1].textContent === '×2', 'Rendered outfits list must show ×2 for dual engines');
console.log('✓ Switching to dual-engine Shadow + Turbo Thruster + Blue faction updates outfits, thrust, reversibility, and badge');

// 8. Add cargo and verify total mass, speed, acceleration, cargo readout, and cargo list update
const speedBeforeCargo = playerShip.data.maxSpeed;
const massBeforeCargo = global.window.getShipTotalMass(playerShip);
const sampleGood = goodsMod.GOODS_DATA[0];
playerShip.data.cargo = {
  [sampleGood.id]: { quantity: 10, totalCost: 1000 },
};
global.window.recalculateShipPhysics(playerShip);
global.window.renderPauseShipInfo();

const expectedCargoMass = 10 * sampleGood.unitMass;
const massAfterCargo = global.window.getShipTotalMass(playerShip);
assert.strictEqual(massAfterCargo, massBeforeCargo + expectedCargoMass, 'Total mass must include added cargo');
assert(playerShip.data.maxSpeed < speedBeforeCargo, 'Adding cargo must lower computed max speed');
assert.strictEqual(domMap.get('pause-ship-total-mass').textContent, `${Math.round(massAfterCargo).toLocaleString()} kg`);
assert.strictEqual(domMap.get('pause-ship-speed').textContent, `${Math.round(playerShip.data.maxSpeed)} px/s`);
assert.strictEqual(
  domMap.get('pause-ship-cargo').textContent,
  `${Math.round(expectedCargoMass).toLocaleString()} / ${Math.round(global.window.getShipCargoCapacity(playerShip)).toLocaleString()} kg`
);
assert.strictEqual(cargoListEl.children.length, 1, 'Cargo list must render 1 row for carried commodity');
assert.strictEqual(cargoListEl.children[0].children[0].children[0].textContent, sampleGood.name);
assert.strictEqual(cargoListEl.children[0].children[1].textContent, '×10');
console.log('✓ Adding cargo updates total mass, computed speed/accel, cargo capacity readout, and cargo hold rows');

// 9. Switching back to Controls hides Ship panel
setPauseTab('controls');
assert.strictEqual(global.window.activePauseTab, 'controls');
assert(shipPanel.classList.contains('hidden'), 'Ship panel must hide when switching back to Controls');
console.log('✓ Switching away from Ship tab cleanly hides Ship panel');

console.log('\nALL SHIP PAUSE TAB TESTS PASSED! 🚀');
