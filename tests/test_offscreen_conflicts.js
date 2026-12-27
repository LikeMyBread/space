'use strict';

const path = require('path');
const assert = require('assert');
const { performance: realPerf } = require('perf_hooks');

console.log('--- Testing Offscreen Conflicts, Speed-Ordered Peaceful Trade, Merchant Fleeing, and Disabled-Ship Lifecycle ---');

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
    setAttribute() {},
    getAttribute() { return null; },
    addEventListener() {},
    focus() {},
    blur() {},
    appendChild(child) { this.children.push(child); return child; },
    textContent: '',
    innerHTML: '',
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

let pixiAllocations = 0;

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
        _fns: [],
        add(fn) { this._fns.push(fn); },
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
      pixiAllocations++;
      this.children = [];
      this.x = 0; this.y = 0; this.rotation = 0; this.visible = true; this.alpha = 1;
      this.destroyed = false;
      this.pivot = { x: 0, y: 0, set(px, py) { this.x = px; this.y = py; } };
      this.scale = { x: 1, y: 1, set(sx, sy) { this.x = sx; this.y = sy != null ? sy : sx; } };
      this.position = {
        set: (nx, ny) => { this.x = nx; this.y = ny; },
      };
    }
    addChild(c) { c.parent = this; this.children.push(c); return c; }
    addChildAt(c, i) { c.parent = this; this.children.splice(i, 0, c); return c; }
    removeChild(c) { const idx = this.children.indexOf(c); if (idx !== -1) this.children.splice(idx, 1); return c; }
    destroy() { this.destroyed = true; }
  },
  Sprite: class {
    constructor(tex) {
      pixiAllocations++;
      this.texture = tex || { width: 32, height: 32 };
      this.x = 0; this.y = 0; this.rotation = 0; this.visible = true; this.alpha = 1;
      this.destroyed = false;
      this.pivot = { x: 0, y: 0, set(px, py) { this.x = px; this.y = py; } };
      this.anchor = { x: 0, y: 0, set(ax, ay) { this.x = ax; this.y = ay != null ? ay : ax; } };
      this.scale = { x: 1, y: 1, set(sx, sy) { this.x = sx; this.y = sy != null ? sy : sx; } };
      this.position = {
        set: (nx, ny) => { this.x = nx; this.y = ny; },
      };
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
      pixiAllocations++;
      this.x = opts.x || 0;
      this.y = opts.y || 0;
      this.rotation = opts.rotation || 0;
      this.alpha = 1;
      this.scaleX = opts.scaleX || 1;
      this.scaleY = opts.scaleY || 1;
    }
  },
  Texture: { from: () => ({ width: 32, height: 32 }) },
  DisplacementFilter: class { constructor() {} },
};

let simNowMs = 10000;
global.performance = { now: () => simNowMs };

require(path.resolve(__dirname, '../main.js'));

function makeRecord(overrides = {}) {
  const hullName = overrides.hullName || 'Anvil';
  const hull = HULLS_DATA.find((h) => h.name === hullName) || HULLS_DATA[0];
  const engineName = overrides.engineName || 'thruster';
  const outfits = overrides.outfits || getDefaultOutfitsForHullLocal(hull);
  const outfitStats = computeOutfitStatsHelper(outfits);
  const hps = Array.isArray(hull.hardpoints) ? hull.hardpoints : [];
  const weapons = overrides.weapons !== undefined
    ? overrides.weapons
    : hps.map((_, idx) => ({ weaponId: 'light_blaster', hardpointIndex: idx }));
  const maxArmor = overrides.maxHullHealth != null ? overrides.maxHullHealth : (hull.armor || 10);
  const hullHealth = overrides.hullHealth != null ? overrides.hullHealth : maxArmor;
  const isMerchant = ['Utility', 'Courier', 'Light Freighter', 'Light Shuttle'].includes(hull.hullClass);

  const engine = enginesMod.ENGINES_DATA.find((e) => e.name === engineName) || enginesMod.ENGINES_DATA[0];
  const engCount = (hull.engine_mounts || [hull.engine_mount]).length || 1;
  const weaponsMass = weapons.reduce((sum, w) => {
    const spec = weaponsMod.WEAPONS_DATA[w.weaponId] || weaponsMod.WEAPONS_DATA.light_blaster;
    return sum + ((spec && spec.mass) || 0);
  }, 0);
  const outfitsMass = outfitsMod.computeOutfitsStats(outfits).mass;
  const computedCargoCap = hull.massLimit != null
    ? Math.max(0, hull.massLimit - (hull.mass + (engine.mass || 0) * engCount + outfitsMass + weaponsMass))
    : (hull.cargoCapacity || 0);

  return {
    id: overrides.id || (90000 + Math.floor(Math.random() * 100000)),
    shipName: overrides.shipName || `Test-${hullName}`,
    npcRole: overrides.npcRole || (isMerchant ? 'merchant' : 'escort'),
    systemId: overrides.systemId,
    hullName,
    engineName,
    paintName: overrides.paintName || 'Blue',
    weapons,
    outfits,
    credits: overrides.credits != null ? overrides.credits : 10000,
    boardingProtectedCredits: overrides.boardingProtectedCredits != null ? overrides.boardingProtectedCredits : null,
    cargo: overrides.cargo || {},
    cargoCapacity: computedCargoCap,
    cargoMass: 0,
    hasJumpDrive: outfitStats.hasJumpDrive,
    jumpFuel: overrides.jumpFuel != null ? overrides.jumpFuel : outfitStats.maxJumpFuel,
    maxJumpFuel: outfitStats.maxJumpFuel,
    hullHealth,
    maxHullHealth: maxArmor,
    shield: overrides.shield != null ? overrides.shield : outfitStats.maxShield,
    maxShield: outfitStats.maxShield,
    shieldRegenRate: outfitStats.shieldRegenRate,
    shieldEnergyCost: outfitStats.shieldEnergyCost,
    energy: overrides.energy != null ? overrides.energy : outfitStats.maxEnergy,
    maxEnergy: outfitStats.maxEnergy,
    energyGeneration: outfitStats.energyGeneration,
    isDisabled: !!overrides.isDisabled,
    disabledSinceDay: overrides.disabledSinceDay != null ? overrides.disabledSinceDay : null,
    isDestroyed: false,
    isRetreating: !!overrides.isRetreating,
    combatStrategy: overrides.combatStrategy || 'turn fighter',
    hasFixedStrategy: true,
    hostileToPlayer: false,
    playerDamageDealt: 0,
    worldX: overrides.worldX != null ? overrides.worldX : 0,
    worldY: overrides.worldY != null ? overrides.worldY : 0,
    vx: overrides.vx != null ? overrides.vx : 0,
    vy: overrides.vy != null ? overrides.vy : 0,
    rotation: overrides.rotation != null ? overrides.rotation : 0,
    tradeState: {
      activity: 'IN_FLIGHT',
      landAnimProgress: 0,
      landedPlanetName: null,
      pausedUntilDay: null,
      pendingAction: null,
      pendingJumpFromSystemId: null,
      plan: null,
      ...(overrides.tradeState || {}),
    },
  };
}

function getDefaultOutfitsForHullLocal(hull) {
  const out = {};
  const defaults = hull && hull.defaultOutfits ? hull.defaultOutfits : null;
  if (defaults) {
    return { ...defaults };
  }
  out.jump_drive = 1;
  out.jump_fuel_cell = 4;
  out.small_reactor = 1;
  out.small_shield_generator = 1;
  return out;
}

function computeOutfitStatsHelper(outfits) {
  let maxShield = 0, shieldRegenRate = 0, shieldEnergyCost = 0;
  let maxEnergy = 0, energyGeneration = 0, maxJumpFuel = 0, hasJumpDrive = false;
  for (const [id, qty] of Object.entries(outfits || {})) {
    const o = Array.isArray(OUTFITS_DATA) ? OUTFITS_DATA.find((x) => x.id === id) : OUTFITS_DATA[id];
    if (!o || qty <= 0) continue;
    if (o.enablesJump || o.grantsJumpDrive) hasJumpDrive = true;
    if (o.fuelCapacity) maxJumpFuel += o.fuelCapacity * qty;
    if (o.energyCapacity) maxEnergy += o.energyCapacity * qty;
    if (o.energyGeneration) energyGeneration += o.energyGeneration * qty;
    if (o.shieldCapacity) maxShield += o.shieldCapacity * qty;
    if (o.shieldRegenRate) {
      shieldRegenRate += o.shieldRegenRate * qty;
      shieldEnergyCost = o.shieldEnergyCost || shieldEnergyCost;
    }
  }
  return { maxShield, shieldRegenRate, shieldEnergyCost, maxEnergy, energyGeneration, maxJumpFuel, hasJumpDrive };
}

async function runTests() {
  await new Promise((r) => setTimeout(r, 120));
  const W = global.window;
  assert(W.galaxyNpcRegistry, 'galaxyNpcRegistry must be exposed');
  assert.strictEqual(W.OFFSCREEN_BATTLE_MAX_SECONDS, 300, 'Timeout must be 300s (5 minutes)');
  assert.strictEqual(W.OFFSCREEN_BATTLE_MAX_TICKS, 18000, 'Timeout must be 18,000 ticks at 60 Hz');
  assert.strictEqual(W.DISABLED_RECOVERY_TIMEOUT_DAYS, 3, 'Disabled recovery timeout must be 3 days');

  // Pick a remote system distinct from the player's current system
  const remoteSys = SYSTEMS_DATA.find((s) => s.id !== W.currentSystemId && s.planets && s.planets.length > 0 && s.connections && s.connections.length > 0);
  assert(remoteSys, 'Must find a remote system with planets and connections');
  const remotePlanet = remoteSys.planets[0];

  // Clear registry so each test controls the exact galaxy population cleanly
  W.galaxyNpcRegistry.clear();
  W.ships.length = 0;

  // =========================================================================
  // 1. PEACEFUL SYSTEM: SPEED-ORDERED MERCHANT TRADING (NO BATTLE SIM)
  // =========================================================================
  {
    const liveMarket = W.getLivePlanetMarket(remoteSys.id, remotePlanet);
    assert(Array.isArray(liveMarket) && liveMarket.length > 0, 'Remote planet must have a live market array');
    const origMarketSnapshot = liveMarket.map((m) => ({ ...m }));
    const origRemoteIndustry = remotePlanet.industry;
    const origRemotePop = remotePlanet.population;
    remotePlanet.industry = null;
    remotePlanet.population = 0;

    // Pick a lightweight good present in both remotePlanet and neighborPlanet, and set ONLY 2 units at rock-bottom price on remotePlanet
    const neighborSys = SYSTEMS_DATA.find((s) => s.id === remoteSys.connections[0]);
    const neighborPlanet = neighborSys && neighborSys.planets && neighborSys.planets[0];
    const neighborMarket = neighborPlanet ? W.getLivePlanetMarket(neighborSys.id, neighborPlanet) : [];
    const lightGood = GOODS_DATA.find((g) => !g.isConsumerGood && g.unitMass <= 25) || GOODS_DATA.find((g) => g.unitMass <= 25) || GOODS_DATA[1];
    const scarceGoodId = lightGood.id;

    let remoteEntry = liveMarket.find((m) => m.goodId === scarceGoodId);
    if (!remoteEntry) {
      remoteEntry = { goodId: scarceGoodId, price: 20, quantity: 2, initialQuantity: 2 };
      liveMarket.push(remoteEntry);
    }
    const origNeighborSnapshot = neighborMarket.map((m) => ({ ...m }));
    let neighborEntry = neighborMarket.find((m) => m.goodId === scarceGoodId);
    if (!neighborEntry) {
      neighborEntry = { goodId: scarceGoodId, price: 300, quantity: 10, initialQuantity: 10 };
      neighborMarket.push(neighborEntry);
    } else {
      neighborEntry.price = Math.max(neighborEntry.price, 300);
    }

    for (let i = 0; i < liveMarket.length; i++) {
      if (liveMarket[i].goodId === scarceGoodId) {
        liveMarket[i].price = 20;
        liveMarket[i].quantity = 2;
        liveMarket[i].initialQuantity = 2;
      } else {
        liveMarket[i].quantity = 0;
        liveMarket[i].initialQuantity = 0;
      }
    }

    // Insert SLOW Boat FIRST, FAST Shuttle SECOND (both Blue merchants, peaceful!)
    const slowBoat = makeRecord({
      id: 91001,
      shipName: 'Slow Boat',
      hullName: 'Boat',
      paintName: 'Blue',
      systemId: remoteSys.id,
      credits: 20000,
      tradeState: {
        activity: 'IN_FLIGHT',
        plan: { action: 'BUY', targetSystemId: remoteSys.id, targetPlanetName: remotePlanet.name },
      },
    });
    const fastShuttle = makeRecord({
      id: 91002,
      shipName: 'Fast Shuttle',
      hullName: 'Shuttle',
      paintName: 'Blue',
      systemId: remoteSys.id,
      credits: 20000,
      tradeState: {
        activity: 'IN_FLIGHT',
        plan: { action: 'BUY', targetSystemId: remoteSys.id, targetPlanetName: remotePlanet.name },
      },
    });

    assert(W.getRecordMaxSpeed(fastShuttle) > W.getRecordMaxSpeed(slowBoat), 'Shuttle must be faster than Boat');
    assert.strictEqual(W.hasHostileConflictInSystemRecords([slowBoat, fastShuttle]), false, 'Same-faction merchants must be peaceful');

    W.galaxyNpcRegistry.set(slowBoat.id, slowBoat);
    W.galaxyNpcRegistry.set(fastShuttle.id, fastShuttle);

    const allocBefore = pixiAllocations;
    W.advanceGalacticDate(1);
    assert.strictEqual(pixiAllocations, allocBefore, 'Peaceful offscreen trade must allocate 0 PIXI objects');
    assert.strictEqual(W.lastOffscreenBattleReports.length, 0, 'Peaceful system must not run combat simulation');

    const fastQty = (fastShuttle.cargo[scarceGoodId] && fastShuttle.cargo[scarceGoodId].quantity) || 0;
    const slowQty = (slowBoat.cargo[scarceGoodId] && slowBoat.cargo[scarceGoodId].quantity) || 0;
    assert(fastQty >= 2, `Fast Shuttle should buy the scarce stock first (got ${fastQty})`);
    assert.strictEqual(slowQty, 0, `Slow Boat should arrive second after stock is bought out (got ${slowQty})`);

    // Restore planet live markets & economy metadata
    remotePlanet.industry = origRemoteIndustry;
    remotePlanet.population = origRemotePop;
    liveMarket.length = origMarketSnapshot.length;
    for (let i = 0; i < origMarketSnapshot.length; i++) {
      liveMarket[i] = origMarketSnapshot[i];
    }
    neighborMarket.length = origNeighborSnapshot.length;
    for (let i = 0; i < origNeighborSnapshot.length; i++) {
      neighborMarket[i] = origNeighborSnapshot[i];
    }
    W.galaxyNpcRegistry.clear();
    console.log('✓ 1. Peaceful system skips combat sim and executes merchant trade in descending ship speed order');
  }

  // =========================================================================
  // 2. CONTESTED OFFSCREEN SYSTEM: 60 HZ HEADLESS COMBAT + RECOVERY + 0 PIXI
  // =========================================================================
  {
    // 3 Blue Anvils vs 1 weakened Red Anvil (Blue and Red are at war) -> decisive Blue victory
    const redVictim = makeRecord({
      id: 92001,
      shipName: 'Red Scout',
      hullName: 'Anvil',
      paintName: 'Red',
      systemId: remoteSys.id,
      credits: 8000,
      cargo: { [GOODS_DATA[0].id]: { goodId: GOODS_DATA[0].id, name: GOODS_DATA[0].name, unitMass: GOODS_DATA[0].unitMass, quantity: 3, avgPrice: 50 } },
      hullHealth: 10,
      maxHullHealth: 10,
      shield: 15,
      worldX: 0,
      worldY: 0,
    });
    const blueSquad = [0, 1, 2].map((idx) => makeRecord({
      id: 92010 + idx,
      shipName: `Blue Escort ${idx + 1}`,
      hullName: 'Anvil',
      paintName: 'Blue',
      systemId: remoteSys.id,
      worldX: 120 + idx * 35,
      worldY: (idx - 1) * 40,
      combatStrategy: 'turn fighter',
    }));

    assert.strictEqual(W.hasHostileConflictInSystemRecords([redVictim, ...blueSquad]), true, 'Warring factions must be flagged as contested');

    W.galaxyNpcRegistry.set(redVictim.id, redVictim);
    for (const b of blueSquad) W.galaxyNpcRegistry.set(b.id, b);

    const allocBefore = pixiAllocations;
    W.advanceGalacticDate(1);
    assert.strictEqual(pixiAllocations, allocBefore, 'Headless offscreen battle must allocate 0 PIXI objects');

    assert.strictEqual(W.lastOffscreenBattleReports.length, 1, 'Expected 1 offscreen battle report');
    const report = W.lastOffscreenBattleReports[0];
    assert.strictEqual(report.systemId, remoteSys.id, 'Battle report must match remote system');
    assert.strictEqual(report.timedOut, false, 'Decisive 3v1 battle should finish well under 5 minutes');
    assert(report.ticksElapsed > 0 && report.ticksElapsed < 18000, `Battle should take real ticks (got ${report.ticksElapsed})`);
    assert.strictEqual(report.destroyedCount, 1, 'Red scout should be destroyed by non-pirate Blue squad');

    const redAfter = W.galaxyNpcRegistry.get(redVictim.id);
    assert(redAfter, 'Destroyed NPC must persist in galaxyNpcRegistry for recovery');
    assert.strictEqual(redAfter.tradeState.activity, 'REPAIRING', 'Destroyed NPC must enter REPAIRING recovery state');
    assert.strictEqual(Object.keys(redAfter.cargo).length, 0, 'Destroyed NPC cargo must be lost on recovery');
    assert(redAfter.tradeState.pausedUntilDay >= W.getGalacticDayCount() + 2, 'Recovery must wait 2-12 days');

    W.galaxyNpcRegistry.clear();
    console.log(`✓ 2. Offscreen 60 Hz headless battle resolved cleanly in ${report.ticksElapsed} ticks (${report.simSeconds.toFixed(1)}s sim time), 0 PIXI objects allocated`);
  }

  // =========================================================================
  // 3. OFFSCREEN PIRATE BATTLE & PLUNDERING (CREDITS, CARGO, JUMP FUEL)
  // =========================================================================
  {
    // Corsair Raiders (Orange) vs Blue (at war): fast pirate Avocado (turbo_thruster) disables slower Blue Boat, then plunders credits, cargo, and jump fuel
    const pirate = makeRecord({
      id: 93001,
      shipName: 'Corsair Reaver',
      hullName: 'Avocado',
      engineName: 'turbo_thruster',
      paintName: 'Orange',
      npcRole: 'escort',
      systemId: remoteSys.id,
      credits: 1000,
      jumpFuel: 1, // 5 open fuel cells (Avocado has 6)
      weapons: [{ weaponId: 'light_blaster_turret', hardpointIndex: 0 }],
      worldX: 120,
      worldY: 0,
    });
    const prey = makeRecord({
      id: 93002,
      shipName: 'Blue Hauler',
      hullName: 'Boat',
      paintName: 'Blue',
      npcRole: 'escort', // keep in-system so pirate disables and plunders it
      systemId: remoteSys.id,
      credits: 10000,
      jumpFuel: 4,
      cargo: {
        [GOODS_DATA[0].id]: { goodId: GOODS_DATA[0].id, name: GOODS_DATA[0].name, unitMass: GOODS_DATA[0].unitMass, quantity: 4, avgPrice: 50 },
      },
      weapons: [], // unarmed so pirate cleanly disables and boards it
      hullHealth: 12,
      maxHullHealth: 40,
      shield: 4,
      worldX: 0,
      worldY: 0,
    });

    W.galaxyNpcRegistry.set(pirate.id, pirate);
    W.galaxyNpcRegistry.set(prey.id, prey);

    W.advanceGalacticDate(1);
    const dayNow = W.getGalacticDayCount();
    const report = W.lastOffscreenBattleReports[0];
    assert(report && report.systemId === remoteSys.id, 'Pirate battle report must be recorded');
    assert.strictEqual(report.timedOut, false, 'Pirate battle + plunder should finish cleanly');
    assert(report.plunderCount >= 1, `Pirate must plunder disabled prey (plunderCount=${report.plunderCount})`);

    const pirateAfter = W.galaxyNpcRegistry.get(pirate.id);
    const preyAfter = W.galaxyNpcRegistry.get(prey.id);
    assert.strictEqual(preyAfter.isDisabled, true, 'Prey must be left disabled (not destroyed) by pirate');
    assert.strictEqual(preyAfter.disabledSinceDay, dayNow, 'Disabled prey must record disabledSinceDay');
    assert.strictEqual(preyAfter.credits, 7500, `Prey must retain 75% protected credits (got ${preyAfter.credits})`);
    assert.strictEqual(pirateAfter.credits, 3500, `Pirate must seize 2,500 unsecured credits (got ${pirateAfter.credits})`);
    assert(pirateAfter.jumpFuel > 1 && preyAfter.jumpFuel < 4, `Pirate must siphon prey jump fuel (pirate=${pirateAfter.jumpFuel}, prey=${preyAfter.jumpFuel})`);
    assert((pirateAfter.cargo[GOODS_DATA[0].id] && pirateAfter.cargo[GOODS_DATA[0].id].quantity) === 4, 'Pirate must seize prey cargo');

    W.galaxyNpcRegistry.clear();
    console.log('✓ 3. Offscreen pirate disables hostile, boards/plunders unsecured credits + cargo + jump fuel, and leaves prey disabled');
  }

  // =========================================================================
  // 4. 5-MINUTE TIMEOUT (18,000 TICKS) PRESERVES POSITIONS FOR NEXT DAY
  // =========================================================================
  {
    // Two unarmed warring ships -> cannot kill each other -> guaranteed to hit the 5-minute (18,000-tick) cap
    const redStalemate = makeRecord({
      id: 94001,
      shipName: 'Stalemate Red',
      hullName: 'Anvil',
      paintName: 'Red',
      systemId: remoteSys.id,
      weapons: [],
      worldX: -200,
      worldY: 0,
    });
    const blueStalemate = makeRecord({
      id: 94002,
      shipName: 'Stalemate Blue',
      hullName: 'Anvil',
      paintName: 'Blue',
      systemId: remoteSys.id,
      weapons: [],
      worldX: 200,
      worldY: 0,
    });

    W.galaxyNpcRegistry.set(redStalemate.id, redStalemate);
    W.galaxyNpcRegistry.set(blueStalemate.id, blueStalemate);

    const t0 = realPerf.now();
    W.advanceGalacticDate(1);
    const timeoutWallMs = realPerf.now() - t0;

    const report = W.lastOffscreenBattleReports[0];
    assert(report && report.timedOut === true, 'Unresolved 5-minute fight must report timedOut=true');
    assert.strictEqual(report.ticksElapsed, 18000, 'Timeout must run exactly 18,000 ticks (5 minutes at 60 Hz)');
    assert.strictEqual(report.simSeconds, 300, 'Timeout simSeconds must equal 300');

    const redAfter = W.galaxyNpcRegistry.get(redStalemate.id);
    const blueAfter = W.galaxyNpcRegistry.get(blueStalemate.id);
    assert.strictEqual(redAfter.tradeState.activity, 'IN_FLIGHT', 'Timed-out ship must stay IN_FLIGHT for next day');
    assert.strictEqual(blueAfter.tradeState.activity, 'IN_FLIGHT', 'Timed-out ship must stay IN_FLIGHT for next day');
    assert.strictEqual(redAfter.tradeState.pausedUntilDay, null, 'Timed-out ship must resume fighting on next day');
    assert(redAfter.worldX !== -200 || redAfter.worldY !== 0, 'Timed-out ship must preserve its simulated end-of-day position');

    // Advancing another day continues the fight from those exact positions
    W.advanceGalacticDate(1);
    const day2Report = W.lastOffscreenBattleReports[0];
    assert(day2Report && day2Report.systemId === remoteSys.id && day2Report.timedOut === true, 'Timed-out battle must continue on the next day');

    W.galaxyNpcRegistry.clear();
    console.log(`✓ 4. 5-minute (18,000-tick) timeout completed in ${timeoutWallMs.toFixed(1)} ms and preserved ship state for next-day continuation`);
  }

  // =========================================================================
  // 5. MERCHANT IN CONTESTED SYSTEM: JOINS FIGHT, THEN FLEES TO INITIAL DESTINATION
  // =========================================================================
  {
    const destWhTarget = remoteSys.connections[0];
    const merchant = makeRecord({
      id: 95001,
      shipName: 'Fleeing Courier',
      hullName: 'Protogon',
      engineName: 'turbo_thruster',
      paintName: 'Blue',
      npcRole: 'merchant',
      systemId: remoteSys.id,
      jumpFuel: 3,
      shield: 4, // Already below 25% of 100 -> enters fighting, immediately triggers retreat -> flees toward wormhole!
      worldX: 0,
      worldY: 0,
      tradeState: {
        activity: 'IN_FLIGHT',
        plan: {
          action: 'BUY',
          targetSystemId: destWhTarget,
          nextHopSystemId: destWhTarget,
          targetPlanetName: null,
        },
      },
    });
    const slowEnemy = makeRecord({
      id: 95002,
      shipName: 'Slow Pursuer',
      hullName: 'Boat',
      paintName: 'Red',
      npcRole: 'escort',
      systemId: remoteSys.id,
      weapons: [], // unarmed so merchant cleanly escapes to its wormhole
      worldX: -300,
      worldY: 0,
    });

    W.galaxyNpcRegistry.set(merchant.id, merchant);
    W.galaxyNpcRegistry.set(slowEnemy.id, slowEnemy);

    W.advanceGalacticDate(1);
    const report = W.lastOffscreenBattleReports[0];
    assert(report && report.systemId === remoteSys.id, 'Merchant contested battle report must exist');
    assert.strictEqual(report.timedOut, false, 'Battle should end cleanly once fleeing merchant escapes via wormhole');
    assert.strictEqual(report.escapedCount, 1, 'Merchant fleeing toward its initial wormhole destination must escape');

    const merchantAfter = W.galaxyNpcRegistry.get(merchant.id);
    assert.strictEqual(merchantAfter.systemId, destWhTarget, 'Fleeing merchant must jump to its planned nextHopSystemId');
    assert.strictEqual(merchantAfter.tradeState.activity, 'JUMPING', 'Escaped merchant must be JUMPING to destination system');
    assert.strictEqual(merchantAfter.isRetreating, false, 'Retreat flag must clear once merchant escapes through wormhole');

    // Also verify onscreen direct behavior: merchant with full shields joins fight first, then flees to destination planet once shields < 25%
    const merchantHull = HULLS_DATA.find((h) => h.name === 'Avocado');
    const bluePaint = FACTION_PAINTS.find((p) => p.name === 'Blue');
    const redPaint = FACTION_PAINTS.find((p) => p.name === 'Red');
    const liveMerchant = W.buildShip(merchantHull, ENGINES_DATA[0], bluePaint);
    const liveEnemy = W.buildShip(HULLS_DATA.find((h) => h.name === 'Anvil'), ENGINES_DATA[0], redPaint);
    const localPlanet = W.planets[0];
    liveMerchant.data.tradeState.plan = {
      action: 'BUY',
      targetSystemId: W.currentSystemId,
      targetPlanetName: localPlanet.data.name,
    };
    liveMerchant.sprite.position.set(localPlanet.sprite.x + 400, localPlanet.sprite.y);
    liveEnemy.sprite.position.set(localPlanet.sprite.x + 500, localPlanet.sprite.y);
    liveMerchant.data.combatTarget = liveEnemy;

    // Healthy shields: joins the fight (aiState = COMBAT, not retreating)
    W.updateNpcCombat(liveMerchant, 1, 1 / 60, [liveMerchant, liveEnemy]);
    assert.strictEqual(liveMerchant.data.isRetreating, false, 'Healthy merchant must join fight, not flee');

    // Low shields (< 25%): hits fleeing state and flees toward its initial destination planet
    liveMerchant.data.shield = liveMerchant.data.maxShield * 0.1;
    W.updateNpcCombat(liveMerchant, 1, 1 / 60, [liveMerchant, liveEnemy]);
    assert.strictEqual(liveMerchant.data.isRetreating, true, 'Damaged merchant must enter fleeing state');
    assert.strictEqual(liveMerchant.data.aiState, 'RETREAT', 'Fleeing merchant aiState must be RETREAT');
    assert.strictEqual(liveMerchant.data.strategySubState, 'FLEEING TO DEST', 'Fleeing merchant must head toward its initial destination');

    W.galaxyNpcRegistry.clear();
    console.log('✓ 5. Merchant joins contested fight while healthy, then flees toward initial planet/wormhole destination on retreat');
  }

  // =========================================================================
  // 6. DISABLED SHIPS: WAIT FOR FRIENDLY RESCUE OR RECOVER AFTER 3 DAYS
  // =========================================================================
  {
    const startDay = W.getGalacticDayCount();

    // 6A: Lone disabled ship waits 2 days, then triggers recovery on day +3
    const loneDisabled = makeRecord({
      id: 96001,
      shipName: 'Stranded Shuttle',
      hullName: 'Shuttle',
      paintName: 'Blue',
      systemId: remoteSys.id,
      credits: 6000,
      cargo: { [GOODS_DATA[0].id]: { goodId: GOODS_DATA[0].id, name: GOODS_DATA[0].name, unitMass: GOODS_DATA[0].unitMass, quantity: 5, avgPrice: 40 } },
      hullHealth: 1,
      maxHullHealth: 10,
      isDisabled: true,
      disabledSinceDay: startDay,
    });
    W.galaxyNpcRegistry.set(loneDisabled.id, loneDisabled);

    // Day +1: still waiting
    W.advanceGalacticDate(1);
    assert.strictEqual(W.galaxyNpcRegistry.get(loneDisabled.id).isDisabled, true, 'Disabled ship must still wait on day +1');
    assert.strictEqual(W.galaxyNpcRegistry.get(loneDisabled.id).tradeState.activity, 'IN_FLIGHT', 'Disabled ship must remain in space on day +1');

    // Day +2: still waiting
    W.advanceGalacticDate(1);
    assert.strictEqual(W.galaxyNpcRegistry.get(loneDisabled.id).isDisabled, true, 'Disabled ship must still wait on day +2');

    // Day +3: triggers recovery as if destroyed!
    W.advanceGalacticDate(1);
    const recoveredRec = W.galaxyNpcRegistry.get(loneDisabled.id);
    assert.strictEqual(recoveredRec.isDisabled, false, 'Disabled ship must trigger recovery on day +3');
    assert.strictEqual(recoveredRec.tradeState.activity, 'REPAIRING', 'Recovered disabled ship must enter REPAIRING at nearest shipyard');
    assert.strictEqual(Object.keys(recoveredRec.cargo).length, 0, 'Timeout recovery must lose cargo just like destruction');
    assert(recoveredRec.credits < 6000 && recoveredRec.credits >= 1000, `Timeout recovery must deduct credits with 1,000 cr floor (got ${recoveredRec.credits})`);
    assert(recoveredRec.tradeState.pausedUntilDay >= W.getGalacticDayCount() + 2, 'Timeout recovery must schedule 2-12 repair days');

    W.galaxyNpcRegistry.clear();

    // 6B: Disabled ship rescued by a friendly ship arriving on day +2
    const rescueStartDay = W.getGalacticDayCount();
    const strandedAlly = makeRecord({
      id: 96002,
      shipName: 'Stranded Freighter',
      hullName: 'Avocado',
      paintName: 'Blue',
      systemId: remoteSys.id,
      credits: 12000,
      hullHealth: 2,
      maxHullHealth: 20,
      isDisabled: true,
      disabledSinceDay: rescueStartDay,
    });
    W.galaxyNpcRegistry.set(strandedAlly.id, strandedAlly);

    // Day +1: still alone, stays disabled
    W.advanceGalacticDate(1);
    assert.strictEqual(W.galaxyNpcRegistry.get(strandedAlly.id).isDisabled, true, 'Must stay disabled when no friendly ship is present');

    // Day +2: friendly Blue ship comes through the system -> rescues & repairs!
    const rescuer = makeRecord({
      id: 96003,
      shipName: 'Friendly Patrol',
      hullName: 'Anvil',
      paintName: 'Blue',
      npcRole: 'escort',
      systemId: remoteSys.id,
    });
    W.galaxyNpcRegistry.set(rescuer.id, rescuer);

    W.advanceGalacticDate(1);
    const rescuedAfter = W.galaxyNpcRegistry.get(strandedAlly.id);
    assert.strictEqual(rescuedAfter.isDisabled, false, 'Friendly ship in system must repair disabled ship');
    assert.strictEqual(rescuedAfter.disabledSinceDay, null, 'Repaired ship must clear disabledSinceDay');
    assert(rescuedAfter.hullHealth > rescuedAfter.maxHullHealth * 0.2, `Repaired hullHealth (${rescuedAfter.hullHealth}) must exceed 20% disabled threshold`);
    assert.notStrictEqual(rescuedAfter.tradeState.activity, 'REPAIRING', 'Rescued ship must not trigger destruction recovery');
    const cargoSpend = Object.values(rescuedAfter.cargo || {}).reduce((sum, e) => sum + ((e.quantity || 0) * (e.avgPrice || 0)), 0);
    assert(rescuedAfter.credits + cargoSpend >= 11500, `Rescued ship must keep its wealth intact instead of suffering recovery losses (credits=${rescuedAfter.credits}, cargoSpend=${cargoSpend})`);

    W.galaxyNpcRegistry.clear();
    console.log('✓ 6. Disabled ships wait up to 3 days for friendly rescue (repaired if friendly arrives; recovered as destroyed after 3 days)');
  }

  // =========================================================================
  // 7. PERFORMANCE SANITY CHECK: 10v10 HEADLESS 60 HZ BATTLE
  // =========================================================================
  {
    const battleRecords = [];
    for (let i = 0; i < 10; i++) {
      battleRecords.push(makeRecord({
        id: 97000 + i,
        hullName: 'Delta',
        paintName: 'Blue',
        systemId: remoteSys.id,
        worldX: -180 + (i % 5) * 40,
        worldY: -80 + Math.floor(i / 5) * 160,
      }));
      battleRecords.push(makeRecord({
        id: 97100 + i,
        hullName: 'Delta',
        paintName: 'Red',
        systemId: remoteSys.id,
        worldX: 180 - (i % 5) * 40,
        worldY: -80 + Math.floor(i / 5) * 160,
      }));
    }
    for (const r of battleRecords) W.galaxyNpcRegistry.set(r.id, r);

    const allocBefore = pixiAllocations;
    const t0 = realPerf.now();
    const report = W.simulateOffscreenSystemBattle(remoteSys.id, battleRecords, W.getGalacticDayCount(), true);
    const wallMs = realPerf.now() - t0;

    assert.strictEqual(pixiAllocations, allocBefore, '10v10 headless battle must allocate 0 PIXI objects');
    assert(report.ticksElapsed > 0, '10v10 battle must step simulation ticks');
    assert(report.destroyedCount + report.disabledCount > 0, '10v10 warring battle must produce combat casualties (disabled or destroyed)');
    const msPerTick = wallMs / Math.max(1, report.ticksElapsed);
    console.log(
      `✓ 7. 10v10 (20-ship) headless 60 Hz battle: ${report.ticksElapsed} ticks (${report.simSeconds.toFixed(1)}s sim) ` +
      `in ${wallMs.toFixed(1)} ms (${msPerTick.toFixed(3)} ms/tick, destroyed=${report.destroyedCount}, disabled=${report.disabledCount}, survivors=${report.survivorCount})`
    );
  }

  console.log('\nALL OFFSCREEN CONFLICT TESTS PASSED!');
  process.exit(0);
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
