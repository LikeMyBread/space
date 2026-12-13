// Unit and integration tests for halved blaster lifetime (and range) and halved shield regen rate
const assert = require('assert');
const fs = require('fs');
const path = require('path');

// Setup DOM and PIXI mocks
global.document = {
  getElementById: (id) => {
    return {
      id,
      textContent: '',
      innerHTML: '',
      style: {},
      classList: {
        add: () => {},
        remove: () => {},
        toggle: () => {},
        contains: () => false,
      },
      addEventListener: () => {},
      removeEventListener: () => {},
      getContext: () => ({
        clearRect: () => {},
        fillRect: () => {},
        beginPath: () => {},
        arc: () => {},
        fill: () => {},
        stroke: () => {},
        drawImage: () => {},
        fillText: () => {},
        measureText: () => ({ width: 10 }),
        save: () => {},
        restore: () => {},
        scale: () => {},
        translate: () => {},
      }),
      appendChild: () => {},
      setAttribute: () => {},
      focus: () => {},
      blur: () => {},
      value: '0',
    };
  },
  createElement: (tag) => ({
    tagName: tag.toUpperCase(),
    style: {},
    classList: { add: () => {}, remove: () => {} },
    appendChild: () => {},
    addEventListener: () => {},
    getContext: () => ({
      clearRect: () => {},
      fillRect: () => {},
      beginPath: () => {},
      arc: () => {},
      rect: () => {},
      strokeRect: () => {},
      clip: () => {},
      stroke: () => {},
      fill: () => {},
      moveTo: () => {},
      lineTo: () => {},
      fillText: () => {},
      measureText: () => ({ width: 10 }),
      save: () => {},
      restore: () => {},
      scale: () => {},
      translate: () => {},
      drawImage: () => {},
      getImageData: () => ({ data: new Uint8ClampedArray(400) }),
      putImageData: () => {},
    }),
  }),
};

global.window = {
  innerWidth: 1000,
  innerHeight: 600,
  addEventListener: () => {},
};

class MockContainer {
  constructor() {
    this.children = [];
    this.position = { set: (x, y) => { this.x = x; this.y = y; }, x: 0, y: 0 };
    this.pivot = { set: (x, y) => { this.x = x; this.y = y; }, x: 0, y: 0 };
    this.rotation = 0;
    this.visible = true;
    this.alpha = 1;
  }
  addChild(child) { this.children.push(child); return child; }
  removeChild(child) {
    const idx = this.children.indexOf(child);
    if (idx !== -1) this.children.splice(idx, 1);
    return child;
  }
  destroy() {}
}

class MockSprite extends MockContainer {
  constructor(tex) {
    super();
    this.texture = tex;
    this.tint = 0xffffff;
    this.blendMode = 0;
  }
}

class MockGraphics extends MockContainer {
  clear() { return this; }
  lineStyle() { return this; }
  beginFill() { return this; }
  endFill() { return this; }
  drawCircle() { return this; }
  drawRect() { return this; }
  moveTo() { return this; }
  lineTo() { return this; }
}

global.PIXI = {
  Container: MockContainer,
  Sprite: MockSprite,
  Graphics: MockGraphics,
  ParticleContainer: MockContainer,
  Assets: {
    load: async () => {},
    get: () => ({ width: 32, height: 32 }),
  },
  Texture: {
    from: () => ({ width: 32, height: 32 }),
    WHITE: {},
  },
  RenderTexture: {
    create: () => ({}),
  },
  BLEND_MODES: { ADD: 1 },
};

global.performance = { now: () => Date.now() };

const mainJsPath = path.resolve(__dirname, '../main.js');
let code = fs.readFileSync(mainJsPath, 'utf8');

code = code.replace('const rawImages = {};', 'const rawImages = new Proxy({}, { get: () => ({ width: 30, height: 30 }) });');
code = code.replace('let app;', 'var app = global.app;');
code = code.replace(/init\(\)\.catch[\s\S]*$/, '');

let registeredTickerFn = null;
global.app = {
  stage: new PIXI.Container(),
  ticker: {
    add: (fn) => { registeredTickerFn = fn; },
    FPS: 60,
  }
};

const runCode = new Function(`
  ${code}
  return {
    setup,
    HULLS_DATA,
    ENGINES_DATA,
    FACTION_PAINTS,
    WEAPONS_DATA,
    DEFAULT_SHIELD_REGEN_RATE,
    buildShip,
    organizeFleets,
    getFleetLeader,
    getShipMaxWeaponRange,
    formFleet,
  };
`);

const exported = runCode();
const {
  setup,
  HULLS_DATA,
  WEAPONS_DATA,
  DEFAULT_SHIELD_REGEN_RATE,
  buildShip,
  getShipMaxWeaponRange,
} = exported;

setup();

const playerShip = global.window.playerShip;
const regenerateShields = global.window.regenerateShields;
const getLeadSolution = global.window.getLeadSolution;

console.log("Starting Blaster Lifetime & Shield Regen Test Suite...\n");

// --- 1. Testing Blaster Lifetime and Range ---
console.log("--- 1. Testing Blaster Bolt Lifetime & Calculated Range ---");
const blaster = WEAPONS_DATA.light_blaster;
assert(blaster, "WEAPONS_DATA.light_blaster should exist");
assert.strictEqual(blaster.projectile.lifetime, 0.875, "Blaster projectile lifetime must be 0.875s (cut in half again from 1.75s)");
assert.strictEqual(blaster.projectile.speed, 100, "Blaster projectile speed should remain 100 px/s");

const SIM_TIME_PER_REAL_SEC = global.window.SIM_TIME_PER_REAL_SEC || 3.6;
const blasterRange = blaster.projectile.speed * blaster.projectile.lifetime * SIM_TIME_PER_REAL_SEC;
assert.strictEqual(blasterRange, 315, "Blaster physical range must be 315px (100 * 0.875s * 3.6)");
console.log(`✓ Blaster lifetime is ${blaster.projectile.lifetime}s and physical range is ${blasterRange}px`);

// --- 2. Testing getShipMaxWeaponRange ---
console.log("\n--- 2. Testing getShipMaxWeaponRange ---");
const testShip = buildShip();
const maxWeaponRange = getShipMaxWeaponRange(testShip);
assert.strictEqual(maxWeaponRange, 315, "getShipMaxWeaponRange for standard ship must return 315px");

const fallbackRange = getShipMaxWeaponRange(null);
assert.strictEqual(fallbackRange, 315, "getShipMaxWeaponRange fallback for null ship must return 315px");
console.log(`✓ getShipMaxWeaponRange returns ${maxWeaponRange}px for ships equipped with light blaster`);

// --- 3. Testing Lead Solution and Weapon Firing Range Envelope ---
console.log("\n--- 3. Testing Lead Solution Range Envelope ---");
const shooter = buildShip();
shooter.sprite.position.set(500, 500);
shooter.data.vx = 0;
shooter.data.vy = 0;

// Target at 250px away: should be IN RANGE (250 <= 315 + hitboxRadius)
const targetInRange = buildShip();
targetInRange.sprite.position.set(500, 250); // 250px distance
targetInRange.data.vx = 0;
targetInRange.data.vy = 0;

const solInRange = getLeadSolution(shooter, targetInRange);
assert.strictEqual(solInRange.inRange, true, "Target at 250px must be in range");

// Target at 400px away: should be OUT OF RANGE (400 > 315 + hitboxRadius)
const targetOutOfRange = buildShip();
targetOutOfRange.sprite.position.set(500, 100); // 400px distance
targetOutOfRange.data.vx = 0;
targetOutOfRange.data.vy = 0;

const solOutOfRange = getLeadSolution(shooter, targetOutOfRange);
assert.strictEqual(solOutOfRange.inRange, false, "Target at 400px must be out of range");
console.log("✓ Target at 250px is in range; target at 400px is correctly out of range");

// --- 4. Testing Default Shield Capacity & Regen Rate Constant and Ship Data ---
console.log("\n--- 4. Testing Default Shield Capacity & Regen Rate ---");
assert.strictEqual(DEFAULT_SHIELD_REGEN_RATE, 1, "DEFAULT_SHIELD_REGEN_RATE constant must be 1");
assert.strictEqual(global.window.DEFAULT_SHIELD_REGEN_RATE, 1, "window.DEFAULT_SHIELD_REGEN_RATE must be 1");
assert.strictEqual(global.window.DEFAULT_MAX_SHIELD, 100, "window.DEFAULT_MAX_SHIELD must be 100");

// Protogon has Medium Reactor (500W, 80kJ) + Medium Shield Generator (1 pt/s, 80 J/pt)
const protogonHull = HULLS_DATA.find((h) => h.name === 'Protogon');
const newShip = buildShip(protogonHull);
assert.strictEqual(newShip.data.maxShield, 100, "New ship data maxShield must default to 100");
assert.strictEqual(newShip.data.shield, 100, "New ship data shield must default to 100");
assert.strictEqual(newShip.data.shieldRegenRate, 1, "Medium Shield Generator ship shieldRegenRate must be 1");
console.log("✓ DEFAULT_MAX_SHIELD is 100 and Medium Shield Generator shieldRegenRate is 1 on buildShip");

// --- 5. Testing regenerateShields Logic ---
console.log("\n--- 5. Testing regenerateShields Execution ---");
// Set up ship with 0 shields and 0 shieldDownDelay
newShip.data.shield = 0;
newShip.data.maxShield = 100;
newShip.data.shieldDownDelay = 0;
newShip.data.isDestroyed = false;
newShip.data.isDisabled = false;

// Register newShip in ships list
global.window.ships.push(newShip);

// Simulate 1.0 second of time
regenerateShields(1.0);
assert(Math.abs(newShip.data.shield - 1.0) < 0.001, `After 1s, shield should be 1.0 (got ${newShip.data.shield})`);

// Simulate another 2.0 seconds of time
regenerateShields(2.0);
assert(Math.abs(newShip.data.shield - 3.0) < 0.001, `After 2 more seconds, shield should be 3.0 (got ${newShip.data.shield})`);

// Verify delay after shields drop
newShip.data.shieldDownDelay = 1.0;
regenerateShields(0.5);
assert(Math.abs(newShip.data.shield - 3.0) < 0.001, "Shield should not regenerate while shieldDownDelay > 0");
assert(Math.abs(newShip.data.shieldDownDelay - 0.5) < 0.001, `shieldDownDelay should tick down to 0.5 (got ${newShip.data.shieldDownDelay})`);

regenerateShields(0.5); // shieldDownDelay expires to 0
assert(Math.abs(newShip.data.shield - 3.0) < 0.001, "Shield does not recharge on exact tick delay reaches 0");

regenerateShields(1.0); // Now recharges
assert(Math.abs(newShip.data.shield - 4.0) < 0.001, `Shield recharges after delay expires (got ${newShip.data.shield})`);

// Verify shield caps at maxShield
newShip.data.shield = 99.5;
regenerateShields(1.0);
assert.strictEqual(newShip.data.shield, 100, "Shield must cap at maxShield (100)");

// Verify disabled ships do not regenerate shields
newShip.data.isDisabled = true;
newShip.data.shield = 0;
regenerateShields(2.0);
assert.strictEqual(newShip.data.shield, 0, "Disabled ship must not regenerate shields");

// Clean up
const idx = global.window.ships.indexOf(newShip);
if (idx !== -1) global.window.ships.splice(idx, 1);

console.log("✓ regenerateShields regenerates at 1 pt/s, respects delay, caps at maxShield (100), and ignores disabled ships");

console.log("\nALL BLASTER LIFETIME & SHIELD REGEN TESTS PASSED! 🚀🛡️⚡");
