'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Galactic Date System & Notifications ---');

// 1. Verify index.html includes game notification area for Galactic Date events
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
assert(html.includes('id="game-notification"'), 'index.html must include #game-notification element');
console.log('✓ index.html Galactic Date notification UI verified');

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
Object.assign(globalThis, assetsMod);

assert.strictEqual(constantsMod.GALACTIC_START_YEAR, 2943, 'GALACTIC_START_YEAR must be 2943');
assert.strictEqual(constantsMod.GALACTIC_START_MONTH, 3, 'GALACTIC_START_MONTH must be 3 (March)');
assert.strictEqual(constantsMod.GALACTIC_START_DAY, 30, 'GALACTIC_START_DAY must be 30');
console.log('✓ data/constants.js Galactic Date constants verified');

// 3. Mock DOM & PIXI environment
const mockElement = (id = '') => {
  const initialClasses = [];
  if (id === 'pause-modal' || id === 'planet-modal' || id === 'pause-panel-map' || id === 'planet-panel-trade' || id === 'planet-refuel-btn') {
    initialClasses.push('hidden');
  }
  const el = {
    id,
    style: {},
    className: '',
    textContent: '',
    innerHTML: '',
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
      if (this._listeners['click']) {
        for (const fn of this._listeners['click']) {
          fn({ target: this, stopPropagation: () => {}, ...evt });
        }
      }
    },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: el.width || 220, height: el.height || 200 }),
    appendChild: () => {},
    getContext: () => ({
      clearRect: () => {},
      fillRect: () => {},
      beginPath: () => {},
      arc: () => {},
      stroke: () => {},
      fill: () => {},
      moveTo: () => {},
      lineTo: () => {},
      closePath: () => {},
      fillText: () => {},
      save: () => {},
      restore: () => {},
      translate: () => {},
      rotate: () => {},
      scale: () => {},
      drawImage: () => {},
      setLineDash: () => {},
      measureText: (t) => ({ width: String(t).length * 6 }),
      createRadialGradient: () => ({ addColorStop: () => {} }),
      getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray((w || 1) * (h || 1) * 4) }),
      putImageData: () => {},
    }),
    width: id === 'galaxy-map-canvas' ? 632 : 220,
    height: id === 'galaxy-map-canvas' ? 295 : 200,
    value: id === 'body-select' ? 'Anvil' : (id === 'engine-select' ? 'thruster' : (id === 'paint-select' ? 'Red' : 'random')),
  };
  return el;
};

const domMap = new Map();
const getEl = (id) => {
  if (!domMap.has(id)) domMap.set(id, mockElement(id));
  return domMap.get(id);
};

global.document = {
  getElementById: getEl,
  createElement: (tag) => mockElement(tag),
  body: { appendChild: () => {} },
};

const windowListeners = {};
global.window = {
  addEventListener: (event, fn) => {
    if (!windowListeners[event]) windowListeners[event] = [];
    windowListeners[event].push(fn);
  },
  innerWidth: 1600,
  innerHeight: 900,
};

function pressKey(code, key, keyCode) {
  let prevented = false;
  const evt = { code, key, keyCode, shiftKey: false, target: { tagName: 'BODY' }, preventDefault: () => { prevented = true; } };
  for (const fn of (windowListeners['keydown'] || [])) fn(evt);
  return prevented;
}

global.performance = { now: () => Date.now() };
global.Image = class { constructor() { this.width = 30; this.height = 30; } };

class MockContainer {
  constructor() {
    this.children = [];
    this.particleChildren = [];
    this._x = 0;
    this._y = 0;
    this.position = {
      get x() { return self._x; },
      set x(v) { self._x = v; },
      get y() { return self._y; },
      set y(v) { self._y = v; },
      set: (x, y) => { this._x = x; this._y = y; },
    };
    const self = this;
    this.scale = { set: () => {} };
    this.pivot = { set: (x, y) => { this.pivot.x = x; this.pivot.y = y; }, x: 0, y: 0 };
    this.rotation = 0;
    this.visible = true;
    this.alpha = 1;
    this.destroyed = false;
  }
  get x() { return this._x; }
  set x(v) { this._x = v; }
  get y() { return this._y; }
  set y(v) { this._y = v; }
  addChild(c) { this.children.push(c); c.parent = this; return c; }
  removeChild(c) { const idx = this.children.indexOf(c); if (idx !== -1) this.children.splice(idx, 1); c.parent = null; }
  addParticle(p) { this.particleChildren.push(p); }
  removeParticle(p) { const idx = this.particleChildren.indexOf(p); if (idx !== -1) this.particleChildren.splice(idx, 1); }
  destroy() { this.destroyed = true; }
}

class MockSprite extends MockContainer {
  constructor(tex) {
    super();
    this.texture = tex || {};
    this.anchor = { set: () => {}, x: 0.5, y: 0.5 };
    this.width = 32;
    this.height = 32;
  }
}

class MockGraphics extends MockContainer {
  clear() {}
  circle() { return this; }
  ellipse() { return this; }
  rect() { return this; }
  moveTo() { return this; }
  lineTo() { return this; }
  stroke() { return this; }
  fill() { return this; }
}

global.PIXI = {
  Container: MockContainer,
  ParticleContainer: MockContainer,
  Particle: class { constructor(opts = {}) { Object.assign(this, opts); } },
  Sprite: MockSprite,
  Graphics: MockGraphics,
  Texture: { from: () => ({ width: 32, height: 32 }) },
  Assets: { load: async () => {}, get: () => ({ width: 32, height: 32 }) },
};

let code = fs.readFileSync(path.resolve(__dirname, '../main.js'), 'utf8');
code = code.replace('const rawImages = {};', 'const rawImages = new Proxy({}, { get: () => ({ width: 30, height: 30 }) });');
code = code.replace('let app;', 'var app = global.app;');
code = code.replace(/init\(\)\.catch[\s\S]*$/, '');

global.app = {
  stage: new MockContainer(),
  canvas: mockElement('pixi-canvas'),
  ticker: { add: () => {}, FPS: 60 },
};

const runCode = new Function(`${code}\nreturn { setup };`);
const { setup } = runCode();
setup();

const playerShip = global.window.playerShip;
// Pin to a 1-crew hull for baseline date notification checks (crew>1 hulls append crew wage payment text)
const anvilHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Anvil');
if (anvilHull && playerShip && playerShip.data) {
  playerShip.data.hull = anvilHull;
}
const dateValEl = document.getElementById('status-date-val');
const notifEl = document.getElementById('game-notification');
const departBtn = document.getElementById('planet-depart-btn');

// 4. Verify initial Galactic Date
assert.strictEqual(global.window.galacticDate, 'GD 2943-Mar-30', 'Game must start on GD 2943-Mar-30');
assert.strictEqual(global.window.getGalacticDate(), 'GD 2943-Mar-30', 'getGalacticDate() must return GD 2943-Mar-30');
assert.strictEqual(dateValEl.textContent, 'GD 2943-Mar-30', 'HUD #status-date-val must display GD 2943-Mar-30');
console.log('✓ Game starts on GD 2943-Mar-30');

// 5. Verify landing does NOT advance date, but taking off DOES (+1 day) with exact notification
const firstPlanet = global.window.planets[0];
assert(firstPlanet && firstPlanet.data && firstPlanet.data.name, 'Starting system must have at least one planet');

// Calling departPlanet when not landed must NOT advance date
global.window.departPlanet();
assert.strictEqual(global.window.galacticDate, 'GD 2943-Mar-30', 'Calling departPlanet while not landed must not advance date');

// Land on planet
global.window.landOnPlanet(firstPlanet);
assert.strictEqual(global.window.isLanded, true, 'Player must be landed');
assert.strictEqual(global.window.galacticDate, 'GD 2943-Mar-30', 'Landing on a planet must NOT increment the galactic date');

// Take off by clicking Depart button
departBtn.click();
assert.strictEqual(global.window.isLanded, false, 'Player must be airborne after taking off');
assert.strictEqual(global.window.galacticDate, 'GD 2943-Mar-31', 'Taking off from planet must increment date to GD 2943-Mar-31');
assert.strictEqual(dateValEl.textContent, 'GD 2943-Mar-31', 'HUD date display must update to GD 2943-Mar-31');
assert.strictEqual(
  notifEl.textContent,
  `Taking off from ${firstPlanet.data.name} on GD 2943-Mar-31`,
  `Takeoff notification must match exact format (got "${notifEl.textContent}")`
);
console.log(`✓ Taking off incremented date to GD 2943-Mar-31 and showed "${notifEl.textContent}"`);

// 6. Verify month rollover (Mar-31 -> Apr-01) on another takeoff
const secondPlanet = global.window.planets[1] || firstPlanet;
global.window.landOnPlanet(secondPlanet);
global.window.departPlanet();
assert.strictEqual(global.window.galacticDate, 'GD 2943-Apr-01', 'Date must roll over from Mar-31 to Apr-01');
assert.strictEqual(dateValEl.textContent, 'GD 2943-Apr-01', 'HUD date display must reflect month rollover');
assert.strictEqual(
  notifEl.textContent,
  `Taking off from ${secondPlanet.data.name} on GD 2943-Apr-01`,
  `Month rollover takeoff notification must match exact format (got "${notifEl.textContent}")`
);
console.log(`✓ Month rollover verified: "${notifEl.textContent}"`);

// 7. Verify exiting a wormhole increments date by 1 day and shows exact notification
const firstWh = global.window.wormholes[0];
assert(firstWh && firstWh.data && firstWh.data.targetSystemName, 'Starting system must have a wormhole');
const destSystemName = firstWh.data.targetSystemName;

// Move wormhole onto player, target it, and press E (Interact) to jump
firstWh.sprite.x = playerShip.sprite.x;
firstWh.sprite.y = playerShip.sprite.y;
for (const p of global.window.planets) {
  p.sprite.x = playerShip.sprite.x + 5000;
}
global.window.currentTargetId = firstWh.data.id;
pressKey('KeyE', 'e', 69);

assert.strictEqual(global.window.galacticDate, 'GD 2943-Apr-02', 'Exiting wormhole must increment date to GD 2943-Apr-02');
assert.strictEqual(dateValEl.textContent, 'GD 2943-Apr-02', 'HUD date display must update to GD 2943-Apr-02');
assert.strictEqual(
  notifEl.textContent,
  `Entering the ${destSystemName} system on GD 2943-Apr-02`,
  `Wormhole exit notification must match exact format (got "${notifEl.textContent}")`
);
console.log(`✓ Wormhole exit incremented date to GD 2943-Apr-02 and showed "${notifEl.textContent}"`);

// 8. Verify blocked wormhole attempt (0 jump fuel) does NOT increment the date
playerShip.data.jumpFuel = 0;
const returnWh = global.window.wormholes[0];
returnWh.sprite.x = playerShip.sprite.x;
returnWh.sprite.y = playerShip.sprite.y;
global.window.currentTargetId = returnWh.data.id;
pressKey('KeyE', 'e', 69);
assert.strictEqual(global.window.galacticDate, 'GD 2943-Apr-02', 'Failed wormhole jump (no fuel) must NOT increment date');
console.log('✓ Blocked wormhole entry does not advance date');

// 9. Verify year rollover and leap year handling (2943 -> 2944 leap year)
// Currently at 2943-Apr-02; advance 273 days -> 2943-Dec-31
global.window.advanceGalacticDate(273);
assert.strictEqual(global.window.galacticDate, 'GD 2943-Dec-31', 'Advancing 273 days from Apr-02 must reach GD 2943-Dec-31');
global.window.advanceGalacticDate(1);
assert.strictEqual(global.window.galacticDate, 'GD 2944-Jan-01', 'Year must roll over from 2943-Dec-31 to 2944-Jan-01');
// Advance 58 days to 2944-Feb-28, then 1 day to leap day Feb-29, then 1 day to Mar-01
global.window.advanceGalacticDate(58);
assert.strictEqual(global.window.galacticDate, 'GD 2944-Feb-28', 'Should reach GD 2944-Feb-28');
global.window.advanceGalacticDate(1);
assert.strictEqual(global.window.galacticDate, 'GD 2944-Feb-29', '2944 is a leap year: must include GD 2944-Feb-29');
global.window.advanceGalacticDate(1);
assert.strictEqual(global.window.galacticDate, 'GD 2944-Mar-01', 'After leap day must reach GD 2944-Mar-01');
console.log('✓ Year rollover and leap-year calendar math verified');

console.log('\n--- All Galactic Date tests passed! ---');
process.exit(0);
