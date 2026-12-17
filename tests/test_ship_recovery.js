'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Ship Recovery System (Player & NPCs) ---');

// 1. Verify index.html contains Recovery modal elements
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
assert(html.includes('id="recovery-modal"'), 'index.html must include #recovery-modal');
assert(html.includes('id="recovery-message"'), 'index.html must include #recovery-message');
assert(html.includes('id="recovery-summary-grid"'), 'index.html must include #recovery-summary-grid');
assert(html.includes('id="recovery-continue-btn"'), 'index.html must include #recovery-continue-btn');
console.log('✓ index.html Ship Recovery modal markup verified');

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

const mockElement = (tagOrId = '') => {
  const initialClasses = [];
  if (tagOrId.includes('modal') || tagOrId.includes('panel-trade') || tagOrId.includes('panel-outfitter') || tagOrId.includes('panel-shipyard')) {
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
    focus() { global.document.activeElement = el; },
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

const windowListeners = {};
global.window = {
  innerWidth: 1200,
  innerHeight: 800,
  addEventListener: (ev, fn) => {
    if (!windowListeners[ev]) windowListeners[ev] = [];
    windowListeners[ev].push(fn);
  },
};

global.document = {
  activeElement: null,
  getElementById: (id) => getOrCreateEl(id),
  createElement: (tag) => mockElement(tag),
  querySelector: () => null,
  querySelectorAll: () => [],
};

const mockImg = { width: 32, height: 32 };
global.Image = class {
  constructor() { this.width = 32; this.height = 32; this.complete = true; }
  set src(val) {
    this._src = val;
    if (typeof this.onload === 'function') setTimeout(() => this.onload(), 0);
  }
  get src() { return this._src; }
};

global.PIXI = {
  Application: class {
    constructor() {
      this.stage = {
        children: [],
        addChild(c) { this.children.push(c); return c; },
        removeChild(c) {
          const i = this.children.indexOf(c);
          if (i >= 0) this.children.splice(i, 1);
          return c;
        },
      };
      this.canvas = mockElement('canvas');
      this.ticker = { add() {}, remove() {} };
      this.screen = { width: 800, height: 600 };
    }
    async init() {}
  },
  Assets: {
    async load() {},
    get() { return { source: { resource: mockImg }, width: 32, height: 32 }; },
  },
  Container: class {
    constructor() {
      this.children = [];
      this._position = { x: 0, y: 0, set(x, y) { this.x = x; this.y = y; } };
      this.pivot = { x: 0, y: 0, set(x, y) { this.x = x; this.y = y; } };
      this.scale = { x: 1, y: 1, set(x, y) { this.x = x; this.y = y != null ? y : x; } };
      this.rotation = 0;
      this.visible = true;
      this.alpha = 1;
      this.destroyed = false;
    }
    get position() { return this._position; }
    get x() { return this._position.x; }
    set x(v) { this._position.x = v; }
    get y() { return this._position.y; }
    set y(v) { this._position.y = v; }
    addChild(c) { c.parent = this; this.children.push(c); return c; }
    removeChild(c) {
      const i = this.children.indexOf(c);
      if (i >= 0) this.children.splice(i, 1);
      c.parent = null;
      return c;
    }
    addChildAt(c, idx) { c.parent = this; this.children.splice(idx, 0, c); return c; }
    getChildIndex(c) { return this.children.indexOf(c); }
    destroy() { this._position = null; this.destroyed = true; }
  },
  Sprite: class {
    constructor(tex) {
      this.texture = tex;
      this.position = { x: 0, y: 0, set(x, y) { this.x = x; this.y = y; } };
      this.pivot = { x: 0, y: 0, set(x, y) { this.x = x; this.y = y; } };
      this.anchor = { x: 0, y: 0, set(x, y) { this.x = x; this.y = y != null ? y : x; } };
      this.scale = { x: 1, y: 1, set(x, y) { this.x = x; this.y = y != null ? y : x; } };
      this.rotation = 0;
      this.visible = true;
      this.alpha = 1;
      this.tint = 0xffffff;
    }
    get x() { return this.position.x; }
    set x(v) { this.position.x = v; }
    get y() { return this.position.y; }
    set y(v) { this.position.y = v; }
    destroy() {}
  },
  Graphics: class {
    constructor() { this.visible = true; }
    clear() { return this; }
    circle() { return this; }
    rect() { return this; }
    moveTo() { return this; }
    lineTo() { return this; }
    stroke() { return this; }
    fill() { return this; }
  },
  ParticleContainer: class {
    constructor() { this.particles = []; }
    addParticle(p) { this.particles.push(p); }
    removeParticle(p) {
      const i = this.particles.indexOf(p);
      if (i >= 0) this.particles.splice(i, 1);
    }
    removeParticles() { this.particles.length = 0; }
  },
  Particle: class {
    constructor(opts = {}) { Object.assign(this, opts); }
  },
  Texture: {
    from(src) { return { source: { resource: src || mockImg }, width: 32, height: 32 }; },
  },
};

global.requestAnimationFrame = () => {};

function dispatchKeyDown(code, key, keyCode) {
  let prevented = false;
  const evt = {
    code,
    key,
    keyCode,
    target: { tagName: 'BODY' },
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    preventDefault() { prevented = true; },
  };
  for (const fn of (windowListeners['keydown'] || [])) {
    fn(evt);
  }
  return prevented;
}

(async () => {
  const mainExp = require('../main.js');
  await new Promise((r) => setTimeout(r, 80));

  const W = global.window;
  const playerShip = W.playerShip;
  assert(playerShip && playerShip.data, 'playerShip initialized');

  // 2. Verify recovery financial math & 2-12 day range
  const seenDays = new Set();
  for (let i = 0; i < 120; i++) {
    const out = W.computeShipRecoveryOutcome(playerShip);
    assert(
      Number.isInteger(out.repairDays) && out.repairDays >= 2 && out.repairDays <= 12,
      `repairDays must be integer in [2, 12], got ${out.repairDays}`
    );
    seenDays.add(out.repairDays);
  }
  assert(seenDays.size >= 5, `repairDays should vary across [2, 12], got ${Array.from(seenDays).join(', ')}`);

  // Rich pilot: 200,000 cr -> loses half (100,000), deducts half ship cost, stays well above 1,000 cr
  playerShip.data.credits = 200000;
  const shipVal = W.getShipTotalValue(playerShip);
  const expectedRepairFee = Math.round(shipVal * 0.5);
  const richOutcome = W.computeShipRecoveryOutcome(playerShip, 5);
  assert.strictEqual(richOutcome.creditsLostInDestruction, 100000);
  assert.strictEqual(richOutcome.repairCost, expectedRepairFee);
  assert.strictEqual(richOutcome.workedOddJobs, false);
  assert.strictEqual(richOutcome.finalCredits, 100000 - expectedRepairFee);

  // Poor pilot: 2,000 cr -> loses half (1,000), deducts half ship cost (< 1,000) -> odd jobs brings back to 1,000 cr
  playerShip.data.credits = 2000;
  const poorOutcome = W.computeShipRecoveryOutcome(playerShip, 6);
  assert.strictEqual(poorOutcome.creditsLostInDestruction, 1000);
  assert.strictEqual(poorOutcome.workedOddJobs, true);
  assert.strictEqual(poorOutcome.finalCredits, 1000);
  console.log('✓ Recovery financial math (50% credit loss, 50% ship cost fee, 1,000 cr odd-jobs floor, 2-12 days) verified');

  // 3. Test Player Ship Destruction & Recovery (nearest shipyard, cargo loss, odd jobs, galaxy time advance, modal)
  const pepperPlanet = W.planets.find((p) => p && p.data && p.data.name === 'Pepper');
  const sugarPlanet = W.planets.find((p) => p && p.data && p.data.name === 'Sugar');
  assert(pepperPlanet && sugarPlanet, 'Spice must have Pepper and Sugar');

  // Move Pepper closer to player than Sugar so Pepper is the nearest shipyard
  const shiftToNearPepperX = playerShip.sprite.x - (pepperPlanet.sprite.x + 80);
  const shiftToNearPepperY = playerShip.sprite.y - pepperPlanet.sprite.y;
  W.systemCenter.x += shiftToNearPepperX;
  W.systemCenter.y += shiftToNearPepperY;
  for (const p of W.planets) { p.sprite.x += shiftToNearPepperX; p.sprite.y += shiftToNearPepperY; }
  for (const wh of W.wormholes) { wh.sprite.x += shiftToNearPepperX; wh.sprite.y += shiftToNearPepperY; }

  // Load cargo and set low credits to trigger odd jobs, damage player to 0 armor, and snapshot remote merchants
  playerShip.data.credits = 2000;
  playerShip.data.cargo = {
    water_ice: { goodId: 'water_ice', name: 'Water Ice', unitMass: 50, quantity: 3, avgPrice: 40 },
  };
  W.recalculateShipPhysics(playerShip);
  playerShip.data.shield = 0;
  playerShip.data.hullHealth = 0;
  playerShip.data.armor = 0;
  playerShip.data.jumpFuel = 0;

  const dayBefore = W.getGalacticDayCount();
  const remoteSnapshot = new Map();
  for (const rec of W.galaxyNpcRegistry.values()) {
    if (rec.systemId !== W.currentSystemId && rec.npcRole === 'merchant') {
      remoteSnapshot.set(rec.id, { systemId: rec.systemId, credits: rec.credits });
    }
  }

  // Trigger player destruction via destroyShip(playerShip)
  W.destroyShip(playerShip);

  assert.strictEqual(W.isRecovering, true, 'Player destruction must open recovery modal (isRecovering = true)');
  const report = W.lastRecoveryReport;
  assert(report, 'lastRecoveryReport must be populated');
  assert.strictEqual(report.planetName, 'Pepper', 'Player must recover at nearest shipyard (Pepper)');
  assert(report.repairDays >= 2 && report.repairDays <= 12, 'Repair days must be between 2 and 12');
  assert.strictEqual(W.getGalacticDayCount(), dayBefore + report.repairDays, 'Galactic date must advance by repairDays');
  assert.strictEqual(W.getShipCargoMass(playerShip), 0, 'Player cargo must be lost on destruction');
  assert.strictEqual(playerShip.data.credits, 1000, 'Odd jobs must restore player credits to 1,000 cr');
  assert.strictEqual(playerShip.data.isDestroyed, false, 'Player ship must be restored (not destroyed)');
  assert.strictEqual(playerShip.data.isDisabled, false, 'Player ship must not be disabled');
  assert.strictEqual(playerShip.data.hullHealth, playerShip.data.maxHullHealth, 'Player armor must be fully repaired');
  assert.strictEqual(playerShip.data.shield, playerShip.data.maxShield, 'Player shields must be fully repaired');
  assert.strictEqual(playerShip.data.energy, playerShip.data.maxEnergy, 'Player energy must be full');
  assert.strictEqual(playerShip.data.jumpFuel, playerShip.data.maxJumpFuel, 'Player jump fuel must be topped up at shipyard');

  // Verify player is repositioned directly over Pepper
  const distToPepper = Math.hypot(playerShip.sprite.x - pepperPlanet.sprite.x, playerShip.sprite.y - pepperPlanet.sprite.y);
  assert(distToPepper < 1, `Player must re-launch right over Pepper (dist=${distToPepper})`);

  // Verify off-screen galaxy actually simulated forward during player's repairDays!
  let remoteMoved = 0;
  for (const [id, before] of remoteSnapshot.entries()) {
    const after = W.galaxyNpcRegistry.get(id);
    if (after && (after.systemId !== before.systemId || after.credits !== before.credits)) {
      remoteMoved++;
    }
  }
  assert(remoteMoved >= 10, `Off-screen galaxy must advance during player repair days (only ${remoteMoved} changed)`);

  // Verify Recovery modal text box explains the events
  const modalEl = document.getElementById('recovery-modal');
  const msgText = document.getElementById('recovery-message').textContent;
  assert.strictEqual(modalEl.classList.contains('hidden'), false, 'Recovery modal must be visible');
  assert(msgText.includes('Pepper'), 'Recovery message must name nearest shipyard planet');
  assert(msgText.includes('Water Ice'), 'Recovery message must note lost cargo');
  assert(msgText.includes('odd jobs'), 'Recovery message must explain odd jobs when credits fell below 1,000 cr');
  assert(msgText.includes(`${report.repairDays} days`), 'Recovery message must state repair duration');

  // Verify simulation pauses while recovery modal is open, and Enter closes it cleanly
  playerShip.data.vx = 50;
  const pxBeforePause = pepperPlanet.sprite.x;
  W.gameLoop(10);
  assert.strictEqual(pepperPlanet.sprite.x, pxBeforePause, 'gameLoop must pause while recovery modal is open');

  assert.strictEqual(dispatchKeyDown('Enter', 'Enter', 13), true, 'Enter must close recovery modal');
  assert.strictEqual(W.isRecovering, false, 'isRecovering must be false after dismissing modal');
  assert.strictEqual(modalEl.classList.contains('hidden'), true, 'Recovery modal must be hidden after dismissal');
  playerShip.data.vx = 0;
  console.log(`✓ Player recovery verified (relocated to Pepper, +${report.repairDays} days simulated, ${remoteMoved} off-screen ships progressed, modal shown & dismissed)`);

  // 4. Test NPC Ship Destruction & Recovery (waits out repair days, then re-launches from nearest shipyard fully repaired!)
  const bluePaint = paintsMod.FACTION_PAINTS.find((p) => p.name === 'Blue');
  const crabHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Crab');
  W.spawnNpcShips(1, { hull: crabHull, paint: bluePaint });
  const npc = W.ships[W.ships.length - 1];
  const npcId = npc.data.id;
  const npcName = npc.data.shipName;

  // Position NPC closest to Sugar with cargo and high credits (250,000 cr)
  npc.sprite.position.set(sugarPlanet.sprite.x + 25, sugarPlanet.sprite.y);
  npc.data.credits = 250000;
  npc.data.cargo = {
    ore: { goodId: 'ore', name: 'Raw Ore', unitMass: 100, quantity: 4, avgPrice: 90 },
  };
  W.recalculateShipPhysics(npc);
  const npcValue = W.getShipTotalValue(npc);
  const expectedNpcCredits = 125000 - Math.round(npcValue * 0.5);
  const npcDestroyDay = W.getGalacticDayCount();

  W.destroyShip(npc);
  assert.strictEqual(npc.data.isDestroyed, true, 'Live NPC object marked isDestroyed');
  assert.strictEqual(W.ships.some((s) => s.data.id === npcId), false, 'Destroyed NPC removed from active space');

  const rec = W.galaxyNpcRegistry.get(npcId);
  assert(rec, 'Destroyed NPC must be scheduled for recovery in galaxyNpcRegistry');
  assert.strictEqual(rec.isDestroyed, false, 'Recovery record must NOT be permanently destroyed');
  assert.strictEqual(rec.tradeState.activity, 'REPAIRING', 'NPC must enter REPAIRING state');
  assert.strictEqual(rec.tradeState.landedPlanetName, 'Sugar', 'NPC must recover at nearest shipyard (Sugar)');
  assert.strictEqual(Object.keys(rec.cargo).length, 0, 'NPC cargo must be lost on destruction');
  assert.strictEqual(rec.credits, expectedNpcCredits, 'NPC credits must reflect 50% loss + 50% ship cost fee');
  assert.strictEqual(rec.hullHealth, rec.maxHullHealth, 'Recovered NPC record must have full armor');
  assert.strictEqual(rec.shield, rec.maxShield, 'Recovered NPC record must have full shields');

  const npcRepairDays = rec.tradeState.pausedUntilDay - npcDestroyDay;
  assert(npcRepairDays >= 2 && npcRepairDays <= 12, `NPC repair wait must be 2-12 days, got ${npcRepairDays}`);

  // Advance (npcRepairDays - 1) days -> NPC must STILL be repairing (not launched yet!)
  W.advanceGalacticDate(npcRepairDays - 1);
  assert.strictEqual(W.ships.some((s) => s.data.id === npcId), false, 'NPC must wait out full repair duration before relaunching');

  // Advance final day -> NPC launches from Sugar in TAKING_OFF fully repaired!
  W.advanceGalacticDate(1);
  const relaunchedNpc = W.ships.find((s) => s.data.id === npcId);
  assert(relaunchedNpc, 'NPC must relaunch once repair days elapse');
  assert.strictEqual(relaunchedNpc.data.shipName, npcName, 'Relaunched NPC keeps its name');
  assert.strictEqual(relaunchedNpc.data.tradeState.activity, 'TAKING_OFF', 'Relaunched NPC starts in TAKING_OFF over shipyard');
  assert.strictEqual(relaunchedNpc.data.hullHealth, relaunchedNpc.data.maxHullHealth, 'Relaunched NPC has full armor');
  assert.strictEqual(relaunchedNpc.data.shield, relaunchedNpc.data.maxShield, 'Relaunched NPC has full shields');
  assert.strictEqual(relaunchedNpc.data.credits, expectedNpcCredits, 'Relaunched NPC keeps post-recovery credits');

  // Finish takeoff animation -> IN_FLIGHT
  for (let f = 0; f < 50; f++) W.gameLoop(1);
  assert.strictEqual(relaunchedNpc.data.tradeState.activity, 'IN_FLIGHT', 'Relaunched NPC enters IN_FLIGHT after takeoff');
  console.log(`✓ NPC recovery verified (${npcName} waited ${npcRepairDays} days at Sugar, relaunched fully repaired with ${expectedNpcCredits.toLocaleString()} cr)`);

  // 5. Verify poor NPC also gets the 1,000 cr odd-jobs floor
  W.spawnNpcShips(1, { hull: crabHull, paint: bluePaint });
  const poorNpc = W.ships[W.ships.length - 1];
  const poorNpcId = poorNpc.data.id;
  poorNpc.data.credits = 500;
  W.destroyShip(poorNpc);
  const poorRec = W.galaxyNpcRegistry.get(poorNpcId);
  assert.strictEqual(poorRec.credits, 1000, 'Poor NPC below 1,000 cr after recovery must work odd jobs back up to 1,000 cr');
  console.log('✓ Poor NPC odd-jobs floor (1,000 cr) verified');

  // 6. Verify cross-system nearest shipyard fallback when current system has no shipyards
  const prevFlags = W.planets.map((p) => p.data.hasShipyard);
  const spiceSys = systemsMod.SYSTEMS_DATA.find((s) => s.id === 'spice');
  const prevDefFlags = spiceSys.planets.map((p) => p.hasShipyard);
  for (const p of W.planets) p.data.hasShipyard = false;
  for (const p of spiceSys.planets) p.hasShipyard = false;

  const remoteShipyard = W.findNearestShipyardPlanet(playerShip, 'spice');
  assert.notStrictEqual(remoteShipyard.systemId, 'spice', 'Should fall back to nearest connected system with a shipyard');
  assert.strictEqual(remoteShipyard.hops, 1, 'Nearest connected system shipyard should be 1 hop away');

  // Restore flags
  W.planets.forEach((p, i) => { p.data.hasShipyard = prevFlags[i]; });
  spiceSys.planets.forEach((p, i) => { p.hasShipyard = prevDefFlags[i]; });
  console.log(`✓ Cross-system nearest shipyard BFS fallback verified (${remoteShipyard.planetName} in ${remoteShipyard.systemName})`);

  // 7. Regression test: lethal projectile hitting player inside gameLoop while multiple other projectiles exist
  // must NOT crash with "undefined is not an object (evaluating 'proj.originTime')" during or after recovery launch!
  const orangePaint = paintsMod.FACTION_PAINTS.find((p) => p.name === 'Orange');
  const anvilHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Anvil');
  const killerNpc = W.buildShip(anvilHull, null, orangePaint);
  killerNpc.data.hostileToPlayer = true;
  killerNpc.data.combatTarget = playerShip;
  killerNpc.sprite.position.set(playerShip.sprite.x, playerShip.sprite.y + 18);
  killerNpc.sprite.rotation = 0; // pointing straight at playerShip
  W.ships.push(killerNpc);

  playerShip.data.shield = 0;
  playerShip.data.hullHealth = 1;
  playerShip.data.armor = 1;
  playerShip.data.isDisabled = false;
  playerShip.data.isDestroyed = false;

  // Fire 4 stray shots first (indices 0..3), then fire lethal shot from killerNpc right at playerShip (index 4)
  const fireNow = performance.now();
  for (let k = 0; k < 4; k++) {
    playerShip.data.weapons.forEach((s) => { s.lastFired = -Infinity; });
    playerShip.data.energy = playerShip.data.maxEnergy;
    W.fireShipWeapons(playerShip, fireNow);
  }
  killerNpc.data.weapons.forEach((s) => { s.lastFired = -Infinity; });
  killerNpc.data.energy = killerNpc.data.maxEnergy;
  W.fireShipWeapons(killerNpc, fireNow);

  // Must cleanly trigger recovery without throwing on remaining indices i=3..0
  for (let t = 0; t < 10 && !W.isRecovering; t++) {
    W.gameLoop(1);
  }
  assert.strictEqual(W.isRecovering, true, 'Lethal projectile in gameLoop must open recovery modal');

  // Dismiss recovery modal ("Launch Ship") and tick gameLoop again
  document.getElementById('recovery-continue-btn').click();
  assert.strictEqual(W.isRecovering, false, 'Clicking Launch Ship closes recovery modal');
  W.gameLoop(1);
  console.log('✓ Regression test passed: lethal projectile among multiple projectiles recovers & relaunches cleanly');

  console.log('\nALL SHIP RECOVERY TESTS PASSED!');
  process.exit(0);
})().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
