const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { performance: realPerf } = require('perf_hooks');

// Use true wall-clock timing for profiler measurements while advancing deterministic
// 60 FPS simulation time via global.performance.now()
globalThis.__realPerfNow = () => realPerf.now();

// Parse optional CLI flags for deep stress profiling:
//   node tests/test_performance_bottlenecks.js --stress
//   node tests/test_performance_bottlenecks.js --ships=50,200,500,1000 --frames=90
const args = process.argv.slice(2);
const isStress = args.includes('--stress');
let shipCounts = isStress ? [50, 200, 500, 1000] : [50, 150, 300];
let framesPerScenario = isStress ? 60 : 30;

for (const arg of args) {
  if (arg.startsWith('--ships=')) {
    const parsed = arg.slice('--ships='.length).split(',').map((s) => parseInt(s.trim(), 10)).filter((n) => n > 0);
    if (parsed.length > 0) shipCounts = parsed;
  } else if (arg.startsWith('--frames=')) {
    const n = parseInt(arg.slice('--frames='.length), 10);
    if (n > 0) framesPerScenario = n;
  }
}

// === Instrumented Headless DOM & PixiJS Mock Environment ===
const mockDomElements = new Map();
const windowListeners = new Map();

function createInstrumentedContext() {
  const counts = {
    totalOps: 0,
    drawImage: 0,
    arc: 0,
    fill: 0,
    stroke: 0,
    fillText: 0,
    beginPath: 0,
    saveRestore: 0,
  };
  return {
    counts,
    resetCounts() {
      for (const k of Object.keys(counts)) counts[k] = 0;
    },
    clearRect() { counts.totalOps++; },
    fillRect() { counts.totalOps++; },
    strokeRect() { counts.totalOps++; },
    beginPath() { counts.totalOps++; counts.beginPath++; },
    closePath() { counts.totalOps++; },
    arc() { counts.totalOps++; counts.arc++; },
    moveTo() { counts.totalOps++; },
    lineTo() { counts.totalOps++; },
    rect() { counts.totalOps++; },
    clip() { counts.totalOps++; },
    fill() { counts.totalOps++; counts.fill++; },
    stroke() { counts.totalOps++; counts.stroke++; },
    fillText() { counts.totalOps++; counts.fillText++; },
    setLineDash() { counts.totalOps++; },
    save() { counts.totalOps++; counts.saveRestore++; },
    restore() { counts.totalOps++; counts.saveRestore++; },
    translate() { counts.totalOps++; },
    scale() { counts.totalOps++; },
    rotate() { counts.totalOps++; },
    drawImage() { counts.totalOps++; counts.drawImage++; },
    getImageData(x, y, w, h) {
      return { data: new Uint8ClampedArray(Math.max(1, w) * Math.max(1, h) * 4) };
    },
    putImageData() {},
  };
}

function createMockElement(tagName, id = null) {
  const ctx = tagName === 'canvas' ? createInstrumentedContext() : null;
  const el = {
    tagName: String(tagName || 'div').toUpperCase(),
    id: id || '',
    className: '',
    textContent: '',
    innerHTML: '',
    value: '',
    src: '',
    disabled: false,
    width: id === 'target-canvas' ? 200 : (id === 'radar-canvas' ? 176 : 64),
    height: id === 'target-canvas' ? 160 : (id === 'radar-canvas' ? 176 : 64),
    style: {},
    children: [],
    _attrs: {},
    _listeners: new Map(),
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      toggle(c, force) {
        if (force === undefined) {
          if (this._set.has(c)) this._set.delete(c);
          else this._set.add(c);
        } else if (force) this._set.add(c);
        else this._set.delete(c);
      },
      contains(c) { return this._set.has(c); },
    },
    appendChild(child) { this.children.push(child); return child; },
    setAttribute(k, v) { this._attrs[k] = String(v); },
    getAttribute(k) { return this._attrs[k]; },
    addEventListener(type, fn) {
      if (!this._listeners.has(type)) this._listeners.set(type, []);
      this._listeners.get(type).push(fn);
    },
    blur() {},
    focus() {},
    getContext() { return ctx; },
    _ctx: ctx,
  };
  if (id) mockDomElements.set(id, el);
  return el;
}

for (const cid of ['radar-canvas', 'target-canvas', 'galaxy-map-canvas', 'pause-ship-preview-canvas', 'hail-ship-preview-canvas']) {
  createMockElement('canvas', cid);
}
for (const sid of ['body-select', 'engine-select', 'paint-select', 'strategy-select']) {
  createMockElement('select', sid);
}
createMockElement('div', 'game-container');
createMockElement('div', 'debug');

global.document = {
  getElementById(id) {
    if (!mockDomElements.has(id)) {
      return createMockElement(id.includes('canvas') ? 'canvas' : 'div', id);
    }
    return mockDomElements.get(id);
  },
  createElement(tag) { return createMockElement(tag); },
  body: createMockElement('body'),
  addEventListener() {},
};

global.window = {
  innerWidth: 1280,
  innerHeight: 800,
  addEventListener(type, fn) {
    if (!windowListeners.has(type)) windowListeners.set(type, []);
    windowListeners.get(type).push(fn);
  },
  requestAnimationFrame: () => 0,
};

let simNow = 10000;
global.performance = { now: () => simNow };

global.Image = class MockImage {
  constructor() { this.width = 30; this.height = 30; this._src = ''; }
  set src(val) { this._src = val; if (this.onload) setImmediate(() => this.onload()); }
  get src() { return this._src; }
};

class MockPoint {
  constructor(x = 0, y = 0) { this.x = x; this.y = y; }
  set(x, y) { this.x = x; this.y = y !== undefined ? y : x; }
}

class MockContainer {
  constructor() {
    this.children = [];
    this.position = new MockPoint(0, 0);
    this.pivot = new MockPoint(0, 0);
    this.scale = new MockPoint(1, 1);
    this.rotation = 0;
    this.visible = true;
    this.alpha = 1;
    this.parent = null;
  }
  get x() { return this.position.x; }
  set x(v) { this.position.x = v; }
  get y() { return this.position.y; }
  set y(v) { this.position.y = v; }
  addChild(child) {
    const idx = this.children.indexOf(child);
    if (idx !== -1) this.children.splice(idx, 1);
    child.parent = this;
    this.children.push(child);
    return child;
  }
  addChildAt(child, index) {
    const idx = this.children.indexOf(child);
    if (idx !== -1) this.children.splice(idx, 1);
    child.parent = this;
    this.children.splice(Math.max(0, Math.min(index, this.children.length)), 0, child);
    return child;
  }
  getChildIndex(child) { return this.children.indexOf(child); }
  removeChild(child) {
    const idx = this.children.indexOf(child);
    if (idx !== -1) this.children.splice(idx, 1);
    if (child) child.parent = null;
    return child;
  }
  destroy() {}
}

class MockSprite extends MockContainer {
  constructor(texture) {
    super();
    this.texture = texture || { width: 30, height: 30 };
  }
}

class MockGraphics extends MockContainer {
  constructor() {
    super();
    this.ops = 0;
  }
  clear() { this.ops++; return this; }
  circle() { this.ops++; return this; }
  rect() { this.ops++; return this; }
  moveTo() { this.ops++; return this; }
  lineTo() { this.ops++; return this; }
  fill() { this.ops++; return this; }
  stroke() { this.ops++; return this; }
}

class MockParticle {
  constructor(opts = {}) {
    this.texture = opts.texture || null;
    this.x = opts.x || 0;
    this.y = opts.y || 0;
    this.rotation = opts.rotation || 0;
    this.anchorX = opts.anchorX || 0.5;
    this.anchorY = opts.anchorY || 0.5;
    this.alpha = 1;
  }
}

class MockParticleContainer extends MockContainer {
  constructor() { super(); this.particles = []; }
  addParticle(p) { this.particles.push(p); return p; }
  removeParticle(p) {
    const idx = this.particles.indexOf(p);
    if (idx !== -1) this.particles.splice(idx, 1);
  }
}

global.PIXI = {
  Application: class MockApp {
    constructor() {
      this.stage = new MockContainer();
      this.canvas = createMockElement('canvas', 'pixi-canvas');
      this.renderer = { resize: () => {} };
      this.ticker = { add: () => {}, FPS: 60 };
    }
    async init() {}
  },
  Container: MockContainer,
  Sprite: MockSprite,
  Graphics: MockGraphics,
  Particle: MockParticle,
  ParticleContainer: MockParticleContainer,
  Texture: { from: (src) => ({ source: src, width: src && src.width ? src.width : 30, height: src && src.height ? src.height : 30 }) },
  Assets: {
    _cache: new Map(),
    async load(paths) { for (const p of paths) this._cache.set(p, { imgPath: p, width: 30, height: 30 }); },
    get(p) { return this._cache.get(p) || { imgPath: p, width: 30, height: 30 }; },
  },
};

require('../data/constants.js');
require('../data/keybindings.js');
require('../data/assets.js');
require('../data/paints.js');
require('../data/diplomacy.js');
require('../data/hulls.js');
require('../data/engines.js');
require('../data/outfits.js');
require('../data/weapons.js');
require('../data/goods.js');
require('../data/planets.js');
require('../data/systems.js');

const mainCode = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
const { projectiles } = new Function(`${mainCode}\nreturn { projectiles };`)();

function runBattleScenario(W, shipCount, numFrames) {
  const redPaint = W.FACTION_PAINTS.find((p) => p.name === 'Red');
  const bluePaint = W.FACTION_PAINTS.find((p) => p.name === 'Blue');
  W.setFactionRelation('Red', 'Blue', -100, 'war');

  // Clear previous scenario cleanly
  W.ships.length = 0;
  projectiles.length = 0;
  W.isGodMode = true;

  const player = W.playerShip;
  player.sprite.position.set(500, 300);
  player.data.vx = 0;
  player.data.vy = 0;

  // Measure spawn cost
  const tSpawn0 = realPerf.now();
  const half = Math.floor(shipCount / 2);
  W.spawnNpcShips(half, { paint: redPaint });
  W.spawnNpcShips(shipCount - half, { paint: bluePaint });
  const spawnMs = realPerf.now() - tSpawn0;

  // Cluster all ships INSIDE the visible viewport (within ~520x420 around player)
  // so ~100% of them are rendered on-screen AND actively engaged in weapon range!
  for (let i = 0; i < W.ships.length; i++) {
    const s = W.ships[i];
    const isRed = i < half;
    const angle = (i / Math.max(1, shipCount)) * Math.PI * 2;
    const ring = 40 + ((i * 37) % 180);
    const sideOffsetX = isRed ? -110 : 110;
    s.sprite.position.set(
      player.sprite.x + sideOffsetX + Math.cos(angle) * ring,
      player.sprite.y + Math.sin(angle) * ring
    );
    s.sprite.rotation = isRed ? Math.PI / 2 : -Math.PI / 2;
    s.data.vx = 0;
    s.data.vy = 0;
    s.data.shield = s.data.maxShield;
    s.data.energy = s.data.maxEnergy;
  }

  // Target a ship in the thick of the battle so Target Monitor renders nearby ships & bolts too
  W.currentTargetId = W.ships[0].data.id;

  // Warm up 15 frames so ships enter combat, acquire targets, and fill the air with projectiles
  W.setPerfProfiling(false);
  for (let f = 0; f < 15; f++) {
    simNow += 16.6667;
    W.gameLoop(1);
  }

  // Verify profiling stays inactive while disabled
  const disabledStats = W.getPerfStats();
  assert.strictEqual(disabledStats.enabled, false);

  // Reset counters and run measured frames
  const radarCtx = global.document.getElementById('radar-canvas')._ctx;
  const targetCtx = global.document.getElementById('target-canvas')._ctx;
  radarCtx.resetCounts();
  targetCtx.resetCounts();
  W.shieldGraphics.ops = 0;

  W.resetPerfStats();
  W.setPerfProfiling(true);

  let peakProjectiles = 0;
  for (let f = 0; f < numFrames; f++) {
    simNow += 16.6667;
    W.gameLoop(1);
    if (projectiles.length > peakProjectiles) peakProjectiles = projectiles.length;
  }

  const stats = W.getPerfStats();
  W.setPerfProfiling(false);

  return {
    shipCount,
    numFrames,
    spawnMs,
    peakProjectiles,
    stats,
    radarOpsPerFrame: radarCtx.counts.totalOps / numFrames,
    radarFillsPerFrame: radarCtx.counts.fill / numFrames,
    radarArcsPerFrame: radarCtx.counts.arc / numFrames,
    targetOpsPerFrame: targetCtx.counts.totalOps / numFrames,
    targetDrawImgPerFrame: targetCtx.counts.drawImage / numFrames,
    shieldGfxOpsPerFrame: W.shieldGraphics.ops / numFrames,
  };
}

function runTests() {
  const W = global.window;
  assert.strictEqual(typeof W.setPerfProfiling, 'function', 'window.setPerfProfiling must be exposed');
  assert.strictEqual(typeof W.resetPerfStats, 'function', 'window.resetPerfStats must be exposed');
  assert.strictEqual(typeof W.getPerfStats, 'function', 'window.getPerfStats must be exposed');

  console.log('\n====================================================================');
  console.log(`ON-SCREEN COMBAT PERFORMANCE BOTTLENECK PROFILE (${framesPerScenario} frames/run)`);
  console.log('====================================================================\n');

  const results = [];
  for (const n of shipCounts) {
    const res = runBattleScenario(W, n, framesPerScenario);
    results.push(res);

    // Core profiler sanity assertions
    assert.strictEqual(res.stats.frames, framesPerScenario, `Expected ${framesPerScenario} profiled frames`);
    assert(res.stats.phases.totalFrame.avgMs >= 0 && Number.isFinite(res.stats.phases.totalFrame.avgMs), 'totalFrame.avgMs must be finite');
    assert(res.stats.countersPerFrame.visibleShipsSum > n * 0.5, `Expected most of ${n} ships visible on-screen (got ${res.stats.countersPerFrame.visibleShipsSum.toFixed(1)})`);
    assert(res.peakProjectiles > 0, `Expected active combat projectiles for ${n} ships`);
    assert(res.stats.countersPerFrame.projectileCollisionChecks > 0, 'Expected projectile collision checks to be counted');
    assert(res.stats.countersPerFrame.fleetLeaderCalls >= 0 && Number.isFinite(res.stats.countersPerFrame.fleetLeaderCalls), 'fleetLeaderCalls must be finite and non-negative');
    assert(W.shieldParticleContainer, 'Shield overlay must use PixiJS ParticleContainer when ParticleContainer is available');
    assert.strictEqual(res.shieldGfxOpsPerFrame, 0, 'Shield overlay must perform 0 PIXI.Graphics vector rebuilds when ParticleContainer is active');
    assert(res.radarFillsPerFrame <= 12, `Radar ship dots must be batched by faction color (expected <= 12 fill() calls/frame, got ${res.radarFillsPerFrame.toFixed(1)})`);
  }

  // Print concise per-scenario summary table
  const phaseKeys = [
    'projectiles',
    'npcUpdate',
    'radar',
    'targetView',
    'overlayGraphics',
    'cullingAndStellar',
    'shieldsRegen',
    'playerUpdate',
    'statusUI',
  ];

  console.log('--- 1. Frame Time Breakdown (Avg ms / frame, 60 FPS budget = 16.67 ms) ---');
  const header = [
    'Ships'.padStart(5),
    'Vis'.padStart(5),
    'Projs'.padStart(6),
    'Total ms'.padStart(9),
    'Max ms'.padStart(8),
    'Proj ms'.padStart(8),
    'NPC ms'.padStart(8),
    'Radar'.padStart(7),
    'Target'.padStart(7),
    'Ovrly'.padStart(7),
    'Spawn ms'.padStart(9),
  ].join(' | ');
  console.log(header);
  console.log('-'.repeat(header.length));

  for (const r of results) {
    const p = r.stats.phases;
    const c = r.stats.countersPerFrame;
    const row = [
      String(r.shipCount).padStart(5),
      c.visibleShipsSum.toFixed(0).padStart(5),
      c.activeProjectilesSum.toFixed(0).padStart(6),
      p.totalFrame.avgMs.toFixed(3).padStart(9),
      p.totalFrame.maxMs.toFixed(2).padStart(8),
      p.projectiles.avgMs.toFixed(3).padStart(8),
      p.npcUpdate.avgMs.toFixed(3).padStart(8),
      p.radar.avgMs.toFixed(3).padStart(7),
      p.targetView.avgMs.toFixed(3).padStart(7),
      p.overlayGraphics.avgMs.toFixed(3).padStart(7),
      r.spawnMs.toFixed(1).padStart(9),
    ].join(' | ');
    console.log(row);
  }

  console.log('\n--- 2. Per-Frame Algorithmic & Render Operation Counts ---');
  const opHeader = [
    'Ships'.padStart(5),
    'Proj×Ship'.padStart(10),
    'CanHit'.padStart(9),
    'LeaderScan'.padStart(11),
    'HostileChk'.padStart(11),
    'FactionLkp'.padStart(11),
    'RadarOps'.padStart(9),
    'TgtImgs'.padStart(8),
    'ShldCir'.padStart(8),
    'PixiSpr'.padStart(8),
  ].join(' | ');
  console.log(opHeader);
  console.log('-'.repeat(opHeader.length));

  for (const r of results) {
    const c = r.stats.countersPerFrame;
    const row = [
      String(r.shipCount).padStart(5),
      Math.round(c.projectileCollisionChecks).toLocaleString().padStart(10),
      Math.round(c.canHitChecks).toLocaleString().padStart(9),
      Math.round(c.fleetLeaderScans).toLocaleString().padStart(11),
      Math.round(c.hostilityChecks).toLocaleString().padStart(11),
      Math.round(c.factionNameLookups).toLocaleString().padStart(11),
      Math.round(r.radarOpsPerFrame).toLocaleString().padStart(9),
      Math.round(r.targetDrawImgPerFrame).toLocaleString().padStart(8),
      Math.round(c.shieldCirclesDrawn).toLocaleString().padStart(8),
      Math.round(r.stats.scene.visibleShipChildSprites).toLocaleString().padStart(8),
    ].join(' | ');
    console.log(row);
  }

  // Rank bottlenecks on the largest tested ship count
  const largest = results[results.length - 1];
  const rankedPhases = phaseKeys
    .map((k) => ({ key: k, ...largest.stats.phases[k] }))
    .sort((a, b) => b.avgMs - a.avgMs);

  console.log(`\n--- 3. Top JS/Simulation Bottlenecks at N=${largest.shipCount} Ships Fighting On-Screen ---`);
  for (let i = 0; i < Math.min(5, rankedPhases.length); i++) {
    const rp = rankedPhases[i];
    console.log(`  #${i + 1} ${rp.key.padEnd(18)} ${rp.avgMs.toFixed(3)} ms/frame (${rp.pctOfFrame.toFixed(1)}% of JS frame, max ${rp.maxMs.toFixed(2)} ms)`);
  }

  if (results.length >= 2) {
    const first = results[0];
    const shipRatio = largest.shipCount / first.shipCount;
    const totalRatio = largest.stats.phases.totalFrame.avgMs / Math.max(1e-6, first.stats.phases.totalFrame.avgMs);
    const projRatio = largest.stats.phases.projectiles.avgMs / Math.max(1e-6, first.stats.phases.projectiles.avgMs);
    const npcRatio = largest.stats.phases.npcUpdate.avgMs / Math.max(1e-6, first.stats.phases.npcUpdate.avgMs);
    const empiricalExp = Math.log(Math.max(1e-6, totalRatio)) / Math.log(shipRatio);
    console.log(`\n--- 4. Scaling Analysis (${first.shipCount} -> ${largest.shipCount} ships = ${shipRatio.toFixed(1)}x) ---`);
    console.log(`  Total JS frame time scaled ${totalRatio.toFixed(1)}x (empirical ~O(N^${empiricalExp.toFixed(2)}))`);
    console.log(`  Projectiles phase scaled   ${projRatio.toFixed(1)}x`);
    console.log(`  NPC update phase scaled    ${npcRatio.toFixed(1)}x`);
  }

  // Verify peaceful factions with no hostiles present perform ZERO findNearestHostile scans
  const greenPaint = W.FACTION_PAINTS.find((p) => p.name === 'Green');
  const goldPaint = W.FACTION_PAINTS.find((p) => p.name === 'Gold');
  W.setFactionRelation('Green', 'Gold', 60, 'allies');
  W.ships.length = 0;
  projectiles.length = 0;
  W.isGodMode = true;
  W.spawnNpcShips(150, { paint: greenPaint });
  W.spawnNpcShips(150, { paint: goldPaint });
  W.resetPerfStats();
  W.setPerfProfiling(true);
  for (let f = 0; f < 10; f++) {
    simNow += 16.6667;
    W.gameLoop(1);
  }
  const peacefulStats = W.getPerfStats();
  W.setPerfProfiling(false);
  assert.strictEqual(
    peacefulStats.countersTotal.nearestHostileCalls,
    0,
    `300 peaceful ships with no hostiles present must perform 0 findNearestHostile scans, got ${peacefulStats.countersTotal.nearestHostileCalls}`
  );
  console.log(`✓ Peaceful-system regression check: 300 ships with no hostiles performed 0 findNearestHostile scans (${peacefulStats.phases.totalFrame.avgMs.toFixed(3)} ms/frame)`);

  // Verify resetPerfStats zeroes counters cleanly
  W.resetPerfStats();
  const cleared = W.getPerfStats();
  assert.strictEqual(cleared.frames, 0, 'resetPerfStats must reset frame count to 0');
  assert.strictEqual(cleared.countersTotal.projectileCollisionChecks, 0, 'resetPerfStats must clear counters');

  console.log('\n✓ Performance bottleneck profiler & scaling benchmark passed!');
}

setTimeout(() => {
  try {
    runTests();
    process.exit(0);
  } catch (err) {
    console.error('TEST FAILED:', err);
    process.exit(1);
  }
}, 50);
