const assert = require('assert');
const fs = require('fs');
const path = require('path');

// === Minimal Headless DOM & PixiJS Mock Environment ===
const mockDomElements = new Map();
const windowListeners = new Map();

function createMockContext() {
  const calls = [];
  return {
    calls,
    clearRect: () => {},
    fillRect: () => {},
    strokeRect: () => {},
    beginPath: () => {},
    closePath: () => {},
    arc: () => {},
    moveTo: () => {},
    lineTo: () => {},
    rect: () => {},
    clip: () => {},
    fill: () => {},
    stroke: () => {},
    fillText: () => {},
    setLineDash: () => {},
    save: () => { calls.push({ op: 'save' }); },
    restore: () => { calls.push({ op: 'restore' }); },
    translate: (x, y) => { calls.push({ op: 'translate', x, y }); },
    scale: (x, y) => { calls.push({ op: 'scale', x, y }); },
    rotate: (r) => { calls.push({ op: 'rotate', r }); },
    drawImage: (img, x, y, w, h) => { calls.push({ op: 'drawImage', img, x, y, w, h }); },
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w) * Math.max(1, h) * 4) }),
    putImageData: () => {},
  };
}

function createMockElement(tagName, id = null) {
  const ctx = tagName === 'canvas' ? createMockContext() : null;
  const el = {
    tagName: String(tagName || 'div').toUpperCase(),
    id: id || '',
    className: '',
    textContent: '',
    innerHTML: '',
    value: '',
    src: '',
    disabled: false,
    width: id === 'target-canvas' ? 200 : (id === 'radar-canvas' ? 200 : 64),
    height: id === 'target-canvas' ? 160 : (id === 'radar-canvas' ? 200 : 64),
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
        } else if (force) {
          this._set.add(c);
        } else {
          this._set.delete(c);
        }
      },
      contains(c) { return this._set.has(c); },
    },
    appendChild(child) {
      this.children.push(child);
      return child;
    },
    setAttribute(k, v) { this._attrs[k] = String(v); },
    getAttribute(k) { return this._attrs[k]; },
    addEventListener(type, fn) {
      if (!this._listeners.has(type)) this._listeners.set(type, []);
      this._listeners.get(type).push(fn);
    },
    dispatch(type, event = {}) {
      const fns = this._listeners.get(type) || [];
      for (const fn of fns) {
        fn({ target: this, blur: () => {}, stopPropagation: () => {}, preventDefault: () => {}, ...event });
      }
    },
    blur() {},
    focus() {},
    getContext() { return ctx; },
    _ctx: ctx,
  };
  if (id) mockDomElements.set(id, el);
  return el;
}

const mockCanvasIds = ['radar-canvas', 'target-canvas', 'galaxy-map-canvas', 'pause-ship-preview-canvas', 'hail-ship-preview-canvas'];
for (const cid of mockCanvasIds) createMockElement('canvas', cid);
createMockElement('select', 'body-select');
createMockElement('select', 'engine-select');
createMockElement('select', 'paint-select');
createMockElement('select', 'strategy-select');
createMockElement('div', 'game-container');
createMockElement('div', 'debug');

global.document = {
  getElementById(id) {
    if (!mockDomElements.has(id)) {
      return createMockElement(id.includes('canvas') ? 'canvas' : 'div', id);
    }
    return mockDomElements.get(id);
  },
  createElement(tag) {
    return createMockElement(tag);
  },
  body: createMockElement('body'),
  addEventListener() {},
};

global.window = {
  innerWidth: 1024,
  innerHeight: 768,
  addEventListener(type, fn) {
    if (!windowListeners.has(type)) windowListeners.set(type, []);
    windowListeners.get(type).push(fn);
  },
  dispatch(type, event = {}) {
    const fns = windowListeners.get(type) || [];
    for (const fn of fns) fn({ preventDefault: () => {}, ...event });
  },
  requestAnimationFrame: () => 0,
};

let fakeNow = 10000;
global.performance = { now: () => fakeNow };

// Track images loaded by preloadRawImages
const loadedImageRegistry = new Map();
global.Image = class MockImage {
  constructor() {
    this.width = 20;
    this.height = 20;
    this._src = '';
    this.onload = null;
    this.onerror = null;
  }
  set src(val) {
    this._src = val;
    loadedImageRegistry.set(val, this);
    if (this.onload) setImmediate(() => this.onload());
  }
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
  getChildIndex(child) {
    return this.children.indexOf(child);
  }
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
    this.texture = texture || { width: 20, height: 20 };
  }
}

class MockGraphics extends MockContainer {
  clear() { return this; }
  circle() { return this; }
  rect() { return this; }
  moveTo() { return this; }
  lineTo() { return this; }
  fill() { return this; }
  stroke() { return this; }
}

const spawnedParticles = [];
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
  constructor() {
    super();
    this.particles = [];
  }
  addParticle(p) {
    this.particles.push(p);
    spawnedParticles.push(p);
    return p;
  }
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
  Texture: { from: (src) => ({ source: src, width: src && src.width ? src.width : 20, height: src && src.height ? src.height : 20 }) },
  Assets: {
    _cache: new Map(),
    async load(paths) {
      for (const p of paths) {
        this._cache.set(p, { imgPath: p, width: 20, height: 20 });
      }
    },
    get(p) {
      return this._cache.get(p) || { imgPath: p, width: 20, height: 20 };
    },
  },
};

// Load all data scripts in the same order as index.html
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

// Execute main.js
const mainCode = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
const { projectiles } = new Function(`${mainCode}\nreturn { projectiles };`)();

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function runTests() {
  console.log('=== Light Blaster Turret Test Suite ===');

  const W = global.window;
  assert(W && W.WEAPONS_DATA && W.WEAPONS_DATA.light_blaster_turret, 'WEAPONS_DATA.light_blaster_turret must be exposed');
  assert(W.ASSET_PATHS.includes('img/weapons/Blaster Turret.png'), 'ASSET_PATHS must include img/weapons/Blaster Turret.png');

  // 1. Verify Light Blaster Turret data specification & property inheritance
  const lb = W.WEAPONS_DATA.light_blaster;
  const turret = W.WEAPONS_DATA.light_blaster_turret;
  assert.strictEqual(turret.name, 'Light Blaster Turret');
  assert.strictEqual(turret.img, 'img/weapons/Blaster Turret.png');
  assert.strictEqual(turret.mountType, W.WEAPON_MOUNT_TYPES.TURRET);
  assert.strictEqual(turret.isTurret, true);
  assert.deepStrictEqual(turret.attachmentPoint, { x: 9, y: 10 });
  assert.deepStrictEqual(turret.projectileOrigin, { x: 9, y: 1 });
  assert.strictEqual(turret.damage, lb.damage);
  assert.strictEqual(turret.fireRate, lb.fireRate);
  assert.strictEqual(turret.energyCost, lb.energyCost);
  assert.strictEqual(turret.inaccuracy, lb.inaccuracy);
  assert.strictEqual(turret.durationVariability, lb.durationVariability);
  assert.strictEqual(turret.fadeStart, lb.fadeStart);
  assert.strictEqual(turret.rating, lb.rating);
  assert.strictEqual(turret.size, lb.size);
  assert.deepStrictEqual(turret.projectile, lb.projectile);
  assert.notStrictEqual(turret.projectile, lb.projectile, 'projectile config should be a cloned object, not shared reference');
  console.log('✓ 1. Light Blaster Turret imports all Light Blaster stats with Blaster Turret.png, attachmentPoint (9,10), projectileOrigin (9,1)');

  // 2. Verify Avocado 75% Light Blaster Turret / 25% Light Blaster generation
  const avocadoHull = W.HULLS_DATA.find((h) => h.name === 'Avocado');
  const anvilHull = W.HULLS_DATA.find((h) => h.name === 'Anvil');
  const stdEngine = W.ENGINES_DATA.find((e) => e.name === 'thruster');
  const redPaint = W.FACTION_PAINTS.find((p) => p.name === 'Red');
  const bluePaint = W.FACTION_PAINTS.find((p) => p.name === 'Blue');

  const origRandom = Math.random;
  try {
    // Deterministic boundary checks
    Math.random = () => 0.0;
    const avoLow = W.buildShip(avocadoHull, stdEngine, redPaint);
    assert.strictEqual(avoLow.data.weapons[0].weapon.name, 'Light Blaster Turret', 'Math.random() = 0.0 must produce Light Blaster Turret');

    Math.random = () => 0.7499;
    const avoBelow = W.buildShip(avocadoHull, stdEngine, redPaint);
    assert.strictEqual(avoBelow.data.weapons[0].weapon.name, 'Light Blaster Turret', 'Math.random() = 0.7499 must produce Light Blaster Turret');

    Math.random = () => 0.75;
    const avoAt = W.buildShip(avocadoHull, stdEngine, redPaint);
    assert.strictEqual(avoAt.data.weapons[0].weapon.name, 'Light Blaster', 'Math.random() = 0.75 must produce Light Blaster');

    Math.random = () => 0.99;
    const avoHigh = W.buildShip(avocadoHull, stdEngine, redPaint);
    assert.strictEqual(avoHigh.data.weapons[0].weapon.name, 'Light Blaster', 'Math.random() = 0.99 must produce Light Blaster');

    // Non-Avocado hulls must NEVER generate a turret
    Math.random = () => 0.0;
    const anvilShip = W.buildShip(anvilHull, stdEngine, redPaint);
    assert(anvilShip.data.weapons.every((s) => s.weapon.name === 'Light Blaster'), 'Anvil must only generate fixed Light Blasters');
  } finally {
    Math.random = origRandom;
  }

  // Statistical check across 2,000 Avocado spawns
  let turretCount = 0;
  let fixedCount = 0;
  const SAMPLES = 2000;
  for (let i = 0; i < SAMPLES; i++) {
    const wList = W.getDefaultWeaponsForHull(avocadoHull);
    assert.strictEqual(wList.length, 1);
    if (wList[0].weapon === turret) turretCount++;
    else if (wList[0].weapon === lb) fixedCount++;
    else assert.fail(`Unexpected weapon on Avocado: ${wList[0].weapon.name}`);
  }
  const turretRatio = turretCount / SAMPLES;
  assert.strictEqual(turretCount + fixedCount, SAMPLES);
  assert(
    turretRatio >= 0.70 && turretRatio <= 0.80,
    `Expected Avocado turret ratio near 0.75, got ${turretRatio.toFixed(4)} (${turretCount}/${SAMPLES})`
  );
  console.log(`✓ 2. Avocado generates with ~75% Light Blaster Turret / ~25% Light Blaster (observed ${(turretRatio * 100).toFixed(1)}% over ${SAMPLES} samples)`);

  // 3. Verify turret sprite attachment & cleanup on hull switch
  const turretAvocado = W.buildShip(avocadoHull, stdEngine, redPaint, [{
    weapon: turret,
    hardpoint: avocadoHull.hardpoints[0],
    lastFired: -Infinity,
  }]);
  const slot0 = turretAvocado.data.weapons[0];
  assert(slot0.turretSprite, 'Turret weapon slot must have a live turretSprite attached');
  assert(turretAvocado.sprite.children.includes(slot0.turretSprite), 'turretSprite must be a child of ship.sprite');
  assert.strictEqual(slot0.turretSprite.pivot.x, 9, 'turretSprite pivot.x must match attachmentPoint.x (9)');
  assert.strictEqual(slot0.turretSprite.pivot.y, 10, 'turretSprite pivot.y must match attachmentPoint.y (10)');
  assert.strictEqual(slot0.turretSprite.position.x, avocadoHull.hardpoints[0].location.x, 'turretSprite x must match hardpoint location.x (15)');
  assert.strictEqual(slot0.turretSprite.position.y, avocadoHull.hardpoints[0].location.y, 'turretSprite y must match hardpoint location.y (20)');
  assert.strictEqual(slot0.turretSprite.texture.imgPath, 'img/weapons/Blaster Turret.png', 'turretSprite must use Blaster Turret.png texture');
  console.log('✓ 3. Turret sprite is dynamically attached with pivot (9,10) at hardpoint (15,20)');

  // 4. Verify Player turret rotates to intercept targeted ship, does NOT auto-fire, and fires along turret angle on fire button
  const bodySelect = global.document.getElementById('body-select');
  try {
    Math.random = () => 0.1; // Force turret on Avocado
    bodySelect.value = 'Avocado';
    bodySelect.dispatch('change');
  } finally {
    Math.random = origRandom;
  }

  const player = W.playerShip;
  assert.strictEqual(player.data.hull.name, 'Avocado');
  assert.strictEqual(player.data.weapons[0].weapon.name, 'Light Blaster Turret', 'Player Avocado should have Light Blaster Turret');
  assert(player.data.weapons[0].turretSprite, 'Player Avocado must have live turretSprite');

  // Position player facing North (rotation = 0), stationary
  player.sprite.position.set(500, 400);
  player.sprite.rotation = 0;
  player.data.vx = 0;
  player.data.vy = 0;
  player.data.energy = player.data.maxEnergy;

  // Clear existing NPCs and spawn a moving target East of the player, moving South (vy = +40)
  W.ships.length = 0;
  const targetNpc = W.buildShip(anvilHull, stdEngine, bluePaint);
  targetNpc.sprite.position.set(650, 400); // 150px due East
  targetNpc.sprite.rotation = Math.PI;
  targetNpc.data.vx = 0;
  targetNpc.data.vy = 40; // Moving South
  W.ships.push(targetNpc);

  // Target the NPC
  W.currentTargetId = targetNpc.data.id;
  assert.strictEqual(W.getCurrentTarget(), targetNpc);

  // Clear projectiles
  projectiles.length = 0;

  // Step 1 frame WITHOUT pressing fire button
  W.gameLoop(1);

  const playerTurretSlot = player.data.weapons[0];
  const expectedLead = W.getLeadSolution(player, targetNpc, 1.0, turret);
  assert(
    Math.abs(normalizeAngle(playerTurretSlot.turretWorldRotation - expectedLead.aimAngle)) < 0.02,
    `Player turret must aim at lead intercept (${expectedLead.aimAngle.toFixed(3)}), got ${playerTurretSlot.turretWorldRotation.toFixed(3)}`
  );
  // Target is East (PI/2) moving South (+y), so intercept must lead clockwise past PI/2 (> PI/2)
  assert(
    playerTurretSlot.turretLocalRotation > Math.PI / 2,
    `Turret must lead ahead of moving target (> PI/2), got ${playerTurretSlot.turretLocalRotation.toFixed(3)}`
  );
  assert.strictEqual(
    playerTurretSlot.turretSprite.rotation,
    playerTurretSlot.turretLocalRotation,
    'turretSprite.rotation must mirror turretLocalRotation'
  );
  assert.strictEqual(projectiles.length, 0, 'Player turret must NOT auto-fire without fire button pressed');

  // Now press Space (fire button) with deterministic 0-spread Math.random() = 0.5
  fakeNow += 2000;
  try {
    Math.random = () => 0.5; // 0 inaccuracy spread
    // Lock hull heading to West (-PI/2) while target is East (+PI/2) to prove shot fires along TURRET angle, not HULL heading
    player.sprite.rotation = -Math.PI / 2;
    W.updateShipTurrets(player, targetNpc);
    const turretWorldBeforeShot = playerTurretSlot.turretWorldRotation;
    const expectedLocal = normalizeAngle(turretWorldBeforeShot - player.sprite.rotation);
    assert(Math.abs(normalizeAngle(playerTurretSlot.turretLocalRotation - expectedLocal)) < 1e-6);

    W.fireShipWeapons(player);
    assert.strictEqual(projectiles.length, 1, 'Pressing fire must fire the player turret');
    const p = projectiles[0];

    // Verify projectile velocity direction matches turretWorldBeforeShot (East-Southeast), NOT hull heading (West)
    const projAngle = Math.atan2(p.vx, -p.vy);
    assert(
      Math.abs(normalizeAngle(projAngle - turretWorldBeforeShot)) < 1e-4,
      `Projectile travel angle (${projAngle.toFixed(4)}) must match turretWorldRotation (${turretWorldBeforeShot.toFixed(4)}), not hull (-PI/2)`
    );

    // Verify projectile spawn position comes from rotated projectileOrigin (9,1) relative to attachmentPoint (9,10) -> 9px forward along turretWorldRotation from hardpoint world pos
    const hp = playerTurretSlot.hardpoint;
    const hullRot = player.sprite.rotation;
    const hpRelX = hp.location.x - player.sprite.pivot.x;
    const hpRelY = hp.location.y - player.sprite.pivot.y;
    const hpWorldX = player.sprite.x + (hpRelX * Math.cos(hullRot) - hpRelY * Math.sin(hullRot));
    const hpWorldY = player.sprite.y + (hpRelX * Math.sin(hullRot) + hpRelY * Math.cos(hullRot));
    const muzzleDist = 9; // attachmentPoint (9,10) -> projectileOrigin (9,1) = (0, -9)
    const expectedSpawnX = hpWorldX + Math.sin(turretWorldBeforeShot) * muzzleDist;
    const expectedSpawnY = hpWorldY - Math.cos(turretWorldBeforeShot) * muzzleDist;
    const pNode = p.particle || p.sprite;
    assert(
      Math.hypot(pNode.x - expectedSpawnX, pNode.y - expectedSpawnY) < 1e-4,
      `Projectile spawn (${pNode.x.toFixed(3)}, ${pNode.y.toFixed(3)}) must match rotated turret muzzle (${expectedSpawnX.toFixed(3)}, ${expectedSpawnY.toFixed(3)})`
    );
  } finally {
    Math.random = origRandom;
  }

  // Targeting a planet or clearing target resets player turret to forward (0)
  W.currentTargetId = null;
  W.updateShipTurrets(player, null);
  assert.strictEqual(playerTurretSlot.turretLocalRotation, 0, 'Clearing target must reset turret to forward (0)');
  assert.strictEqual(playerTurretSlot.turretSprite.rotation, 0, 'Clearing target must reset turretSprite rotation to 0');
  if (W.planets && W.planets.length > 0) {
    W.updateShipTurrets(player, W.planets[0]);
    assert.strictEqual(playerTurretSlot.turretLocalRotation, 0, 'Targeting a planet must keep turret forward (0)');
  }
  console.log('✓ 4. Player turret tracks moving ship intercept, respects fire button, fires from rotated (9,1) muzzle, and resets when no ship is targeted');

  // 5. Verify NPC turret tracks intercept even when out of range, does NOT fire out of range, and fires once in range even when hull faces away!
  projectiles.length = 0;
  fakeNow += 2000;

  // Ensure Red and Blue are at war so they are hostile
  W.setFactionRelation('Red', 'Blue', -80, 'war');

  const npcAvocado = W.buildShip(avocadoHull, stdEngine, redPaint, [{
    weapon: turret,
    hardpoint: avocadoHull.hardpoints[0],
    lastFired: -Infinity,
  }]);
  npcAvocado.sprite.position.set(200, 400);
  npcAvocado.sprite.rotation = -Math.PI / 2; // Facing West (completely AWAY from target!)
  npcAvocado.data.vx = 0;
  npcAvocado.data.vy = 0;
  npcAvocado.data.combatStrategy = 'turn_fight';
  npcAvocado.data.energy = npcAvocado.data.maxEnergy;

  const npcVictim = W.buildShip(anvilHull, stdEngine, bluePaint);
  npcVictim.sprite.position.set(800, 400); // 600px East (well OUT of 315px blaster range!)
  npcVictim.sprite.rotation = Math.PI / 2;
  npcVictim.data.vx = 0;
  npcVictim.data.vy = 30;
  npcAvocado.data.combatTarget = npcVictim;

  // 5a. Out of range: turret MUST point toward intercept, MUST NOT fire
  W.updateNpcCombat(npcAvocado, 1, 1 * (60 / 1000), [player, npcAvocado, npcVictim]);
  const npcSlot = npcAvocado.data.weapons[0];
  const expectedOutRangeLead = W.getLeadSolution(npcAvocado, npcVictim, 1.0, turret);
  assert.strictEqual(npcSlot.turretInRange, false, 'NPC turret should report turretInRange = false at 600px');
  assert(
    Math.abs(normalizeAngle(npcSlot.turretWorldRotation - expectedOutRangeLead.aimAngle)) < 0.05,
    'NPC turret must still point at target intercept while out of range'
  );
  assert.strictEqual(projectiles.length, 0, 'NPC turret must NOT fire while out of range');

  // 5b. Move target into range (180px East) while keeping NPC Avocado hull pointed AWAY (West, -PI/2)
  // Using turn_fight in front aspect means the hull maneuvers toward rear and is NOT aligned with target
  fakeNow += 2000;
  npcAvocado.sprite.position.set(200, 400);
  npcAvocado.sprite.rotation = -Math.PI / 2; // Facing West (180 deg away from East target)
  npcAvocado.data.vx = 0;
  npcAvocado.data.vy = 0;
  npcVictim.sprite.position.set(380, 400); // 180px East (well inside 315px range)
  npcVictim.data.vx = 0;
  npcVictim.data.vy = 25;

  try {
    Math.random = () => 0.5; // zero spread
    W.updateNpcCombat(npcAvocado, 1, 1 * (60 / 1000), [player, npcAvocado, npcVictim]);
  } finally {
    Math.random = origRandom;
  }

  assert.strictEqual(npcSlot.turretInRange, true, 'NPC turret should report turretInRange = true at 180px');
  assert.strictEqual(projectiles.length, 1, 'NPC turret MUST fire once target is in range, even when hull is not facing target');
  const npcProj = projectiles[0];
  const npcProjAngle = Math.atan2(npcProj.vx - npcAvocado.data.vx, -(npcProj.vy - npcAvocado.data.vy));
  assert(
    Math.abs(normalizeAngle(npcProjAngle - npcSlot.turretWorldRotation)) < 0.05,
    `NPC turret shot direction (${npcProjAngle.toFixed(3)}) must match turretWorldRotation (${npcSlot.turretWorldRotation.toFixed(3)})`
  );
  // Confirm hull is still facing away from target (~West), proving turret fired independently of hull heading
  const hullToTargetDiff = Math.abs(normalizeAngle(npcSlot.turretWorldRotation - npcAvocado.sprite.rotation));
  assert(hullToTargetDiff > Math.PI / 2, 'NPC hull should still be facing away from target while turret fires');
  console.log('✓ 5. NPC turret tracks intercept while out of range without firing, and fires along intercept once in range even when hull faces away');

  // 6. Verify Target Monitor draws the live turret image rotated to turretLocalRotation
  W.ships.push(npcAvocado);
  W.currentTargetId = npcAvocado.data.id;
  const targetCanvas = global.document.getElementById('target-canvas');
  targetCanvas._ctx.calls.length = 0;
  W.drawTargetView();

  const turretImgObj = loadedImageRegistry.get('img/weapons/Blaster Turret.png');
  assert(turretImgObj, 'Blaster Turret.png must be preloaded in rawImages');
  const turretDrawCall = targetCanvas._ctx.calls.find((c) => c.op === 'drawImage' && c.img === turretImgObj);
  assert(turretDrawCall, 'Target Monitor must draw the Light Blaster Turret image');
  assert.strictEqual(turretDrawCall.x, -9, 'Target Monitor turret draw x must offset by -attachmentPoint.x (-9)');
  assert.strictEqual(turretDrawCall.y, -10, 'Target Monitor turret draw y must offset by -attachmentPoint.y (-10)');
  const turretRotateCall = targetCanvas._ctx.calls.find(
    (c) => c.op === 'rotate' && Math.abs(normalizeAngle(c.r - npcSlot.turretLocalRotation)) < 1e-6
  );
  assert(turretRotateCall, 'Target Monitor must rotate the turret to its live turretLocalRotation');
  console.log('✓ 6. Target Monitor renders live rotated Light Blaster Turret sprite');

  // 7. Switching hull away from Avocado cleans up old turret sprites
  bodySelect.value = 'Anvil';
  bodySelect.dispatch('change');
  assert.strictEqual(player.data.hull.name, 'Anvil');
  assert.strictEqual(player.data.turretSprites.length, 0, 'Switching to Anvil must leave 0 turretSprites');
  assert(!player.sprite.children.includes(playerTurretSlot.turretSprite), 'Old turretSprite must be removed from player container on hull change');
  console.log('✓ 7. Switching hull away from Avocado cleanly removes old turret sprite');

  // 8. Verify Boat has two Light Turret hardpoints at (12,11) and (21,11) with 75% paired turrets / 25% paired fixed Light Blasters
  const boatHull = W.HULLS_DATA.find((h) => h.name === 'Boat');
  assert(boatHull, 'Boat hull must exist');
  assert.strictEqual(boatHull.hardpoints.length, 2, 'Boat must have 2 hardpoints');
  assert.strictEqual(boatHull.hardpoints[0].rating, 'Light Turret');
  assert.strictEqual(boatHull.hardpoints[1].rating, 'Light Turret');
  assert.strictEqual(boatHull.hardpoints[0].allowsTurret, true);
  assert.strictEqual(boatHull.hardpoints[1].allowsTurret, true);
  assert.deepStrictEqual(boatHull.hardpoints[0].location, { x: 12, y: 11 }, 'Boat hardpoint 1 must be at (12, 11)');
  assert.deepStrictEqual(boatHull.hardpoints[1].location, { x: 21, y: 11 }, 'Boat hardpoint 2 must be at (21, 11)');

  try {
    Math.random = () => 0.0;
    const boatTurretLow = W.buildShip(boatHull, stdEngine, redPaint);
    assert.strictEqual(boatTurretLow.data.weapons.length, 2);
    assert.strictEqual(boatTurretLow.data.weapons[0].weapon.name, 'Light Blaster Turret');
    assert.strictEqual(boatTurretLow.data.weapons[1].weapon.name, 'Light Blaster Turret');
    assert.strictEqual(boatTurretLow.data.turretSprites.length, 2, 'Turret Boat must attach 2 live turret sprites');
    assert.strictEqual(boatTurretLow.data.weapons[0].turretSprite.position.x, 12);
    assert.strictEqual(boatTurretLow.data.weapons[0].turretSprite.position.y, 11);
    assert.strictEqual(boatTurretLow.data.weapons[1].turretSprite.position.x, 21);
    assert.strictEqual(boatTurretLow.data.weapons[1].turretSprite.position.y, 11);
    assert.strictEqual(boatTurretLow.data.weapons[0].turretSprite.pivot.x, 9);
    assert.strictEqual(boatTurretLow.data.weapons[0].turretSprite.pivot.y, 10);
    assert.strictEqual(boatTurretLow.data.weapons[1].turretSprite.pivot.x, 9);
    assert.strictEqual(boatTurretLow.data.weapons[1].turretSprite.pivot.y, 10);

    // Verify both Boat turrets track target simultaneously
    boatTurretLow.sprite.position.set(400, 400);
    boatTurretLow.sprite.rotation = 0;
    W.updateShipTurrets(boatTurretLow, targetNpc);
    assert(boatTurretLow.data.weapons[0].turretLocalRotation > 0, 'Boat turret 1 must rotate toward target');
    assert.strictEqual(
      boatTurretLow.data.weapons[1].turretLocalRotation,
      boatTurretLow.data.weapons[0].turretLocalRotation,
      'Both Boat turrets must track target intercept'
    );

    Math.random = () => 0.7499;
    const boatTurretBelow = W.buildShip(boatHull, stdEngine, redPaint);
    assert(boatTurretBelow.data.weapons.every((s) => s.weapon.name === 'Light Blaster Turret'), 'Boat at random=0.7499 must have 2 Light Blaster Turrets');

    Math.random = () => 0.75;
    const boatFixedAt = W.buildShip(boatHull, stdEngine, redPaint);
    assert.strictEqual(boatFixedAt.data.weapons.length, 2);
    assert(boatFixedAt.data.weapons.every((s) => s.weapon.name === 'Light Blaster'), 'Boat at random=0.75 must have 2 fixed Light Blasters');
    assert.strictEqual(boatFixedAt.data.turretSprites.length, 0, 'Fixed-weapon Boat must attach 0 turret sprites');
  } finally {
    Math.random = origRandom;
  }

  let boatBothTurrets = 0;
  let boatBothFixed = 0;
  let boatMixed = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const bw = W.getDefaultWeaponsForHull(boatHull);
    assert.strictEqual(bw.length, 2);
    const w0 = bw[0].weapon;
    const w1 = bw[1].weapon;
    if (w0 === turret && w1 === turret) boatBothTurrets++;
    else if (w0 === lb && w1 === lb) boatBothFixed++;
    else boatMixed++;
  }
  assert.strictEqual(boatMixed, 0, 'Boat must NEVER generate mismatched turret/fixed weapons across its two hardpoints');
  const boatTurretRatio = boatBothTurrets / SAMPLES;
  assert(
    boatTurretRatio >= 0.70 && boatTurretRatio <= 0.80,
    `Expected Boat paired turret ratio near 0.75, got ${boatTurretRatio.toFixed(4)} (${boatBothTurrets}/${SAMPLES})`
  );
  console.log(`✓ 8. Boat has 2 Light Turret hardpoints at (12,11) & (21,11) and generates paired turrets ~75% / paired blasters ~25% (observed ${(boatTurretRatio * 100).toFixed(1)}%, 0 mixed)`);

  console.log('\nALL LIGHT BLASTER TURRET TESTS PASSED!');
}

// Wait briefly for async init() & image preloader onload callbacks
setTimeout(() => {
  try {
    runTests();
    process.exit(0);
  } catch (err) {
    console.error('TEST FAILED:', err);
    process.exit(1);
  }
}, 50);
