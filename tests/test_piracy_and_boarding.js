'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Piracy, Boarding, Plundering, and Emergency Repairs ---');

// 1. Verify index.html contains Boarding modal and Hail Request Repair UI
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
assert(html.includes('id="boarding-modal"'), 'index.html must include #boarding-modal');
assert(html.includes('id="boarding-panel-choice"'), 'index.html must include #boarding-panel-choice');
assert(html.includes('id="boarding-panel-plunder"'), 'index.html must include #boarding-panel-plunder');
assert(html.includes('id="boarding-repair-btn"'), 'index.html must include #boarding-repair-btn');
assert(html.includes('id="boarding-board-btn"'), 'index.html must include #boarding-board-btn');
assert(html.includes('id="boarding-target-list"'), 'index.html must include #boarding-target-list');
assert(html.includes('id="boarding-player-list"'), 'index.html must include #boarding-player-list');
assert(html.includes('id="boarding-seize-all-btn"'), 'index.html must include #boarding-seize-all-btn');
assert(html.includes('id="hail-request-repair-btn"'), 'index.html must include #hail-request-repair-btn');
console.log('✓ index.html Boarding modal and Hail Request Repair markup verified');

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
  if (
    tagOrId.includes('modal') ||
    tagOrId.includes('panel-trade') ||
    tagOrId.includes('panel-outfitter') ||
    tagOrId.includes('panel-shipyard') ||
    tagOrId === 'boarding-panel-plunder' ||
    tagOrId === 'hail-request-repair-btn'
  ) {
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
    findByAttr(attrName, attrVal) {
      const results = [];
      const walk = (node) => {
        if (node && typeof node.getAttribute === 'function' && node.getAttribute(attrName) === attrVal) {
          results.push(node);
        }
        for (const ch of (node && node.children) || []) walk(ch);
      };
      walk(this);
      return results;
    },
    findButtons(label) {
      const found = [];
      const walk = (node) => {
        if (node && node.tagName === 'BUTTON' && (!label || node.textContent === label)) {
          found.push(node);
        }
        for (const ch of (node && node.children) || []) walk(ch);
      };
      walk(this);
      return found;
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

(async () => {
  require('../main.js');
  await new Promise((r) => setTimeout(r, 80));

  const W = global.window;
  const playerShip = W.playerShip;
  const anvilHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Anvil'); // 200 kg hold, 10 armor, 7px hullRadius
  const boatHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Boat');   // 13000 kg hold, 40 armor, 10px hullRadius
  const hammerHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Hammer'); // 100 armor
  const crabHull = hullsMod.HULLS_DATA.find((h) => h.name === 'Crab');   // 2400 kg hold
  const bluePaint = paintsMod.FACTION_PAINTS.find((p) => p.name === 'Blue');
  const greenPaint = paintsMod.FACTION_PAINTS.find((p) => p.name === 'Green');
  const orangePaint = paintsMod.FACTION_PAINTS.find((p) => p.name === 'Orange'); // Corsair Raiders
  const purplePaint = paintsMod.FACTION_PAINTS.find((p) => p.name === 'Purple'); // Nebula Fleet

  // Set player to Anvil (200 kg cargo capacity) in open space away from planets
  playerShip.data.credits = 500000;
  W.buyShip(W.planets[0], 'Anvil');
  playerShip.data.credits = 2000;
  playerShip.data.cargo = {};
  W.recalculateShipPhysics(playerShip);
  // Move planets far away so attemptLanding only sees our test disabled ship
  for (const p of W.planets) { p.sprite.x = 5000; p.sprite.y = 5000; }
  for (const wh of W.wormholes) { wh.sprite.x = -8000; wh.sprite.y = -8000; }
  W.ships.length = 0;

  // 2. Verify minimum non-disabled armor calculation across hulls (10 -> 3, 40 -> 9, 100 -> 21)
  assert.strictEqual(W.getMinNonDisabledArmor(W.buildShip(anvilHull)), 3);
  assert.strictEqual(W.getMinNonDisabledArmor(W.buildShip(boatHull)), 9);
  assert.strictEqual(W.getMinNonDisabledArmor(W.buildShip(hammerHull)), 21);
  console.log('✓ Minimum non-disabled armor thresholds verified (Anvil: 3, Boat: 9, Hammer: 21)');

  // 3. Test docking preconditions (overlap hitboxes + match speed) & Repair choice
  W.spawnNpcShips(1, { hull: boatHull, paint: bluePaint });
  const disabledBoat = W.ships[0];
  disabledBoat.data.hullHealth = 4; // <= 8 (20% of 40) -> disabled
  disabledBoat.data.armor = 4;
  disabledBoat.data.isDisabled = true;
  disabledBoat.data.credits = 4000;
  disabledBoat.data.cargo = {
    water_ice: { goodId: 'water_ice', name: 'Water Ice', unitMass: 50, quantity: 3, avgPrice: 40 },
    exotic_crystals: { goodId: 'exotic_crystals', name: 'Exotic Crystals', unitMass: 50, quantity: 5, avgPrice: 650 },
  };
  disabledBoat.data.vx = 0;
  disabledBoat.data.vy = 0;

  // Too far away (outside 7 + 10 = 17px hitbox overlap) -> cannot dock
  disabledBoat.sprite.position.set(playerShip.sprite.x + 30, playerShip.sprite.y);
  playerShip.data.vx = 0;
  playerShip.data.vy = 0;
  assert.strictEqual(W.attemptLanding(), false, 'Cannot dock outside overlapping hitboxes');

  // Overlapping hitboxes (10px <= 17px) but moving too fast (relSpeed = 25 >= 10) -> blocked
  disabledBoat.sprite.position.set(playerShip.sprite.x + 10, playerShip.sprite.y);
  playerShip.data.vx = 25;
  assert.strictEqual(W.attemptLanding(), false, 'Cannot dock when speed is not matched');
  assert(
    document.getElementById('game-notification').textContent.toLowerCase().includes('match speed'),
    'Must show Match speed notification'
  );

  // Overlapping hitboxes AND matched speed -> opens Boarding choice modal!
  playerShip.data.vx = 3;
  assert.strictEqual(W.attemptLanding(), true, 'Docking succeeds when overlapping hitboxes & matched speed');
  assert.strictEqual(W.isBoarding, true, 'isBoarding must be true');
  assert.strictEqual(W.boardingViewMode, 'choice', 'Docking must open on Repair/Board choice view');
  assert.strictEqual(document.getElementById('boarding-modal').classList.contains('hidden'), false);

  // Test Repair Ship choice -> repairs Boat from 4 armor up to 9 (minimum non-disabled) & closes modal
  document.getElementById('boarding-repair-btn').click();
  assert.strictEqual(W.isBoarding, false, 'Repairing closes boarding modal');
  assert.strictEqual(disabledBoat.data.isDisabled, false, 'Repaired ship must no longer be disabled');
  assert.strictEqual(disabledBoat.data.hullHealth, 9, 'Boat must be repaired to minimum non-disabled armor (9)');
  console.log('✓ Disabled ship docking preconditions (hitbox overlap + speed match) and Repair choice verified');

  // 4. Test Boarding / Plunder view: 25% credits, permanent 75% safe floor across repeated boardings, and cargo capacity
  disabledBoat.data.hullHealth = 4;
  disabledBoat.data.armor = 4;
  disabledBoat.data.isDisabled = true;
  disabledBoat.data.boardingProtectedCredits = null; // fresh disabled episode
  disabledBoat.data.credits = 4000;
  playerShip.data.credits = 2000;
  playerShip.data.cargo = {};
  W.recalculateShipPhysics(playerShip);

  assert.strictEqual(W.attemptLanding(), true);
  // Verify choice summary mentions unsecured credits without exposing percentages or vault mechanics
  const choiceText = document.getElementById('boarding-choice-summary').textContent;
  assert(choiceText.toLowerCase().includes('unsecured credits'), 'Choice text should mention unsecured credits');
  assert(!choiceText.includes('25%') && !choiceText.includes('75%') && !choiceText.toLowerCase().includes('encrypted'),
    `Choice text should not explain percentages or vault mechanics, got "${choiceText}"`);

  document.getElementById('boarding-board-btn').click();
  assert.strictEqual(W.boardingViewMode, 'plunder', 'Clicking Board Ship switches to plunder view');
  assert.strictEqual(document.getElementById('boarding-panel-plunder').classList.contains('hidden'), false);

  // Verify Unsecured Credits row has clean label without percentage/protected mechanics text
  const credRowEl = document.getElementById('boarding-target-list').findByAttr('data-plunder-credits', 'true')[0];
  assert(credRowEl, 'Unsecured Credits row must exist');
  const credTitleText = credRowEl.children[0].children[0].textContent;
  assert.strictEqual(credTitleText, 'Unsecured Credits', `Expected clean label "Unsecured Credits", got "${credTitleText}"`);

  // Seize credits -> takes exact 25% (1,000 cr), leaving 3,000 cr (75%) protected
  const targetListEl = document.getElementById('boarding-target-list');
  const seizeBtn = targetListEl.findButtons('Seize')[0];
  assert(seizeBtn && !seizeBtn.disabled, 'Seize credits button must be enabled');
  seizeBtn.click();

  assert.strictEqual(playerShip.data.credits, 3000, 'Player must gain 25% (1,000 cr)');
  assert.strictEqual(disabledBoat.data.credits, 3000, 'Target must retain 75% (3,000 cr) safely');
  assert.strictEqual(W.getSeizableCredits(disabledBoat), 0, 'Remaining 75% must have 0 seizable credits');

  // Steal Jump Fuel: player Anvil has maxJumpFuel = 2; set current fuel to 0 and Boat to 6 -> take 1, then Max (takes 1 more -> 2/2 full)
  playerShip.data.jumpFuel = 0;
  disabledBoat.data.jumpFuel = 6;
  W.renderBoardingModal();
  const fuelRowEl = document.getElementById('boarding-target-list').findByAttr('data-plunder-fuel', 'true')[0];
  assert(fuelRowEl, 'Jump Fuel row must exist in plunder window');
  fuelRowEl.findButtons('Take 1')[0].click();
  assert.strictEqual(playerShip.data.jumpFuel, 1, 'Taking 1 jump fuel increments player fuel');
  assert.strictEqual(disabledBoat.data.jumpFuel, 5, 'Taking 1 jump fuel decrements target fuel');

  const fuelRowEl2 = document.getElementById('boarding-target-list').findByAttr('data-plunder-fuel', 'true')[0];
  fuelRowEl2.findButtons('Max')[0].click();
  assert.strictEqual(playerShip.data.jumpFuel, 2, 'Taking Max fills player fuel cells to cap (2/2)');
  assert.strictEqual(disabledBoat.data.jumpFuel, 4, 'Target retains remaining 4 fuel');
  const fuelRowEl3 = document.getElementById('boarding-target-list').findByAttr('data-plunder-fuel', 'true')[0];
  assert.strictEqual(fuelRowEl3.findButtons('Take 1')[0].disabled, true, 'Cannot steal more jump fuel once fuel cells are full');

  // Take cargo: Anvil has 200 kg capacity -> take 1 Water Ice (50 kg) + Max Exotic Crystals (3 * 50 kg = 150 kg -> 200 kg full!)
  const iceRow = document.getElementById('boarding-target-list').findByAttr('data-plunder-good', 'water_ice')[0];
  iceRow.findButtons('Take 1')[0].click();
  assert.strictEqual(W.getShipCargoMass(playerShip), 50);

  const crystalRow = document.getElementById('boarding-target-list').findByAttr('data-plunder-good', 'exotic_crystals')[0];
  crystalRow.findButtons('Max')[0].click();
  assert.strictEqual(W.getShipCargoMass(playerShip), 200, 'Player cargo hold must fill cleanly to 200 kg cap');
  assert.strictEqual(playerShip.data.cargo.exotic_crystals.quantity, 3);
  assert.strictEqual(playerShip.data.cargo.exotic_crystals.avgPrice, 0, 'Seized cargo avgPrice must be 0 cr');
  assert.strictEqual(disabledBoat.data.cargo.exotic_crystals.quantity, 2, 'Remaining cargo stays on disabled ship');

  // Undock, re-board multiple times (even after repairing & disabling again!) -> 75% credits MUST remain untouched!
  document.getElementById('boarding-plunder-close-btn').click();
  assert.strictEqual(W.isBoarding, false);

  for (let repeat = 0; repeat < 3; repeat++) {
    W.repairDisabledShip(disabledBoat);
    disabledBoat.data.hullHealth = 2;
    disabledBoat.data.isDisabled = true;
    const secondSeize = W.seizeCreditsFromShip(playerShip, disabledBoat);
    assert.strictEqual(secondSeize.ok, false, `Repeat boarding #${repeat + 2} must NOT seize protected 75% credits`);
    assert.strictEqual(disabledBoat.data.credits, 3000, 'Last 75% (3,000 cr) must remain safe no matter how many times boarded');
  }
  console.log('✓ Boarding plunder (25% credits, permanent 75% safe floor across repeated boardings, cargo capacity) verified');

  // 5. Test Pirate NPC plundering (Corsair Raiders = Orange, Nebula Fleet = Purple)
  assert.strictEqual(W.isPirateShip(W.buildShip(anvilHull, null, orangePaint)), true, 'Corsair Raiders (Orange) must be pirates');
  assert.strictEqual(W.isPirateShip(W.buildShip(anvilHull, null, purplePaint)), true, 'Nebula Fleet (Purple) must be pirates');
  assert.strictEqual(W.isPirateShip(W.buildShip(anvilHull, null, bluePaint)), false, 'Cobalt Federation (Blue) must NOT be pirates');

  // Case 5A: Pirate fights active hostile first, then plunders disabled hostile once combat ends
  W.ships.length = 0;
  W.spawnNpcShips(1, { hull: crabHull, paint: orangePaint }); // Corsair Raider pirate (2400 kg cargo)
  const pirate = W.ships[0];
  pirate.data.credits = 1000;
  pirate.data.cargo = {};
  pirate.sprite.position.set(playerShip.sprite.x + 120, playerShip.sprite.y);

  W.spawnNpcShips(1, { hull: boatHull, paint: greenPaint }); // Disabled hostile Green freighter (Orange is at war with Green)
  const disabledVictim = W.ships[1];
  disabledVictim.data.hullHealth = 4;
  disabledVictim.data.isDisabled = true;
  disabledVictim.data.credits = 8000;
  disabledVictim.data.cargo = {
    luxury_goods: { goodId: 'luxury_goods', name: 'Luxury Goods', unitMass: 25, quantity: 4, avgPrice: 400 },
  };
  disabledVictim.sprite.position.set(playerShip.sprite.x + 125, playerShip.sprite.y); // right next to pirate

  W.spawnNpcShips(1, { hull: anvilHull, paint: greenPaint }); // Active hostile Green escort
  const activeGuard = W.ships[2];
  activeGuard.sprite.position.set(playerShip.sprite.x + 300, playerShip.sprite.y);

  // While activeGuard is alive & not disabled, pirate must fight activeGuard (NOT plunder yet)
  W.gameLoop(1);
  assert.strictEqual(pirate.data.aiState, 'COMBAT', 'Pirate must fight active enemy before plundering');
  assert.strictEqual(pirate.data.combatTarget, activeGuard, 'Pirate must target non-disabled enemy');

  // Remove activeGuard -> combat has ended -> pirate switches to PLUNDER and boards disabledVictim!
  W.ships.splice(W.ships.indexOf(activeGuard), 1);
  pirate.data.combatTarget = null;
  pirate.sprite.position.set(disabledVictim.sprite.x + 5, disabledVictim.sprite.y);
  pirate.data.vx = 0;
  pirate.data.vy = 0;
  disabledVictim.data.vx = 0;
  disabledVictim.data.vy = 0;

  W.gameLoop(1);
  assert.strictEqual(disabledVictim.data.credits, 6000, 'Pirate must seize 25% (2,000 cr) leaving 75% (6,000 cr) safe');
  assert.strictEqual(pirate.data.credits, 3000, 'Pirate must receive seized 2,000 cr');
  assert.strictEqual(pirate.data.cargo.luxury_goods.quantity, 4, 'Pirate must seize victim cargo');
  assert.strictEqual(Object.keys(disabledVictim.data.cargo).length, 0, 'Victim cargo must be emptied');
  console.log('✓ Corsair Raiders & Nebula Fleet pirate priority (combat first, then plunder disabled hostiles) verified');

  // Case 5B: Nebula Fleet pirate boards disabled PLAYER -> steals credits, jump fuel, and cargo, showing notification
  W.ships.length = 0;
  playerShip.data.credits = 10000;
  playerShip.data.boardingProtectedCredits = null;
  playerShip.data.jumpFuel = 2;
  playerShip.data.cargo = {
    food: { goodId: 'food', name: 'Food Rations', unitMass: 25, quantity: 4, avgPrice: 60 },
  };
  playerShip.data.hullHealth = 2;
  playerShip.data.armor = 2;
  playerShip.data.isDisabled = true;
  playerShip.data.vx = 0;
  playerShip.data.vy = 0;
  W.recalculateShipPhysics(playerShip);

  W.spawnNpcShips(1, { hull: crabHull, paint: purplePaint }); // Nebula Fleet pirate (maxJumpFuel = 4)
  const nebulaPirate = W.ships[0];
  nebulaPirate.data.hostileToPlayer = true;
  nebulaPirate.data.credits = 500;
  nebulaPirate.data.jumpFuel = 1; // has room for 3 fuel -> can steal all 2 from player
  nebulaPirate.data.cargo = {};
  nebulaPirate.sprite.position.set(playerShip.sprite.x + 6, playerShip.sprite.y);
  nebulaPirate.data.vx = 0;
  nebulaPirate.data.vy = 0;

  W.gameLoop(1);
  assert.strictEqual(playerShip.data.credits, 7500, 'Player must lose 25% (2,500 cr), keeping 75% (7,500 cr) safe');
  assert.strictEqual(playerShip.data.jumpFuel, 0, 'Pirate with open fuel cell space must siphon player jump fuel');
  assert.strictEqual(nebulaPirate.data.jumpFuel, 3, 'Pirate receives siphoned jump fuel');
  assert.strictEqual(Object.keys(playerShip.data.cargo).length, 0, 'Pirate must seize player cargo');
  const notifText = document.getElementById('game-notification').textContent;
  assert(
    notifText.includes(nebulaPirate.data.shipName) && notifText.includes('2,500 cr') && notifText.includes('2 jump fuel') && notifText.includes('Food Rations'),
    `Boarding notification must list pirate name, seized credits, jump fuel, and cargo; got "${notifText}"`
  );

  // Second pirate boarding the disabled player takes NOTHING from the protected 75%
  const secondPirate = W.buildShip(crabHull, null, orangePaint);
  secondPirate.data.hostileToPlayer = true;
  const secondPlunder = W.executeNpcPiratePlunder(secondPirate, playerShip);
  assert.strictEqual(secondPlunder.creditsTaken, 0, 'Second pirate must not take any of player protected 75% credits');
  assert.strictEqual(playerShip.data.credits, 7500);
  console.log(`✓ Pirate boarding of disabled player verified (notification: "${notifText}")`);

  // 6. Test Disabled Player Requesting Repair from Neutral (with fee) and Friendly (free) ships via Hail
  W.ships.length = 0;
  W.setFactionRelation('Player', 'Green', 0, 'unknown'); // Neutral
  W.setFactionRelation('Player', 'Blue', 60, 'respected'); // Friendly
  playerShip.data.credits = 5000;
  playerShip.data.hullHealth = 2;
  playerShip.data.armor = 2;
  playerShip.data.isDisabled = true;

  // 6A: Neutral ship charges a small fee, flies in, and repairs player to minimum non-disabled armor (3 for Anvil)
  W.spawnNpcShips(1, { hull: crabHull, paint: greenPaint });
  const neutralHelper = W.ships[0];
  neutralHelper.data.credits = 1000;
  neutralHelper.sprite.position.set(playerShip.sprite.x + 8, playerShip.sprite.y);
  neutralHelper.data.vx = 0;
  neutralHelper.data.vy = 0;

  W.openHailModal(neutralHelper);
  const reqBtn = document.getElementById('hail-request-repair-btn');
  assert.strictEqual(reqBtn.classList.contains('hidden'), false, 'Request Repair button must be visible when player is disabled and hailing neutral ship');
  const neutralFee = W.getNpcRepairFee(neutralHelper);
  assert(neutralFee > 0, `Neutral ship should demand a small fee (got ${neutralFee})`);
  reqBtn.click();
  assert.strictEqual(playerShip.data.credits, 5000 - neutralFee, 'Player credits must be reduced by repair fee');
  assert.strictEqual(neutralHelper.data.credits, 1000 + neutralFee, 'Repairing NPC receives fee');
  assert.strictEqual(neutralHelper.data.repairTarget, playerShip, 'Neutral helper dispatched to repair player');
  W.closeHailModal();

  // Tick gameLoop -> helper overlaps player at matched speed and completes hull repairs!
  W.gameLoop(1);
  assert.strictEqual(playerShip.data.isDisabled, false, 'Neutral repair must restore player from disabled state');
  assert.strictEqual(playerShip.data.hullHealth, 3, 'Anvil must be repaired to minimum non-disabled armor (3)');
  assert.strictEqual(neutralHelper.data.repairTarget, null, 'Helper clears repairTarget after completing repair');

  // 6B: Friendly ship repairs for free (0 cr)
  playerShip.data.hullHealth = 1;
  playerShip.data.armor = 1;
  playerShip.data.isDisabled = true;
  const creditsBeforeFree = playerShip.data.credits;

  W.spawnNpcShips(1, { hull: crabHull, paint: bluePaint });
  const friendlyHelper = W.ships[1];
  friendlyHelper.sprite.position.set(playerShip.sprite.x + 6, playerShip.sprite.y);
  friendlyHelper.data.vx = 0;
  friendlyHelper.data.vy = 0;

  W.openHailModal(friendlyHelper);
  assert.strictEqual(W.getNpcRepairFee(friendlyHelper), 0, 'Friendly ship repairs for free');
  assert(reqBtn.textContent.includes('Free'), `Friendly button should indicate Free, got "${reqBtn.textContent}"`);
  reqBtn.click();
  assert.strictEqual(playerShip.data.credits, creditsBeforeFree, 'Friendly repair must not charge credits');
  W.closeHailModal();

  W.gameLoop(1);
  assert.strictEqual(playerShip.data.isDisabled, false, 'Friendly repair must restore player from disabled state');
  assert.strictEqual(playerShip.data.hullHealth, 3);
  console.log(`✓ Emergency repair requests verified (Neutral fee: ${neutralFee} cr, Friendly: Free)`);

  console.log('\nALL PIRACY & BOARDING TESTS PASSED!');
  process.exit(0);
})().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
