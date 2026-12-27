'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Ship Hailing Interaction (E Interact Key & Hail Modal) ---');

// 1. Verify index.html markup & keybindings
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
const requiredIds = [
  'hail-modal',
  'hail-close-btn',
  'hail-dismiss-escort-btn',
  'hail-message',
  'hail-ship-title',
  'hail-faction-badge',
  'hail-ship-class',
  'hail-attitude-badge',
  'hail-ship-preview-canvas',
];
for (const id of requiredIds) {
  assert(html.includes(`id="${id}"`), `index.html must include #${id}`);
}
assert(html.includes('Interact (Land / Board / Hail / Enter Wormhole)'), 'Pause Controls tab must list Interact control');
assert(!html.includes('Hail Targeted Ship'), 'Redundant Hail Targeted Ship row must be removed');
console.log('✓ index.html contains Hail modal elements and E Interact keybinding entry');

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

Object.assign(
  globalThis,
  constantsMod,
  keybindingsMod,
  outfitsMod,
  hullsMod,
  enginesMod,
  weaponsMod,
  goodsMod,
  planetsMod,
  systemsMod,
  paintsMod,
  diplomacyMod,
  assetsMod
);

assert(keybindingsMod.DEFAULT_KEYBINDINGS.interact, 'DEFAULT_KEYBINDINGS must define interact');
assert(keybindingsMod.isEventMatch(keybindingsMod.DEFAULT_KEYBINDINGS.interact, { code: 'KeyE', key: 'e', keyCode: 69 }), 'interact binding must match E key');
assert.strictEqual(keybindingsMod.DEFAULT_KEYBINDINGS.hail, undefined, 'redundant hail (Y) binding must be removed');
console.log('✓ data/keybindings.js defines interact binding for E key (Y removed)');

// 2. Setup headless mock DOM & window listeners
global.setTimeout = () => 0;
global.clearTimeout = () => {};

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
    disabled: false,
    children: [],
    parentNode: null,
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
    contains(node) {
      let cur = node;
      while (cur) {
        if (cur === el) return true;
        cur = cur.parentNode;
      }
      return false;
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
    focus() { global.document.activeElement = el; },
    blur() { if (global.document.activeElement === el) global.document.activeElement = null; },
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
    width: 56,
    height: 56,
    value: '',
  };
  return el;
}

const domMap = new Map();
const hailModalEl = createMockEl('div', 'hail-modal');
hailModalEl.classList.add('hidden');
domMap.set('hail-modal', hailModalEl);

const hailCloseBtnEl = createMockEl('button', 'hail-close-btn');
hailModalEl.appendChild(hailCloseBtnEl);
domMap.set('hail-close-btn', hailCloseBtnEl);

const hailDismissEscortBtnEl = createMockEl('button', 'hail-dismiss-escort-btn');
hailDismissEscortBtnEl.classList.add('hidden');
hailModalEl.appendChild(hailDismissEscortBtnEl);
domMap.set('hail-dismiss-escort-btn', hailDismissEscortBtnEl);

const pauseModalEl = createMockEl('div', 'pause-modal');
pauseModalEl.classList.add('hidden');
domMap.set('pause-modal', pauseModalEl);

global.document = {
  activeElement: null,
  getElementById: (id) => {
    if (!domMap.has(id)) domMap.set(id, createMockEl('div', id));
    return domMap.get(id);
  },
  createElement: (tag) => createMockEl(tag),
  body: { tagName: 'BODY', appendChild() {} },
};

const windowListeners = {};
global.window = {
  innerWidth: 1000,
  innerHeight: 600,
  addEventListener(type, fn) {
    if (!windowListeners[type]) windowListeners[type] = [];
    windowListeners[type].push(fn);
  },
};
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
  return { setup };
`);
const { setup } = runCode();
setup();

function pressKey(codeVal, keyVal, keyCodeVal) {
  let prevented = false;
  const evt = {
    code: codeVal,
    key: keyVal,
    keyCode: keyCodeVal,
    target: global.document.body,
    preventDefault() { prevented = true; },
  };
  (windowListeners.keydown || []).forEach((fn) => fn(evt));
  return prevented;
}

const bluePaint = paintsMod.FACTION_PAINTS.find((p) => p.name === 'Blue');
const redPaint = paintsMod.FACTION_PAINTS.find((p) => p.name === 'Red');
const greenPaint = paintsMod.FACTION_PAINTS.find((p) => p.name === 'Green');

// 3. Hail a NEUTRAL ship with Y -> opens modal with neutral greeting, Close button closes it
global.window.ships.length = 0;
global.window.setFactionRelation('Player', 'Green', 0, 'unknown');
const neutralShip = global.window.buildShip(hullsMod.HULLS_DATA.find((h) => h.name === 'Shuttle'), null, greenPaint);
global.window.ships.push(neutralShip);
global.window.currentTargetId = neutralShip.data.id;

const ePrevented = pressKey('KeyE', 'e', 69);
assert.strictEqual(ePrevented, true, 'Pressing E in flight must call preventDefault');
assert.strictEqual(global.window.isHailing, true, 'Pressing E with targeted ship must set isHailing = true');
assert.strictEqual(global.window.currentHailedShip, neutralShip, 'currentHailedShip must be the targeted ship');
assert(!hailModalEl.classList.contains('hidden'), 'Hail modal must become visible');
assert.strictEqual(global.document.activeElement, hailCloseBtnEl, 'Close button must be focused when hail modal opens');
assert.strictEqual(document.getElementById('hail-attitude-badge').textContent, 'Neutral');
assert(hailDismissEscortBtnEl.classList.contains('hidden'), 'Dismiss Escort button must be hidden when hailing a non-escort ship');
assert.strictEqual(hailDismissEscortBtnEl.disabled, true, 'Dismiss Escort button must be disabled for non-escort ship');
assert(document.getElementById('hail-message').textContent.toLowerCase().includes('greetings'),
  `Neutral ship must show a greeting, got "${document.getElementById('hail-message').textContent}"`);
assert(typeof neutralShip.data.shipName === 'string' && neutralShip.data.shipName.length > 0, 'NPC ship must have a generated shipName');
assert.strictEqual(document.getElementById('hail-ship-title').textContent, neutralShip.data.shipName);

// Verify gameLoop pauses while hail modal is open
neutralShip.data.vx = 50;
const prevX = neutralShip.sprite.x;
global.window.gameLoop(10);
assert.strictEqual(neutralShip.sprite.x, prevX, 'gameLoop must pause simulation while hail modal is open');

// Clicking Close button dismisses modal
hailCloseBtnEl.click();
assert.strictEqual(global.window.isHailing, false, 'Clicking Close must set isHailing = false');
assert.strictEqual(global.window.currentHailedShip, null, 'Closing must clear currentHailedShip');
assert(hailModalEl.classList.contains('hidden'), 'Hail modal must hide after clicking Close');
console.log('✓ Hailing a neutral ship with Y opens comms modal with greeting, pauses game, and Close button closes it');

// 4. Hail a FRIENDLY ship -> friendly greeting, Enter closes modal
global.window.setPlayerFactionByPaint(bluePaint);
const friendlyShip = global.window.buildShip(hullsMod.HULLS_DATA.find((h) => h.name === 'Anvil'), null, bluePaint);
global.window.ships.push(friendlyShip);
global.window.currentTargetId = friendlyShip.data.id;

pressKey('KeyE', 'e', 69);
assert.strictEqual(global.window.isHailing, true, 'Pressing E hails friendly ship');
assert.strictEqual(document.getElementById('hail-attitude-badge').textContent, 'Friendly');
assert(document.getElementById('hail-message').textContent.toLowerCase().includes('greetings'),
  `Friendly ship must show a greeting, got "${document.getElementById('hail-message').textContent}"`);

pressKey('Enter', 'Enter', 13);
assert.strictEqual(global.window.isHailing, false, 'Pressing Enter must activate Close button and dismiss hail modal');
assert(hailModalEl.classList.contains('hidden'), 'Hail modal must be hidden after pressing Enter');
console.log('✓ Hailing a friendly ship displays friendly greeting and Enter closes the modal');

// 5. Hail a HOSTILE ship -> hostile statement, Escape closes hail modal without opening pause menu
const hostileShip = global.window.buildShip(hullsMod.HULLS_DATA.find((h) => h.name === 'Hammer'), null, redPaint);
hostileShip.data.hostileToPlayer = true;
global.window.ships.push(hostileShip);
global.window.currentTargetId = hostileShip.data.id;

pressKey('KeyE', 'e', 69);
assert.strictEqual(global.window.isHailing, true, 'Pressing E hails hostile ship');
assert.strictEqual(document.getElementById('hail-attitude-badge').textContent, 'Hostile');
assert(document.getElementById('hail-message').className.includes('attitude-hostile'), 'Hostile message box must apply hostile styling');
const hostileMsg = document.getElementById('hail-message').textContent;
assert(hostileMsg.length > 0 && !hostileMsg.toLowerCase().includes('greetings'),
  `Hostile ship must show a hostile statement, got "${hostileMsg}"`);

pressKey('Escape', 'Escape', 27);
assert.strictEqual(global.window.isHailing, false, 'Pressing Escape must close hail modal');
assert.strictEqual(global.window.isGamePaused, false, 'Closing hail modal with Escape must not open pause menu');
assert(hailModalEl.classList.contains('hidden'), 'Hail modal must be hidden after Escape');
console.log('✓ Hailing a hostile ship displays hostile statement and Escape cleanly closes modal');

// 5b. Hail a hired player escort -> Dismiss Escort button visible & dismisses escort from fleet
const escortShip = global.window.buildShip(hullsMod.HULLS_DATA.find((h) => h.name === 'Skate'), null, bluePaint);
escortShip.data.escortOwnerId = global.window.playerShip.data.id;
escortShip.data.escortDailyFee = 50;
global.window.ships.push(escortShip);
global.window.currentTargetId = escortShip.data.id;
assert.strictEqual(global.window.getFleetEscortsForLeader(global.window.playerShip.data.id).length, 1, 'Player must have 1 hired escort before hailing');

pressKey('KeyE', 'e', 69);
assert.strictEqual(global.window.isHailing, true, 'Pressing E hails player escort');
assert(!hailDismissEscortBtnEl.classList.contains('hidden'), 'Dismiss Escort button must be visible when hailing player escort');
assert.strictEqual(hailDismissEscortBtnEl.disabled, false, 'Dismiss Escort button must be enabled when hailing player escort');

hailDismissEscortBtnEl.click();
assert.strictEqual(escortShip.data.escortOwnerId, null, 'Clicking Dismiss Escort must clear escortOwnerId');
assert.strictEqual(global.window.getFleetEscortsForLeader(global.window.playerShip.data.id).length, 0, 'Dismissed escort must be removed from player fleet');
assert(hailDismissEscortBtnEl.classList.contains('hidden'), 'Dismiss Escort button must hide after dismissal');
assert(document.getElementById('hail-message').textContent.toLowerCase().includes('left your fleet'),
  `Hail message must confirm escort left fleet, got "${document.getElementById('hail-message').textContent}"`);
hailCloseBtnEl.click();
console.log('✓ Hailing a hired escort exposes Dismiss Escort option and cleanly dismisses them from the fleet');

// 6. Calling hailTargetShip directly on a planet or with no target notifies player gracefully
const firstPlanet = global.window.planets[0];
assert(firstPlanet, 'System must have at least one planet');
global.window.currentTargetId = firstPlanet.data.id;
global.window.hailTargetShip();
assert.strictEqual(global.window.isHailing, false, 'Cannot hail a planet');
assert(hailModalEl.classList.contains('hidden'), 'Hail modal stays hidden when targeting a planet');
assert(document.getElementById('game-notification').textContent.toLowerCase().includes('only hail ships'),
  'Must show notification when trying to hail a non-ship target');

// No target at all (pressing E with no target notifies player)
global.window.ships.length = 0;
global.window.planets.length = 0;
global.window.wormholes.length = 0;
global.window.currentTargetId = null;
pressKey('KeyE', 'e', 69);
assert.strictEqual(global.window.isHailing, false, 'Cannot hail when no target exists');
assert(document.getElementById('game-notification').textContent.toLowerCase().includes('no target'),
  'Must show notification when no target is selected');
console.log('✓ Non-ship targets and missing targets are rejected gracefully with notifications');

console.log('\nALL HAILING TESTS PASSED! 📡🚀');
