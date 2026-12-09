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
assert.strictEqual(lightBlaster.fadeStart, 0.5, 'light_blaster must have fadeStart of 0.5');
console.log('✓ light_blaster defines inaccuracy: 2°, durationVariability: 5%, and fadeStart: 0.5');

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
let mockNow = 1000;
global.performance = { now: () => mockNow };
global.Image = class { constructor() { this.width = 30; this.height = 30; } };

class MockContainer {
  constructor(opts = {}) {
    this.opts = opts;
    this.dynamicProperties = opts.dynamicProperties || null;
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

const runCode = new Function(`${code}\nreturn { setup, buildShip, spawnProjectile, projectiles, WEAPONS_DATA, getProjectileFadeFactor, getProjectileEffectiveDamage, getContainers: () => ({ under: projectileContainerUnder, over: projectileContainerOver }) };`);
const { setup, buildShip, spawnProjectile, projectiles, WEAPONS_DATA, getProjectileFadeFactor, getProjectileEffectiveDamage, getContainers } = runCode();
setup();
const gameLoop = global.window.gameLoop;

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

  // 7. Test projectile fadeStart: damage & opacity scaling based on expected (base) duration
  console.log('5. Testing projectile fadeStart damage & opacity falloff...');
  const { under: projUnder, over: projOver } = getContainers();
  assert(projUnder && projUnder.dynamicProperties && projUnder.dynamicProperties.color === true,
    'projectileContainerUnder must enable dynamicProperties.color for GPU alpha fading');
  assert(projOver && projOver.dynamicProperties && projOver.dynamicProperties.color === true,
    'projectileContainerOver must enable dynamicProperties.color for GPU alpha fading');

  // 7a. Nominal shot (Math.random() = 0.5 -> lifetime === baseLifetime = 0.875s, fadeDuration = 0.4375s)
  Math.random = () => 0.5;
  mockNow = 10000;
  projectiles.length = 0;
  spawnProjectile(shooter, lbSlot);
  const pNominal = projectiles[0];
  assert.strictEqual(pNominal.fadeStart, 0.5);
  assert(Math.abs(pNominal.fadeDuration - 0.4375) < 1e-9, `fadeDuration must be 0.4375s, got ${pNominal.fadeDuration}`);
  assert.strictEqual(pNominal.sprite.alpha, 1, 'Initial projectile alpha must be 1');

  // 0% elapsed -> 100%
  assert.strictEqual(getProjectileFadeFactor(pNominal, 10000), 1);
  assert.strictEqual(getProjectileEffectiveDamage(pNominal, 10000), 1);
  // 50% elapsed (0.4375s) -> still 100%
  assert.strictEqual(getProjectileFadeFactor(pNominal, 10000 + 437.5), 1);
  assert.strictEqual(getProjectileEffectiveDamage(pNominal, 10000 + 437.5), 1);
  // 75% elapsed (0.65625s) -> exactly 50%
  assert(Math.abs(getProjectileFadeFactor(pNominal, 10000 + 656.25) - 0.5) < 1e-9, '75% elapsed must yield 0.5 fade factor');
  assert(Math.abs(getProjectileEffectiveDamage(pNominal, 10000 + 656.25) - 0.5) < 1e-9, '75% elapsed must deal 0.5 damage');
  // 87.5% elapsed (0.765625s) -> exactly 25%
  assert(Math.abs(getProjectileFadeFactor(pNominal, 10000 + 765.625) - 0.25) < 1e-9, '87.5% elapsed must yield 0.25 fade factor');
  // 100% elapsed (0.875s) -> 0%
  assert.strictEqual(getProjectileFadeFactor(pNominal, 10000 + 875), 0);
  assert.strictEqual(getProjectileEffectiveDamage(pNominal, 10000 + 875), 0);

  // 7b. Longer-lived shot (+5% variability -> lifetime = 0.91875s) deals full damage LONGER (for 0.48125s)
  Math.random = () => 1;
  mockNow = 20000;
  projectiles.length = 0;
  spawnProjectile(shooter, lbSlot);
  const pLong = projectiles[0];
  assert(Math.abs(pLong.lifetime - baseLifetime * 1.05) < 1e-9);
  // At 0.48125s elapsed (remaining = 0.4375s == fadeDuration): STILL 100% full damage!
  assert.strictEqual(getProjectileFadeFactor(pLong, 20000 + 481.25), 1, 'Longer shot must deal full damage for a longer duration (0.48125s)');
  // At remaining = 0.21875s (elapsed = 0.70s): exactly 50%
  assert(Math.abs(getProjectileFadeFactor(pLong, 20000 + 700) - 0.5) < 1e-9, 'Longer shot must be at 50% with 0.21875s remaining');

  // 7c. Shorter-lived shot (-5% variability -> lifetime = 0.83125s) deals full damage SHORTER (for 0.39375s)
  Math.random = () => 0;
  mockNow = 30000;
  projectiles.length = 0;
  spawnProjectile(shooter, lbSlot);
  const pShort = projectiles[0];
  assert(Math.abs(pShort.lifetime - baseLifetime * 0.95) < 1e-9);
  // At 0.39375s elapsed (remaining = 0.4375s): last moment of full damage
  assert(Math.abs(getProjectileFadeFactor(pShort, 30000 + 393.75) - 1) < 1e-9, 'Shorter shot deals full damage up to 0.39375s');
  // At 0.4375s elapsed (halfway through base lifetime, remaining = 0.39375s < 0.4375s): ALREADY fading (0.9)!
  assert(Math.abs(getProjectileFadeFactor(pShort, 30000 + 437.5) - 0.9) < 1e-9, 'Shorter shot must already be fading at 0.4375s (0.9)');
  // At remaining = 0.21875s (elapsed = 0.6125s): exactly 50%
  assert(Math.abs(getProjectileFadeFactor(pShort, 30000 + 612.5) - 0.5) < 1e-9, 'Shorter shot must be at 50% with 0.21875s remaining');

  // 7d. Live gameLoop check: opacity drops proportionally and impact deals faded damage to shield & hull
  Math.random = () => 0.5;
  mockNow = 40000;
  projectiles.length = 0;
  global.window.ships.length = 0;

  const targetShip = buildShip();
  targetShip.sprite.position.set(800, 300);
  targetShip.data.shield = 10;
  targetShip.data.maxShield = 10;
  targetShip.data.hullHealth = 20;
  targetShip.data.maxHullHealth = 20;
  targetShip.data.armor = 20;
  targetShip.data.maxArmor = 20;
  global.window.ships.push(targetShip);

  spawnProjectile(shooter, lbSlot);
  const liveProj = projectiles[0];
  liveProj.vx = 0;
  liveProj.vy = 0;
  liveProj.sprite.x = 600; // Not hitting target yet
  liveProj.sprite.y = 300;

  // Advance clock to 75% of expected lifetime (0.65625s): opacity & damage must drop to 0.5
  mockNow = 40000 + 656.25;
  gameLoop(0);
  assert(Math.abs(liveProj.sprite.alpha - 0.5) < 1e-9, `Expected live projectile alpha 0.5 at 75% lifetime, got ${liveProj.sprite.alpha}`);
  assert(Math.abs(liveProj.damage - 0.5) < 1e-9, `Expected live projectile damage 0.5 at 75% lifetime, got ${liveProj.damage}`);

  // Move projectile onto targetShip's shield and tick -> shield drops by 0.5 (10 -> 9.5)
  liveProj.sprite.x = 800;
  liveProj.sprite.y = 305;
  gameLoop(0);
  assert(Math.abs(targetShip.data.shield - 9.5) < 1e-9, `Faded shot at 75% lifetime must deal 0.5 shield damage (got shield=${targetShip.data.shield})`);
  assert.strictEqual(projectiles.length, 0, 'Projectile must be removed after hitting shield');

  // Test hull hit at 87.5% lifetime (remaining = 0.109375s -> 0.25 damage)
  targetShip.data.shield = 0;
  mockNow = 50000;
  spawnProjectile(shooter, lbSlot);
  const hullProj = projectiles[0];
  hullProj.vx = 0;
  hullProj.vy = 0;
  hullProj.sprite.x = 800;
  hullProj.sprite.y = 302;
  mockNow = 50000 + 765.625; // 87.5% elapsed -> 0.25 factor
  gameLoop(0);
  assert(Math.abs(targetShip.data.hullHealth - 19.75) < 1e-9, `Faded shot at 87.5% lifetime must deal 0.25 hull damage (got hull=${targetShip.data.hullHealth})`);

  console.log('✓ Projectile fadeStart damage & opacity scaling verified across nominal, +5%, -5%, and live gameLoop collisions');
} finally {
  Math.random = origRandom;
}

console.log('\n--- All Weapon Inaccuracy & Duration Variability tests passed! ---');
