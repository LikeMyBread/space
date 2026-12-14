'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Target Canvas Rendering of Nearby Ships & Projectiles ---');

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

global.setTimeout = () => 0;
global.clearTimeout = () => {};

// Track full canvas transform stack and drawImage calls on #target-canvas
const targetDrawOps = [];
function createRecordingTargetCtx() {
  const stack = [];
  let state = { tx: 0, ty: 0, sx: 1, sy: 1, rot: 0, alpha: 1 };
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'start',
    imageSmoothingEnabled: true,
    get globalAlpha() { return state.alpha; },
    set globalAlpha(v) { state.alpha = v; },
    clearRect() { targetDrawOps.length = 0; },
    fillRect(x, y, w, h) {
      targetDrawOps.push({ op: 'fillRect', x, y, w, h, ...state });
    },
    beginPath() {},
    rect() {},
    clip() {},
    arc(x, y, r) {
      targetDrawOps.push({ op: 'arc', x, y, r, ...state });
    },
    stroke() {},
    fill() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    strokeRect() {},
    fillText() {},
    setLineDash() {},
    measureText: () => ({ width: 10 }),
    createRadialGradient: () => ({ addColorStop() {} }),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray((w || 1) * (h || 1) * 4) }),
    putImageData() {},
    save() { stack.push({ ...state }); },
    restore() { if (stack.length > 0) state = stack.pop(); },
    translate(x, y) { state.tx += x * state.sx; state.ty += y * state.sy; },
    scale(x, y) { state.sx *= x; state.sy *= y; },
    rotate(r) { state.rot += r; },
    drawImage(img, dx, dy, dw, dh) {
      targetDrawOps.push({
        op: 'drawImage',
        img,
        dx,
        dy,
        dw,
        dh,
        tx: state.tx,
        ty: state.ty,
        sx: state.sx,
        sy: state.sy,
        rot: state.rot,
        alpha: state.alpha,
      });
    },
  };
  return ctx;
}

const targetCtx = createRecordingTargetCtx();

function createMockEl(tag, id = '') {
  const classes = new Set();
  const el = {
    tagName: String(tag).toUpperCase(),
    id,
    style: {},
    className: '',
    textContent: '',
    innerHTML: '',
    children: [],
    classList: {
      add: (...n) => n.forEach((c) => classes.add(c)),
      remove: (...n) => n.forEach((c) => classes.delete(c)),
      contains: (c) => classes.has(c),
      toggle: (c, f) => { if (f === undefined) { if (classes.has(c)) classes.delete(c); else classes.add(c); } else if (f) classes.add(c); else classes.delete(c); },
    },
    setAttribute() {},
    getAttribute: () => null,
    appendChild(c) { this.children.push(c); return c; },
    addEventListener() {},
    blur() {},
    focus() {},
    querySelector: () => null,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 220, height: 140 }),
    getContext: () => (id === 'target-canvas' ? targetCtx : {
      clearRect() {}, fillRect() {}, beginPath() {}, arc() {}, stroke() {}, fill() {},
      clip() {}, rect() {}, strokeRect() {}, moveTo() {}, lineTo() {}, closePath() {},
      fillText() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
      drawImage() {}, setLineDash() {}, measureText: () => ({ width: 10 }),
      createRadialGradient: () => ({ addColorStop() {} }),
      getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray((w || 1) * (h || 1) * 4) }),
      putImageData() {},
    }),
    width: id === 'target-canvas' ? 220 : 64,
    height: id === 'target-canvas' ? 140 : 64,
    value: '',
  };
  return el;
}

const domMap = new Map();
global.document = {
  getElementById: (id) => {
    if (!domMap.has(id)) domMap.set(id, createMockEl('div', id));
    return domMap.get(id);
  },
  createElement: (tag) => createMockEl(tag),
  body: { tagName: 'BODY', appendChild() {} },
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

global.app = {
  stage: new MockContainer(),
  ticker: { add: () => {}, FPS: 60 },
  renderer: { resize() {} },
};

const projImgMarker = { tag: 'blaster-bolt-img', width: 3, height: 3 };
const planetImgMarker = { tag: 'planet-img', width: 200, height: 200 };

let code = fs.readFileSync(path.resolve(__dirname, '../main.js'), 'utf8');
code = code.replace(
  'const rawImages = {};',
  `const rawImages = new Proxy({}, { get: (_, key) => {
    if (String(key).includes('Blaster Bolt')) return global.__projImgMarker;
    if (String(key).includes('planets/')) return global.__planetImgMarker;
    return { tag: String(key), width: 30, height: 30 };
  } });`
);
code = code.replace('let app;', 'var app = global.app;');
code = code.replace(/init\(\)\.catch[\s\S]*$/, '');
global.__projImgMarker = projImgMarker;
global.__planetImgMarker = planetImgMarker;

const runCode = new Function(`
  ${code}
  return { setup, projectiles };
`);
const { setup, projectiles } = runCode();
setup();

const playerShip = global.window.playerShip;
const buildShip = global.window.buildShip;
const drawTargetView = global.window.drawTargetView;
const anvilHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Anvil');
const deltaHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Delta');
const hammerHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Hammer');
const bluePaint = paintsMod.FACTION_PAINTS.find((p) => p.name === 'Blue');
const redPaint = paintsMod.FACTION_PAINTS.find((p) => p.name === 'Red');

// 1. Test Ship Target: nearby NPC, nearby player ship, far NPC (culled), destroyed NPC (culled), nearby under/over projectiles, far projectile (culled)
global.window.ships.length = 0;
projectiles.length = 0;

const targetShip = buildShip(anvilHull, null, redPaint);
targetShip.sprite.position.set(500, 300);
targetShip.sprite.rotation = 0.25;
targetShip.data.bakedCanvas = { tag: 'target-ship-canvas', width: 32, height: 32 };

const nearNpc = buildShip(deltaHull, null, bluePaint);
nearNpc.sprite.position.set(520, 290); // (+20, -10) from target -> screen (110 + 44, 70 - 22) = (154, 48)
nearNpc.sprite.rotation = 1.1;
nearNpc.data.bakedCanvas = { tag: 'near-npc-canvas', width: 32, height: 32 };

const farNpc = buildShip(hammerHull, null, redPaint);
farNpc.sprite.position.set(1000, 300); // (+500, 0) -> outside frame
farNpc.data.bakedCanvas = { tag: 'far-npc-canvas', width: 32, height: 32 };

const destroyedNearNpc = buildShip(deltaHull, null, redPaint);
destroyedNearNpc.sprite.position.set(505, 305);
destroyedNearNpc.data.isDestroyed = true;
destroyedNearNpc.data.bakedCanvas = { tag: 'destroyed-npc-canvas', width: 32, height: 32 };

// Place player ship nearby as well: (-15, +12) -> screen (110 - 33, 70 + 26.4) = (77, 96.4)
playerShip.sprite.position.set(485, 312);
playerShip.sprite.rotation = -0.5;
playerShip.data.bakedCanvas = { tag: 'player-ship-canvas', width: 32, height: 32 };

global.window.ships.push(targetShip, nearNpc, farNpc, destroyedNearNpc);
global.window.currentTargetId = targetShip.data.id;

// Add under-projectile (+10, +5), over-projectile (-10, -8) with 0.5 fade alpha, and far projectile (+400, 0)
const nearProjUnder = {
  particle: { x: 510, y: 305, rotation: 0.7, alpha: 1.0 },
  sprite: { x: 510, y: 305, rotation: 0.7, alpha: 1.0 },
  img: 'img/weapons/Blaster Bolt.png',
  pivot: { x: 1, y: 1 },
  onTop: false,
  fadeFactor: 1.0,
};
const nearProjOver = {
  particle: { x: 490, y: 292, rotation: -0.4, alpha: 0.5 },
  sprite: { x: 490, y: 292, rotation: -0.4, alpha: 0.5 },
  img: 'img/weapons/Blaster Bolt.png',
  pivot: { x: 1, y: 1 },
  onTop: true,
  fadeFactor: 0.5,
};
const farProj = {
  particle: { x: 900, y: 300, rotation: 0, alpha: 1.0 },
  sprite: { x: 900, y: 300, rotation: 0, alpha: 1.0 },
  img: 'img/weapons/Blaster Bolt.png',
  pivot: { x: 1, y: 1 },
  onTop: true,
  fadeFactor: 1.0,
};
projectiles.push(nearProjUnder, nearProjOver, farProj);

drawTargetView();

const imageOps = targetDrawOps.filter((o) => o.op === 'drawImage');

// Verify target ship centered at (110, 70)
const targetDrawIdx = imageOps.findIndex((o) => o.img === targetShip.data.bakedCanvas);
assert(targetDrawIdx !== -1, 'Target ship must be drawn on target canvas');
assert(Math.abs(imageOps[targetDrawIdx].tx - 110) < 1e-6 && Math.abs(imageOps[targetDrawIdx].ty - 70) < 1e-6,
  'Target ship must be centered at (110, 70)');

// Verify nearby NPC drawn at exact zoomed offset (154, 48)
const nearNpcOp = imageOps.find((o) => o.img === nearNpc.data.bakedCanvas);
assert(nearNpcOp, 'Nearby NPC ship must be drawn on target canvas');
assert(Math.abs(nearNpcOp.tx - 154) < 1e-6 && Math.abs(nearNpcOp.ty - 48) < 1e-6,
  `Nearby NPC must render at (154, 48), got (${nearNpcOp.tx}, ${nearNpcOp.ty})`);
assert(Math.abs(nearNpcOp.rot - 1.1) < 1e-6, 'Nearby NPC must render with its live rotation');

// Verify nearby player ship drawn at (77, 96.4)
const playerOp = imageOps.find((o) => o.img === playerShip.data.bakedCanvas);
assert(playerOp, 'Nearby player ship must be drawn on target canvas');
assert(Math.abs(playerOp.tx - 77) < 1e-6 && Math.abs(playerOp.ty - 96.4) < 1e-6,
  `Nearby player ship must render at (77, 96.4), got (${playerOp.tx}, ${playerOp.ty})`);

// Verify far NPC and destroyed NPC are NOT drawn
assert(!imageOps.some((o) => o.img === farNpc.data.bakedCanvas), 'Far NPC outside target view bounds must NOT be drawn');
assert(!imageOps.some((o) => o.img === destroyedNearNpc.data.bakedCanvas), 'Destroyed NPC must NOT be drawn');

// Verify exactly 2 projectiles drawn (under + over), far projectile culled, and z-layer order preserved
const projOps = imageOps.filter((o) => o.img === projImgMarker);
assert.strictEqual(projOps.length, 2, `Expected 2 visible projectiles (under + over), got ${projOps.length}`);

const underProjIdx = imageOps.findIndex((o) => o.img === projImgMarker && Math.abs(o.tx - 132) < 1e-6 && Math.abs(o.ty - 81) < 1e-6);
const overProjIdx = imageOps.findIndex((o) => o.img === projImgMarker && Math.abs(o.tx - 88) < 1e-6 && Math.abs(o.ty - 52.4) < 1e-6);
assert(underProjIdx !== -1, 'Under-projectile must be drawn at (132, 81)');
assert(overProjIdx !== -1, 'Over-projectile must be drawn at (88, 52.4)');
assert(Math.abs(imageOps[overProjIdx].alpha - 0.5) < 1e-6, 'Fading projectile must render with its fade alpha (0.5)');
assert(underProjIdx < targetDrawIdx, 'Under-projectile must draw behind ships');
assert(overProjIdx > targetDrawIdx, 'Over-projectile must draw on top of ships');
console.log('✓ Ship target view renders nearby ships (including player) & projectiles with exact zoom, z-order, alpha, and culling');

// 2. Test Planet Target (zoom = 0.5): nearby ship & projectile visible over planet
const firstPlanet = global.window.planets[0];
assert(firstPlanet, 'System must have a planet');
firstPlanet.sprite.x = 2000;
firstPlanet.sprite.y = 2000;
nearNpc.sprite.position.set(2040, 1980); // (+40, -20) * 0.5 -> (110 + 20, 70 - 10) = (130, 60)
nearProjOver.particle.x = 1980;
nearProjOver.particle.y = 2020; // (-20, +20) * 0.5 -> (100, 80)
global.window.currentTargetId = firstPlanet.data.id;

drawTargetView();
const planetOps = targetDrawOps.filter((o) => o.op === 'drawImage');
const npcOnPlanet = planetOps.find((o) => o.img === nearNpc.data.bakedCanvas);
const projOnPlanet = planetOps.find((o) => o.img === projImgMarker && Math.abs(o.tx - 100) < 1e-6 && Math.abs(o.ty - 80) < 1e-6);
assert(npcOnPlanet && Math.abs(npcOnPlanet.tx - 130) < 1e-6 && Math.abs(npcOnPlanet.ty - 60) < 1e-6,
  'Planet target view must render nearby ship at 0.5x zoom offset (130, 60)');
assert(projOnPlanet, 'Planet target view must render nearby projectile at 0.5x zoom offset (100, 80)');
console.log('✓ Planet target view renders nearby ships and projectiles at 0.5x scale');

// 3. Test Wormhole Target (zoom = 0.5): nearby ship & projectile visible near wormhole
const firstWh = global.window.wormholes[0];
assert(firstWh, 'System must have a wormhole');
firstWh.sprite.x = -3000;
firstWh.sprite.y = -3000;
nearNpc.sprite.position.set(-2960, -3020); // (+40, -20) * 0.5 -> (130, 60)
nearProjOver.particle.x = -3020;
nearProjOver.particle.y = -2980; // (-20, +20) * 0.5 -> (100, 80)
global.window.currentTargetId = firstWh.data.id;

drawTargetView();
const whOps = targetDrawOps.filter((o) => o.op === 'drawImage');
const npcOnWh = whOps.find((o) => o.img === nearNpc.data.bakedCanvas);
const projOnWh = whOps.find((o) => o.img === projImgMarker && Math.abs(o.tx - 100) < 1e-6 && Math.abs(o.ty - 80) < 1e-6);
assert(npcOnWh && Math.abs(npcOnWh.tx - 130) < 1e-6 && Math.abs(npcOnWh.ty - 60) < 1e-6,
  'Wormhole target view must render nearby ship at 0.5x zoom offset (130, 60)');
assert(projOnWh, 'Wormhole target view must render nearby projectile at 0.5x zoom offset (100, 80)');
console.log('✓ Wormhole target view renders nearby ships and projectiles at 0.5x scale');

// 4. Test Ship Target passing by a Planet and a Wormhole (stellar objects rendered behind ships & projectiles, distant ones culled)
targetShip.sprite.position.set(500, 300);
nearNpc.sprite.position.set(5000, 5000); // move other NPC far away
playerShip.sprite.position.set(5000, 5000);
projectiles.length = 0;

// Place planet (+60, -20) from ship -> screen center (110 + 132, 70 - 44) = (242, 26), size = 200 * 2.2 = 440 -> dx = 22, dy = -194
firstPlanet.sprite.x = 560;
firstPlanet.sprite.y = 280;
firstPlanet.data.radius = 100;

// Move any other planets far away so only firstPlanet is visible
for (let i = 1; i < global.window.planets.length; i++) {
  global.window.planets[i].sprite.x = 9000;
  global.window.planets[i].sprite.y = 9000;
}

// Place wormhole (-40, +30) from ship -> screen center (110 - 88, 70 + 66) = (22, 136), core radius = 13 * (2.2 / 0.5) = 57.2
firstWh.sprite.x = 460;
firstWh.sprite.y = 330;
for (let i = 1; i < global.window.wormholes.length; i++) {
  global.window.wormholes[i].sprite.x = -9000;
  global.window.wormholes[i].sprite.y = -9000;
}

global.window.currentTargetId = targetShip.data.id;
drawTargetView();

const shipPassOps = targetDrawOps;
const planetImgIdx = shipPassOps.findIndex((o) => o.op === 'drawImage' && o.img === planetImgMarker);
const whCoreIdx = shipPassOps.findIndex((o) => o.op === 'arc' && Math.abs(o.x - 22) < 1e-6 && Math.abs(o.y - 136) < 1e-6 && Math.abs(o.r - 57.2) < 1e-6);
const targetShipOpIdx = shipPassOps.findIndex((o) => o.op === 'drawImage' && o.img === targetShip.data.bakedCanvas);

assert(planetImgIdx !== -1, 'Nearby planet must be drawn on target canvas when ship passes by');
assert(Math.abs(shipPassOps[planetImgIdx].dw - 440) < 1e-6 && Math.abs(shipPassOps[planetImgIdx].dh - 440) < 1e-6,
  `Nearby planet must draw at 440x440 (2*100*2.2), got ${shipPassOps[planetImgIdx].dw}x${shipPassOps[planetImgIdx].dh}`);
assert(Math.abs(shipPassOps[planetImgIdx].dx - 22) < 1e-6 && Math.abs(shipPassOps[planetImgIdx].dy - (-194)) < 1e-6,
  `Nearby planet top-left must be (22, -194), got (${shipPassOps[planetImgIdx].dx}, ${shipPassOps[planetImgIdx].dy})`);
assert(planetImgIdx < targetShipOpIdx, 'Nearby planet must draw BEHIND target ship');

assert(whCoreIdx !== -1, 'Nearby wormhole must be drawn at (22, 136) with scaled core radius 57.2 when ship passes by');
assert(whCoreIdx < targetShipOpIdx, 'Nearby wormhole must draw BEHIND target ship');

// Move both planet and wormhole far away -> neither should be drawn
firstPlanet.sprite.x = 8000;
firstWh.sprite.x = -8000;
drawTargetView();
assert(!targetDrawOps.some((o) => o.op === 'drawImage' && o.img === planetImgMarker), 'Distant planet must be culled from target canvas');
assert(!targetDrawOps.some((o) => o.op === 'arc' && Math.abs(o.r - 57.2) < 1e-6), 'Distant wormhole must be culled from target canvas');
console.log('✓ Ship target view renders nearby planets and wormholes behind ships at 2.2x scale and culls distant stellar objects');

console.log('\nALL TARGET CANVAS NEARBY SHIPS & PROJECTILES TESTS PASSED! 🎯🚀⚡');
