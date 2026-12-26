'use strict';

const path = require('path');
const assert = require('assert');

console.log('--- Testing Player Reputation Actions, War-Rival Spillovers, and Planet Landing Refusal ---');

const constantsMod = require('../data/constants.js');
const keybindingsMod = require('../data/keybindings.js');
const hullsMod = require('../data/hulls.js');
const enginesMod = require('../data/engines.js');
const weaponsMod = require('../data/weapons.js');
const outfitsMod = require('../data/outfits.js');
const goodsMod = require('../data/goods.js');
const planetsMod = require('../data/planets.js');
const systemsMod = require('../data/systems.js');
const paintsMod = require('../data/paints.js');
const diplomacyMod = require('../data/diplomacy.js');
const namesMod = require('../data/names.js');
const assetsMod = require('../data/assets.js');

Object.assign(globalThis, constantsMod);
Object.assign(globalThis, keybindingsMod);
Object.assign(globalThis, hullsMod);
Object.assign(globalThis, enginesMod);
Object.assign(globalThis, weaponsMod);
Object.assign(globalThis, outfitsMod);
Object.assign(globalThis, goodsMod);
Object.assign(globalThis, planetsMod);
Object.assign(globalThis, systemsMod);
Object.assign(globalThis, paintsMod);
Object.assign(globalThis, diplomacyMod);
Object.assign(globalThis, namesMod);
Object.assign(globalThis, assetsMod);

// =========================================================================
// 1. PURE DIPLOMACY MODULE UNIT TESTS
// =========================================================================
{
  assert.strictEqual(diplomacyMod.REPUTATION_DELTAS.ATTACK_PROVOKE, -1);
  assert.strictEqual(diplomacyMod.REPUTATION_DELTAS.DISABLE_SHIP, -2);
  assert.strictEqual(diplomacyMod.REPUTATION_DELTAS.BOARD_SHIP, -1);
  assert.strictEqual(diplomacyMod.REPUTATION_DELTAS.REPAIR_SHIP, 1);
  assert.strictEqual(diplomacyMod.REPUTATION_DELTAS.DESTROY_SHIP, -5);

  const st = diplomacyMod.createInitialDiplomacyState(FACTION_PAINTS);
  // Blue is initially at war with Red (-75) and Orange (-85), peaceful/allied with Green/Gold/Purple/Cyan/Pink
  const blueWarring = diplomacyMod.getWarringFactions(st, 'Blue').sort();
  assert.deepStrictEqual(blueWarring, ['Orange', 'Red'], `Blue must be at war with Orange and Red (got ${blueWarring})`);

  const blueBefore = diplomacyMod.getFactionRelation(st, 'Player', 'Blue').score;
  const redBefore = diplomacyMod.getFactionRelation(st, 'Player', 'Red').score;
  const orangeBefore = diplomacyMod.getFactionRelation(st, 'Player', 'Orange').score;
  const greenBefore = diplomacyMod.getFactionRelation(st, 'Player', 'Green').score;

  // Destroying a Blue ship (-5) -> Blue -5, Red +2.5, Orange +2.5, Green unchanged
  diplomacyMod.applyPlayerReputationChange(st, 'Blue', -5);
  assert.strictEqual(diplomacyMod.getFactionRelation(st, 'Player', 'Blue').score, blueBefore - 5);
  assert.strictEqual(diplomacyMod.getFactionRelation(st, 'Player', 'Red').score, redBefore + 2.5);
  assert.strictEqual(diplomacyMod.getFactionRelation(st, 'Player', 'Orange').score, orangeBefore + 2.5);
  assert.strictEqual(diplomacyMod.getFactionRelation(st, 'Player', 'Green').score, greenBefore);

  // Repairing a Blue ship (+1) -> Blue +1, Red -0.5, Orange -0.5
  diplomacyMod.applyPlayerReputationChange(st, 'Blue', 1);
  assert.strictEqual(diplomacyMod.getFactionRelation(st, 'Player', 'Blue').score, blueBefore - 4);
  assert.strictEqual(diplomacyMod.getFactionRelation(st, 'Player', 'Red').score, redBefore + 2);
  assert.strictEqual(diplomacyMod.getFactionRelation(st, 'Player', 'Orange').score, orangeBefore + 2);

  // Half-point accumulation without rounding distortion: two -1 actions -> +0.5 + +0.5 = +1
  diplomacyMod.applyPlayerReputationChange(st, 'Blue', -1);
  assert.strictEqual(diplomacyMod.getFactionRelation(st, 'Player', 'Red').score, redBefore + 2.5);
  diplomacyMod.applyPlayerReputationChange(st, 'Blue', -1);
  assert.strictEqual(diplomacyMod.getFactionRelation(st, 'Player', 'Red').score, redBefore + 3);

  console.log('✓ 1. Pure diplomacy reputation deltas and half-magnitude war-rival spillovers verified');
}

// === Headless DOM & PIXI Environment ===
const mockElement = (tagOrId = '') => {
  const initialClasses = [];
  if (tagOrId.includes('modal') || tagOrId === 'boarding-panel-plunder') {
    initialClasses.push('hidden');
  }
  const attrs = new Map();
  const el = {
    id: tagOrId,
    tagName: String(tagOrId).toUpperCase(),
    style: {},
    children: [],
    disabled: false,
    value: '',
    src: '',
    alt: '',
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
    setAttribute(k, v) { attrs.set(k, String(v)); },
    getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
    _listeners: {},
    addEventListener(ev, fn) {
      if (!this._listeners[ev]) this._listeners[ev] = [];
      this._listeners[ev].push(fn);
    },
    click(evt = {}) {
      if (this.disabled) return;
      for (const fn of (this._listeners['click'] || [])) {
        fn({ target: this, stopPropagation: () => {}, ...evt });
      }
    },
    focus() {},
    blur() {},
    appendChild(child) { this.children.push(child); return child; },
    get textContent() { return this._textContent || ''; },
    set textContent(v) { this._textContent = String(v); },
    get innerHTML() { return this._innerHTML || ''; },
    set innerHTML(v) {
      this._innerHTML = String(v);
      if (v === '') this.children.length = 0;
    },
    getContext: () => ({
      save: () => {}, restore: () => {}, clearRect: () => {}, fillRect: () => {},
      beginPath: () => {}, arc: () => {}, stroke: () => {}, fill: () => {},
      moveTo: () => {}, lineTo: () => {}, closePath: () => {}, translate: () => {},
      rotate: () => {}, scale: () => {}, drawImage: () => {}, fillText: () => {},
      strokeRect: () => {}, rect: () => {}, clip: () => {},
      createRadialGradient: () => ({ addColorStop: () => {} }),
      getImageData: () => ({ data: new Uint8ClampedArray(64) }),
      putImageData: () => {}, setLineDash: () => {},
    }),
    width: 176,
    height: 176,
  };
  return el;
};

const elements = {};
const getOrCreateEl = (id) => {
  if (!elements[id]) elements[id] = mockElement(id);
  return elements[id];
};

global.window = {
  innerWidth: 1200,
  innerHeight: 800,
  addEventListener: () => {},
};

global.document = {
  activeElement: null,
  getElementById: (id) => getOrCreateEl(id),
  createElement: (tag) => mockElement(tag),
  querySelector: () => null,
  querySelectorAll: () => [],
};

global.Image = class {
  constructor() { this.width = 32; this.height = 32; this.complete = true; }
  set src(val) {
    this._src = val;
    if (typeof this.onload === 'function') setTimeout(() => this.onload(), 0);
  }
  get src() { return this._src; }
};

let tickerCallback = null;
global.PIXI = {
  Application: class {
    constructor() {
      this.canvas = mockElement('canvas');
      this.renderer = { resize: () => {}, width: 1200, height: 800 };
      this.stage = {
        children: [],
        addChild(c) { c.parent = this; this.children.push(c); return c; },
        addChildAt(c, idx) { c.parent = this; this.children.splice(idx, 0, c); return c; },
        removeChild(c) {
          const i = this.children.indexOf(c);
          if (i !== -1) this.children.splice(i, 1);
          c.parent = null;
          return c;
        },
        getChildIndex(c) { return this.children.indexOf(c); },
      };
      this.ticker = {
        FPS: 60,
        add(fn) { tickerCallback = fn; },
      };
    }
    async init() {}
  },
  Assets: {
    _cache: new Map(),
    async load(paths) {
      for (const p of paths) this._cache.set(p, { width: 32, height: 32, source: {} });
    },
    get(p) { return this._cache.get(p) || { width: 32, height: 32, source: {} }; },
  },
  Container: class {
    constructor() {
      this.children = [];
      this.x = 0; this.y = 0; this.rotation = 0; this.visible = true; this.alpha = 1;
      this.destroyed = false;
      this.pivot = { x: 0, y: 0, set(px, py) { this.x = px; this.y = py; } };
      this.scale = { x: 1, y: 1, set(sx, sy) { this.x = sx; this.y = sy != null ? sy : sx; } };
      this.position = { set: (nx, ny) => { this.x = nx; this.y = ny; } };
    }
    addChild(c) { c.parent = this; this.children.push(c); return c; }
    addChildAt(c, i) { c.parent = this; this.children.splice(i, 0, c); return c; }
    removeChild(c) { const idx = this.children.indexOf(c); if (idx !== -1) this.children.splice(idx, 1); return c; }
    destroy() { this.destroyed = true; }
  },
  Sprite: class {
    constructor(tex) {
      this.texture = tex || { width: 32, height: 32 };
      this.x = 0; this.y = 0; this.rotation = 0; this.visible = true; this.alpha = 1;
      this.destroyed = false;
      this.pivot = { x: 0, y: 0, set(px, py) { this.x = px; this.y = py; } };
      this.anchor = { x: 0, y: 0, set(ax, ay) { this.x = ax; this.y = ay != null ? ay : ax; } };
      this.scale = { x: 1, y: 1, set(sx, sy) { this.x = sx; this.y = sy != null ? sy : sx; } };
      this.position = { set: (nx, ny) => { this.x = nx; this.y = ny; } };
    }
    destroy() { this.destroyed = true; }
  },
  Graphics: class {
    constructor() { this.visible = true; this.x = 0; this.y = 0; }
    clear() { return this; }
    circle() { return this; }
    rect() { return this; }
    moveTo() { return this; }
    lineTo() { return this; }
    stroke() { return this; }
    fill() { return this; }
  },
  ParticleContainer: class {
    constructor() { this.particleChildren = []; }
    addParticle(p) { this.particleChildren.push(p); }
    removeParticle(p) {
      const idx = this.particleChildren.indexOf(p);
      if (idx !== -1) this.particleChildren.splice(idx, 1);
    }
  },
  Particle: class {
    constructor(opts = {}) {
      this.x = opts.x || 0;
      this.y = opts.y || 0;
      this.rotation = opts.rotation || 0;
      this.alpha = 1;
    }
  },
  Texture: { from: () => ({ width: 32, height: 32 }) },
  DisplacementFilter: class { constructor() {} },
};

let simNowMs = 10000;
global.performance = { now: () => simNowMs };

require(path.resolve(__dirname, '../main.js'));

function spawnDirectPlayerBolt(W, targetShip, damage) {
  const sx = targetShip.sprite.x;
  const sy = targetShip.sprite.y;
  const sprite = new global.PIXI.Particle({ x: sx, y: sy, rotation: 0 });
  W.projectiles.push({
    particle: sprite,
    sprite,
    container: null,
    vx: 0,
    vy: 0,
    rotation: 0,
    rotationSpeed: 0,
    shipId: W.playerShip.data.id,
    parentShip: W.playerShip,
    ship: W.playerShip,
    parent: W.playerShip,
    target: targetShip,
    targetShip: targetShip,
    targetShipId: targetShip.data.id,
    originTime: simNowMs,
    baseLifetime: 2.0,
    lifetime: 2.0,
    fadeStart: 0,
    fadeDuration: 0,
    fadeFactor: 1,
    baseDamage: damage,
    absorbedDamage: 0,
    damage,
  });
}

async function runTests() {
  await new Promise((r) => setTimeout(r, 120));
  const W = global.window;
  assert(typeof tickerCallback === 'function', 'gameLoop ticker must be registered');

  // Clear initial ships and reset key player relations cleanly for deterministic assertions
  W.ships.length = 0;
  W.projectiles.length = 0;
  W.playerShip.data.vx = 0;
  W.playerShip.data.vy = 0;
  W.playerShip.sprite.position.set(500, 300);

  const bluePaint = FACTION_PAINTS.find((p) => p.name === 'Blue');
  const redPaint = FACTION_PAINTS.find((p) => p.name === 'Red');
  const orangePaint = FACTION_PAINTS.find((p) => p.name === 'Orange');
  const anvilHull = HULLS_DATA.find((h) => h.name === 'Anvil');
  const boatHull = HULLS_DATA.find((h) => h.name === 'Boat');

  const resetPlayerScores = () => {
    W.setFactionRelation('Player', 'Blue', 0, 'unknown');
    W.setFactionRelation('Player', 'Red', 0, 'unknown');
    W.setFactionRelation('Player', 'Orange', 0, 'unknown');
    W.setFactionRelation('Player', 'Green', 10, 'unknown');
    W.setFactionRelation('Player', 'Gold', 0, 'unknown');
  };

  // =========================================================================
  // 2. ATTACKING (PROVOKING) A SHIP: -1 PARENT FACTION, +0.5 WAR RIVALS
  // =========================================================================
  {
    resetPlayerScores();
    const blueShip = W.buildShip(anvilHull, ENGINES_DATA[0], bluePaint);
    blueShip.sprite.position.set(600, 300);
    blueShip.data.shield = 100;
    blueShip.data.maxShield = 100;
    W.ships.push(blueShip);

    // Accidental fire below 10% (5 damage out of 100 shields): no provocation, no reputation change
    spawnDirectPlayerBolt(W, blueShip, 5);
    simNowMs += 16;
    tickerCallback(1);
    assert.strictEqual(blueShip.data.hostileToPlayer, false, '5% damage must not provoke');
    assert.strictEqual(W.getFactionRelation('Player', 'Blue').score, 0, 'Accidental fire below 10% must not hurt reputation');
    assert.strictEqual(W.getFactionRelation('Player', 'Red').score, 0, 'Accidental fire below 10% must not affect war rivals');

    // Second hit crosses 10% threshold (5 + 6 = 11 >= 10): provokes Blue -> Blue -1, Red +0.5, Orange +0.5, Green unchanged
    spawnDirectPlayerBolt(W, blueShip, 6);
    simNowMs += 16;
    tickerCallback(1);
    assert.strictEqual(blueShip.data.hostileToPlayer, true, '11% damage must provoke Blue ship');
    assert.strictEqual(W.getFactionRelation('Player', 'Blue').score, -1, 'Provoking attack must hurt Blue reputation by -1');
    assert.strictEqual(W.getFactionRelation('Player', 'Red').score, 0.5, 'Provoking Blue must raise warring Red by +0.5');
    assert.strictEqual(W.getFactionRelation('Player', 'Orange').score, 0.5, 'Provoking Blue must raise warring Orange by +0.5');
    assert.strictEqual(W.getFactionRelation('Player', 'Green').score, 10, 'Non-warring Green must remain unchanged');

    // Subsequent hit on already-hostile ship must NOT apply another -1 attack penalty
    spawnDirectPlayerBolt(W, blueShip, 10);
    simNowMs += 16;
    tickerCallback(1);
    assert.strictEqual(W.getFactionRelation('Player', 'Blue').score, -1, 'Follow-up hits on already-hostile ship must not repeat -1');

    W.ships.length = 0;
    W.projectiles.length = 0;
    console.log('✓ 2. Provoking a ship applies -1 to parent faction and +0.5 to warring factions (once; ignores <10% accidental fire)');
  }

  // =========================================================================
  // 3. DISABLING (-2), BOARDING (-1), REPAIRING (+1), AND DESTROYING (-5)
  // =========================================================================
  {
    resetPlayerScores();
    // Boat has 40 armor (20% disabled threshold = 8 armor)
    const blueBoat = W.buildShip(boatHull, ENGINES_DATA[0], bluePaint);
    blueBoat.sprite.position.set(600, 300);
    blueBoat.data.shield = 0;
    blueBoat.data.hullHealth = 12;
    blueBoat.data.armor = 12;
    blueBoat.data.maxHullHealth = 40;
    blueBoat.data.maxArmor = 40;
    blueBoat.data.hostileToPlayer = true; // already hostile so we isolate disable/board/repair/destroy cleanly
    W.ships.push(blueBoat);

    // 3A. Disabling shot: 12 -> 6 armor (<= 8 disabled threshold) -> Blue -2, Red +1, Orange +1
    spawnDirectPlayerBolt(W, blueBoat, 6);
    simNowMs += 16;
    tickerCallback(1);
    assert.strictEqual(blueBoat.data.isDisabled, true, 'Boat at 6/40 armor must become disabled');
    assert.strictEqual(W.getFactionRelation('Player', 'Blue').score, -2, 'Disabling Blue ship must apply -2 to Blue');
    assert.strictEqual(W.getFactionRelation('Player', 'Red').score, 1, 'Disabling Blue ship must apply +1 to warring Red');
    assert.strictEqual(W.getFactionRelation('Player', 'Orange').score, 1, 'Disabling Blue ship must apply +1 to warring Orange');

    // Non-lethal hit on already-disabled ship (6 -> 4) must NOT repeat -2
    spawnDirectPlayerBolt(W, blueBoat, 2);
    simNowMs += 16;
    tickerCallback(1);
    assert.strictEqual(W.getFactionRelation('Player', 'Blue').score, -2, 'Hitting already-disabled ship must not repeat -2');

    // 3B. Boarding disabled ship: opening choice modal does NOT change rep; clicking Board (-1) applies Blue -1, Red +0.5, Orange +0.5
    W.openBoardingModal(blueBoat);
    assert.strictEqual(W.getFactionRelation('Player', 'Blue').score, -2, 'Docking choice prompt must not penalize rep before choosing Board');
    W.setBoardingViewMode('plunder');
    assert.strictEqual(W.getFactionRelation('Player', 'Blue').score, -3, 'Boarding Blue ship must apply -1 to Blue');
    assert.strictEqual(W.getFactionRelation('Player', 'Red').score, 1.5, 'Boarding Blue ship must apply +0.5 to warring Red');
    assert.strictEqual(W.getFactionRelation('Player', 'Orange').score, 1.5, 'Boarding Blue ship must apply +0.5 to warring Orange');

    // Re-opening & re-entering plunder on same disabled ship must NOT stack extra boarding rep
    W.closeBoardingModal();
    W.openBoardingModal(blueBoat);
    W.setBoardingViewMode('plunder');
    assert.strictEqual(W.getFactionRelation('Player', 'Blue').score, -3, 'Re-boarding same disabled ship must not double-penalize');
    W.closeBoardingModal();

    // 3C. Repairing disabled ship: Blue +1, Red -0.5, Orange -0.5
    W.repairDisabledShip(blueBoat, W.playerShip);
    assert.strictEqual(blueBoat.data.isDisabled, false, 'Repaired ship must no longer be disabled');
    assert.strictEqual(W.getFactionRelation('Player', 'Blue').score, -2, 'Repairing Blue ship must apply +1 to Blue');
    assert.strictEqual(W.getFactionRelation('Player', 'Red').score, 1, 'Repairing Blue ship must apply -0.5 to warring Red');
    assert.strictEqual(W.getFactionRelation('Player', 'Orange').score, 1, 'Repairing Blue ship must apply -0.5 to warring Orange');

    // Calling repair again on an already-operational ship must NOT farm +1 rep
    W.repairDisabledShip(blueBoat, W.playerShip);
    assert.strictEqual(W.getFactionRelation('Player', 'Blue').score, -2, 'Repairing operational ship must not grant extra +1');

    // 3D. Destroying ship: Blue -5, Red +2.5, Orange +2.5
    blueBoat.data.hostileToPlayer = true;
    blueBoat.data.shield = 0;
    blueBoat.data.hullHealth = 4;
    blueBoat.data.armor = 4;
    spawnDirectPlayerBolt(W, blueBoat, 10);
    simNowMs += 16;
    tickerCallback(1);
    assert.strictEqual(blueBoat.data.isDestroyed, true, 'Lethal player bolt must destroy ship');
    assert.strictEqual(W.getFactionRelation('Player', 'Blue').score, -7, 'Destroying Blue ship must apply -5 to Blue (-2 -> -7)');
    assert.strictEqual(W.getFactionRelation('Player', 'Red').score, 3.5, 'Destroying Blue ship must apply +2.5 to warring Red (1 -> 3.5)');
    assert.strictEqual(W.getFactionRelation('Player', 'Orange').score, 3.5, 'Destroying Blue ship must apply +2.5 to warring Orange (1 -> 3.5)');

    // 3E. NPC-vs-NPC kill must NOT change Player reputation
    const blueNpc2 = W.buildShip(anvilHull, ENGINES_DATA[0], bluePaint);
    const redNpc = W.buildShip(anvilHull, ENGINES_DATA[0], redPaint);
    blueNpc2.sprite.position.set(700, 300);
    redNpc.sprite.position.set(750, 300);
    blueNpc2.data.shield = 0;
    blueNpc2.data.hullHealth = 2;
    blueNpc2.data.armor = 2;
    W.ships.push(blueNpc2, redNpc);
    const npcBoltSprite = new global.PIXI.Particle({ x: 700, y: 300, rotation: 0 });
    W.projectiles.push({
      particle: npcBoltSprite,
      sprite: npcBoltSprite,
      container: null,
      vx: 0,
      vy: 0,
      rotation: 0,
      rotationSpeed: 0,
      shipId: redNpc.data.id,
      parentShip: redNpc,
      ship: redNpc,
      parent: redNpc,
      target: blueNpc2,
      targetShip: blueNpc2,
      targetShipId: blueNpc2.data.id,
      originTime: simNowMs,
      baseLifetime: 2.0,
      lifetime: 2.0,
      fadeStart: 0,
      fadeDuration: 0,
      fadeFactor: 1,
      baseDamage: 10,
      absorbedDamage: 0,
      damage: 10,
    });
    simNowMs += 16;
    tickerCallback(1);
    assert.strictEqual(blueNpc2.data.isDestroyed, true, 'NPC bolt must destroy Blue NPC');
    assert.strictEqual(W.getFactionRelation('Player', 'Blue').score, -7, 'NPC-vs-NPC kill must not alter Player reputation');

    W.ships.length = 0;
    W.projectiles.length = 0;
    console.log('✓ 3. Disabling (-2), boarding (-1), repairing (+1), and destroying (-5) apply exact reputation & half war spillovers');
  }

  // =========================================================================
  // 3B. ONCE-PER-DAY-PER-SHIP CAP (PREVENTS DISABLE/REPAIR LOOP FARMING)
  // =========================================================================
  {
    resetPlayerScores();
    const farmTarget = W.buildShip(anvilHull, ENGINES_DATA[0], bluePaint);
    farmTarget.sprite.position.set(600, 300);
    farmTarget.data.shield = 0;
    farmTarget.data.hullHealth = 12;
    farmTarget.data.armor = 12;
    farmTarget.data.maxHullHealth = 40;
    farmTarget.data.maxArmor = 40;
    farmTarget.data.hostileToPlayer = true;
    W.ships.push(farmTarget);

    // First disable today: Blue -2, Red +1
    spawnDirectPlayerBolt(W, farmTarget, 6);
    simNowMs += 16;
    tickerCallback(1);
    assert.strictEqual(farmTarget.data.isDisabled, true);
    assert.strictEqual(W.getFactionRelation('Player', 'Blue').score, -2);
    assert.strictEqual(W.getFactionRelation('Player', 'Red').score, 1);

    // First board today: Blue -3, Red +1.5
    W.openBoardingModal(farmTarget);
    W.setBoardingViewMode('plunder');
    W.closeBoardingModal();
    assert.strictEqual(W.getFactionRelation('Player', 'Blue').score, -3);
    assert.strictEqual(W.getFactionRelation('Player', 'Red').score, 1.5);

    // First repair today: Blue -2, Red +1
    W.repairDisabledShip(farmTarget, W.playerShip);
    assert.strictEqual(farmTarget.data.isDisabled, false);
    assert.strictEqual(W.getFactionRelation('Player', 'Blue').score, -2);
    assert.strictEqual(W.getFactionRelation('Player', 'Red').score, 1);

    // Second disable, second board, and second repair on the SAME ship on the SAME day must all have ZERO reputation effect!
    farmTarget.data.hostileToPlayer = true;
    farmTarget.data.shield = 0;
    farmTarget.data.hullHealth = 12;
    farmTarget.data.armor = 12;
    spawnDirectPlayerBolt(W, farmTarget, 6);
    simNowMs += 16;
    tickerCallback(1);
    assert.strictEqual(farmTarget.data.isDisabled, true, 'Second disable still physically disables the ship');
    assert.strictEqual(W.getFactionRelation('Player', 'Blue').score, -2, 'Second disable same day must not hurt Blue again');
    assert.strictEqual(W.getFactionRelation('Player', 'Red').score, 1, 'Second disable same day must not grant Red war favor again');

    W.openBoardingModal(farmTarget);
    W.setBoardingViewMode('plunder');
    W.closeBoardingModal();
    assert.strictEqual(W.getFactionRelation('Player', 'Blue').score, -2, 'Second board same day must not change Blue rep');
    assert.strictEqual(W.getFactionRelation('Player', 'Red').score, 1, 'Second board same day must not change Red rep');

    W.repairDisabledShip(farmTarget, W.playerShip);
    assert.strictEqual(farmTarget.data.isDisabled, false, 'Second repair still physically repairs the ship');
    assert.strictEqual(W.getFactionRelation('Player', 'Blue').score, -2, 'Second repair same day must not grant Blue rep again');
    assert.strictEqual(W.getFactionRelation('Player', 'Red').score, 1, 'Second repair same day must not penalize Red again');

    // Advancing to the next galactic day clears the daily reputation action log so actions against this ship count again
    assert(
      W.dailyPlayerRepLog.some((e) => e.shipId === farmTarget.data.id && e.actionKey === 'disable'),
      'dailyPlayerRepLog must record affected ship ID and action'
    );
    assert.strictEqual(farmTarget.data.playerRepActionDays, undefined, 'Individual ships must not carry per-ship reputation day maps');
    W.galaxyNpcRegistry.clear();
    W.advanceGalacticDate(1);
    assert.strictEqual(W.dailyPlayerRepLog.length, 0, 'dailyPlayerRepLog must clear when galactic day advances');
    farmTarget.data.hostileToPlayer = true;
    farmTarget.data.shield = 0;
    farmTarget.data.hullHealth = 12;
    farmTarget.data.armor = 12;
    spawnDirectPlayerBolt(W, farmTarget, 6);
    simNowMs += 16;
    tickerCallback(1);
    assert.strictEqual(farmTarget.data.isDisabled, true);
    assert.strictEqual(W.getFactionRelation('Player', 'Blue').score, -4, 'Disabling on a new day must apply -2 to Blue');
    assert.strictEqual(W.getFactionRelation('Player', 'Red').score, 2, 'Disabling on a new day must apply +1 to Red');

    W.repairDisabledShip(farmTarget, W.playerShip);
    assert.strictEqual(W.getFactionRelation('Player', 'Blue').score, -3, 'Repairing on a new day must apply +1 to Blue');
    assert.strictEqual(W.getFactionRelation('Player', 'Red').score, 1.5, 'Repairing on a new day must apply -0.5 to Red');

    W.ships.length = 0;
    W.projectiles.length = 0;
    console.log('✓ 3B. Each reputation change applies at most once per galactic day per ship (blocks disable/repair/board farming)');
  }

  // =========================================================================
  // 4. PLANET LANDING REFUSAL — PLAYER (NEGATIVE OPINION REFUSES LANDING)
  // =========================================================================
  {
    // Spice is governed by Gold (Solaris Guild)
    const sugarPlanet = W.planets[0];
    assert.strictEqual(W.getPlanetGoverningFaction(sugarPlanet, W.currentSystemId), 'Gold', 'Spice planets must be governed by Gold');

    // Position player stationary right over Sugar
    W.playerShip.data.vx = 0;
    W.playerShip.data.vy = 0;
    W.playerShip.sprite.position.set(sugarPlanet.sprite.x, sugarPlanet.sprite.y);

    // Non-negative reputation (0): landing allowed
    W.setFactionRelation('Player', 'Gold', 0, 'unknown');
    assert.strictEqual(W.canShipLandOnPlanet(W.playerShip, sugarPlanet, W.currentSystemId).allowed, true, 'Score 0 must allow landing');
    assert.strictEqual(W.attemptLanding(), true, 'Player with score 0 must be allowed to land');
    const planetModal = global.document.getElementById('planet-modal');
    assert.strictEqual(planetModal.classList.contains('hidden'), false, 'Planet modal must open when landing is permitted');
    W.departPlanet();

    // Negative reputation (-1): landing refused!
    W.setFactionRelation('Player', 'Gold', -1);
    assert.strictEqual(W.canShipLandOnPlanet(W.playerShip, sugarPlanet, W.currentSystemId).allowed, false, 'Negative score (-1) must deny landing');
    assert.strictEqual(W.attemptLanding(), false, 'attemptLanding must return false when governing faction has negative opinion');
    assert.strictEqual(planetModal.classList.contains('hidden'), true, 'Planet modal must stay hidden when landing is denied');
    const notifText = global.document.getElementById('game-notification').textContent || '';
    assert(notifText.toLowerCase().includes('denied'), `Landing denial notification should mention denial (got "${notifText}")`);

    // Direct landOnPlanet call also respects negative opinion
    assert.strictEqual(W.landOnPlanet(sugarPlanet), false, 'landOnPlanet must refuse landing when opinion is negative');

    // Restoring reputation to 0 (e.g. repairing a disabled Gold ship +1) restores landing permission!
    W.adjustPlayerReputationForFaction('Gold', 1);
    assert.strictEqual(W.getFactionRelation('Player', 'Gold').score, 0);
    assert.strictEqual(W.attemptLanding(), true, 'Restoring reputation to 0 must restore landing permission');
    W.departPlanet();

    // Joining Orange (Corsair Raiders, -70 with Gold) syncs Player-Gold to -70 and denies landing in Spice!
    W.setPlayerFactionByPaint(orangePaint);
    assert.strictEqual(W.getFactionRelation('Player', 'Gold').score, -70, 'Joining Orange must sync Player-Gold to -70');
    assert.strictEqual(W.canShipLandOnPlanet(W.playerShip, sugarPlanet, W.currentSystemId).allowed, false, 'Gold planet must deny Orange-faction player');
    assert.strictEqual(W.attemptLanding(), false, 'attemptLanding must fail after joining faction hostile to governing Gold');

    // Joining Blue (+55 with Gold) syncs Player-Gold to +55 and restores landing in Spice!
    W.setPlayerFactionByPaint(bluePaint);
    assert.strictEqual(W.getFactionRelation('Player', 'Gold').score, 55, 'Joining Blue must sync Player-Gold to +55');
    assert.strictEqual(W.attemptLanding(), true, 'Joining Blue (+55 with Gold) must restore landing permission in Spice');
    W.departPlanet();
    W.setPlayerFactionByPaint(NEUTRAL_PAINT);

    console.log('✓ 4. Planets governed by factions with negative opinion refuse player landing clearance (and allow again at >= 0)');
  }

  // =========================================================================
  // 5. PLANET LANDING REFUSAL — NPCS (LIVE, ROUTE PLANNING, & OFFSCREEN)
  // =========================================================================
  {
    const blueSys = SYSTEMS_DATA.find((s) => s.faction === 'Blue' && s.planets && s.planets.length > 0);
    assert(blueSys, 'Must find a Blue-governed system');
    const bluePlanetDef = blueSys.planets[0];

    // Blue ↔ Red is -75 (negative!), Blue ↔ Blue is +100 (positive!)
    const redRecord = {
      id: 99101,
      shipName: 'Red Smuggler',
      npcRole: 'merchant',
      systemId: blueSys.id,
      hullName: 'Avocado',
      engineName: 'thruster',
      paintName: 'Red',
      credits: 10000,
      cargo: {},
      cargoCapacity: 4500,
      hasJumpDrive: true,
      jumpFuel: 6,
      maxJumpFuel: 6,
      isDisabled: false,
      isDestroyed: false,
      tradeState: {
        activity: 'IN_FLIGHT',
        plan: { action: 'BUY', targetSystemId: blueSys.id, targetPlanetName: bluePlanetDef.name },
      },
    };
    const blueRecord = { ...redRecord, id: 99102, shipName: 'Blue Trader', paintName: 'Blue' };

    assert.strictEqual(W.canShipLandOnPlanet(redRecord, bluePlanetDef, blueSys.id).allowed, false, 'Blue planet must refuse Red NPC');
    assert.strictEqual(W.canShipLandOnPlanet(blueRecord, bluePlanetDef, blueSys.id).allowed, true, 'Blue planet must allow Blue NPC');

    // 5A. Merchant route planner must NEVER pick a planet governed by a faction with negative opinion
    const redPlan = W.planMerchantRoute(redRecord, blueSys.id);
    if (redPlan && redPlan.targetSystemId && redPlan.targetPlanetName) {
      const targetSys = SYSTEMS_DATA.find((s) => s.id === redPlan.targetSystemId);
      const targetPl = targetSys && targetSys.planets && targetSys.planets.find((p) => p.name === redPlan.targetPlanetName);
      assert(targetPl, 'Planned destination planet must exist');
      assert.strictEqual(
        W.canShipLandOnPlanet(redRecord, targetPl, targetSys.id).allowed,
        true,
        `planMerchantRoute must not target hostile planet ${targetPl.name} (${targetSys.faction}) for Red NPC`
      );
    }

    // 5B. Offscreen merchant day simulation must refuse landing on Blue planet even if plan points there
    W.simulateOffscreenMerchantDay(redRecord, W.getGalacticDayCount(), false);
    assert.notStrictEqual(
      redRecord.tradeState.activity,
      'LANDED',
      'Offscreen Red merchant must NOT land on Blue planet that refuses permission'
    );

    // 5C. Live NPC over Spice (Gold): Orange has -70 with Gold -> live Orange merchant over Sugar at speed 0 must NOT start LANDING!
    const spiceSugar = W.planets[0];
    const orangeMerchant = W.buildShip(HULLS_DATA.find((h) => h.name === 'Avocado'), ENGINES_DATA[0], orangePaint);
    orangeMerchant.sprite.position.set(spiceSugar.sprite.x, spiceSugar.sprite.y);
    orangeMerchant.data.vx = 0;
    orangeMerchant.data.vy = 0;
    orangeMerchant.data.tradeState.activity = 'IN_FLIGHT';
    orangeMerchant.data.tradeState.plan = {
      action: 'BUY',
      targetSystemId: W.currentSystemId,
      targetPlanetName: spiceSugar.data.name,
    };
    W.ships.length = 0;
    W.ships.push(orangeMerchant);
    // Ensure Orange isn't distracted by player (god mode or peaceful player relation)
    W.setFactionRelation('Player', 'Orange', 0, 'unknown');
    simNowMs += 16;
    tickerCallback(1);
    assert.notStrictEqual(
      orangeMerchant.data.tradeState.activity,
      'LANDING',
      'Live Orange merchant over Gold planet (-70 relation) must be refused landing permission'
    );

    // 5D. Explicit war status denies landing even if numeric score were >= 0
    const origGoldPink = W.getFactionRelation('Gold', 'Pink');
    const pinkPaint = FACTION_PAINTS.find((p) => p.name === 'Pink');
    W.setFactionRelation('Gold', 'Pink', 0, 'war');
    const pinkShip = W.buildShip(HULLS_DATA.find((h) => h.name === 'Avocado'), ENGINES_DATA[0], pinkPaint);
    const warCheck = W.canShipLandOnPlanet(pinkShip, spiceSugar, W.currentSystemId);
    assert.strictEqual(warCheck.allowed, false, 'Faction at war must be denied landing even at score 0');
    assert.strictEqual(warCheck.reason, 'faction_at_war', 'Denial reason should report faction_at_war');
    W.setFactionRelation('Gold', 'Pink', origGoldPink.score, origGoldPink.status);

    // 5E. Mid-landing abort: if an NPC is already in LANDING animation over a warring faction's planet, it must abort and NOT land/trade
    orangeMerchant.data.tradeState.activity = 'LANDING';
    orangeMerchant.data.tradeState.landAnimProgress = 0.8;
    orangeMerchant.data.tradeState.landedPlanetName = spiceSugar.data.name;
    orangeMerchant.sprite.scale.set(0.2, 0.2);
    simNowMs += 16;
    tickerCallback(1);
    assert.strictEqual(
      orangeMerchant.data.tradeState.activity,
      'IN_FLIGHT',
      'NPC mid-landing over a warring faction planet must abort back to IN_FLIGHT'
    );
    assert.strictEqual(orangeMerchant.sprite.scale.x, 1, 'Aborted landing must restore ship scale to 1');

    // 5F. Direct executeNpcPlanetTrade must refuse trading/refueling on a warring planet
    orangeMerchant.data.jumpFuel = 0;
    const creditsBeforeDeniedTrade = orangeMerchant.data.credits;
    const tradeRes = W.executeNpcPlanetTrade(orangeMerchant.data, spiceSugar.data, W.currentSystemId, orangeMerchant);
    assert.strictEqual(tradeRes.denied, true, 'executeNpcPlanetTrade must deny trade on warring planet');
    assert.strictEqual(orangeMerchant.data.jumpFuel, 0, 'Warring planet must not refuel enemy NPC');
    assert.strictEqual(orangeMerchant.data.credits, creditsBeforeDeniedTrade, 'Warring planet must not transact credits with enemy NPC');

    // 5G. Offscreen NPC emerging from wormhole (JUMPING) into a warring system must not get stuck in JUMPING or land there
    const jumpingRedRecord = {
      ...redRecord,
      id: 99103,
      tradeState: {
        activity: 'JUMPING',
        pausedUntilDay: W.getGalacticDayCount(),
        pendingAction: 'EMERGE_FROM_WORMHOLE',
        plan: { action: 'BUY', targetSystemId: blueSys.id, targetPlanetName: bluePlanetDef.name },
      },
    };
    W.simulateOffscreenMerchantDay(jumpingRedRecord, W.getGalacticDayCount(), false);
    assert.notStrictEqual(
      jumpingRedRecord.tradeState.activity,
      'LANDED',
      'Emerging Red NPC must NOT land on Blue warring planet'
    );
    assert(
      jumpingRedRecord.systemId !== blueSys.id || jumpingRedRecord.tradeState.activity === 'IN_FLIGHT',
      'Emerging Red NPC must either jump out toward a permitted system or stay IN_FLIGHT (not stuck in JUMPING/LANDED in enemy system)'
    );

    // 5H. Destroyed NPC in a warring faction's system must NOT recover to the warring planet's shipyard
    const orangeShipyard = W.findNearestShipyardPlanet(orangeMerchant, W.currentSystemId);
    assert(orangeShipyard && orangeShipyard.planetData, 'Orange NPC must find a permitted shipyard');
    assert.notStrictEqual(
      orangeShipyard.systemId,
      W.currentSystemId,
      'Orange NPC destroyed in Gold-controlled Spice must NOT recover at a Gold shipyard'
    );
    assert.strictEqual(
      W.canShipLandOnPlanet(orangeMerchant, orangeShipyard.planetData, orangeShipyard.systemId).allowed,
      true,
      `Recovered shipyard ${orangeShipyard.planetName} (${orangeShipyard.systemName}) must allow Orange NPC landing`
    );

    console.log('✓ 5. Planets governed by warring/hostile factions refuse NPC landing across route planning, live flight, mid-landing abort, trade, offscreen sim, and shipyard recovery');
  }

  console.log('\nALL REPUTATION AND LANDING DENIAL TESTS PASSED!');
  process.exit(0);
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
