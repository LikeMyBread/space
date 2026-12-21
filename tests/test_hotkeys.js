'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Hotkeys (Pause P, Enter UI Confirm, Planet T/O/L/M/R, Stellar Number Keys) ---');

// 1. Verify index.html markup & keybindings.js definitions
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
assert(html.includes('id="planet-depart-btn"'), 'index.html must include #planet-depart-btn');
assert(html.includes('>Launch</button>'), 'Depart button must be renamed to "Launch"');
assert(!html.includes('>Depart</button>'), 'Old "Depart" button label must be replaced by "Launch"');

const keybindingsMod = require('../data/keybindings.js');
assert(keybindingsMod.isEventMatch(keybindingsMod.DEFAULT_KEYBINDINGS.pause, { code: 'KeyP', key: 'p', keyCode: 80 }), 'P must match pause keybinding');
assert(keybindingsMod.isEventMatch(keybindingsMod.DEFAULT_KEYBINDINGS.pause, { code: 'Escape', key: 'Escape', keyCode: 27 }), 'Escape must match pause keybinding');
console.log('✓ index.html Launch button label & keybindings.js pause P/Esc verified');

// 2. Load data modules into globalThis
const constantsMod = require('../data/constants.js');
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

// 3. Mock DOM & PIXI environment with activeElement and modal hierarchy tracking
const buttonIds = new Set([
  'planet-depart-btn',
  'planet-refuel-btn',
  'planet-tab-overview',
  'planet-tab-trade',
  'pause-resume-btn',
  'pause-tab-controls',
  'pause-tab-map',
]);
const planetModalChildIds = new Set([
  'planet-depart-btn',
  'planet-refuel-btn',
  'planet-tab-overview',
  'planet-tab-trade',
]);
const pauseModalChildIds = new Set([
  'pause-resume-btn',
  'pause-tab-controls',
  'pause-tab-map',
]);

const domMap = new Map();

const mockElement = (id = '') => {
  const initialClasses = [];
  if (id === 'pause-modal' || id === 'planet-modal' || id === 'pause-panel-map' || id === 'planet-panel-trade' || id === 'planet-refuel-btn') {
    initialClasses.push('hidden');
  }
  const el = {
    id,
    tagName: buttonIds.has(id) ? 'BUTTON' : 'DIV',
    style: {},
    className: '',
    textContent: '',
    innerHTML: '',
    disabled: false,
    parentNode: null,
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
          fn({ target: this, stopPropagation: () => {}, ...evt });
        }
      }
    },
    focus() {
      global.document.activeElement = this;
    },
    blur() {
      if (global.document.activeElement === this) {
        global.document.activeElement = null;
      }
    },
    contains(child) {
      if (!child) return false;
      if (this.id === 'planet-modal') return planetModalChildIds.has(child.id);
      if (this.id === 'pause-modal') return pauseModalChildIds.has(child.id);
      return false;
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

const getEl = (id) => {
  if (!domMap.has(id)) domMap.set(id, mockElement(id));
  return domMap.get(id);
};

global.document = {
  activeElement: null,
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

function pressKey(code, key, keyCode, extra = {}) {
  let prevented = false;
  const evt = {
    code,
    key,
    keyCode,
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    target: { tagName: 'BODY' },
    preventDefault: () => { prevented = true; },
    ...extra,
  };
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
    const self = this;
    this.position = {
      get x() { return self._x; },
      set x(v) { self._x = v; },
      get y() { return self._y; },
      set y(v) { self._y = v; },
      set: (x, y) => { this._x = x; this._y = y; },
    };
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
  renderer: { resize: () => {} },
  ticker: { add: () => {}, FPS: 60 },
};

const runCode = new Function(`${code}\nreturn { setup };`);
const { setup } = runCode();
setup();

const playerShip = global.window.playerShip;
const pauseModalEl = document.getElementById('pause-modal');
const planetModalEl = document.getElementById('planet-modal');
const pauseResumeBtn = document.getElementById('pause-resume-btn');
const pauseTabMapBtn = document.getElementById('pause-tab-map');
const launchBtn = document.getElementById('planet-depart-btn');
const refuelBtn = document.getElementById('planet-refuel-btn');
const notifEl = document.getElementById('game-notification');

// 4. Test "P" pauses and unpauses equivalently to Escape
console.log('1. Testing "P" key pause/unpause equivalence to Escape...');
assert.strictEqual(global.window.isGamePaused, false, 'Game starts unpaused');
const pPrevented = pressKey('KeyP', 'p', 80);
assert.strictEqual(pPrevented, true, 'KeyP should preventDefault');
assert.strictEqual(global.window.isGamePaused, true, 'Pressing P must pause the game');
assert.strictEqual(global.window.activePauseTab, 'controls', 'Pressing P opens Controls tab like Escape');
assert(!pauseModalEl.classList.contains('hidden'), 'Pause modal must be visible');
assert.strictEqual(document.activeElement, pauseResumeBtn, 'Pause modal must highlight Resume button by default');

// Unpause with Escape (proving P and Escape are interchangeable)
pressKey('Escape', 'Escape', 27);
assert.strictEqual(global.window.isGamePaused, false, 'Escape must unpause a game paused by P');

// Pause with Escape, unpause with P
pressKey('Escape', 'Escape', 27);
assert.strictEqual(global.window.isGamePaused, true, 'Escape pauses');
pressKey('KeyP', 'P', 80);
assert.strictEqual(global.window.isGamePaused, false, 'P must unpause a game paused by Escape');

// Cmd+P / Ctrl+P must NOT pause the game
pressKey('KeyP', 'p', 80, { metaKey: true });
assert.strictEqual(global.window.isGamePaused, false, 'Cmd+P must not trigger game pause');
console.log('✓ "P" pauses/unpauses equivalently to Escape');

// 5. Test Return/Enter selects highlighted button in Pause UI window
console.log('2. Testing Return/Enter in Pause modal...');
pressKey('KeyP', 'p', 80);
assert.strictEqual(global.window.isGamePaused, true);
// Highlight the Galaxy Map tab button and press Enter
pauseTabMapBtn.focus();
const enterMapPrevented = pressKey('Enter', 'Enter', 13);
assert.strictEqual(enterMapPrevented, true, 'Enter in modal must preventDefault');
assert.strictEqual(global.window.activePauseTab, 'map', 'Enter on focused Map tab button must switch to Map tab');
assert.strictEqual(global.window.isGamePaused, true, 'Game remains paused after selecting Map tab');

// Clear focus -> fallback highlighted button (#pause-resume-btn) activates on Enter
document.activeElement = null;
pressKey('Enter', 'Enter', 13);
assert.strictEqual(global.window.isGamePaused, false, 'Enter with no explicit focus must activate highlighted Resume button');
console.log('✓ Return/Enter activates focused or default highlighted button in Pause window');

// 6. Test Number keys in flight target stellar objects by index
console.log('3. Testing number keys in flight target stellar objects by index...');
const stellarObjects = global.window.getStellarObjects();
assert(stellarObjects.length >= 6, `Expected at least 6 stellar objects (planets + wormholes) in Spice, got ${stellarObjects.length}`);

// Key 1 -> index 0 (first planet)
const k1Prevented = pressKey('Digit1', '1', 49);
assert.strictEqual(k1Prevented, true, 'Digit1 should preventDefault');
assert.strictEqual(global.window.getCurrentTarget().data.id, stellarObjects[0].data.id, 'Key 1 must target stellar object 0');

// Key 2 -> index 1 (second planet)
pressKey('Digit2', '2', 50);
assert.strictEqual(global.window.getCurrentTarget().data.id, stellarObjects[1].data.id, 'Key 2 must target stellar object 1');

// Key 3 -> index 2 (third planet)
pressKey('Digit3', '3', 51);
assert.strictEqual(global.window.getCurrentTarget().data.id, stellarObjects[2].data.id, 'Key 3 must target stellar object 2');

// Key 4 -> index 3 (first wormhole)
pressKey('Digit4', '4', 52);
assert.strictEqual(global.window.getCurrentTarget().data.id, stellarObjects[3].data.id, 'Key 4 must target stellar object 3 (first wormhole)');
assert.strictEqual(global.window.getCurrentTarget().data.isWormhole, true, '4th stellar object in Spice must be a wormhole');

// Numpad5 -> index 4 (second wormhole)
pressKey('Numpad5', '5', 101);
assert.strictEqual(global.window.getCurrentTarget().data.id, stellarObjects[4].data.id, 'Numpad5 must target stellar object 4');

// Out-of-range key 9 -> keeps current target unchanged
const targetBeforeOob = global.window.getCurrentTarget().data.id;
pressKey('Digit9', '9', 57);
assert.strictEqual(global.window.getCurrentTarget().data.id, targetBeforeOob, 'Out-of-range number key must leave current target unchanged');

// Modifier combo Cmd+1 -> ignored
pressKey('Digit1', '1', 49, { metaKey: true });
assert.strictEqual(global.window.getCurrentTarget().data.id, targetBeforeOob, 'Cmd+1 must not change target');
console.log('✓ Number keys in flight target stellar objects (planets & wormholes) by index');

// 7. Test Planet hotkeys: T (Trade), O (Overview), R (Refuel on Overview), M (Map), L (Launch), Enter
console.log('4. Testing Planet modal hotkeys (T, O, R, M, L, Enter)...');
const settledPlanet = global.window.planets.find((p) => p.data && p.data.settled);
const unsettledPlanet = global.window.planets.find((p) => p.data && !p.data.settled);
assert(settledPlanet, 'Spice system must have a settled planet');
assert(unsettledPlanet, 'Spice system must have an unsettled planet');

// Reduce fuel by 2 below max so we can test R + Enter refueling up to max
const maxFuel = playerShip.data.maxJumpFuel;
const lowFuel = Math.max(0, maxFuel - 2);
playerShip.data.jumpFuel = lowFuel;
const startingCredits = playerShip.data.credits;
const fuelPrice = settledPlanet.data.fuelPrice;

global.window.landOnPlanet(settledPlanet);
assert.strictEqual(global.window.isLanded, true, 'Player landed on settled planet');
assert.strictEqual(global.window.activePlanetTab, 'overview', 'Planet opens to overview tab');
assert.strictEqual(document.activeElement, launchBtn, 'Planet modal highlights Launch button by default');

// "T" switches to Trade tab
const tPrevented = pressKey('KeyT', 't', 84);
assert.strictEqual(tPrevented, true, 'KeyT should preventDefault when landed');
assert.strictEqual(global.window.activePlanetTab, 'trade', 'T must switch to Trade tab on planet');

// "R" on Trade tab must NOT buy fuel
pressKey('KeyR', 'r', 82);
assert.strictEqual(playerShip.data.jumpFuel, lowFuel, 'R must NOT buy fuel while on Trade tab');
assert.strictEqual(playerShip.data.credits, startingCredits, 'Credits must not change when pressing R on Trade tab');

// "O" returns to Overview tab
const oPrevented = pressKey('KeyO', 'o', 79);
assert.strictEqual(oPrevented, true, 'KeyO should preventDefault when landed');
assert.strictEqual(global.window.activePlanetTab, 'overview', 'O must return to Overview tab on planet');

// "R" on Overview tab buys 1 unit of fuel
const rPrevented = pressKey('KeyR', 'r', 82);
assert.strictEqual(rPrevented, true, 'KeyR should preventDefault on planet');
assert.strictEqual(playerShip.data.jumpFuel, lowFuel + 1, 'R on Overview tab must buy 1 unit of fuel');
assert.strictEqual(playerShip.data.credits, startingCredits - fuelPrice, 'R must deduct fuelPrice from credits');

// Enter when Refuel button is focused buys another unit of fuel to reach maxFuel
refuelBtn.focus();
pressKey('Enter', 'Enter', 13);
assert.strictEqual(playerShip.data.jumpFuel, maxFuel, 'Enter on focused Refuel button must buy 1 unit of fuel to max');

// "R" when fuel is already full does nothing
const creditsAtFull = playerShip.data.credits;
pressKey('KeyR', 'r', 82);
assert.strictEqual(playerShip.data.jumpFuel, maxFuel, 'R when fuel is full keeps fuel at max');
assert.strictEqual(playerShip.data.credits, creditsAtFull, 'R when fuel is full does not deduct credits');

// "M" on a planet opens pause menu to Galaxy Map tab
const mPlanetPrevented = pressKey('KeyM', 'm', 77);
assert.strictEqual(mPlanetPrevented, true, 'KeyM on planet should preventDefault');
assert.strictEqual(global.window.isGamePaused, true, 'M on planet must open pause menu');
assert.strictEqual(global.window.activePauseTab, 'map', 'M on planet must open directly to Galaxy Map tab');
assert.strictEqual(global.window.isLanded, true, 'Opening map from planet keeps player landed');

// While paused over planet, planet keys (T, L) must NOT fire
pressKey('KeyT', 't', 84);
assert.strictEqual(global.window.activePlanetTab, 'overview', 'T must not fire while pause menu is open over planet');
pressKey('KeyL', 'l', 76);
assert.strictEqual(global.window.isLanded, true, 'L must not launch while pause menu is open over planet');

// Press M again -> closes pause menu and returns to planet modal
pressKey('KeyM', 'm', 77);
assert.strictEqual(global.window.isGamePaused, false, 'Pressing M again closes pause map modal');
assert.strictEqual(global.window.isLanded, true, 'Closing map returns player cleanly to landed planet');
assert.strictEqual(document.activeElement, launchBtn, 'Returning from pause modal re-highlights Launch button');

// "L" on planet launches the ship and increments Galactic Date
const dateBeforeLaunch = global.window.galacticDate;
const lLaunchPrevented = pressKey('KeyL', 'l', 76);
assert.strictEqual(lLaunchPrevented, true, 'KeyL on planet should preventDefault');
assert.strictEqual(global.window.isLanded, false, 'Pressing L on planet must launch ship');
assert(planetModalEl.classList.contains('hidden'), 'Planet modal must close on L launch');
assert.notStrictEqual(global.window.galacticDate, dateBeforeLaunch, 'Launching with L must increment Galactic Date');
assert(notifEl.textContent.includes(`Taking off from ${settledPlanet.data.name}`), 'Launching with L must trigger takeoff notification');

// Test "R" on an unsettled planet does nothing, and Enter launches via default highlighted Launch button
playerShip.data.jumpFuel = 1;
const creditsBeforeUnsettled = playerShip.data.credits;
global.window.landOnPlanet(unsettledPlanet);
pressKey('KeyR', 'r', 82);
assert.strictEqual(playerShip.data.jumpFuel, 1, 'R on unsettled planet must not buy fuel');
assert.strictEqual(playerShip.data.credits, creditsBeforeUnsettled, 'Credits unchanged on unsettled planet');

// Enter activates highlighted Launch button
pressKey('Enter', 'Enter', 13);
assert.strictEqual(global.window.isLanded, false, 'Pressing Enter on planet modal activates highlighted Launch button');
console.log('✓ Planet hotkeys (T, O, R, M, L, Enter) all verified');

// Backtick (`) toggles the developer controls panel visibility
const controlsPanelEl = document.getElementById('controls-panel');
controlsPanelEl.classList.add('hidden');
const backtickShowPrevented = pressKey('Backquote', '`', 192);
assert.strictEqual(backtickShowPrevented, true, 'Backquote (`) must call preventDefault');
assert.strictEqual(controlsPanelEl.classList.contains('hidden'), false, 'Pressing ` must show hidden controls panel');
pressKey('Backquote', '`', 192);
assert.strictEqual(controlsPanelEl.classList.contains('hidden'), true, 'Pressing ` again must hide controls panel');
console.log('✓ Backtick (`) developer debug toggle verified for #controls-panel');

console.log('\n--- All Hotkey tests passed! ---');
process.exit(0);
