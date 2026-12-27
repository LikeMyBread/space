'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Wormholes, Interstellar Travel, and Galaxy Map ---');

// 1. Verify index.html structure for Pause Tabs & Galaxy Map
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
assert(html.includes('id="pause-tab-controls"'), 'index.html must include #pause-tab-controls tab button');
assert(html.includes('id="pause-tab-map"'), 'index.html must include #pause-tab-map tab button');
assert(html.includes('id="pause-panel-controls"'), 'index.html must include #pause-panel-controls panel');
assert(html.includes('id="pause-panel-map"'), 'index.html must include #pause-panel-map panel');
assert(html.includes('id="galaxy-map-canvas"'), 'index.html must include #galaxy-map-canvas');
assert(html.includes('id="galaxy-map-viewport"'), 'index.html must include scrollable #galaxy-map-viewport');
assert(html.includes('id="galaxy-map-zoom-in"'), 'index.html must include #galaxy-map-zoom-in button');
assert(html.includes('id="galaxy-map-zoom-out"'), 'index.html must include #galaxy-map-zoom-out button');
assert(html.includes('id="galaxy-map-legend"'), 'index.html must include #galaxy-map-legend key to the right of the map');
assert(html.includes('class="map-main-row"'), 'index.html must lay out map canvas and faction key side by side');
assert(html.includes('id="galaxy-map-info"'), 'index.html must include #galaxy-map-info');
assert(html.includes('id="map-info-name"'), 'index.html must include #map-info-name');
assert(html.includes('Galaxy Map'), 'Pause modal must include Galaxy Map tab label');
assert(html.includes('Open Galaxy Map'), 'Controls tab must document the M shortcut for Galaxy Map');
assert(html.includes('data/systems.js'), 'index.html must load data/systems.js');
console.log('✓ index.html pause tabs, Galaxy Map elements, and scripts verified');

// 2. Verify data/systems.js topology & wormhole placement math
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

const { SYSTEMS_DATA, DEFAULT_SYSTEM_ID, getSystemById, computeWormholePosition } = systemsMod;
assert(Array.isArray(SYSTEMS_DATA) && SYSTEMS_DATA.length === 95, `SYSTEMS_DATA must define exactly 95 star systems (got ${SYSTEMS_DATA.length})`);
const startSys = getSystemById(DEFAULT_SYSTEM_ID);
assert(startSys, 'Starting system must exist');
assert(startSys.connections.length >= 2, 'Starting system must connect to at least 2 other systems');

// Verify unique IDs, 70 settled faction systems + 25 empty unclaimed systems, single-planet center majority, and global connectivity
const validFactionNames = new Set(paintsMod.FACTION_PAINTS.map((p) => p.name));
const systemsByFaction = new Map();
let settledCount = 0;
let emptyCount = 0;
let claimedEmptyCount = 0;
let unclaimedEmptyCount = 0;
let singleCenterPlanetCount = 0;
let multiPlanetCount = 0;
const seenIds = new Set();

for (const sys of SYSTEMS_DATA) {
  assert(!seenIds.has(sys.id), `Duplicate system id: ${sys.id}`);
  seenIds.add(sys.id);

  if (sys.isEmpty) {
    emptyCount++;
    assert(Array.isArray(sys.planets) && sys.planets.length === 0, `Empty system ${sys.id} must have 0 planets`);
    if (sys.faction !== null) {
      assert(validFactionNames.has(sys.faction), `Claimed empty system ${sys.id} must have a valid faction (got ${sys.faction})`);
      claimedEmptyCount++;
    } else {
      unclaimedEmptyCount++;
    }
  } else {
    settledCount++;
    assert(validFactionNames.has(sys.faction), `Settled system ${sys.id} must be controlled by a valid faction (got ${sys.faction})`);
    if (!systemsByFaction.has(sys.faction)) systemsByFaction.set(sys.faction, []);
    systemsByFaction.get(sys.faction).push(sys);

    assert(Array.isArray(sys.planets) && sys.planets.length >= 1, `Settled system ${sys.id} must have at least 1 planet`);
    if (sys.planets.length === 1) {
      assert.strictEqual(sys.planets[0].x, constantsMod.GAME_WIDTH / 2, `Single-planet system ${sys.id} planet must be centered horizontally`);
      assert.strictEqual(sys.planets[0].y, constantsMod.GAME_HEIGHT / 2, `Single-planet system ${sys.id} planet must be centered vertically`);
      singleCenterPlanetCount++;
    } else {
      multiPlanetCount++;
    }
  }
}

assert.strictEqual(settledCount, 70, `Galaxy must have 70 settled systems (got ${settledCount})`);
assert.strictEqual(emptyCount, 25, `Galaxy must have 25 empty systems (got ${emptyCount})`);
assert.strictEqual(claimedEmptyCount, 22, `22 empty systems bordered by a single claimed faction must be claimed (got ${claimedEmptyCount})`);
assert.strictEqual(unclaimedEmptyCount, 3, `3 multi-faction border empty systems must remain unclaimed (got ${unclaimedEmptyCount})`);
assert.strictEqual(getSystemById('frontier_w1').faction, 'Blue', 'frontier_w1 bordered only by Blue must be claimed by Blue');
assert.strictEqual(getSystemById('frontier_ne2').faction, 'Pink', 'frontier_ne2 surrounded by Pink-claimed systems must be claimed by Pink');
assert.strictEqual(getSystemById('rift_nw').faction, null, 'rift_nw bordered by Cyan and Purple must remain unclaimed');
assert.strictEqual(getSystemById('frontier_nw3').faction, null, 'frontier_nw3 bordered by Blue and Cyan must remain unclaimed');
assert.strictEqual(getSystemById('frontier_e2').faction, null, 'frontier_e2 bordered by Pink and Red must remain unclaimed');
assert(singleCenterPlanetCount >= 60, `Most settled systems must have a single centered planet (got ${singleCenterPlanetCount}/${settledCount})`);
assert(multiPlanetCount >= 4 && multiPlanetCount <= 10, `Multi-planet systems should be rare (got ${multiPlanetCount}/${settledCount})`);

// Verify entire 95-system graph is connected from DEFAULT_SYSTEM_ID
const globalVisited = new Set([DEFAULT_SYSTEM_ID]);
const globalQueue = [DEFAULT_SYSTEM_ID];
while (globalQueue.length > 0) {
  const cur = getSystemById(globalQueue.shift());
  for (const nxt of (cur.connections || [])) {
    if (!globalVisited.has(nxt)) {
      globalVisited.add(nxt);
      globalQueue.push(nxt);
    }
  }
}
assert.strictEqual(globalVisited.size, 95, `All 95 systems must form one connected galaxy (reached ${globalVisited.size})`);

// Verify equidistant spacing, core-to-outer wormhole gradient, inward empty systems (zero empty dead-ends), and inhabited outermost rim
const sortedByEllip = [...SYSTEMS_DATA].sort(
  (a, b) => Math.hypot(a.x / 720, a.y / 410) - Math.hypot(b.x / 720, b.y / 410)
);
const coreSlice = sortedByEllip.slice(0, 25);
const midBeltSlice = sortedByEllip.slice(25, 59);
const outerSlice = sortedByEllip.slice(59);
const avgEmptyFrac = (arr) => arr.filter((s) => s.isEmpty).length / arr.length;
const avgDeg = (arr) => arr.reduce((sum, s) => sum + s.connections.length, 0) / arr.length;
const avgNeighborDist = (arr) => arr.reduce((sum, s) => {
  const d = s.connections.reduce((ds, cid) => {
    const o = getSystemById(cid);
    return ds + Math.hypot(s.x - o.x, s.y - o.y);
  }, 0) / s.connections.length;
  return sum + d;
}, 0) / arr.length;

// Near-equidistant across core, mid-belt, and outer rim (within 20% of each other)
const coreDist = avgNeighborDist(coreSlice);
const outerDist = avgNeighborDist(outerSlice);
assert(
  Math.abs(outerDist - coreDist) / coreDist < 0.2,
  `Connected systems should be near-equidistant across the map (core=${coreDist.toFixed(1)}, outer=${outerDist.toFixed(1)})`
);

// Core density expressed via abundant wormholes and 0% empty systems; outer systems sparse with inward empty systems around/between them
assert.strictEqual(avgEmptyFrac(coreSlice), 0, `Core must contain 0 empty systems (got ${avgEmptyFrac(coreSlice).toFixed(2)})`);
assert(avgEmptyFrac(midBeltSlice) >= 0.5, `Mid-outer frontier belt must have abundant empty systems between core and rim (got ${avgEmptyFrac(midBeltSlice).toFixed(2)})`);
assert(avgDeg(coreSlice) >= avgDeg(outerSlice) * 2.0,
  `Core must have at least 2x as many wormholes per system as outer rim (core=${avgDeg(coreSlice).toFixed(2)}, outer=${avgDeg(outerSlice).toFixed(2)})`);
assert(avgDeg(outerSlice) <= 1.8, `Outer rim systems must be sparsely connected (avgDeg=${avgDeg(outerSlice).toFixed(2)})`);

// Verify trimmed planar hyperlanes (0 crossing edges) and counterclockwise spiral tendency from core to outer rim
const uniqueEdges = [];
const seenEdgeKeys = new Set();
for (const s of SYSTEMS_DATA) {
  for (const cid of s.connections) {
    const k = [s.id, cid].sort().join('--');
    if (seenEdgeKeys.has(k)) continue;
    seenEdgeKeys.add(k);
    uniqueEdges.push([s, getSystemById(cid)]);
  }
}
const ccwOrient = (A, B, C) => (C.y - A.y) * (B.x - A.x) > (B.y - A.y) * (C.x - A.x);
const segsCross = (A, B, C, D) => {
  if (A === C || A === D || B === C || B === D) return false;
  return (ccwOrient(A, C, D) !== ccwOrient(B, C, D)) && (ccwOrient(A, B, C) !== ccwOrient(A, B, D));
};
let edgeCrossings = 0;
for (let i = 0; i < uniqueEdges.length; i++) {
  for (let j = i + 1; j < uniqueEdges.length; j++) {
    if (segsCross(uniqueEdges[i][0], uniqueEdges[i][1], uniqueEdges[j][0], uniqueEdges[j][1])) {
      edgeCrossings++;
    }
  }
}
assert.strictEqual(edgeCrossings, 0, `Galaxy hyperlanes must be planar with 0 crossings (got ${edgeCrossings})`);
assert(uniqueEdges.length <= 135, `Trimmed galaxy should keep <= 135 hyperlane edges (got ${uniqueEdges.length})`);

// Shortest-path counterclockwise angular sweep from Spice to outer rim systems (canvas y-down: N -> W -> S -> E is +CCW)
const spParentFromStart = new Map();
const spVisitedFromStart = new Set([DEFAULT_SYSTEM_ID]);
const spQueueFromStart = [DEFAULT_SYSTEM_ID];
while (spQueueFromStart.length > 0) {
  const curId = spQueueFromStart.shift();
  const cur = getSystemById(curId);
  for (const nxtId of (cur.connections || [])) {
    if (!spVisitedFromStart.has(nxtId)) {
      spVisitedFromStart.add(nxtId);
      spParentFromStart.set(nxtId, curId);
      spQueueFromStart.push(nxtId);
    }
  }
}
let totalCcwSweepDeg = 0;
for (const outerSys of outerSlice) {
  const pathNodes = [];
  let curId = outerSys.id;
  while (curId) {
    pathNodes.push(getSystemById(curId));
    curId = spParentFromStart.get(curId);
  }
  pathNodes.reverse();
  let sweepRad = 0;
  for (let i = 1; i < pathNodes.length - 1; i++) {
    const u = pathNodes[i];
    const v = pathNodes[i + 1];
    if (Math.hypot(u.x, u.y) < 15 || Math.hypot(v.x, v.y) < 15) continue;
    const cross = u.x * v.y - u.y * v.x;
    const dot = u.x * v.x + u.y * v.y;
    sweepRad += Math.atan2(-cross, dot);
  }
  totalCcwSweepDeg += (sweepRad * 180) / Math.PI;
}
const avgCcwSweepDeg = totalCcwSweepDeg / outerSlice.length;
assert(
  avgCcwSweepDeg >= 20,
  `Paths from core to outer rim must follow a counterclockwise spiral on average (got ${avgCcwSweepDeg.toFixed(1)}°)`
);

// Outermost systems (all degree-1 dead-ends and extreme N/S/E/W rim nodes) must be inhabited, and every empty system must lie on a route between settled worlds
const emptyIds = new Set(SYSTEMS_DATA.filter((s) => s.isEmpty).map((s) => s.id));
for (const sys of SYSTEMS_DATA) {
  if (sys.isEmpty) {
    assert(sys.connections.length >= 2, `Empty system ${sys.id} must not be a dead-end (deg=${sys.connections.length})`);
  }
}
const minXSys = SYSTEMS_DATA.reduce((a, b) => (b.x < a.x ? b : a));
const maxXSys = SYSTEMS_DATA.reduce((a, b) => (b.x > a.x ? b : a));
const minYSys = SYSTEMS_DATA.reduce((a, b) => (b.y < a.y ? b : a));
const maxYSys = SYSTEMS_DATA.reduce((a, b) => (b.y > a.y ? b : a));
for (const ext of [minXSys, maxXSys, minYSys, maxYSys]) {
  assert(!ext.isEmpty, `Outermost extreme system ${ext.id} must be inhabited`);
}

// Every empty system must lie on at least one shortest path between two settled systems
const settledSysList = SYSTEMS_DATA.filter((s) => !s.isEmpty);
const emptyOnShortestPath = new Set();
for (const start of settledSysList) {
  const seen = new Set([start.id]);
  const parent = new Map();
  const q = [start.id];
  while (q.length > 0) {
    const curId = q.shift();
    const cur = getSystemById(curId);
    for (const nxtId of (cur.connections || [])) {
      if (!seen.has(nxtId)) {
        seen.add(nxtId);
        parent.set(nxtId, curId);
        q.push(nxtId);
      }
    }
  }
  for (const end of settledSysList) {
    if (end.id === start.id) continue;
    let curId = parent.get(end.id);
    while (curId && curId !== start.id) {
      if (emptyIds.has(curId)) emptyOnShortestPath.add(curId);
      curId = parent.get(curId);
    }
  }
}
assert.strictEqual(emptyOnShortestPath.size, 25, `All 25 empty systems must lie on shortest paths between settled worlds (got ${emptyOnShortestPath.size}/25)`);

// Verify every one of the 8 factions controls a contiguous regional territory (via same-faction + unclaimed empty corridors)
for (const fp of paintsMod.FACTION_PAINTS) {
  const owned = systemsByFaction.get(fp.name) || [];
  assert(owned.length >= 8, `Faction ${fp.name} must control at least 8 systems (got ${owned.length})`);
  const allowedIds = new Set([...owned.map((s) => s.id), ...emptyIds]);
  const visited = new Set([owned[0].id]);
  const q = [owned[0].id];
  while (q.length > 0) {
    const cur = getSystemById(q.shift());
    for (const nxt of (cur.connections || [])) {
      if (allowedIds.has(nxt) && !visited.has(nxt)) {
        visited.add(nxt);
        q.push(nxt);
      }
    }
  }
  const reachedOwned = owned.filter((s) => visited.has(s.id)).length;
  assert.strictEqual(reachedOwned, owned.length, `Faction ${fp.name} regional territory must be contiguous (visited ${reachedOwned}/${owned.length})`);
}
console.log(`✓ 95 systems verified (70 settled + 25 inward empty): equidistant spacing (~${coreDist.toFixed(0)} vs ${outerDist.toFixed(0)}), dense core wormholes (${avgDeg(coreSlice).toFixed(2)}) vs sparse rim (${avgDeg(outerSlice).toFixed(2)}), 25/25 empty systems on routes between inhabited worlds`);

for (const sys of SYSTEMS_DATA) {
  assert(sys.id && sys.name && typeof sys.x === 'number' && typeof sys.y === 'number', `System ${sys.id} must have id, name, x, y`);
  assert(Array.isArray(sys.connections) && sys.connections.length > 0, `System ${sys.id} must have wormhole connections`);
  for (const connId of sys.connections) {
    const other = getSystemById(connId);
    assert(other, `Connection ${sys.id} -> ${connId} must point to a valid system`);
    assert(other.connections.includes(sys.id), `Wormhole connection ${sys.id} <-> ${connId} must be bidirectional`);

    const whPos = computeWormholePosition(sys, other);
    assert(whPos, 'computeWormholePosition must return coordinates');
    const distFromCenter = Math.hypot(whPos.worldX, whPos.worldY);
    assert(
      Math.abs(distFromCenter - constantsMod.WORMHOLE_DISTANCE) <= constantsMod.WORMHOLE_DISTANCE_SCATTER + 1,
      `Wormhole ${sys.id} -> ${connId} distance (${distFromCenter.toFixed(1)}m) must be scattered around 10,000m`
    );

    const expectedAngle = Math.atan2(other.y - sys.y, other.x - sys.x);
    const actualAngle = Math.atan2(whPos.worldY, whPos.worldX);
    let angleDiff = actualAngle - expectedAngle;
    while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
    while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;
    assert(
      Math.abs(angleDiff) <= constantsMod.WORMHOLE_ANGLE_SCATTER + 0.001,
      `Wormhole ${sys.id} -> ${connId} must lie in the direction of ${connId} on the galaxy map`
    );
    assert.strictEqual(whPos.radius, 100, 'Wormhole radius must match planet size (100px)');
  }
}
console.log('✓ Galaxy topology bidirectional and wormholes placed ~10,000m in galaxy-map direction');

// 3. Mock DOM & PIXI for full integration tests with main.js
const mockElement = (id = '') => {
  const initialClasses = [];
  if (id === 'pause-modal' || id === 'planet-modal' || id === 'pause-panel-map') {
    initialClasses.push('hidden');
  }
  if (id === 'pause-tab-controls') {
    initialClasses.push('active');
  }
  const el = {
    id,
    style: {},
    children: [],
    _innerHTML: '',
    get innerHTML() { return this._innerHTML; },
    set innerHTML(v) { this._innerHTML = String(v); if (v === '') this.children = []; },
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
      if (this._listeners['click']) {
        for (const fn of this._listeners['click']) {
          fn({
            target: this,
            stopPropagation: () => {},
            clientX: evt.clientX != null ? evt.clientX : 0,
            clientY: evt.clientY != null ? evt.clientY : 0,
            ...evt,
          });
        }
      }
    },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: el.width, height: el.height }),
    appendChild(child) { this.children.push(child); return child; },
    getContext: function () {
      if (this._ctx) return this._ctx;
      const ops = [];
      this._ctx = {
        _ops: ops,
        clearRect: () => ops.push({ op: 'clearRect' }),
        fillRect: () => ops.push({ op: 'fillRect' }),
        beginPath: () => ops.push({ op: 'beginPath' }),
        arc: (x, y, r, sa, ea) => ops.push({ op: 'arc', x, y, r }),
        rect: () => ops.push({ op: 'rect' }),
        strokeRect: () => ops.push({ op: 'strokeRect' }),
        clip: () => ops.push({ op: 'clip' }),
        stroke: function () { ops.push({ op: 'stroke', strokeStyle: this.strokeStyle, lineWidth: this.lineWidth }); },
        fill: function () { ops.push({ op: 'fill', fillStyle: this.fillStyle }); },
        moveTo: (x, y) => ops.push({ op: 'moveTo', x, y }),
        lineTo: (x, y) => ops.push({ op: 'lineTo', x, y }),
        fillText: (text, x, y) => ops.push({ op: 'fillText', text, x, y }),
        save: () => ops.push({ op: 'save' }),
        restore: () => ops.push({ op: 'restore' }),
        translate: () => {},
        rotate: () => {},
        scale: () => {},
        drawImage: () => {},
        setLineDash: () => {},
        createRadialGradient: () => ({ addColorStop: () => {} }),
        createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
        getImageData: () => ({ data: new Uint8ClampedArray(400) }),
        putImageData: () => {},
        strokeStyle: '#ffffff',
        fillStyle: '#ffffff',
        lineWidth: 1,
        font: '',
        textAlign: 'start',
        textBaseline: 'alphabetic',
      };
      return this._ctx;
    },
    textContent: '',
    innerHTML: '',
    className: '',
    value: '',
    src: '',
    blur: () => {},
    width: id === 'galaxy-map-canvas' ? 632 : (id === 'radar-canvas' || id === 'target-canvas' ? 220 : 1000),
    height: id === 'galaxy-map-canvas' ? 295 : (id === 'radar-canvas' ? 200 : (id === 'target-canvas' ? 170 : 600)),
  };
  return el;
};

const domMap = new Map();
global.document = {
  getElementById: (id) => {
    if (!domMap.has(id)) domMap.set(id, mockElement(id));
    return domMap.get(id);
  },
  createElement: (tag) => mockElement(tag),
};

const windowListeners = {};
global.window = {
  addEventListener: (event, fn) => {
    if (!windowListeners[event]) windowListeners[event] = [];
    windowListeners[event].push(fn);
  },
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
  destroy() {
    this.children.length = 0;
  }
}

class MockSprite extends MockContainer {
  constructor(texture) {
    super();
    this.texture = texture;
    this.anchor = { x: 0.5, y: 0.5, set: (x, y) => { this.anchor.x = x; this.anchor.y = y != null ? y : x; } };
    this.tint = 0xffffff;
  }
}

class MockGraphics extends MockContainer {
  constructor() {
    super();
    this._drawCount = 0;
  }
  clear() { this._drawCount = 0; return this; }
  moveTo() { return this; }
  lineTo() { return this; }
  circle() { return this; }
  rect() { return this; }
  stroke() { this._drawCount++; return this; }
  fill() { this._drawCount++; return this; }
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
  Assets: {
    load: async () => {},
    get: () => ({ width: 200, height: 200 }),
  },
  Texture: {
    from: () => ({ width: 200, height: 200 }),
    WHITE: { width: 3, height: 3 },
  },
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
global.app.canvas.width = 1000;
global.app.canvas.height = 600;

const runCode = new Function(`
  ${code}
  return { setup, handleKeydown, pauseGame, unpauseGame, setPauseTab };
`);
const exp = runCode();
exp.setup();

function pressKey(codeVal, keyVal, keyCodeVal) {
  let prevented = false;
  exp.handleKeydown({
    target: { tagName: 'BODY' },
    code: codeVal,
    key: keyVal,
    keyCode: keyCodeVal,
    preventDefault: () => { prevented = true; },
  });
  return prevented;
}

const playerShip = global.window.playerShip;
const gameLoop = global.window.gameLoop;
const pauseModalEl = document.getElementById('pause-modal');
const controlsTabBtn = document.getElementById('pause-tab-controls');
const mapTabBtn = document.getElementById('pause-tab-map');
const controlsPanel = document.getElementById('pause-panel-controls');
const mapPanel = document.getElementById('pause-panel-map');
const mapCanvas = document.getElementById('galaxy-map-canvas');
const notifEl = document.getElementById('game-notification');
const fuelValEl = document.getElementById('fuel-val');
const systemNameEl = document.getElementById('status-system-name');

// 4. Test Wormholes Spawned & Shimmer Animation
console.log('Testing wormhole spawning, size, culling, and shimmer animation...');
const initialWormholes = global.window.wormholes;
assert.strictEqual(initialWormholes.length, startSys.connections.length, 'Wormhole count must match connected systems');

const firstWh = initialWormholes[0];
assert.strictEqual(firstWh.data.isWormhole, true, 'Wormhole data.isWormhole must be true');
assert.strictEqual(firstWh.data.radius, 100, 'Wormhole radius must match planet radius (100px)');
assert(firstWh.sprite._wormholeVisual, 'Wormhole must have shimmering visual sub-layers');
assert(firstWh.sprite._wormholeVisual.haloSprite, 'Wormhole must have haloSprite');
assert(firstWh.sprite._wormholeVisual.vortexSprite, 'Wormhole must have vortexSprite');
assert(firstWh.sprite._wormholeVisual.shimmerSprite, 'Wormhole must have shimmerSprite');
assert(firstWh.sprite._wormholeVisual.ringGraphics, 'Wormhole must have animated ringGraphics');

// Far away at ~10,000m -> should be culled on gameLoop
gameLoop(1);
assert.strictEqual(firstWh.sprite.visible, false, 'Wormhole at ~10,000m should be frustum-culled offscreen');

// Move wormhole into viewport and run gameLoop -> should animate shimmer & distortion rings
const savedX = firstWh.sprite.x;
const savedY = firstWh.sprite.y;
firstWh.sprite.x = 500;
firstWh.sprite.y = 300;
const prevVortexRot = firstWh.sprite._wormholeVisual.vortexSprite.rotation;
const prevShimmerRot = firstWh.sprite._wormholeVisual.shimmerSprite.rotation;
gameLoop(1);
assert.strictEqual(firstWh.sprite.visible, true, 'Wormhole inside viewport must be visible');
assert.notStrictEqual(firstWh.sprite._wormholeVisual.vortexSprite.rotation, prevVortexRot, 'Vortex layer must rotate to animate distortion');
assert.notStrictEqual(firstWh.sprite._wormholeVisual.shimmerSprite.rotation, prevShimmerRot, 'Shimmer layer must counter-rotate');
assert(firstWh.sprite._wormholeVisual.ringGraphics._drawCount >= 3, 'Distorted lensing rings must draw each visible frame');
firstWh.sprite.x = savedX;
firstWh.sprite.y = savedY;
console.log('✓ Wormholes spawn with planet-sized shimmering visuals, cull offscreen, and animate onscreen');

// 5. Test Pause Screen Tabs & "M" Key Shortcut
console.log('Testing Pause Screen tabs and M shortcut...');
assert.strictEqual(global.window.isGamePaused, false, 'Game starts unpaused');

// Verify browser-equivalent aliasing where window === globalThis does not cause recursion
globalThis.computeWormholePosition = global.window.computeWormholePosition;
global.window.drawGalaxyMap();

// Press M -> opens pause modal directly to Galaxy Map tab
const mPrevented = pressKey('KeyM', 'm', 77);
assert(mPrevented, 'M key should preventDefault');
assert.strictEqual(global.window.isGamePaused, true, 'Pressing M must pause the game');
assert.strictEqual(global.window.activePauseTab, 'map', 'Pressing M must open the Galaxy Map tab');
assert(!pauseModalEl.classList.contains('hidden'), 'Pause modal must be visible');
assert(!mapPanel.classList.contains('hidden'), 'Galaxy Map panel must be visible');
assert(controlsPanel.classList.contains('hidden'), 'Controls panel must be hidden when Map tab is active');
assert(mapTabBtn.classList.contains('active'), 'Galaxy Map tab button must be active');
assert(!controlsTabBtn.classList.contains('active'), 'Controls tab button must not be active');

// Verify Galaxy Map canvas rendered all system names
const mapTexts = mapCanvas.getContext('2d')._ops.filter((o) => o.op === 'fillText').map((o) => o.text);
for (const sys of SYSTEMS_DATA) {
  assert(mapTexts.includes(sys.name), `Galaxy Map must render system name "${sys.name}"`);
}
assert(mapTexts.includes('YOU ARE HERE'), 'Galaxy Map must mark current system');
assert(!mapTexts.some((t) => t.includes('~10km') || t.includes('WORMHOLES:')), 'Galaxy Map must not display removed Wormholes ~10km footer note');

// Switch to Controls tab via click
controlsTabBtn.click();
assert.strictEqual(global.window.activePauseTab, 'controls', 'Clicking Controls tab must activate controls');
assert(!controlsPanel.classList.contains('hidden'), 'Controls panel must be visible');
assert(mapPanel.classList.contains('hidden'), 'Map panel must be hidden');

// Press M while on Controls tab -> switches to Galaxy Map tab
pressKey('KeyM', 'm', 77);
assert.strictEqual(global.window.isGamePaused, true, 'Game stays paused when switching from Controls to Map with M');
assert.strictEqual(global.window.activePauseTab, 'map', 'Pressing M on Controls tab switches to Map tab');

// Press M while on Galaxy Map tab -> closes pause screen & unpauses
pressKey('KeyM', 'm', 77);
assert.strictEqual(global.window.isGamePaused, false, 'Pressing M again while on Map tab unpauses');
assert(pauseModalEl.classList.contains('hidden'), 'Pause modal must hide when unpaused');

// Press Escape -> opens pause modal to Controls tab
pressKey('Escape', 'Escape', 27);
assert.strictEqual(global.window.isGamePaused, true, 'Escape pauses the game');
assert.strictEqual(global.window.activePauseTab, 'controls', 'Escape opens Controls tab by default');
pressKey('Escape', 'Escape', 27);
assert.strictEqual(global.window.isGamePaused, false, 'Escape again unpauses');
console.log('✓ Pause modal Controls & Galaxy Map tabs and M/Escape shortcuts work seamlessly');

// 6. Test Radar & Target Monitor support for Wormholes
console.log('Testing wormhole radar plotting and target monitor...');
const allTargets = global.window.getAllTargets();
assert(allTargets.some((t) => t.data && t.data.isWormhole), 'getAllTargets must include wormholes');

const radarCanvas = document.getElementById('radar-canvas');
const radarCtx = radarCanvas.getContext('2d');
radarCtx._ops.length = 0;
global.window.drawRadar(1);
const purpleStrokes = radarCtx._ops.filter((o) => o.op === 'stroke' && o.strokeStyle === '#c084fc');
assert(purpleStrokes.length >= initialWormholes.length, 'Radar must plot each wormhole with purple hollow rings');

// Select wormhole as target and drawTargetView
global.window.currentTargetId = firstWh.data.id;
const targetCanvas = document.getElementById('target-canvas');
const targetCtx = targetCanvas.getContext('2d');
targetCtx._ops.length = 0;
global.window.drawTargetView();
const targetFillOps = targetCtx._ops.filter((o) => o.op === 'fillText');
const upperTargetOps = targetFillOps.filter((o) => o.y < 60);
const upperTargetTexts = upperTargetOps.map((o) => o.text);
const targetTexts = targetFillOps.map((o) => o.text);
assert.deepStrictEqual(
  upperTargetTexts,
  [`Target: Wormhole to ${firstWh.data.targetSystemName}`],
  `Upper targeting segment for wormhole must only show "Target: Wormhole to ${firstWh.data.targetSystemName}" (got ${JSON.stringify(upperTargetTexts)})`
);
assert.strictEqual(upperTargetOps[0].x, targetCanvas.width / 2, 'Wormhole target header text must be horizontally centered');
assert.strictEqual(upperTargetOps[0].y, 22, 'Wormhole target header text must be at y=22');
assert(!targetTexts.some((t) => t.includes('FEED:')), 'Target monitor must not display removed FEED: annotation');
console.log('✓ Wormholes render on radar and Target Monitor cleanly');

// 7. Test Entering a Wormhole via Landing Button (L) + Jump Fuel Consumption + System Transition
console.log('Testing wormhole entry via L key, jump fuel consumption, and system travel...');
assert.strictEqual(global.window.currentSystemId, DEFAULT_SYSTEM_ID, 'Player starts in default system');
const initialMaxFuel = playerShip.data.maxJumpFuel;
assert(initialMaxFuel >= 2, `Player starting hull must have at least 2 jump fuel cells (got ${initialMaxFuel})`);
assert.strictEqual(playerShip.data.jumpFuel, initialMaxFuel, 'Player starts with full jump fuel matching installed cells');

const targetDestId = firstWh.data.targetSystemId;
const targetDestName = firstWh.data.targetSystemName;

// Move player directly onto the wormhole (pivot overlap)
firstWh.sprite.x = playerShip.sprite.x + 20;
firstWh.sprite.y = playerShip.sprite.y - 15;

// Target the wormhole and press E (Interact) to enter
global.window.currentTargetId = firstWh.data.id;
pressKey('KeyE', 'e', 69);

assert.strictEqual(global.window.currentSystemId, targetDestId, `Entering wormhole must transport player to ${targetDestId}`);
assert.strictEqual(playerShip.data.jumpFuel, initialMaxFuel - 1, `Entering wormhole must consume 1 unit of jump fuel (${initialMaxFuel} -> ${initialMaxFuel - 1})`);
assert.strictEqual(fuelValEl.textContent, `${initialMaxFuel - 1} / ${initialMaxFuel}`, 'HUD jump fuel display must reflect consumed fuel');
assert.strictEqual(systemNameEl.textContent, targetDestName, 'HUD system name must update to new system');
assert(notifEl.textContent.includes(targetDestName), 'Notification must announce arrival in destination system');

// Verify player emerged at the return wormhole leading back to DEFAULT_SYSTEM_ID
const returnWh = global.window.wormholes.find((w) => w.data.targetSystemId === DEFAULT_SYSTEM_ID);
assert(returnWh, 'Destination system must contain a return wormhole back to starting system');
const distToReturnWh = Math.hypot(returnWh.sprite.x - playerShip.sprite.x, returnWh.sprite.y - playerShip.sprite.y);
assert(distToReturnWh < 1, `Player must emerge at the return wormhole (dist=${distToReturnWh})`);

// Verify ship automatically faces the center of the new system and emerges at maximum speed
const toCenterX = -returnWh.data.worldX;
const toCenterY = -returnWh.data.worldY;
const toCenterLen = Math.hypot(toCenterX, toCenterY);
const expectedHeading = Math.atan2(toCenterX, -toCenterY);
let headingDiff = playerShip.sprite.rotation - expectedHeading;
while (headingDiff > Math.PI) headingDiff -= 2 * Math.PI;
while (headingDiff < -Math.PI) headingDiff += 2 * Math.PI;
assert(Math.abs(headingDiff) < 1e-6, `Ship rotation must face system center on wormhole exit (diff=${headingDiff})`);

const exitSpeed = Math.hypot(playerShip.data.vx, playerShip.data.vy);
assert(
  Math.abs(exitSpeed - playerShip.data.maxSpeed) < 1e-4,
  `Ship must emerge at maximum speed (${playerShip.data.maxSpeed}), got ${exitSpeed}`
);
const velAlignment = (playerShip.data.vx * toCenterX + playerShip.data.vy * toCenterY) / (exitSpeed * toCenterLen);
assert(velAlignment > 0.9999, `Ship velocity must point directly toward system center (alignment=${velAlignment})`);

// Verify orientShipForWormholeExit works for any ship and respects updated maxSpeed
const testNpc = global.window.buildShip(null, null, paintsMod.FACTION_PAINTS[1]);
global.window.orientShipForWormholeExit(testNpc, 0, -5000);
assert(Math.abs(testNpc.sprite.rotation) < 1e-6, 'Ship facing North center must have rotation 0');
assert(Math.abs(testNpc.data.vx) < 1e-6 && Math.abs(testNpc.data.vy + testNpc.data.maxSpeed) < 1e-4, 'Ship facing North must travel North at maxSpeed');

// Test insufficient jump fuel blocks wormhole entry
playerShip.data.jumpFuel = 0;
global.window.currentTargetId = returnWh.data.id;
pressKey('KeyE', 'e', 69);
assert.strictEqual(global.window.currentSystemId, targetDestId, 'Cannot enter wormhole with 0 jump fuel');
assert.strictEqual(playerShip.data.jumpFuel, 0, 'Jump fuel must remain 0');
assert(
  notifEl.textContent.toLowerCase().includes('jump fuel'),
  `Expected insufficient fuel notification, got "${notifEl.textContent}"`
);

// Test landing on a settled destination planet and buying jump fuel via Refuel button
const settledPlanet = global.window.planets.find((p) => p.data && p.data.settled) || global.window.planets[0];
assert(settledPlanet && settledPlanet.data.settled, 'Destination system must have a settled planet for refueling');
settledPlanet.sprite.x = playerShip.sprite.x;
settledPlanet.sprite.y = playerShip.sprite.y;
playerShip.data.vx = 0;
playerShip.data.vy = 0;
// Target settled planet and press E (Interact) to land
global.window.currentTargetId = settledPlanet.data.id;
pressKey('KeyE', 'e', 69);
assert.strictEqual(global.window.isLanded, true, 'Player should land on destination planet');
const refuelBtn = document.getElementById('planet-refuel-btn');
assert(!refuelBtn.classList.contains('hidden'), 'Refuel button must be visible on settled planet');
const creditsBeforeRefuel = playerShip.data.credits;
refuelBtn.click();
assert.strictEqual(playerShip.data.jumpFuel, 1, 'Clicking Refuel button on settled planet purchases 1 unit of jump fuel');
assert.strictEqual(playerShip.data.credits, creditsBeforeRefuel - settledPlanet.data.fuelPrice, 'Refueling deducts planet fuelPrice from credits');
global.window.departPlanet();

// Jump back through return wormhole to starting system
returnWh.sprite.x = playerShip.sprite.x;
returnWh.sprite.y = playerShip.sprite.y;
settledPlanet.sprite.x = playerShip.sprite.x + 5000;
global.window.currentTargetId = returnWh.data.id;
pressKey('KeyE', 'e', 69);
assert.strictEqual(global.window.currentSystemId, DEFAULT_SYSTEM_ID, 'Player can jump back to starting system');
assert.strictEqual(playerShip.data.jumpFuel, 0, 'Return jump consumes 1 unit of jump fuel');

console.log('✓ Wormhole entry consumes 1 jump fuel, blocks at 0 fuel, and transitions smoothly between systems');

// 8. Verify faction-colored map nodes, claimed/unclaimed empty-circle styling, and right-side Faction Key legend
const legendEl = document.getElementById('galaxy-map-legend');
assert(legendEl, '#galaxy-map-legend must exist');
const mapOpsForEmpty = mapCanvas.getContext('2d')._ops;
mapOpsForEmpty.length = 0;
global.window.drawGalaxyMap();
for (const sys of SYSTEMS_DATA) {
  if (sys.faction) {
    const fp = paintsMod.FACTION_PAINTS.find((p) => p.name === sys.faction);
    assert.strictEqual(global.window.getSystemFactionColor(sys), fp.hex,
      `Claimed system ${sys.id} must use faction ${sys.faction} hex (${fp.hex})`);
  } else {
    assert.strictEqual(global.window.getSystemFactionColor(sys), sys.starColor,
      `Unclaimed empty system ${sys.id} must use muted empty starColor (${sys.starColor})`);
  }
}
// Verify claimed empty systems draw as hollow circles stroked in their faction's color
const blueHex = paintsMod.FACTION_PAINTS.find((p) => p.name === 'Blue').hex;
const pinkHex = paintsMod.FACTION_PAINTS.find((p) => p.name === 'Pink').hex;
assert(
  mapOpsForEmpty.some((o) => o.op === 'stroke' && o.strokeStyle === blueHex),
  `Claimed empty Blue systems must render as hollow circles stroked in Blue (${blueHex})`
);
assert(
  mapOpsForEmpty.some((o) => o.op === 'stroke' && o.strokeStyle === pinkHex),
  `Claimed empty Pink systems must render as hollow circles stroked in Pink (${pinkHex})`
);

assert(legendEl.children.length >= 2, 'Faction key legend must render title and faction list');
const legendList = legendEl.children[1];
assert.strictEqual(legendList.children.length, paintsMod.FACTION_PAINTS.length + 1,
  `Faction key must list all ${paintsMod.FACTION_PAINTS.length} factions plus Unclaimed`);
const emptyLegendItem = legendList.children[legendList.children.length - 1];
assert.strictEqual(emptyLegendItem.children[1].textContent, '3', 'Unclaimed legend count must equal 3');
const totalLegendCount = legendList.children.reduce((sum, item) => sum + Number(item.children[1].textContent), 0);
assert.strictEqual(totalLegendCount, 95, `Faction Key counts must sum to 95 total systems (got ${totalLegendCount})`);

// Verify highlighted system description mentions industries present in settled systems (and none in empty systems)
const mapDescEl = document.getElementById('map-info-desc');
assert(
  mapDescEl.textContent.includes('Industries: Ice Harvesting (Water Ice), Ore Mining (Raw Ore), Exotic Crystal Mining (Exotic Crystals).'),
  `Spice map description must list direct extraction industries as (output) (got "${mapDescEl.textContent}")`
);
// 1-input industry (smelting): (input -> output)
const ironholdSys = getSystemById('ironhold');
const ironholdSummary = global.window.formatSystemIndustriesSummary(ironholdSys);
assert(
  ironholdSummary.includes('Industry: Orbital Smelting (Raw Ore -> Refined Metals).'),
  `1-input industry must use (input -> output) format (got "${ironholdSummary}")`
);
// 2-input industry (consumer_manufacturing on Meridian): (input1 + input2 -> output)
const meridianSys = getSystemById('meridian');
const meridianInd = goodsMod.getIndustryById(meridianSys.planets[0].industry);
const meridianInputs = meridianInd.inputs.map((inp) => goodsMod.getGoodById(inp.goodId).name).join(' + ');
const meridianOut = goodsMod.getGoodById(meridianInd.outputGoodId).name;
const meridianSummary = global.window.formatSystemIndustriesSummary(meridianSys);
assert(
  meridianSummary === `Industry: ${meridianInd.name} (${meridianInputs} -> ${meridianOut}).`,
  `2-input industry must use (input1 + input2 -> output) format (got "${meridianSummary}")`
);
const emptySysSummary = global.window.formatSystemIndustriesSummary(getSystemById('rift_nw'));
assert.strictEqual(emptySysSummary, '', 'Empty system must have empty industry summary');

console.log('✓ Galaxy Map colors settled systems by faction, distinguishes empty systems, lists Empty / Unclaimed (25), and displays system industries in descriptions');

// 9. Verify slowly expanding & contracting white ring around the current system
const getCurrentSystemRingRadius = global.window.getCurrentSystemRingRadius;
assert.strictEqual(typeof getCurrentSystemRingRadius, 'function', 'getCurrentSystemRingRadius must be exposed');
const rStart = getCurrentSystemRingRadius(0);
const rQuarter = getCurrentSystemRingRadius(650);
const rPeak = getCurrentSystemRingRadius(1300);
const rContract = getCurrentSystemRingRadius(2600);
assert(rStart < rQuarter && rQuarter < rPeak, `Current system ring must expand smoothly (${rStart} < ${rQuarter} < ${rPeak})`);
assert(Math.abs(rContract - rStart) < 1e-6, 'Current system ring must contract back to initial radius over one cycle');

// Verify drawGalaxyMap draws the pulsing white ring at the current timestamp (scaled by default 100% = 2x view uiScale 1.35)
const expectedUiScale = 1.35;
const mapCtxOps = mapCanvas.getContext('2d')._ops;
mapCtxOps.length = 0;
global.window.drawGalaxyMap(0);
const arcAtStart = mapCtxOps.some((o) => o.op === 'arc' && Math.abs(o.r - rStart * expectedUiScale) < 1e-3);
mapCtxOps.length = 0;
global.window.drawGalaxyMap(1300);
const arcAtPeak = mapCtxOps.some((o) => o.op === 'arc' && Math.abs(o.r - rPeak * expectedUiScale) < 1e-3);
assert(arcAtStart && arcAtPeak, 'drawGalaxyMap must render the white current-system circle at its pulsing radius');
console.log(`✓ Current system white circle smoothly expands (${rStart}px -> ${rPeak}px) and contracts while on Galaxy Map`);

// 10. Verify clickable Zoom In / Zoom Out buttons (50%–200%, default 100% = 1360x720) and centering on player's location
const zoomInBtn = document.getElementById('galaxy-map-zoom-in');
const zoomOutBtn = document.getElementById('galaxy-map-zoom-out');
const zoomLevelEl = document.getElementById('galaxy-map-zoom-level');
const mapViewport = document.getElementById('galaxy-map-viewport');
mapViewport.clientWidth = 680;
mapViewport.clientHeight = 360;
mapViewport.scrollLeft = 0;
mapViewport.scrollTop = 0;

assert.strictEqual(global.window.galaxyMapZoom, 1.0, 'Galaxy map zoom starts at 1.0 (100%)');
assert.strictEqual(zoomLevelEl.textContent, '100%', 'Default zoom label reads 100%');
assert.strictEqual(mapCanvas.width, 1360, 'Default 100% canvas width is 1360px (equivalent to previous 200%)');
assert.strictEqual(mapCanvas.height, 720, 'Default 100% canvas height is 720px (equivalent to previous 200%)');
assert.strictEqual(zoomOutBtn.disabled, false, 'Zoom out button starts enabled at 100% (min is 50%)');
assert.strictEqual(zoomInBtn.disabled, false, 'Zoom in button starts enabled at 100% (max is 200%)');

// Opening Galaxy Map via M centers the viewport on the player's current system
pressKey('KeyM', 'm', 77);
const curSysObj = getSystemById(global.window.currentSystemId);
const projAtDefault = global.window.getGalaxyMapProjection(mapCanvas.width, mapCanvas.height);
const curPt = projAtDefault.toCanvas(curSysObj.x, curSysObj.y);
const expectedScrollX = Math.max(0, Math.min(mapCanvas.width - 680, Math.round(curPt.cx - 340)));
const expectedScrollY = Math.max(0, Math.min(mapCanvas.height - 360, Math.round(curPt.cy - 180)));
assert(Math.abs(mapViewport.scrollLeft - expectedScrollX) <= 1,
  `Opening Galaxy Map must center horizontally on player system (got ${mapViewport.scrollLeft}, expected ${expectedScrollX})`);
assert(Math.abs(mapViewport.scrollTop - expectedScrollY) <= 1,
  `Opening Galaxy Map must center vertically on player system (got ${mapViewport.scrollTop}, expected ${expectedScrollY})`);
pressKey('KeyM', 'm', 77); // close map

// Also verify centering works when the player is in an off-center outer system
const savedSysId = global.window.currentSystemId;
global.window.loadSystem('lumina');
mapViewport.scrollLeft = 0;
mapViewport.scrollTop = 0;
pressKey('KeyM', 'm', 77);
const luminaSys = getSystemById('lumina');
const luminaPt = projAtDefault.toCanvas(luminaSys.x, luminaSys.y);
const expLuminaX = Math.max(0, Math.min(mapCanvas.width - 680, Math.round(luminaPt.cx - 340)));
const expLuminaY = Math.max(0, Math.min(mapCanvas.height - 360, Math.round(luminaPt.cy - 180)));
assert(Math.abs(mapViewport.scrollLeft - expLuminaX) <= 1,
  `Opening Galaxy Map in outer system must scroll horizontally to center player (got ${mapViewport.scrollLeft}, expected ${expLuminaX})`);
assert(Math.abs(mapViewport.scrollTop - expLuminaY) <= 1,
  `Opening Galaxy Map in outer system must scroll vertically to center player (got ${mapViewport.scrollTop}, expected ${expLuminaY})`);
pressKey('KeyM', 'm', 77); // close map
global.window.loadSystem(savedSysId);

// Zoom in from 100% -> 125% -> 150%
zoomInBtn.click();
assert.strictEqual(global.window.galaxyMapZoom, 1.25, 'Clicking + zooms in to 1.25x');
assert.strictEqual(zoomLevelEl.textContent, '125%', 'Zoom label updates to 125%');
assert.strictEqual(mapCanvas.width, 1700, 'Canvas width scales to 1700px at 125%');
assert.strictEqual(mapCanvas.height, 900, 'Canvas height scales to 900px at 125%');

zoomInBtn.click();
assert.strictEqual(global.window.galaxyMapZoom, 1.5, 'Second + click zooms to 1.5x');
assert.strictEqual(mapCanvas.width, 2040, 'Canvas width scales to 2040px at 150%');

// Zoom out down to 50% (full-galaxy overview = 680x360)
zoomOutBtn.click();
assert.strictEqual(global.window.galaxyMapZoom, 1.25, 'Clicking - zooms back to 1.25x');
zoomOutBtn.click();
assert.strictEqual(global.window.galaxyMapZoom, 1.0, 'Clicking - returns to 1.0x (100%)');
zoomOutBtn.click();
assert.strictEqual(global.window.galaxyMapZoom, 0.75, 'Clicking - zooms out to 0.75x (75%)');
zoomOutBtn.click();
assert.strictEqual(global.window.galaxyMapZoom, 0.5, 'Clicking - zooms out to min 0.5x (50%)');
assert.strictEqual(mapCanvas.width, 680, 'Canvas width scales to 680px overview at 50%');
assert.strictEqual(mapCanvas.height, 360, 'Canvas height scales to 360px overview at 50%');
assert.strictEqual(zoomOutBtn.disabled, true, 'Zoom out disables at min zoom (50%)');

// Clamp at max zoom (200% = 2720x1440)
global.window.setGalaxyMapZoom(5.0);
assert.strictEqual(global.window.galaxyMapZoom, 2.0, 'Zoom clamps at max 2.0x (200%)');
assert.strictEqual(mapCanvas.width, 2720, 'Canvas width scales to 2720px at max 200%');
assert.strictEqual(zoomInBtn.disabled, true, 'Zoom in disables at max zoom (200%)');
global.window.setGalaxyMapZoom(1.0);
console.log('✓ Galaxy Map zoom (50%–200%, default 100% = 1360x720) and automatic centering on player location verified');
console.log('\n--- All Wormhole & Galaxy Map tests passed! ---');
