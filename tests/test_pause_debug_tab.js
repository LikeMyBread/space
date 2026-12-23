'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Pause Menu Debug Tab ---');

// 1. Verify index.html structure & exact parity with #controls-panel
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
const requiredIds = [
  'pause-tab-debug',
  'pause-panel-debug',
  'pause-debug-body-select',
  'pause-debug-engine-select',
  'pause-debug-paint-select',
  'pause-debug-strategy-select',
  'pause-debug-spawn-ten-btn',
  'pause-debug-spawn-btn',
  'pause-debug-clone-btn',
  'pause-debug-god-mode-btn',
  'pause-debug-hitbox-btn',
  'pause-debug-pivot-btn',
  'pause-debug-fps-counter',
  'pause-debug-ship-count',
];
for (const id of requiredIds) {
  assert(html.includes(`id="${id}"`), `index.html must include #${id}`);
}

// Verify each select in #pause-panel-debug exposes the exact same option values as #controls-panel
function extractSelectOptions(source, selectId) {
  const re = new RegExp(`<select[^>]*id="${selectId}"[^>]*>([\\s\\S]*?)<\\/select>`);
  const m = source.match(re);
  assert(m, `Could not find <select id="${selectId}"> in index.html`);
  return [...m[1].matchAll(/<option value="([^"]+)">/g)].map((o) => o[1]);
}
for (const field of ['body', 'engine', 'paint', 'strategy']) {
  const mainOpts = extractSelectOptions(html, `${field}-select`);
  const debugOpts = extractSelectOptions(html, `pause-debug-${field}-select`);
  assert.deepStrictEqual(
    debugOpts,
    mainOpts,
    `#pause-debug-${field}-select must have the exact same options as #${field}-select`
  );
}
console.log('✓ index.html contains Debug tab, panel, stats, buttons, and identical dropdown options to #controls-panel');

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

const debugTabBtn = createMockEl('button', 'pause-tab-debug');
domMap.set('pause-tab-debug', debugTabBtn);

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

const debugPanel = createMockEl('div', 'pause-panel-debug');
debugPanel.classList.add('hidden');
domMap.set('pause-panel-debug', debugPanel);

// Pre-register controls-panel and pause-panel-debug controls
for (const id of [
  'body-select', 'engine-select', 'paint-select', 'strategy-select',
  'pause-debug-body-select', 'pause-debug-engine-select', 'pause-debug-paint-select', 'pause-debug-strategy-select',
]) {
  domMap.set(id, createMockEl('select', id));
}
for (const id of [
  'spawn-ten-btn', 'spawn-btn', 'clone-btn', 'god-mode-btn', 'hitbox-btn', 'pivot-btn',
  'pause-debug-spawn-ten-btn', 'pause-debug-spawn-btn', 'pause-debug-clone-btn',
  'pause-debug-god-mode-btn', 'pause-debug-hitbox-btn', 'pause-debug-pivot-btn',
]) {
  domMap.set(id, createMockEl('button', id));
}
for (const id of ['fps-counter', 'ship-count', 'pause-debug-fps-counter', 'pause-debug-ship-count']) {
  domMap.set(id, createMockEl('span', id));
}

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
  ticker: { add: () => {}, FPS: 58.6 },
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
const { setup, pauseGame } = runCode();
setup();

// 4. Test switching to Debug tab in Pause modal
pauseGame('controls');
assert.strictEqual(global.window.activePauseTab, 'controls');
assert(debugPanel.classList.contains('hidden'), 'Debug panel should be hidden initially');

debugTabBtn.click();
assert.strictEqual(global.window.activePauseTab, 'debug', 'Clicking Debug tab must activate debug tab');
assert(debugTabBtn.classList.contains('active'), 'Debug tab button must become active');
assert(!debugPanel.classList.contains('hidden'), 'Debug panel must become visible');
assert(controlsPanel.classList.contains('hidden'), 'Controls panel must hide when Debug tab is active');
assert(shipPanel.classList.contains('hidden'), 'Ship panel must hide when Debug tab is active');
assert(mapPanel.classList.contains('hidden'), 'Map panel must hide when Debug tab is active');
assert(diplomacyPanel.classList.contains('hidden'), 'Diplomacy panel must hide when Debug tab is active');
assert.strictEqual(domMap.get('pause-debug-fps-counter').textContent, 59, 'Opening Debug tab must sync FPS counter');
assert.strictEqual(
  domMap.get('pause-debug-ship-count').textContent,
  global.window.ships.length.toLocaleString(),
  'Opening Debug tab must sync NPC ship count'
);
console.log('✓ Pause menu Debug tab switches visibility and initializes live stats');

// 5. Test two-way sync of Ship Customization selects
const dbgBody = domMap.get('pause-debug-body-select');
const mainBody = domMap.get('body-select');
dbgBody.value = 'Shadow';
dbgBody.dispatch('change');
assert.strictEqual(global.window.playerShip.data.hull.name, 'Shadow', 'Debug Body select must update player hull');
assert.strictEqual(mainBody.value, 'Shadow', 'Bottom controls Body select must stay synced with Debug tab');

mainBody.value = 'Avocado';
mainBody.dispatch('change');
assert.strictEqual(global.window.playerShip.data.hull.name, 'Avocado', 'Bottom controls Body select must update player hull');
assert.strictEqual(dbgBody.value, 'Avocado', 'Debug Body select must stay synced with bottom controls panel');

const dbgEngine = domMap.get('pause-debug-engine-select');
const mainEngine = domMap.get('engine-select');
dbgEngine.value = 'turbo_thruster';
dbgEngine.dispatch('change');
assert.strictEqual(global.window.playerShip.data.engine.name, 'turbo_thruster', 'Debug Engine select must update player engine');
assert.strictEqual(mainEngine.value, 'turbo_thruster', 'Bottom controls Engine select must stay synced');

const dbgPaint = domMap.get('pause-debug-paint-select');
const mainPaint = domMap.get('paint-select');
dbgPaint.value = 'Blue';
dbgPaint.dispatch('change');
assert.strictEqual(global.window.playerShip.data.paint.name, 'Blue', 'Debug Paint select must update player faction paint');
assert.strictEqual(mainPaint.value, 'Blue', 'Bottom controls Paint select must stay synced');

const dbgStrategy = domMap.get('pause-debug-strategy-select');
const mainStrategy = domMap.get('strategy-select');
dbgStrategy.value = 'joust';
dbgStrategy.dispatch('change');
assert.strictEqual(global.window.playerShip.data.combatStrategy, 'joust', 'Debug Strategy select must update player combat strategy');
assert.strictEqual(mainStrategy.value, 'joust', 'Bottom controls Strategy select must stay synced');
console.log('✓ Ship customization dropdowns (Body, Engine, Paint, Strategy) work & sync two-way');

// 6. Test Simulation action buttons & toggle button two-way sync
const beforeCount = global.window.ships.length;
domMap.get('pause-debug-spawn-ten-btn').click();
assert.strictEqual(global.window.ships.length, beforeCount + 10, 'Debug Spawn 10 button must spawn 10 NPC ships');
assert.strictEqual(domMap.get('pause-debug-ship-count').textContent, (beforeCount + 10).toLocaleString());
assert.strictEqual(domMap.get('ship-count').textContent, (beforeCount + 10).toLocaleString());

domMap.get('pause-debug-clone-btn').click();
assert.strictEqual(global.window.ships.length, beforeCount + 11, 'Debug Clone button must clone player ship');
const cloned = global.window.ships[global.window.ships.length - 1];
assert.strictEqual(cloned.data.hull.name, 'Avocado', 'Cloned ship must match player hull');
assert.strictEqual(cloned.data.paint.name, 'Blue', 'Cloned ship must match player paint');
assert.strictEqual(domMap.get('pause-debug-ship-count').textContent, (beforeCount + 11).toLocaleString());

// God Mode toggle sync
const dbgGod = domMap.get('pause-debug-god-mode-btn');
const mainGod = domMap.get('god-mode-btn');
dbgGod.click();
assert.strictEqual(global.window.isGodMode, true, 'Debug God Mode button must toggle god mode ON');
assert.strictEqual(dbgGod.textContent, 'God Mode: ON');
assert.strictEqual(mainGod.textContent, 'God Mode: ON');
assert(dbgGod.classList.contains('active') && mainGod.classList.contains('active'));
mainGod.click();
assert.strictEqual(global.window.isGodMode, false, 'Bottom God Mode button must toggle god mode OFF');
assert.strictEqual(dbgGod.textContent, 'God Mode: OFF');
assert(!dbgGod.classList.contains('active') && !mainGod.classList.contains('active'));

// Hitboxes toggle sync
const dbgHitbox = domMap.get('pause-debug-hitbox-btn');
const mainHitbox = domMap.get('hitbox-btn');
dbgHitbox.click();
assert.strictEqual(global.window.showHitboxes, true, 'Debug Hitboxes button must toggle hitboxes ON');
assert.strictEqual(dbgHitbox.textContent, 'Hitboxes: ON');
assert.strictEqual(mainHitbox.textContent, 'Hitboxes: ON');
assert(dbgHitbox.classList.contains('active') && mainHitbox.classList.contains('active'));
global.window.showHitboxes = false;
assert.strictEqual(dbgHitbox.textContent, 'Hitboxes: OFF', 'Setting window.showHitboxes must sync Debug button');
assert.strictEqual(mainHitbox.textContent, 'Hitboxes: OFF');

// Pivots toggle sync
const dbgPivot = domMap.get('pause-debug-pivot-btn');
const mainPivot = domMap.get('pivot-btn');
dbgPivot.click();
assert.strictEqual(global.window.showPivots, true, 'Debug Pivots button must toggle pivots ON');
assert.strictEqual(dbgPivot.textContent, 'Pivots: ON');
assert.strictEqual(mainPivot.textContent, 'Pivots: ON');
assert(dbgPivot.classList.contains('active') && mainPivot.classList.contains('active'));
global.window.showPivots = false;
assert.strictEqual(dbgPivot.textContent, 'Pivots: OFF', 'Setting window.showPivots must sync Debug button');
assert.strictEqual(mainPivot.textContent, 'Pivots: OFF');
console.log('✓ Simulation buttons (Spawn 10, Clone, God Mode, Hitboxes, Pivots) work & stay synchronized');

console.log('\nALL PAUSE MENU DEBUG TAB TESTS PASSED!');
