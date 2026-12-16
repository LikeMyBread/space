const assert = require('assert');
const fs = require('fs');
const path = require('path');

// === Minimal Headless DOM & PixiJS Mock Environment ===
const mockDomElements = new Map();
const windowListeners = new Map();

function createMockContext() {
  return {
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
    save: () => {},
    restore: () => {},
    translate: () => {},
    scale: () => {},
    rotate: () => {},
    drawImage: () => {},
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
    width: 200,
    height: 160,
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
    dispatch(type, event = {}) {
      const fns = this._listeners.get(type) || [];
      for (const fn of fns) fn({ target: this, blur: () => {}, stopPropagation: () => {}, preventDefault: () => {}, ...event });
    },
    blur() {},
    focus() {},
    getContext() { return ctx; },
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
  innerWidth: 1024,
  innerHeight: 768,
  addEventListener(type, fn) {
    if (!windowListeners.has(type)) windowListeners.set(type, []);
    windowListeners.get(type).push(fn);
  },
  requestAnimationFrame: () => 0,
};

let fakeNow = 10000;
global.performance = { now: () => fakeNow };

global.Image = class MockImage {
  constructor() { this.width = 20; this.height = 20; this._src = ''; }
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
  Texture: { from: (src) => ({ source: src, width: 20, height: 20 }) },
  Assets: {
    _cache: new Map(),
    async load(paths) { for (const p of paths) this._cache.set(p, { imgPath: p, width: 20, height: 20 }); },
    get(p) { return this._cache.get(p) || { imgPath: p, width: 20, height: 20 }; },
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

function runTests() {
  console.log('=== Friendly Fire Avoidance Test Suite ===');

  const W = global.window;
  const anvilHull = W.HULLS_DATA.find((h) => h.name === 'Anvil');
  const stdEngine = W.ENGINES_DATA.find((e) => e.name === 'thruster');
  const paintOf = (name) => W.FACTION_PAINTS.find((p) => p.name === name);

  // Explicit deterministic diplomacy setup:
  // Red <-> Purple: allies
  // Red <-> Blue: war
  // Red <-> Green: peace
  W.setFactionRelation('Red', 'Purple', 75, 'allies');
  W.setFactionRelation('Red', 'Blue', -80, 'war');
  W.setFactionRelation('Red', 'Green', 10, 'peace');

  const player = W.playerShip;
  const bodySelect = global.document.getElementById('body-select');
  bodySelect.value = 'Anvil';
  bodySelect.dispatch('change');

  // Join Red faction
  W.setPlayerFactionByPaint(paintOf('Red'));
  player.sprite.position.set(500, 500);
  player.sprite.rotation = 0; // Facing North (-y)
  player.data.vx = 0;
  player.data.vy = 0;
  player.data.energy = player.data.maxEnergy;
  player.data.shield = player.data.maxShield;

  // Build test fleet: same-faction Red, allied Purple, enemy Blue, peaceful Green
  W.ships.length = 0;
  const friendlyRed = W.buildShip(anvilHull, stdEngine, paintOf('Red'));
  const alliedPurple = W.buildShip(anvilHull, stdEngine, paintOf('Purple'));
  const enemyBlue = W.buildShip(anvilHull, stdEngine, paintOf('Blue'));
  const peacefulGreen = W.buildShip(anvilHull, stdEngine, paintOf('Green'));
  W.ships.push(friendlyRed, alliedPurple, enemyBlue, peacefulGreen);

  // Keep all ships stationary and fully shielded for clean collision tests
  for (const s of W.ships) {
    s.data.vx = 0;
    s.data.vy = 0;
    s.data.shield = s.data.maxShield;
    s.data.shieldHitTimer = 0;
    s.data.energy = s.data.maxEnergy;
  }

  // 1. Verify projectiles store parent AND selected target at time of firing
  projectiles.length = 0;
  fakeNow += 2000;
  W.currentTargetId = enemyBlue.data.id;
  W.fireShipWeapons(player);
  assert.strictEqual(projectiles.length, 1);
  assert.strictEqual(projectiles[0].parentShip, player, 'Projectile must store parentShip');
  assert.strictEqual(projectiles[0].target, enemyBlue, 'Projectile must store target selected at firing time');
  assert.strictEqual(projectiles[0].targetShipId, enemyBlue.data.id, 'Projectile must store targetShipId');

  // Verify firing with no target stores target === null
  projectiles.length = 0;
  fakeNow += 2000;
  W.currentTargetId = null;
  W.fireShipWeapons(player);
  assert.strictEqual(projectiles.length, 1);
  assert.strictEqual(projectiles[0].target, null, 'Projectile fired with no target must store target: null');
  assert.strictEqual(projectiles[0].targetShipId, null);

  // Verify NPC firing stores its combatTarget
  projectiles.length = 0;
  fakeNow += 2000;
  friendlyRed.data.combatTarget = enemyBlue;
  W.fireShipWeapons(friendlyRed);
  assert.strictEqual(projectiles.length, 1);
  assert.strictEqual(projectiles[0].parentShip, friendlyRed);
  assert.strictEqual(projectiles[0].target, enemyBlue, 'NPC projectile must store combatTarget at firing time');
  console.log('✓ 1. Projectiles store both parent ship and target selected at firing time');

  // 2. Player (Red) targeting Blue: bolt passes over friendly Red AND allied Purple, then hits Blue
  projectiles.length = 0;
  fakeNow += 2000;
  W.currentTargetId = enemyBlue.data.id;

  // Place friendlyRed directly on top of projectile, then alliedPurple, then enemyBlue
  friendlyRed.sprite.position.set(500, 420);
  alliedPurple.sprite.position.set(500, 380);
  enemyBlue.sprite.position.set(500, 340);
  peacefulGreen.sprite.position.set(900, 900);

  W.fireShipWeapons(player);
  assert.strictEqual(projectiles.length, 1);
  const bolt1 = projectiles[0];
  bolt1.vx = 0;
  bolt1.vy = 0;

  // Move bolt right onto friendlyRed's center -> MUST pass over without hit
  (bolt1.particle || bolt1.sprite).x = friendlyRed.sprite.x;
  (bolt1.particle || bolt1.sprite).y = friendlyRed.sprite.y;
  const redShieldBefore = friendlyRed.data.shield;
  W.gameLoop(0);
  assert(projectiles.includes(bolt1), 'Bolt must pass over untargeted same-faction ship');
  assert.strictEqual(friendlyRed.data.shield, redShieldBefore, 'Same-faction ship must take 0 damage from untargeted bolt');
  assert.strictEqual(friendlyRed.data.shieldHitTimer, 0, 'Same-faction ship shield effect must not trigger');

  // Move bolt right onto alliedPurple's center -> MUST pass over without hit
  (bolt1.particle || bolt1.sprite).x = alliedPurple.sprite.x;
  (bolt1.particle || bolt1.sprite).y = alliedPurple.sprite.y;
  const purpleShieldBefore = alliedPurple.data.shield;
  W.gameLoop(0);
  assert(projectiles.includes(bolt1), 'Bolt must pass over untargeted allied-faction ship');
  assert.strictEqual(alliedPurple.data.shield, purpleShieldBefore, 'Allied-faction ship must take 0 damage from untargeted bolt');
  assert.strictEqual(alliedPurple.data.shieldHitTimer, 0, 'Allied-faction ship shield effect must not trigger');

  // Move bolt right onto enemyBlue's center -> MUST hit Blue!
  (bolt1.particle || bolt1.sprite).x = enemyBlue.sprite.x;
  (bolt1.particle || bolt1.sprite).y = enemyBlue.sprite.y;
  const blueShieldBefore = enemyBlue.data.shield;
  W.gameLoop(0);
  assert(!projectiles.includes(bolt1), 'Bolt must collide with enemyBlue and be consumed');
  assert(enemyBlue.data.shield < blueShieldBefore, 'Enemy ship must take damage from bolt');
  console.log('✓ 2. Untargeted player projectiles pass over same-faction and allied ships, then hit enemy ships');

  // 3. NPC (Red) firing at Blue: passes over another Red NPC, allied Purple NPC, and Red Player
  projectiles.length = 0;
  fakeNow += 2000;
  const secondRed = W.buildShip(anvilHull, stdEngine, paintOf('Red'));
  secondRed.sprite.position.set(200, 200);
  secondRed.data.vx = 0;
  secondRed.data.vy = 0;
  secondRed.data.shield = secondRed.data.maxShield;
  W.ships.push(secondRed);

  friendlyRed.data.combatTarget = enemyBlue;
  W.fireShipWeapons(friendlyRed);
  assert.strictEqual(projectiles.length, 1);
  const npcBolt = projectiles[0];
  npcBolt.vx = 0;
  npcBolt.vy = 0;

  // Passes over same-faction secondRed
  (npcBolt.particle || npcBolt.sprite).x = secondRed.sprite.x;
  (npcBolt.particle || npcBolt.sprite).y = secondRed.sprite.y;
  const secRedShield = secondRed.data.shield;
  W.gameLoop(0);
  assert(projectiles.includes(npcBolt), 'NPC bolt must pass over same-faction NPC');
  assert.strictEqual(secondRed.data.shield, secRedShield);

  // Passes over allied Purple
  (npcBolt.particle || npcBolt.sprite).x = alliedPurple.sprite.x;
  (npcBolt.particle || npcBolt.sprite).y = alliedPurple.sprite.y;
  const alliedShield = alliedPurple.data.shield;
  W.gameLoop(0);
  assert(projectiles.includes(npcBolt), 'NPC bolt must pass over allied NPC');
  assert.strictEqual(alliedPurple.data.shield, alliedShield);

  // Passes over Red player
  (npcBolt.particle || npcBolt.sprite).x = player.sprite.x;
  (npcBolt.particle || npcBolt.sprite).y = player.sprite.y;
  const playerShieldBefore = player.data.shield;
  W.gameLoop(0);
  assert(projectiles.includes(npcBolt), 'NPC bolt must pass over same-faction player');
  assert.strictEqual(player.data.shield, playerShieldBefore);
  console.log('✓ 3. Untargeted NPC projectiles pass over same-faction NPCs, allied NPCs, and same-faction player');

  // 4. Targeted friendly fire IS allowed (and persists even if target changes mid-flight)
  projectiles.length = 0;
  fakeNow += 2000;
  W.currentTargetId = friendlyRed.data.id;
  W.fireShipWeapons(player);
  assert.strictEqual(projectiles.length, 1);
  const targetedFriendlyBolt = projectiles[0];
  targetedFriendlyBolt.vx = 0;
  targetedFriendlyBolt.vy = 0;
  assert.strictEqual(targetedFriendlyBolt.target, friendlyRed);

  // Change player's target mid-flight to enemyBlue -> bolt MUST STILL hit friendlyRed because it was targeted at firing time!
  W.currentTargetId = enemyBlue.data.id;
  (targetedFriendlyBolt.particle || targetedFriendlyBolt.sprite).x = friendlyRed.sprite.x;
  (targetedFriendlyBolt.particle || targetedFriendlyBolt.sprite).y = friendlyRed.sprite.y;
  const redShieldPreTargeted = friendlyRed.data.shield;
  W.gameLoop(0);
  assert(!projectiles.includes(targetedFriendlyBolt), 'Targeted friendly-fire bolt must collide with the ship targeted at firing time');
  assert(friendlyRed.data.shield < redShieldPreTargeted, 'Targeted friendly ship must take damage');

  // Targeted allied fire also lands
  projectiles.length = 0;
  fakeNow += 2000;
  W.currentTargetId = alliedPurple.data.id;
  W.fireShipWeapons(player);
  const targetedAllyBolt = projectiles[0];
  targetedAllyBolt.vx = 0;
  targetedAllyBolt.vy = 0;
  (targetedAllyBolt.particle || targetedAllyBolt.sprite).x = alliedPurple.sprite.x;
  (targetedAllyBolt.particle || targetedAllyBolt.sprite).y = alliedPurple.sprite.y;
  const purpleShieldPreTargeted = alliedPurple.data.shield;
  W.gameLoop(0);
  assert(!projectiles.includes(targetedAllyBolt), 'Targeted allied-fire bolt must collide with targeted allied ship');
  assert(alliedPurple.data.shield < purpleShieldPreTargeted, 'Targeted allied ship must take damage');
  console.log('✓ 4. Targeted friendly fire hits same-faction and allied ships (even if target changes mid-flight)');

  // 5. Non-hostile peaceful faction (Green) ALSO passes over when untargeted, and hits when targeted
  projectiles.length = 0;
  fakeNow += 2000;
  W.currentTargetId = null;
  peacefulGreen.sprite.position.set(500, 460);
  W.fireShipWeapons(player);
  const untargetedPeaceBolt = projectiles[0];
  untargetedPeaceBolt.vx = 0;
  untargetedPeaceBolt.vy = 0;
  (untargetedPeaceBolt.particle || untargetedPeaceBolt.sprite).x = peacefulGreen.sprite.x;
  (untargetedPeaceBolt.particle || untargetedPeaceBolt.sprite).y = peacefulGreen.sprite.y;
  const greenShieldBefore = peacefulGreen.data.shield;
  W.gameLoop(0);
  assert(projectiles.includes(untargetedPeaceBolt), 'Untargeted bolt must pass over non-hostile peaceful ship');
  assert.strictEqual(peacefulGreen.data.shield, greenShieldBefore, 'Non-hostile peaceful ship must take 0 damage from untargeted bolt');

  // Targeting the peaceful Green ship allows hitting it
  projectiles.length = 0;
  fakeNow += 2000;
  W.currentTargetId = peacefulGreen.data.id;
  W.fireShipWeapons(player);
  const targetedPeaceBolt = projectiles[0];
  targetedPeaceBolt.vx = 0;
  targetedPeaceBolt.vy = 0;
  (targetedPeaceBolt.particle || targetedPeaceBolt.sprite).x = peacefulGreen.sprite.x;
  (targetedPeaceBolt.particle || targetedPeaceBolt.sprite).y = peacefulGreen.sprite.y;
  W.gameLoop(0);
  assert(!projectiles.includes(targetedPeaceBolt), 'Targeted bolt must collide with peaceful ship');
  assert(peacefulGreen.data.shield < greenShieldBefore, 'Targeted peaceful ship must take damage');
  console.log('✓ 5. Non-hostile peaceful ships pass over untargeted shots and take hits only when targeted');

  // 5b. Untargeted bolt still hits hostile faction (Blue, at war with Red) even when player has no target selected
  projectiles.length = 0;
  fakeNow += 2000;
  W.currentTargetId = null;
  W.fireShipWeapons(player);
  const untargetedWarBolt = projectiles[0];
  untargetedWarBolt.vx = 0;
  untargetedWarBolt.vy = 0;
  assert.strictEqual(untargetedWarBolt.target, null);
  (untargetedWarBolt.particle || untargetedWarBolt.sprite).x = enemyBlue.sprite.x;
  (untargetedWarBolt.particle || untargetedWarBolt.sprite).y = enemyBlue.sprite.y;
  const blueShieldPreUntargeted = enemyBlue.data.shield;
  W.gameLoop(0);
  assert(!projectiles.includes(untargetedWarBolt), 'Untargeted bolt must still hit ship of a hostile faction (war)');
  assert(enemyBlue.data.shield < blueShieldPreUntargeted, 'Hostile faction ship must take damage even when not targeted');
  console.log('✓ 5b. Untargeted bolts still collide with ships of hostile factions');

  // 6. Once a same-faction or allied ship becomes hostile, untargeted projectiles CAN hit it
  projectiles.length = 0;
  fakeNow += 2000;
  friendlyRed.data.hostileToPlayer = true;
  alliedPurple.data.hostileToPlayer = true;
  W.currentTargetId = null;

  W.fireShipWeapons(player);
  const hostileRedBolt = projectiles[0];
  hostileRedBolt.vx = 0;
  hostileRedBolt.vy = 0;
  assert.strictEqual(hostileRedBolt.target, null);
  (hostileRedBolt.particle || hostileRedBolt.sprite).x = friendlyRed.sprite.x;
  (hostileRedBolt.particle || hostileRedBolt.sprite).y = friendlyRed.sprite.y;
  const redShieldPreHostile = friendlyRed.data.shield;
  W.gameLoop(0);
  assert(!projectiles.includes(hostileRedBolt), 'Untargeted bolt must hit a same-faction ship that is hostile');
  assert(friendlyRed.data.shield < redShieldPreHostile);

  projectiles.length = 0;
  fakeNow += 2000;
  W.fireShipWeapons(player);
  const hostilePurpleBolt = projectiles[0];
  hostilePurpleBolt.vx = 0;
  hostilePurpleBolt.vy = 0;
  (hostilePurpleBolt.particle || hostilePurpleBolt.sprite).x = alliedPurple.sprite.x;
  (hostilePurpleBolt.particle || hostilePurpleBolt.sprite).y = alliedPurple.sprite.y;
  const purpleShieldPreHostile = alliedPurple.data.shield;
  W.gameLoop(0);
  assert(!projectiles.includes(hostilePurpleBolt), 'Untargeted bolt must hit an allied-faction ship that is hostile');
  assert(alliedPurple.data.shield < purpleShieldPreHostile);
  console.log('✓ 6. Same-faction and allied ships that are hostile can be hit even when not targeted');

  console.log('\nALL FRIENDLY FIRE AVOIDANCE TESTS PASSED!');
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
