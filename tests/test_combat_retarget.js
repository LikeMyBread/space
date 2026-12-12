'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Probabilistic Combat Retargeting ---');

// 1. Load data modules into globalThis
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

assert.strictEqual(constantsMod.COMBAT_RETARGET_AVG_INTERVAL_SEC, 60, 'COMBAT_RETARGET_AVG_INTERVAL_SEC must default to 60s (1/minute)');

// 2. Setup headless mock DOM & PIXI for main.js
const mockElement = (id = '') => ({
  id,
  style: {},
  className: '',
  textContent: '',
  innerHTML: '',
  classList: { add() {}, remove() {}, contains: () => false, toggle() {} },
  addEventListener() {},
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 220, height: 200 }),
  appendChild() {},
  getContext: () => ({
    clearRect() {}, fillRect() {}, beginPath() {}, arc() {}, stroke() {}, fill() {},
    clip() {}, rect() {}, strokeRect() {},
    moveTo() {}, lineTo() {}, closePath() {}, fillText() {}, save() {}, restore() {},
    translate() {}, rotate() {}, scale() {}, drawImage() {}, setLineDash() {},
    measureText: () => ({ width: 10 }),
    createRadialGradient: () => ({ addColorStop() {} }),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray((w || 1) * (h || 1) * 4) }),
    putImageData() {},
  }),
  width: 220,
  height: 200,
  value: 'Anvil',
});

global.document = {
  getElementById: (id) => mockElement(id),
  createElement: (tag) => mockElement(tag),
  body: { appendChild() {} },
};
global.window = { addEventListener() {}, innerWidth: 1000, innerHeight: 600 };
global.performance = { now: () => 1000 };
global.Image = class { constructor() { this.width = 30; this.height = 30; } };

class MockContainer {
  constructor(opts = {}) {
    this.opts = opts;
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
    this.scale = { set() {} };
    this.pivot = { set: (x, y) => { this.pivot.x = x; this.pivot.y = y; }, x: 0, y: 0 };
    this.rotation = 0;
    this.visible = true;
  }
  get x() { return this._x; }
  set x(v) { this._x = v; }
  get y() { return this._y; }
  set y(v) { this._y = v; }
  addChild(c) { this.children.push(c); return c; }
  addChildAt(c, idx) { this.children.splice(idx, 0, c); return c; }
  getChildIndex(c) { return this.children.indexOf(c); }
  removeChild(c) { const i = this.children.indexOf(c); if (i !== -1) this.children.splice(i, 1); }
  addParticle(p) { this.particleChildren.push(p); }
  removeParticle(p) { const i = this.particleChildren.indexOf(p); if (i !== -1) this.particleChildren.splice(i, 1); }
}

class MockSprite extends MockContainer {
  constructor(tex) { super(); this.texture = tex || {}; }
}

class MockGraphics extends MockContainer {
  clear() {} circle() { return this; } rect() { return this; }
  moveTo() { return this; } lineTo() { return this; } stroke() { return this; } fill() { return this; }
}

global.PIXI = {
  Assets: { get: () => ({ width: 30, height: 30 }), load: async () => ({}) },
  Container: MockContainer,
  ParticleContainer: MockContainer,
  Particle: class { constructor(opts = {}) { Object.assign(this, opts); } },
  Sprite: MockSprite,
  Graphics: MockGraphics,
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
  return { setup, buildShip, FACTION_PAINTS };
`);
const { setup, buildShip, FACTION_PAINTS } = runCode();
setup();

const updateNpcCombat = global.window.updateNpcCombat;
const getCombatRetargetProbability = global.window.getCombatRetargetProbability;
const playerShip = global.window.playerShip;

assert.strictEqual(global.window.COMBAT_RETARGET_AVG_INTERVAL_SEC, 60, 'window.COMBAT_RETARGET_AVG_INTERVAL_SEC must be 60');
assert.strictEqual(typeof getCombatRetargetProbability, 'function', 'getCombatRetargetProbability must be exposed');

// --- 1. Poisson Probability Formula & Frame-Rate Independence ---
console.log('1. Testing Poisson retarget probability & frame-rate independence...');
assert.strictEqual(getCombatRetargetProbability(0), 0, 'delta = 0 must have 0 retarget probability');
assert.strictEqual(getCombatRetargetProbability(-1), 0, 'negative delta must have 0 retarget probability');

const p60 = getCombatRetargetProbability(1); // 60 FPS (1/60 s)
const p30 = getCombatRetargetProbability(2); // 30 FPS (1/30 s)
const p120 = getCombatRetargetProbability(0.5); // 120 FPS (1/120 s)

assert(Math.abs(p60 - (1 - Math.exp(-1 / 3600))) < 1e-12, `p(delta=1) must match 1 - exp(-1/3600), got ${p60}`);

// Survival probability across 1 full minute (60s) must equal exp(-1) regardless of FPS
const surv60 = Math.pow(1 - p60, 3600);
const surv30 = Math.pow(1 - p30, 1800);
const surv120 = Math.pow(1 - p120, 7200);
const expectedSurv = Math.exp(-1);
assert(Math.abs(surv60 - expectedSurv) < 1e-10, `60 FPS 1-min survival must equal e^-1 (got ${surv60})`);
assert(Math.abs(surv30 - expectedSurv) < 1e-10, `30 FPS 1-min survival must equal e^-1 (got ${surv30})`);
assert(Math.abs(surv120 - expectedSurv) < 1e-10, `120 FPS 1-min survival must equal e^-1 (got ${surv120})`);
console.log('✓ Frame-rate independent Poisson probability verified (60/30/120 FPS all match expected 1/minute rate)');

// --- 2. Deterministic Combat Retargeting Behavior ---
console.log('2. Testing deterministic combat retargeting behavior...');
const redPaint = FACTION_PAINTS.find(p => p.name === 'Red') || FACTION_PAINTS[0];
const bluePaint = FACTION_PAINTS.find(p => p.name === 'Blue') || FACTION_PAINTS[1];

playerShip.sprite.position.set(500, 500);
playerShip.data.vx = 0;
playerShip.data.vy = 0;

const fighter = buildShip(null, null, redPaint);
fighter.sprite.position.set(500, 500);
fighter.data.combatStrategy = 'turn_fight';

const farEnemy = buildShip(null, null, bluePaint);
farEnemy.sprite.position.set(1200, 500); // 700px away

const nearEnemy = buildShip(null, null, bluePaint);
nearEnemy.sprite.position.set(650, 500); // 150px away

const veryNearDisabledEnemy = buildShip(null, null, bluePaint);
veryNearDisabledEnemy.sprite.position.set(550, 500); // 50px away (closer, but disabled!)
veryNearDisabledEnemy.data.isDisabled = true;

const veryNearAlly = buildShip(null, null, redPaint);
veryNearAlly.sprite.position.set(530, 500); // 30px away (same faction!)

const origRandom = Math.random;
try {
  // 2a. When roll does NOT trigger (Math.random() = 0.5 >= p60), ship retains farEnemy
  Math.random = () => 0.5;
  fighter.data.combatTarget = farEnemy;
  updateNpcCombat(fighter, 1, 0.06, [fighter, farEnemy, nearEnemy, veryNearDisabledEnemy, veryNearAlly]);
  assert.strictEqual(fighter.data.combatTarget, farEnemy, 'Ship must keep current target when retarget probability roll does not trigger');

  // 2b. When roll triggers (Math.random() = 0 < p60), ship switches to nearest NON-DISABLED enemy (nearEnemy), ignoring closer disabled enemy and ally
  Math.random = () => 0;
  fighter.data.combatTarget = farEnemy;
  updateNpcCombat(fighter, 1, 0.06, [fighter, farEnemy, nearEnemy, veryNearDisabledEnemy, veryNearAlly]);
  assert.strictEqual(fighter.data.combatTarget, nearEnemy, 'Retarget check must switch to nearest non-disabled hostile (ignoring closer disabled enemy and ally)');

  // 2c. If currently targeting a disabled enemy and an active enemy exists, retarget switches to the active enemy
  fighter.data.combatTarget = veryNearDisabledEnemy;
  updateNpcCombat(fighter, 1, 0.06, [fighter, farEnemy, veryNearDisabledEnemy]);
  assert.strictEqual(fighter.data.combatTarget, farEnemy, 'Retarget check must switch off a disabled target onto an active (non-disabled) enemy');

  // 2d. If ONLY disabled enemies exist, retarget must NOT drop target or switch to another disabled enemy
  const otherDisabledEnemy = buildShip(null, null, bluePaint);
  otherDisabledEnemy.sprite.position.set(510, 500); // 10px away, disabled
  otherDisabledEnemy.data.isDisabled = true;
  fighter.data.combatTarget = veryNearDisabledEnemy;
  updateNpcCombat(fighter, 1, 0.06, [fighter, veryNearDisabledEnemy, otherDisabledEnemy]);
  assert.strictEqual(fighter.data.combatTarget, veryNearDisabledEnemy, 'Retarget check must not switch to a disabled enemy or clear target when no non-disabled enemies exist');

  // 2e. Retargeting respects system wraparound shortest distance
  const R = constantsMod.WRAPAROUND_RADIUS;
  fighter.sprite.position.set(500 + R - 100, 500); // 100m inside East edge
  farEnemy.sprite.position.set(500 + R - 600, 500); // 500m West directly
  nearEnemy.sprite.position.set(500 - R + 100, 500); // 200m East across wraparound seam!
  fighter.data.combatTarget = farEnemy;
  updateNpcCombat(fighter, 1, 0.06, [fighter, farEnemy, nearEnemy]);
  assert.strictEqual(fighter.data.combatTarget, nearEnemy, 'Retarget check must choose nearer non-disabled enemy across wraparound seam');

  // 2f. Retreating ship does not run combat retarget check
  fighter.sprite.position.set(500, 500);
  farEnemy.sprite.position.set(1200, 500);
  nearEnemy.sprite.position.set(650, 500);
  fighter.data.combatTarget = farEnemy;
  fighter.data.shield = 1; // < 25% -> triggers retreat
  fighter.data.isRetreating = true;
  updateNpcCombat(fighter, 1, 0.06, [fighter, farEnemy, nearEnemy]);
  assert.strictEqual(fighter.data.combatTarget, farEnemy, 'Retreating ship must not run combat retarget check');
  fighter.data.shield = fighter.data.maxShield;
  fighter.data.isRetreating = false;

  console.log('✓ Deterministic retargeting switches to nearest non-disabled hostile, respects wraparound, and skips retreating ships');

  // --- 3. Statistical Verification (Memoryless ~1/minute rate, unsynchronized across time) ---
  console.log('3. Testing statistical average rate (~1/minute) and memoryless time distribution...');
  Math.random = origRandom;

  const SHIP_MINUTES = 600; // 600 independent 1-minute ship runs -> expected ~600 triggers
  const FRAMES_PER_MINUTE = 3600;
  let totalTriggers = 0;
  const thirdBuckets = [0, 0, 0]; // 0-20s, 20-40s, 40-60s

  for (let m = 0; m < SHIP_MINUTES; m++) {
    for (let f = 0; f < FRAMES_PER_MINUTE; f++) {
      if (Math.random() < p60) {
        totalTriggers++;
        const bucket = Math.min(2, Math.floor((f / FRAMES_PER_MINUTE) * 3));
        thirdBuckets[bucket]++;
      }
    }
  }

  const avgPerMinute = totalTriggers / SHIP_MINUTES;
  assert(avgPerMinute > 0.80 && avgPerMinute < 1.20,
    `Expected average rate ~1.0/min across ${SHIP_MINUTES} ship-minutes, got ${avgPerMinute.toFixed(3)}/min`);
  // Verify triggers happen evenly across early/mid/late portions of the minute (not synchronized)
  for (let b = 0; b < 3; b++) {
    assert(thirdBuckets[b] > SHIP_MINUTES * 0.20,
      `Expected triggers spread across bucket ${b}, got ${thirdBuckets[b]} / ${totalTriggers}`);
  }
  console.log(`✓ Statistical rate verified: ${avgPerMinute.toFixed(3)} triggers/min across ${SHIP_MINUTES} ship-minutes (buckets: ${thirdBuckets.join(', ')})`);
} finally {
  Math.random = origRandom;
}

console.log('\nALL COMBAT RETARGETING TESTS PASSED! 🎯');
