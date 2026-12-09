'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Weapon Inaccuracy & Duration Variability ---');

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

// Verify Light Blaster defaults
const lightBlaster = weaponsMod.WEAPONS_DATA.light_blaster;
assert.strictEqual(lightBlaster.inaccuracy, 2, 'light_blaster must have inaccuracy of 2 degrees');
assert.strictEqual(lightBlaster.durationVariability, 5, 'light_blaster must have durationVariability of 5 percent');
console.log('✓ light_blaster defines inaccuracy: 2° and durationVariability: 5%');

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
  renderer: { resize() {} },
  ticker: { add() {}, FPS: 60 },
};

const runCode = new Function(`${code}\nreturn { setup, buildShip, spawnProjectile, projectiles, WEAPONS_DATA };`);
const { setup, buildShip, spawnProjectile, projectiles, WEAPONS_DATA } = runCode();
setup();

const shooter = buildShip();
shooter.sprite.position.set(500, 300);
shooter.sprite.rotation = 0; // Aiming straight North (0 deg)
shooter.data.vx = 0;
shooter.data.vy = 0;

const hardpoint = shooter.data.weapons[0].hardpoint;
const origRandom = Math.random;

try {
  // 3. Deterministic extreme boundary tests for Light Blaster (2 deg inaccuracy, 5% duration variability)
  console.log('1. Testing deterministic extreme bounds for Light Blaster (2°, 5%)...');
  const lbSlot = { weapon: WEAPONS_DATA.light_blaster, hardpoint };
  const baseLifetime = WEAPONS_DATA.light_blaster.projectile.lifetime; // 0.875
  const speed = WEAPONS_DATA.light_blaster.projectile.speed; // 100

  // Min extreme (Math.random() === 0 -> -2 deg, -5% lifetime)
  Math.random = () => 0;
  projectiles.length = 0;
  spawnProjectile(shooter, lbSlot);
  const pMin = projectiles[0];
  const minAngleDeg = (Math.atan2(pMin.vx, -pMin.vy) * 180) / Math.PI;
  assert(Math.abs(minAngleDeg - (-2)) < 1e-6, `Expected -2° at random=0, got ${minAngleDeg}°`);
  assert(Math.abs(pMin.lifetime - baseLifetime * 0.95) < 1e-9, `Expected ${baseLifetime * 0.95}s at random=0, got ${pMin.lifetime}s`);
  assert(Math.abs(Math.hypot(pMin.vx, pMin.vy) - speed) < 1e-6, 'Muzzle speed must remain conserved');

  // Center (Math.random() === 0.5 -> 0 deg, 0% lifetime change)
  Math.random = () => 0.5;
  projectiles.length = 0;
  spawnProjectile(shooter, lbSlot);
  const pMid = projectiles[0];
  const midAngleDeg = (Math.atan2(pMid.vx, -pMid.vy) * 180) / Math.PI;
  assert(Math.abs(midAngleDeg) < 1e-6, `Expected 0° at random=0.5, got ${midAngleDeg}°`);
  assert(Math.abs(pMid.lifetime - baseLifetime) < 1e-9, `Expected ${baseLifetime}s at random=0.5, got ${pMid.lifetime}s`);

  // Max extreme (Math.random() === 1 -> +2 deg, +5% lifetime)
  Math.random = () => 1;
  projectiles.length = 0;
  spawnProjectile(shooter, lbSlot);
  const pMax = projectiles[0];
  const maxAngleDeg = (Math.atan2(pMax.vx, -pMax.vy) * 180) / Math.PI;
  assert(Math.abs(maxAngleDeg - 2) < 1e-6, `Expected +2° at random=1, got ${maxAngleDeg}°`);
  assert(Math.abs(pMax.lifetime - baseLifetime * 1.05) < 1e-9, `Expected ${baseLifetime * 1.05}s at random=1, got ${pMax.lifetime}s`);
  console.log('✓ Light Blaster min (-2°, -5%), mid (0°, 0%), and max (+2°, +5%) bounds exact');

  // 4. Custom weapon with 5° inaccuracy and 20% duration variability (verifies prompt example)
  console.log('2. Testing custom weapon with 5° inaccuracy and 20% duration variability...');
  const customWeapon = {
    ...WEAPONS_DATA.light_blaster,
    name: 'Test Scatter Cannon',
    inaccuracy: 5,
    durationVariability: 20,
    projectile: { ...WEAPONS_DATA.light_blaster.projectile, lifetime: 1.0 },
  };
  const customSlot = { weapon: customWeapon, hardpoint };

  Math.random = () => 0;
  projectiles.length = 0;
  spawnProjectile(shooter, customSlot);
  assert(Math.abs((Math.atan2(projectiles[0].vx, -projectiles[0].vy) * 180) / Math.PI - (-5)) < 1e-6, '5° weapon must fire 5° left at min');
  assert(Math.abs(projectiles[0].lifetime - 0.8) < 1e-9, '20% duration variability must yield 0.8s at min');

  Math.random = () => 1;
  projectiles.length = 0;
  spawnProjectile(shooter, customSlot);
  assert(Math.abs((Math.atan2(projectiles[0].vx, -projectiles[0].vy) * 180) / Math.PI - 5) < 1e-6, '5° weapon must fire 5° right at max');
  assert(Math.abs(projectiles[0].lifetime - 1.2) < 1e-9, '20% duration variability must yield 1.2s at max');
  console.log('✓ 5° inaccuracy and 20% duration variability verified at exact bounds');

  // 5. Weapon with 0 / omitted inaccuracy and durationVariability fires dead-straight with exact lifetime
  console.log('3. Testing zero / omitted inaccuracy and durationVariability...');
  const exactWeapon = {
    ...WEAPONS_DATA.light_blaster,
    name: 'Precision Laser',
    inaccuracy: 0,
    durationVariability: 0,
  };
  Math.random = () => 0.99;
  projectiles.length = 0;
  spawnProjectile(shooter, { weapon: exactWeapon, hardpoint });
  assert(Math.abs((Math.atan2(projectiles[0].vx, -projectiles[0].vy) * 180) / Math.PI) < 1e-6, '0° inaccuracy must fire dead straight');
  assert.strictEqual(projectiles[0].lifetime, exactWeapon.projectile.lifetime, '0% durationVariability must keep exact lifetime');
  console.log('✓ Zero inaccuracy and zero durationVariability preserve exact aim and lifetime');

  // 6. Statistical distribution test with real Math.random() over 500 shots
  console.log('4. Testing statistical distribution across 500 Light Blaster shots...');
  Math.random = origRandom;
  projectiles.length = 0;
  let sawLeft = false;
  let sawRight = false;
  let sawShort = false;
  let sawLong = false;
  for (let i = 0; i < 500; i++) {
    spawnProjectile(shooter, lbSlot);
  }
  assert.strictEqual(projectiles.length, 500);
  for (const p of projectiles) {
    const angleDeg = (Math.atan2(p.vx, -p.vy) * 180) / Math.PI;
    assert(angleDeg >= -2 - 1e-6 && angleDeg <= 2 + 1e-6, `Shot angle ${angleDeg}° exceeded ±2° bound`);
    assert(
      p.lifetime >= baseLifetime * 0.95 - 1e-9 && p.lifetime <= baseLifetime * 1.05 + 1e-9,
      `Shot lifetime ${p.lifetime}s exceeded ±5% bound`
    );
    if (angleDeg < -0.2) sawLeft = true;
    if (angleDeg > 0.2) sawRight = true;
    if (p.lifetime < baseLifetime * 0.99) sawShort = true;
    if (p.lifetime > baseLifetime * 1.01) sawLong = true;
  }
  assert(sawLeft && sawRight, 'Shots must spread to both left and right of aiming direction');
  assert(sawShort && sawLong, 'Projectile lifetimes must vary both shorter and longer than base lifetime');
  console.log('✓ All 500 shots stayed within ±2° and ±5% lifetime and varied across both sides');
} finally {
  Math.random = origRandom;
}

console.log('\n--- All Weapon Inaccuracy & Duration Variability tests passed! ---');
