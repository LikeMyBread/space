'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing System Wraparound (159^2 m Radius) & Shortest-Path Pursuit ---');

// 1. Load modular data files and verify wraparound constants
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

const R = constantsMod.WRAPAROUND_RADIUS;
const R_SQ = constantsMod.WRAPAROUND_RADIUS_SQ;
assert.strictEqual(R, 159 * 159, 'WRAPAROUND_RADIUS must equal 159^2 (25,281 m)');
assert.strictEqual(R_SQ, R * R, 'WRAPAROUND_RADIUS_SQ must equal R^2');
console.log(`✓ Constants verified: R=${R} m, R^2=${R_SQ} m^2`);

// 2. Mock DOM & PIXI for full integration tests with main.js
const mockElement = (id = '') => ({
  id,
  style: {},
  children: [],
  classList: {
    _classes: new Set(),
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
  appendChild(c) { this.children.push(c); return c; },
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 600 }),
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
    save: () => {},
    restore: () => {},
    translate: () => {},
    rotate: () => {},
    scale: () => {},
    drawImage: () => {},
    setLineDash: () => {},
    createRadialGradient: () => ({ addColorStop: () => {} }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    getImageData: () => ({ data: new Uint8ClampedArray(400) }),
    putImageData: () => {},
  }),
  textContent: '',
  innerHTML: '',
  className: '',
  value: '',
  src: '',
  blur: () => {},
  width: 1000,
  height: 600,
});

const domMap = new Map();
global.document = {
  getElementById: (id) => {
    if (!domMap.has(id)) domMap.set(id, mockElement(id));
    return domMap.get(id);
  },
  createElement: (tag) => mockElement(tag),
};

global.window = {
  addEventListener: () => {},
  removeEventListener: () => {},
};
global.window.window = global.window;
global.setTimeout = () => 1;
global.clearTimeout = () => {};

class MockContainer {
  constructor() {
    this.children = [];
    this.x = 0;
    this.y = 0;
    this.rotation = 0;
    this.alpha = 1;
    this.visible = true;
    this.parent = null;
    this.scale = { x: 1, y: 1, set: (v) => { this.scale.x = v; this.scale.y = v; } };
    this.pivot = { x: 0, y: 0, set: (x, y) => { this.pivot.x = x; this.pivot.y = y; } };
    this.position = {
      get x() { return this._owner.x; },
      set x(v) { this._owner.x = v; },
      get y() { return this._owner.y; },
      set y(v) { this._owner.y = v; },
      set: (x, y) => { this.x = x; this.y = y; },
      _owner: this,
    };
  }
  addChild(child) {
    this.children.push(child);
    if (child && typeof child === 'object') child.parent = this;
    return child;
  }
  removeChild(child) {
    const idx = this.children.indexOf(child);
    if (idx !== -1) this.children.splice(idx, 1);
    if (child && typeof child === 'object') child.parent = null;
    return child;
  }
  destroy() { this.children.length = 0; }
}

class MockSprite extends MockContainer {
  constructor(texture) {
    super();
    this.texture = texture;
    this.anchor = { x: 0.5, y: 0.5, set: (x, y) => { this.anchor.x = x; this.anchor.y = y != null ? y : x; } };
  }
}

class MockGraphics extends MockContainer {
  clear() { return this; }
  moveTo() { return this; }
  lineTo() { return this; }
  circle() { return this; }
  rect() { return this; }
  stroke() { return this; }
  fill() { return this; }
}

global.PIXI = {
  Application: class {
    constructor() {
      this.canvas = mockElement('canvas');
      this.stage = new MockContainer();
      this.ticker = { add: () => {}, FPS: 60 };
    }
    init() { return Promise.resolve(); }
  },
  Container: MockContainer,
  Sprite: MockSprite,
  Graphics: MockGraphics,
  Assets: { load: async () => {}, get: () => ({ width: 200, height: 200 }) },
  Texture: { from: () => ({ width: 200, height: 200 }), WHITE: { width: 3, height: 3 } },
};

let code = fs.readFileSync(path.resolve(__dirname, '../main.js'), 'utf-8');
code = code.replace('const rawImages = {};', 'const rawImages = new Proxy({}, { get: () => ({ width: 200, height: 200 }) });');
code = code.replace('let app;', 'var app = global.app;');
code = code.replace(/init\(\)\.catch[\s\S]*$/, '');

global.app = {
  canvas: mockElement('canvas'),
  stage: new PIXI.Container(),
  ticker: { add: () => {}, FPS: 60 },
};

const runCode = new Function(`
  ${code}
  return { setup, projectiles, spawnProjectile };
`);
const exp = runCode();
exp.setup();

const playerShip = global.window.playerShip;
const px = playerShip.sprite.x; // 500
const py = playerShip.sprite.y; // 300
const wrapPositionAroundOrigin = global.window.wrapPositionAroundOrigin;
const getShortestWrappedVector = global.window.getShortestWrappedVector;
const getShortestWrappedDistSq = global.window.getShortestWrappedDistSq;
const findNearestHostile = global.window.findNearestHostile;
const getLeadSolution = global.window.getLeadSolution;
const updateNpcCombat = global.window.updateNpcCombat;
const gameLoop = global.window.gameLoop;
const buildShip = global.window.buildShip;

// 3. Test wrapPositionAroundOrigin without Math.sqrt on hot path & normal crossing
console.log('Testing zero-sqrt wrapPositionAroundOrigin...');
const origSqrt = Math.sqrt;
let sqrtCalls = 0;
Math.sqrt = (...args) => {
  sqrtCalls++;
  return origSqrt(...args);
};

// Inside boundary -> no warp, 0 sqrt calls
const insidePos = { x: px + R - 10, y: py };
assert.strictEqual(wrapPositionAroundOrigin(insidePos, px, py), false, 'Object inside R must not wrap');
assert.strictEqual(sqrtCalls, 0, 'Checking inside boundary must not call Math.sqrt');

// Natural boundary crossing (R + 4 m East) -> wraps to ~-(R - 4) m West, 0 sqrt calls!
const crossingPos = { x: px + R + 4, y: py };
assert.strictEqual(wrapPositionAroundOrigin(crossingPos, px, py), true, 'Object beyond R must wrap');
assert.strictEqual(sqrtCalls, 0, 'Normal boundary crossing must wrap without calling Math.sqrt');
assert(crossingPos.x < px - R + 10 && crossingPos.x > px - R, `Wrapped X should be just inside West edge (got dx=${crossingPos.x - px})`);
assert.strictEqual(crossingPos.y, py, 'Wrapped Y should stay aligned on opposite ray');

// Must not immediately re-wrap (no boundary ping-pong)
assert.strictEqual(wrapPositionAroundOrigin(crossingPos, px, py), false, 'Freshly wrapped object must stay strictly inside R');
assert.strictEqual(sqrtCalls, 0, 'Re-check after wrap must not call Math.sqrt');

// Diagonal crossing (NE -> SW) with 0 sqrt calls
const diagVal = (R + 3) / Math.SQRT2;
const diagPos = { x: px + diagVal, y: py - diagVal };
assert.strictEqual(wrapPositionAroundOrigin(diagPos, px, py), true, 'Diagonal crossing must wrap');
assert.strictEqual(sqrtCalls, 0, 'Diagonal normal crossing must not call Math.sqrt');
assert(diagPos.x < px && diagPos.y > py, 'NE object must warp to SW opposite quadrant');
const wrappedDiagDistSq = (diagPos.x - px) ** 2 + (diagPos.y - py) ** 2;
assert(wrappedDiagDistSq < R_SQ && wrappedDiagDistSq > (R - 10) ** 2, 'Wrapped diagonal distance must be just inside R');

Math.sqrt = origSqrt;
console.log('✓ Zero-sqrt boundary detection and continuous antipodal wrapping verified');

// 4. Test individual wraparound for ships and projectiles + grouped stellar wraparound for planets & wormholes
console.log('Testing wraparound for ships, projectiles, and grouped stellar objects in gameLoop...');
global.window.ships.length = 0;
playerShip.data.vx = 0;
playerShip.data.vy = 0;

// NPC ship moving East across East edge -> warps to West edge keeping vx, vy, rotation
const anvilHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Anvil');
const npc = buildShip(anvilHull, null, paintsMod.FACTION_PAINTS[1]);
npc.sprite.x = px + R - 1;
npc.sprite.y = py;
npc.sprite.rotation = Math.PI / 2;
npc.data.vx = 120;
npc.data.vy = 15;
global.window.ships.push(npc);
global.app.stage.addChild(npc.sprite);

// Second NPC ship just over West edge -> wraps individually to East edge
const westNpc = buildShip(null, null, paintsMod.FACTION_PAINTS[2]);
westNpc.sprite.x = px - R - 2;
westNpc.sprite.y = py;
westNpc.data.vx = 0;
westNpc.data.vy = 0;
global.window.ships.push(westNpc);
global.app.stage.addChild(westNpc.sprite);

// Projectile flying East across East edge -> wraps individually to West edge
const testProj = {
  sprite: new MockSprite(),
  particle: null,
  vx: 150,
  vy: 0,
  rotation: 0,
  rotationSpeed: 0,
  damage: 2,
  shipId: playerShip.data.id,
  originTime: performance.now(),
  lifetime: 5,
};
testProj.sprite.x = px + R - 1;
testProj.sprite.y = py + 50;
exp.projectiles.push(testProj);

// Record initial relative offsets of all planets & wormholes to systemCenter
const systemCenter = global.window.systemCenter;
assert(systemCenter, 'window.systemCenter must be exposed');
const initialPlanetOffsets = global.window.planets.map((p) => ({
  p,
  dx: p.sprite.x - systemCenter.x,
  dy: p.sprite.y - systemCenter.y,
}));
const initialWormholeOffsets = global.window.wormholes.map((w) => ({
  w,
  dx: w.sprite.x - systemCenter.x,
  dy: w.sprite.y - systemCenter.y,
}));

// Shift the entire stellar system 20,000m East: some eastern wormholes (~30,000m) are beyond R,
// while systemCenter (20,000m) is STILL inside R -> NO stellar object should wrap prematurely!
const preShift = 20000;
systemCenter.x += preShift;
for (const p of global.window.planets) p.sprite.x += preShift;
for (const w of global.window.wormholes) w.sprite.x += preShift;

const whBeyondR = global.window.wormholes.find((w) => (w.sprite.x - px) ** 2 + (w.sprite.y - py) ** 2 > R_SQ);
assert(whBeyondR, 'At least one eastern wormhole should be > R while systemCenter is at 20,000m');
const whBeforeFrameX = whBeyondR.sprite.x;

// Run 1 gameLoop frame (delta = 1)
gameLoop(1);

// Verify NPCs and projectile wrapped individually with momentum conserved
assert(npc.sprite.x < px - R + 50, `NPC ship should warp to West edge (got dx=${npc.sprite.x - px})`);
assert.strictEqual(npc.data.vx, 120, 'NPC vx must be conserved across wraparound');
assert.strictEqual(npc.data.vy, 15, 'NPC vy must be conserved across wraparound');
assert.strictEqual(npc.sprite.rotation, Math.PI / 2, 'NPC rotation must be conserved across wraparound');
assert(westNpc.sprite.x > px + R - 50, `West NPC should warp to East edge (got dx=${westNpc.sprite.x - px})`);
assert(testProj.sprite.x < px - R + 50, `Projectile should warp to West edge (got dx=${testProj.sprite.x - px})`);
assert.strictEqual(testProj.vx, 150, 'Projectile velocity must be conserved across wraparound');

// Verify stellar objects did NOT wrap prematurely while systemCenter was inside R
assert.strictEqual(whBeyondR.sprite.x, whBeforeFrameX, 'Individual wormhole beyond R must NOT wrap before systemCenter reaches R');

// Now push systemCenter past R (East edge -> +25,285m) and run 1 frame -> entire stellar group wraps simultaneously!
const extraShift = (R + 4) - (systemCenter.x - px);
systemCenter.x += extraShift;
for (const p of global.window.planets) p.sprite.x += extraShift;
for (const w of global.window.wormholes) w.sprite.x += extraShift;

gameLoop(1);

// systemCenter must have wrapped to West side (~-(R - 4) m)
assert(systemCenter.x < px - R + 20 && systemCenter.x > px - R, `systemCenter should wrap to West edge (got dx=${systemCenter.x - px})`);

// EVERY planet and EVERY wormhole must maintain its EXACT relative position to systemCenter!
for (const { p, dx, dy } of initialPlanetOffsets) {
  assert(Math.abs((p.sprite.x - systemCenter.x) - dx) < 1e-6, `Planet ${p.data.name} relative X to systemCenter must be preserved`);
  assert(Math.abs((p.sprite.y - systemCenter.y) - dy) < 1e-6, `Planet ${p.data.name} relative Y to systemCenter must be preserved`);
}
for (const { w, dx, dy } of initialWormholeOffsets) {
  assert(Math.abs((w.sprite.x - systemCenter.x) - dx) < 1e-6, `Wormhole ${w.data.name} relative X to systemCenter must be preserved`);
  assert(Math.abs((w.sprite.y - systemCenter.y) - dy) < 1e-6, `Wormhole ${w.data.name} relative Y to systemCenter must be preserved`);
}

// Clean up test projectile & npc
exp.projectiles.length = 0;
global.window.ships.length = 0;
console.log('✓ Ships/projectiles wrap individually with momentum conserved; planets & wormholes wrap simultaneously around systemCenter');

// 5. Test shortest wrapped distance & pursuit math
console.log('Testing shortest-path wraparound distance and steering vectors...');

// Fast path: two points within R -> direct path, no wrap, 0 sqrt in getShortestWrappedDistSq
sqrtCalls = 0;
Math.sqrt = (...args) => { sqrtCalls++; return origSqrt(...args); };
const closeDistSq = getShortestWrappedDistSq(px + 100, py, px + 400, py, px, py);
assert.strictEqual(closeDistSq, 300 * 300, 'Points within R must return exact direct distSq');
assert.strictEqual(sqrtCalls, 0, 'getShortestWrappedDistSq must not call Math.sqrt when directDistSq <= R^2');
Math.sqrt = origSqrt;

// Wraparound path shorter: chaser at East edge (+24,500, 0), target at West edge (-24,500, 0)
// Direct distance = 49,000 m; Wraparound distance = (25281 - 24500) * 2 = 1,562 m!
const wrapVec = getShortestWrappedVector(px + 24500, py, px - 24500, py, px, py);
assert.strictEqual(wrapVec.wrapped, true, 'Wraparound path across edge must be chosen over 49,000m direct path');
const expectedWrapDist = (R - 24500) * 2;
assert(Math.abs(wrapVec.dist - expectedWrapDist) < 1, `Expected wrap dist ${expectedWrapDist}, got ${wrapVec.dist}`);
assert(wrapVec.dx > 0 && Math.abs(wrapVec.dy) < 1, 'Chaser at East edge must steer EAST toward wraparound edge');
assert(Math.abs(Math.hypot(wrapVec.dx, wrapVec.dy) - wrapVec.dist) < 1e-6, 'Wrapped vector magnitude must equal total wrapped distance');

// 2D diagonal wraparound: chaser near NE edge, target near SW edge
const dNear = (R - 1000) / Math.SQRT2;
const diagWrapVec = getShortestWrappedVector(px + dNear, py - dNear, px - dNear, py + dNear, px, py);
assert.strictEqual(diagWrapVec.wrapped, true, 'Diagonal NE->SW across edge must choose wraparound path');
assert(Math.abs(diagWrapVec.dist - 2000) < 5, `Diagonal wrap distance should be ~2000m (got ${diagWrapVec.dist})`);
assert(diagWrapVec.dx > 0 && diagWrapVec.dy < 0, 'Chaser near NE edge must steer NE toward edge');
console.log('✓ Shortest wrapped distance & steering vectors accurate in 1D and 2D');

// 6. Test NPC AI uses wraparound for targeting, lead solving, combat pursuit, and fleet formation
console.log('Testing NPC AI wraparound targeting, lead solving, pursuit, and fleet formation...');

const chaser = buildShip(null, null, paintsMod.FACTION_PAINTS[0]); // Red
const enemyAcrossEdge = buildShip(null, null, paintsMod.FACTION_PAINTS[1]); // Blue (at war with Red, near West edge)
const enemyFarDirect = buildShip(null, null, paintsMod.FACTION_PAINTS[1]); // Blue (5,000m away direct)

chaser.sprite.x = px + R - 30; // 30m inside East edge
chaser.sprite.y = py;
chaser.sprite.rotation = Math.PI / 2; // Facing East
chaser.data.vx = 60;
chaser.data.vy = 0;

enemyAcrossEdge.sprite.x = px - R + 30; // 30m inside West edge -> 60m wrapped distance!
enemyAcrossEdge.sprite.y = py;
enemyAcrossEdge.data.vx = 50;
enemyAcrossEdge.data.vy = 0;

enemyFarDirect.sprite.x = px + R - 5030; // 5,000m West of chaser directly
enemyFarDirect.sprite.y = py;

// findNearestHostile must pick enemyAcrossEdge (60m wrapped) over enemyFarDirect (5,000m direct)!
const nearest = findNearestHostile(chaser, [chaser, enemyAcrossEdge, enemyFarDirect]);
assert.strictEqual(nearest, enemyAcrossEdge, 'findNearestHostile must choose enemy 60m across wraparound seam over enemy 5,000m away directly');

// getLeadSolution must aim EAST across the seam and consider the target IN RANGE (60m < 87.5m blaster range)!
const lead = getLeadSolution(chaser, enemyAcrossEdge);
assert(Math.abs(lead.aimAngle - Math.PI / 2) < 0.05, `Lead solution must aim East across wrap seam (got ${lead.aimAngle})`);
assert.strictEqual(lead.inRange, true, 'Target 60m across wraparound seam must be in blaster range');

// Pursuit across the seam: put chaser 550m inside East edge, target 550m inside West edge (1,100m wrapped > 3x range),
// with chaser initially facing North; run updateNpcCombat and verify chaser turns EAST toward the edge and crosses it!
chaser.sprite.x = px + R - 550;
chaser.sprite.y = py;
chaser.sprite.rotation = 0; // Facing North
chaser.data.vx = 0;
chaser.data.vy = 0;
chaser.data.combatStrategy = 'turn_fight';
chaser.data.combatTarget = enemyAcrossEdge;

enemyAcrossEdge.sprite.x = px - R + 550;
enemyAcrossEdge.sprite.y = py;
enemyAcrossEdge.data.vx = 0;
enemyAcrossEdge.data.vy = 0;

for (let step = 0; step < 40; step++) {
  updateNpcCombat(chaser, 1, 0.06, [chaser, enemyAcrossEdge]);
}
assert(chaser.sprite.rotation > 0.5, `Chaser must turn clockwise (East) toward wraparound edge (rot=${chaser.sprite.rotation})`);
assert(chaser.data.vx > 0, `Chaser must accelerate East toward wraparound edge (vx=${chaser.data.vx})`);

// Continue pursuing until chaser crosses East edge and wraps around to West edge right behind enemy!
let wrappedAcross = false;
for (let step = 0; step < 500; step++) {
  updateNpcCombat(chaser, 1, 0.06, [chaser, enemyAcrossEdge]);
  if (chaser.sprite.x < px) {
    wrappedAcross = true;
    break;
  }
}
assert.strictEqual(wrappedAcross, true, 'Chaser must cross the East wraparound boundary and emerge on the West side to continue pursuit');

// Fleet formation follower across wraparound seam: leader just wrapped to West edge, follower still near East edge
const leader = buildShip(null, null, paintsMod.FACTION_PAINTS[1]);
const follower = buildShip(null, null, paintsMod.FACTION_PAINTS[1]);
leader.sprite.x = px - R + 200;
leader.sprite.y = py;
leader.data.vx = 50;
leader.data.vy = 0;

follower.sprite.x = px + R - 200;
follower.sprite.y = py;
follower.sprite.rotation = Math.PI / 2; // Facing East
follower.data.vx = 50;
follower.data.vy = 0;
follower.data.formationLeader = leader;
follower.data.formationOffset = { x: 0, y: 100 };
follower.data.aiState = 'APPROACH';

global.window.ships.length = 0;
global.window.ships.push(leader, follower);

let followerWrapped = false;
for (let step = 0; step < 120; step++) {
  gameLoop(1);
  if (follower.sprite.x < px) {
    followerWrapped = true;
    break;
  }
}
assert.strictEqual(followerWrapped, true, 'Fleet follower near East edge must fly East across wraparound seam to rejoin leader on West edge');

console.log('✓ NPC targeting, lead solving, combat pursuit, and fleet formation all seamlessly use wraparound');
console.log('\n--- All Wraparound tests passed! ---');
