'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing E Interact Key (Planets, Disabled Ships, Active Ships, and Wormholes) ---');

// 1. Verify index.html and data/keybindings.js expose the E Interact control
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
assert(html.includes('Interact (Land / Board / Hail / Enter Wormhole)'), 'index.html Controls tab must list E Interact');
assert(html.includes('<kbd class="key-badge">E</kbd>'), 'index.html Controls tab must show E key badge');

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

assert(keybindingsMod.DEFAULT_KEYBINDINGS.interact, 'DEFAULT_KEYBINDINGS must define interact');
assert.strictEqual(
  keybindingsMod.isEventMatch(keybindingsMod.DEFAULT_KEYBINDINGS.interact, { code: 'KeyE', key: 'e', keyCode: 69 }),
  true,
  'interact binding must match E key'
);
console.log('✓ 1. keybindings.js and index.html define the E Interact binding');

// === Headless DOM & PIXI Environment ===
const mockElement = (tagOrId = '') => {
  const initialClasses = [];
  if (tagOrId.includes('modal') || tagOrId === 'boarding-panel-plunder') {
    initialClasses.push('hidden');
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
      this.canvas = mockElement('canvas');
      this.renderer = { resize: () => {}, width: 1200, height: 800 };
      this.stage = {
        children: [],
        addChild(c) { c.parent = this; this.children.push(c); return c; },
        addChildAt(c, idx) { c.parent = this; this.children.splice(idx, 0, c); return c; },
        removeChild(c) {
          const i = this.children.indexOf(c);
          if (i !== -1) this.children.splice(i, 1);
          c.parent = null;
          return c;
        },
        getChildIndex(c) { return this.children.indexOf(c); },
      };
      this.ticker = { FPS: 60, add() {} };
    }
    async init() {}
  },
  Assets: {
    _cache: new Map(),
    async load(paths) {
      for (const p of paths) this._cache.set(p, { width: 32, height: 32, source: {} });
    },
    get(p) { return this._cache.get(p) || { width: 32, height: 32, source: {} }; },
  },
  Container: class {
    constructor() {
      this.children = [];
      this.x = 0; this.y = 0; this.rotation = 0; this.visible = true; this.alpha = 1;
      this.destroyed = false;
      this.pivot = { x: 0, y: 0, set(px, py) { this.x = px; this.y = py; } };
      this.scale = { x: 1, y: 1, set(sx, sy) { this.x = sx; this.y = sy != null ? sy : sx; } };
      this.position = { set: (nx, ny) => { this.x = nx; this.y = ny; } };
    }
    addChild(c) { c.parent = this; this.children.push(c); return c; }
    addChildAt(c, i) { c.parent = this; this.children.splice(i, 0, c); return c; }
    removeChild(c) { const idx = this.children.indexOf(c); if (idx !== -1) this.children.splice(idx, 1); return c; }
    destroy() { this.destroyed = true; }
  },
  Sprite: class {
    constructor(tex) {
      this.texture = tex || { width: 32, height: 32 };
      this.x = 0; this.y = 0; this.rotation = 0; this.visible = true; this.alpha = 1;
      this.destroyed = false;
      this.pivot = { x: 0, y: 0, set(px, py) { this.x = px; this.y = py; } };
      this.anchor = { x: 0, y: 0, set(ax, ay) { this.x = ax; this.y = ay != null ? ay : ax; } };
      this.scale = { x: 1, y: 1, set(sx, sy) { this.x = sx; this.y = sy != null ? sy : sx; } };
      this.position = { set: (nx, ny) => { this.x = nx; this.y = ny; } };
    }
    destroy() { this.destroyed = true; }
  },
  Graphics: class {
    constructor() { this.visible = true; this.x = 0; this.y = 0; }
    clear() { return this; }
    circle() { return this; }
    rect() { return this; }
    moveTo() { return this; }
    lineTo() { return this; }
    stroke() { return this; }
    fill() { return this; }
  },
  ParticleContainer: class {
    constructor() { this.particleChildren = []; }
    addParticle(p) { this.particleChildren.push(p); }
    removeParticle(p) {
      const idx = this.particleChildren.indexOf(p);
      if (idx !== -1) this.particleChildren.splice(idx, 1);
    }
  },
  Particle: class {
    constructor(opts = {}) {
      this.x = opts.x || 0;
      this.y = opts.y || 0;
      this.rotation = opts.rotation || 0;
      this.alpha = 1;
    }
  },
  Texture: { from: () => ({ width: 32, height: 32 }) },
  DisplacementFilter: class { constructor() {} },
};

global.performance = { now: () => 10000 };

require(path.resolve(__dirname, '../main.js'));

function pressKeyE() {
  let prevented = false;
  const evt = {
    code: 'KeyE',
    key: 'e',
    keyCode: 69,
    target: { tagName: 'BODY' },
    preventDefault: () => { prevented = true; },
  };
  for (const fn of (windowListeners['keydown'] || [])) {
    fn(evt);
  }
  return prevented;
}

function getNotif() {
  return global.document.getElementById('game-notification').textContent || '';
}

async function runTests() {
  await new Promise((r) => setTimeout(r, 120));
  const W = global.window;
  W.galaxyNpcRegistry.clear();
  W.ships.length = 0;

  const planetModal = global.document.getElementById('planet-modal');
  const boardingModal = global.document.getElementById('boarding-modal');
  const hailModal = global.document.getElementById('hail-modal');

  // =========================================================================
  // 2. INTERACTING WITH A TARGETED PLANET (E)
  // =========================================================================
  {
    const sugar = W.planets[0];
    const pName = sugar.data.name;
    W.currentTargetId = sugar.data.id;

    // 2A. Denied (governing faction Gold has negative opinion of player), even from far away
    W.setFactionRelation('Player', 'Gold', -5);
    W.playerShip.sprite.position.set(sugar.sprite.x + 1000, sugar.sprite.y);
    W.playerShip.data.vx = 0;
    W.playerShip.data.vy = 0;
    const prevented = pressKeyE();
    assert.strictEqual(prevented, true, 'Pressing E in flight must call preventDefault');
    assert.strictEqual(getNotif(), `${pName}: Landing request denied.`);
    assert.strictEqual(planetModal.classList.contains('hidden'), true, 'Denied planet must not open modal');

    // 2B. Allowed, but too far away
    W.setFactionRelation('Player', 'Gold', 0, 'unknown');
    pressKeyE();
    assert.strictEqual(getNotif(), `${pName}: Landing request received. Approach the planet and slow to land.`);
    assert.strictEqual(planetModal.classList.contains('hidden'), true, 'Far planet must not open modal');

    // 2C. Over planet, but moving too quickly (>= 10 px/s)
    W.playerShip.sprite.position.set(sugar.sprite.x, sugar.sprite.y);
    W.playerShip.data.vx = 25;
    W.playerShip.data.vy = 0;
    pressKeyE();
    assert.strictEqual(getNotif(), "You're moving too quickly to land.");
    assert.strictEqual(planetModal.classList.contains('hidden'), true, 'Too-fast ship must not land');

    // 2D. Over planet and slow -> lands cleanly!
    W.playerShip.data.vx = 2;
    W.playerShip.data.vy = 0;
    pressKeyE();
    assert.strictEqual(planetModal.classList.contains('hidden'), false, 'Pressing E over allowed planet at low speed must land');
    W.departPlanet();

    console.log('✓ 2. E on targeted planet handles denied, approach-to-land, too-fast, and landing cleanly');
  }

  // =========================================================================
  // 3. INTERACTING WITH A TARGETED DISABLED SHIP (E)
  // =========================================================================
  {
    const bluePaint = FACTION_PAINTS.find((p) => p.name === 'Blue');
    const disabledShip = W.buildShip(HULLS_DATA.find((h) => h.name === 'Shuttle'), ENGINES_DATA[0], bluePaint);
    disabledShip.data.shipName = 'SS Broken Wing';
    disabledShip.data.isDisabled = true;
    disabledShip.data.hullHealth = 1;
    disabledShip.data.vx = 0;
    disabledShip.data.vy = 0;
    disabledShip.sprite.position.set(400, 400);
    W.ships.push(disabledShip);
    W.currentTargetId = disabledShip.data.id;

    // 3A. Too far away
    W.playerShip.sprite.position.set(700, 400);
    W.playerShip.data.vx = 0;
    W.playerShip.data.vy = 0;
    pressKeyE();
    assert.strictEqual(getNotif(), "You're not close enough to board SS Broken Wing.");
    assert.strictEqual(boardingModal.classList.contains('hidden'), true, 'Too-far disabled ship must not open boarding modal');

    // 3B. Overlapping hitboxes, but moving too quickly
    W.playerShip.sprite.position.set(400, 400);
    W.playerShip.data.vx = 20;
    W.playerShip.data.vy = 0;
    pressKeyE();
    assert.strictEqual(getNotif(), "You're moving too quickly to board SS Broken Wing.");
    assert.strictEqual(boardingModal.classList.contains('hidden'), true, 'Too-fast ship must not board');

    // 3C. Overlapping hitboxes & matched speed -> opens boarding modal!
    W.playerShip.data.vx = 3;
    W.playerShip.data.vy = 0;
    pressKeyE();
    assert.strictEqual(boardingModal.classList.contains('hidden'), false, 'Pressing E on disabled ship when close & matched speed must open boarding modal');
    W.closeBoardingModal();

    console.log('✓ 3. E on targeted disabled ship handles too-far, too-fast, and boarding cleanly');
  }

  // =========================================================================
  // 4. INTERACTING WITH A TARGETED NON-DISABLED SHIP (E -> HAIL)
  // =========================================================================
  {
    const greenPaint = FACTION_PAINTS.find((p) => p.name === 'Green');
    const activeShip = W.buildShip(HULLS_DATA.find((h) => h.name === 'Anvil'), ENGINES_DATA[0], greenPaint);
    activeShip.data.shipName = 'CSV Friendly Hail';
    activeShip.data.isDisabled = false;
    activeShip.sprite.position.set(900, 900); // works at any distance
    W.ships.push(activeShip);
    W.currentTargetId = activeShip.data.id;

    pressKeyE();
    assert.strictEqual(W.isHailing, true, 'Pressing E on non-disabled ship must hail it');
    assert.strictEqual(W.currentHailedShip, activeShip);
    assert.strictEqual(hailModal.classList.contains('hidden'), false, 'Hail modal must open');
    W.closeHailModal();

    // Also works when player's ship is disabled (for requesting emergency repairs!)
    W.playerShip.data.isDisabled = true;
    pressKeyE();
    assert.strictEqual(W.isHailing, true, 'Disabled player must still be able to press E to hail non-disabled ship');
    W.closeHailModal();
    W.playerShip.data.isDisabled = false;

    console.log('✓ 4. E on targeted non-disabled ship opens hail comms modal (including when player is disabled)');
  }

  // =========================================================================
  // 5. INTERACTING WITH A TARGETED WORMHOLE (E)
  // =========================================================================
  {
    const wh = W.wormholes[0];
    assert(wh, 'Current system must have at least one wormhole');
    const destSystemId = wh.data.targetSystemId;
    W.currentTargetId = wh.data.id;
    W.playerShip.data.hasJumpDrive = true;
    W.playerShip.data.jumpFuel = 4;

    // 5A. Too far away
    W.playerShip.sprite.position.set(wh.sprite.x + 600, wh.sprite.y);
    pressKeyE();
    assert.strictEqual(getNotif(), "You're not close enough to enter this wormhole.");
    assert.notStrictEqual(W.currentSystemId, destSystemId, 'Too-far ship must not enter wormhole');

    // 5B. Inside wormhole radius -> enters wormhole!
    W.playerShip.sprite.position.set(wh.sprite.x, wh.sprite.y);
    pressKeyE();
    assert.strictEqual(W.currentSystemId, destSystemId, 'Pressing E inside targeted wormhole must enter it');

    console.log('✓ 5. E on targeted wormhole handles too-far notification and wormhole transit');
  }

  // =========================================================================
  // 6. REDUNDANT Y AND IN-FLIGHT L KEYS ARE REMOVED
  // =========================================================================
  {
    const dispatchRawKey = (code, key, keyCode) => {
      let prevented = false;
      const evt = { code, key, keyCode, target: { tagName: 'BODY' }, preventDefault: () => { prevented = true; } };
      for (const fn of (windowListeners['keydown'] || [])) fn(evt);
      return prevented;
    };

    assert.strictEqual(keybindingsMod.DEFAULT_KEYBINDINGS.hail, undefined, 'Y hail binding must be removed');
    assert.strictEqual(keybindingsMod.DEFAULT_KEYBINDINGS.land, undefined, 'Redundant L land binding must be removed');
    assert.strictEqual(W.onHailPressed, undefined, 'onHailPressed must be removed');
    assert.strictEqual(W.onLandPressed, undefined, 'onLandPressed must be removed');

    const greenPaint = FACTION_PAINTS.find((p) => p.name === 'Green');
    const ship = W.buildShip(HULLS_DATA.find((h) => h.name === 'Anvil'), ENGINES_DATA[0], greenPaint);
    W.ships.push(ship);
    W.currentTargetId = ship.data.id;
    assert.strictEqual(dispatchRawKey('KeyY', 'y', 89), false, 'Pressing Y in flight must no longer trigger hailing');
    assert.strictEqual(W.isHailing, false, 'Y must not open hail modal');

    const pl = W.planets[0];
    W.playerShip.sprite.position.set(pl.sprite.x, pl.sprite.y);
    W.playerShip.data.vx = 0;
    W.playerShip.data.vy = 0;
    W.currentTargetId = pl.data.id;
    assert.strictEqual(dispatchRawKey('KeyL', 'l', 76), false, 'Pressing L in flight must no longer trigger landing');
    assert.strictEqual(planetModal.classList.contains('hidden'), true, 'L in flight must not open planet modal');

    console.log('✓ 6. Redundant Y and in-flight L key bindings and handlers are cleanly removed');
  }

  console.log('\nALL E INTERACT KEY TESTS PASSED!');
  process.exit(0);
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
