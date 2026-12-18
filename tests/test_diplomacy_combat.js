'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Diplomacy-Driven Combat, Neutral Paint & Player Provocation ---');

// 1. Verify index.html UI updates (Fight & Re-form Fleet removed, Neutral option added first)
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
assert(!html.includes('id="fight-btn"'), 'index.html must not contain #fight-btn');
assert(!html.includes('id="reform-btn"'), 'index.html must not contain #reform-btn');
assert(html.includes('<option value="Neutral">'), 'index.html #paint-select must include Neutral option');
const paintSelectStart = html.indexOf('id="paint-select"');
const neutralOptionIdx = html.indexOf('<option value="Neutral">', paintSelectStart);
const redOptionIdx = html.indexOf('<option value="Red">', paintSelectStart);
assert(neutralOptionIdx > paintSelectStart && neutralOptionIdx < redOptionIdx,
  'Neutral must be the first option in #paint-select');
console.log('✓ Fight/Re-form Fleet buttons removed and Neutral option added first in #paint-select');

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

assert(paintsMod.NEUTRAL_PAINT && paintsMod.NEUTRAL_PAINT.name === 'Neutral', 'NEUTRAL_PAINT must be exported from data/paints.js');
assert.strictEqual(paintsMod.NEUTRAL_PAINT.isNeutral, true, 'NEUTRAL_PAINT must set isNeutral: true');
assert.strictEqual(constantsMod.PLAYER_PROVOCATION_SHIELD_FRACTION, 0.1, 'PLAYER_PROVOCATION_SHIELD_FRACTION must be 0.1 (10%)');

// 3. Setup headless mock DOM & PIXI
function createMockEl(id = '') {
  const listeners = {};
  const classes = new Set();
  const el = {
    id,
    style: {},
    className: '',
    textContent: '',
    innerHTML: '',
    value: id === 'body-select' ? 'Anvil' : (id === 'engine-select' ? 'thruster' : (id === 'paint-select' ? 'Neutral' : 'random')),
    children: [],
    classList: {
      add: (...n) => n.forEach((x) => classes.add(x)),
      remove: (...n) => n.forEach((x) => classes.delete(x)),
      contains: (x) => classes.has(x),
      toggle: (x, f) => { if (f === undefined) { if (classes.has(x)) classes.delete(x); else classes.add(x); } else if (f) classes.add(x); else classes.delete(x); },
    },
    addEventListener(type, fn) {
      if (!listeners[type]) listeners[type] = [];
      listeners[type].push(fn);
    },
    dispatch(type) {
      (listeners[type] || []).forEach((fn) => fn({ target: el, stopPropagation() {}, preventDefault() {} }));
    },
    appendChild(c) { this.children.push(c); return c; },
    setAttribute() {},
    blur() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 220, height: 200 }),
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
  };
  return el;
}

const domMap = new Map();
global.document = {
  getElementById: (id) => {
    if (!domMap.has(id)) domMap.set(id, createMockEl(id));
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

let tickerFn = null;
global.app = {
  stage: new MockContainer(),
  ticker: { add: (fn) => { tickerFn = fn; }, FPS: 60 },
  renderer: { resize() {} },
};

let code = fs.readFileSync(path.resolve(__dirname, '../main.js'), 'utf8');
code = code.replace('const rawImages = {};', 'const rawImages = new Proxy({}, { get: () => ({ width: 30, height: 30 }) });');
code = code.replace('let app;', 'var app = global.app;');
code = code.replace(/init\(\)\.catch[\s\S]*$/, '');

const runCode = new Function(`
  ${code}
  return { setup, buildShip, projectiles };
`);
const { setup, buildShip, projectiles } = runCode();
setup();

const playerShip = global.window.playerShip;
const ships = global.window.ships;
const areShipsHostile = global.window.areShipsHostile;
const paintSelect = domMap.get('paint-select');

const paintOf = (name) => paintsMod.FACTION_PAINTS.find((p) => p.name === name);

// --- 1. Player loads as Neutral (off-white) and no faction is hostile on load ---
console.log('1. Testing Neutral player default on load...');
assert.strictEqual(playerShip.data.paint.name, 'Neutral', 'Player must start with Neutral paint on load');
assert.strictEqual(playerShip.data.paint.isNeutral, true, 'Player initial paint must have isNeutral: true');
assert.strictEqual(paintSelect.value, 'Neutral', '#paint-select must default to Neutral');

ships.length = 0;
for (const fp of paintsMod.FACTION_PAINTS) {
  const s = buildShip(null, null, fp);
  assert.strictEqual(areShipsHostile(s, playerShip), false, `${fp.name} must NOT be hostile to Neutral player on load`);
}
console.log('✓ Player loads with Neutral (off-white) paint and no faction attacks Neutral player by default');

// --- 2. Factions at war attack automatically; factions at peace / allies do not ---
console.log('2. Testing factions at war attack by default while peaceful/allied factions stay in formation...');
ships.length = 0;
const red1 = buildShip(null, null, paintOf('Red'));
red1.sprite.position.set(200, 300);
const green1 = buildShip(null, null, paintOf('Green')); // Red-Green = Peace
green1.sprite.position.set(300, 300);
const purple1 = buildShip(null, null, paintOf('Purple')); // Red-Purple = Allies
purple1.sprite.position.set(250, 350);
ships.push(red1, green1, purple1);

tickerFn(1);
assert.strictEqual(areShipsHostile(red1, green1), false, 'Peaceful factions (Red & Green) must not be hostile');
assert.strictEqual(areShipsHostile(red1, purple1), false, 'Allied factions (Red & Purple) must not be hostile');
assert.strictEqual(red1.data.aiState, 'APPROACH', 'Red ship with no warring foes stays in peaceful APPROACH');
assert.strictEqual(green1.data.aiState, 'APPROACH', 'Green ship with no warring foes stays in peaceful APPROACH');
assert.strictEqual(purple1.data.aiState, 'APPROACH', 'Purple ship with no warring foes stays in peaceful APPROACH');

// Now introduce a Blue ship (Red-Blue = War!)
const blue1 = buildShip(null, null, paintOf('Blue'));
blue1.sprite.position.set(350, 300);
ships.push(blue1);

tickerFn(1);
assert.strictEqual(areShipsHostile(red1, blue1), true, 'Warring factions (Red & Blue) must be hostile by default');
assert.strictEqual(red1.data.aiState, 'COMBAT', 'Red ship must automatically enter COMBAT against warring Blue ship');
assert.strictEqual(red1.data.combatTarget, blue1, 'Red ship must target warring Blue ship');
assert.strictEqual(blue1.data.aiState, 'COMBAT', 'Blue ship must automatically enter COMBAT against warring Red ship');
assert.strictEqual(blue1.data.combatTarget, red1, 'Blue ship must target warring Red ship');
assert.strictEqual(green1.data.aiState, 'APPROACH', 'Green (at peace with both Red & Blue) remains peaceful');
console.log('✓ Warring factions engage automatically; peaceful and allied factions remain out of combat');

// --- 3. Player provocation threshold (>= 10% shield damage -> ship + faction + allies turn hostile) ---
console.log('3. Testing 10% shield damage provocation threshold & allied faction escalation...');
ships.length = 0;
projectiles.length = 0;
playerShip.sprite.position.set(500, 500);
playerShip.data.vx = 0;
playerShip.data.vy = 0;

const targetRed = buildShip(null, null, paintOf('Red'));
targetRed.sprite.position.set(500, 400);
targetRed.data.maxShield = 100;
targetRed.data.shield = 100;

const otherRed = buildShip(null, null, paintOf('Red'));
otherRed.sprite.position.set(700, 400);

const alliedPurple = buildShip(null, null, paintOf('Purple')); // Purple is Allied with Red
alliedPurple.sprite.position.set(750, 400);

const bystanderGreen = buildShip(null, null, paintOf('Green')); // Green is at Peace with Red
bystanderGreen.sprite.position.set(800, 400);

ships.push(targetRed, otherRed, alliedPurple, bystanderGreen);

const firePlayerHit = (dmg) => {
  projectiles.push({
    sprite: { x: targetRed.sprite.x, y: targetRed.sprite.y + 5, rotation: 0 },
    vx: 0,
    vy: 0,
    shipId: playerShip.data.id,
    parentShip: playerShip,
    target: targetRed,
    targetShip: targetRed,
    targetShipId: targetRed.data.id,
    originTime: 1000,
    lifetime: 1.0,
    baseDamage: dmg,
    damage: dmg,
  });
  tickerFn(0);
};

// Hit 1: 4 damage (4% < 10%) -> ignored as accidental fire
firePlayerHit(4);
assert.strictEqual(targetRed.data.playerDamageDealt, 4);
assert.strictEqual(areShipsHostile(targetRed, playerShip), false, '4% shield damage must NOT provoke target ship');
assert.strictEqual(areShipsHostile(otherRed, playerShip), false, '4% shield damage must NOT provoke same-faction ship');
assert.strictEqual(areShipsHostile(alliedPurple, playerShip), false, '4% shield damage must NOT provoke allied faction ship');

// Hit 2: +4 = 8 damage (8% < 10%) -> still ignored
firePlayerHit(4);
assert.strictEqual(targetRed.data.playerDamageDealt, 8);
assert.strictEqual(areShipsHostile(targetRed, playerShip), false, '8% cumulative shield damage must still be ignored (< 10%)');

// Hit 3: +4 = 12 damage (12% >= 10%) -> triggers hostility on ship, its faction, and allied factions!
firePlayerHit(4);
assert.strictEqual(targetRed.data.playerDamageDealt, 12);
assert.strictEqual(areShipsHostile(targetRed, playerShip), true, '12% cumulative shield damage must turn target ship hostile');
assert.strictEqual(areShipsHostile(otherRed, playerShip), true, 'Other ships in target faction (Red) must become hostile');
assert.strictEqual(areShipsHostile(alliedPurple, playerShip), true, 'Allied faction (Purple) ships in system must become hostile');
assert.strictEqual(areShipsHostile(bystanderGreen, playerShip), false, 'Non-allied peaceful faction (Green) must NOT become hostile');

// Next tick: targetRed, otherRed, and alliedPurple all enter COMBAT against playerShip
tickerFn(1);
assert.strictEqual(targetRed.data.combatTarget, playerShip, 'Provoked ship targets player');
assert.strictEqual(otherRed.data.combatTarget, playerShip, 'Same-faction ship in system targets player');
assert.strictEqual(alliedPurple.data.combatTarget, playerShip, 'Allied-faction ship in system targets player');
assert.strictEqual(bystanderGreen.data.aiState, 'APPROACH', 'Bystander peaceful ship stays out of combat');
console.log('✓ <10% accidental fire ignored; >=10% turns target ship, faction, and allied factions in system hostile');

// --- 4. System transition clears system-local provocation ---
console.log('4. Testing system jump resets system-local provocation...');
assert(global.window.systemHostileFactions.has('Red'), 'Red must be in systemHostileFactions before jump');
assert(global.window.systemHostileFactions.has('Purple'), 'Purple must be in systemHostileFactions before jump');
global.window.loadSystem('pepper', 'spice');
assert.strictEqual(global.window.systemHostileFactions.size, 0, 'System-local hostile factions must clear on system transition');
console.log('✓ System transition clears system-local provocation');

// --- 5. Selecting a faction paint joins that faction (syncing diplomacy) and Neutral leaves it ---
console.log('5. Testing faction membership & diplomacy sync via #paint-select customization menu...');
ships.length = 0;
paintSelect.value = 'Blue';
paintSelect.dispatch('change');

assert.strictEqual(playerShip.data.paint.name, 'Blue', 'Player paint must update to Blue');
const blueRel = global.window.getFactionRelation('Player', 'Blue');
assert.strictEqual(blueRel.status, 'member', 'Choosing Blue paint must join Cobalt Federation (Member standing in Diplomacy)');
assert.strictEqual(blueRel.score, 100, 'Joining Blue must set Player-Blue score to 100');

// Every other faction's player relationship must match Blue's live diplomatic relationship
for (const fp of paintsMod.FACTION_PAINTS) {
  if (fp.name === 'Blue') continue;
  const expectedScore = global.window.getFactionRelation('Blue', fp.name).score;
  const expectedStanding = diplomacyMod.getPlayerStandingForScore(expectedScore, false);
  const actual = global.window.getFactionRelation('Player', fp.name);
  assert.strictEqual(
    actual.score,
    expectedScore,
    `Joining Blue must sync Player-${fp.name} score to Blue-${fp.name} (${expectedScore}), got ${actual.score}`
  );
  assert.strictEqual(
    actual.status,
    expectedStanding,
    `Joining Blue must sync Player-${fp.name} standing to ${expectedStanding}, got ${actual.status}`
  );
}

const newRed = buildShip(null, null, paintOf('Red')); // Red is at war with Blue (-75)
const newCyan = buildShip(null, null, paintOf('Cyan')); // Cyan is allied with Blue (+80)
const newBlue = buildShip(null, null, paintOf('Blue')); // Same faction as player (+100)
ships.push(newRed, newCyan, newBlue);

assert.strictEqual(areShipsHostile(newRed, playerShip), true, 'Red (at war with Blue) must be hostile to Blue-faction player');
assert.strictEqual(areShipsHostile(newCyan, playerShip), false, 'Cyan (allied with Blue) must be friendly to Blue-faction player');
assert.strictEqual(areShipsHostile(newBlue, playerShip), false, 'Blue (same faction) must be friendly to Blue-faction player');

// Switching directly to Red clears Blue Member standing and adopts Red's diplomatic relationships
paintSelect.value = 'Red';
paintSelect.dispatch('change');
assert.strictEqual(playerShip.data.paint.name, 'Red', 'Player paint must update to Red');
assert.strictEqual(global.window.getFactionRelation('Player', 'Red').status, 'member');
assert.strictEqual(global.window.getFactionRelation('Player', 'Red').score, 100);
assert.strictEqual(global.window.getFactionRelation('Player', 'Blue').score, -75, 'Joining Red must set Player-Blue to -75');
assert.strictEqual(global.window.getFactionRelation('Player', 'Blue').status, 'hunted', 'Joining Red must set Player-Blue to Hunted');
assert.strictEqual(global.window.getFactionRelation('Player', 'Purple').score, 65, 'Joining Red must set Player-Purple to +65');
assert.strictEqual(areShipsHostile(newRed, playerShip), false, 'Red must be friendly after joining Red');
assert.strictEqual(areShipsHostile(newBlue, playerShip), true, 'Blue must be hostile after joining Red');

// Switching back to Neutral leaves the faction (clears Member standing, keeps synced diplomacy scores)
paintSelect.value = 'Neutral';
paintSelect.dispatch('change');
assert.strictEqual(playerShip.data.paint.name, 'Neutral', 'Player can switch back to Neutral paint');
const redRelAfter = global.window.getFactionRelation('Player', 'Red');
assert.notStrictEqual(redRelAfter.status, 'member', 'Switching to Neutral must clear Red Member standing');
assert.strictEqual(redRelAfter.status, 'hero', 'Leaving Red at +100 converts Member standing to Hero');
assert.strictEqual(global.window.getFactionRelation('Player', 'Blue').score, -75, 'Leaving faction keeps updated diplomatic scores');
assert.strictEqual(areShipsHostile(newBlue, playerShip), true, 'Blue remains hostile at -75 Hunted even after returning to Neutral');
console.log('✓ Paint menu joins factions (syncing all player diplomacy to match joined faction) and cleanly returns to Neutral');

console.log('\nALL DIPLOMACY COMBAT, NEUTRAL PAINT & PROVOCATION TESTS PASSED! ⚔️🛡️');
process.exit(0);
