const path = require('path');
const assert = require('assert');
const fs = require('fs');

global.setTimeout = () => 0;
global.clearTimeout = () => {};

const mockElement = () => ({
  style: {},
  width: 220,
  height: 140,
  classList: {
    _classes: new Set(),
    add(c) { this._classes.add(c); },
    remove(c) { this._classes.delete(c); },
    contains(c) { return this._classes.has(c); },
    toggle(c, force) {
      if (force !== undefined) {
        if (force) this._classes.add(c);
        else this._classes.delete(c);
        return force;
      }
      if (this._classes.has(c)) {
        this._classes.delete(c);
        return false;
      } else {
        this._classes.add(c);
        return true;
      }
    }
  },
  _listeners: {},
  addEventListener(event, fn) {
    if (!this._listeners[event]) this._listeners[event] = [];
    this._listeners[event].push(fn);
  },
  click() {
    if (this._listeners['click']) {
      for (const fn of this._listeners['click']) {
        fn({ target: this });
      }
    }
  },
  appendChild: () => {},
  getContext: function() {
    if (!this._ctx) {
      this._ctx = {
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
        getImageData: () => ({ data: new Uint8ClampedArray(400) }),
        putImageData: () => {},
      };
    }
    return this._ctx;
  },
  textContent: '',
  className: '',
  value: '',
  blur: () => {},
});

const domMap = new Map();
global.document = {
  getElementById: (id) => {
    if (!domMap.has(id)) domMap.set(id, mockElement());
    return domMap.get(id);
  },
  createElement: (tag) => {
    const el = mockElement();
    if (tag === 'canvas') {
      el.width = 220;
      el.height = 140;
    }
    return el;
  },
  body: mockElement(),
};

global.window = {
  addEventListener: () => {},
};

global.performance = { now: () => 1000 };

global.PIXI = {
  Application: class {
    async init() {
      this.canvas = mockElement();
      this.stage = new PIXI.Container();
      this.ticker = {
        add: (fn) => { this._fn = fn; },
        FPS: 60,
      };
    }
  },
  Container: class {
    constructor() {
      this.children = [];
      const self = this;
      this._x = 0;
      this._y = 0;
      this.position = {
        get x() { return self._x; },
        set x(v) { self._x = v; },
        get y() { return self._y; },
        set y(v) { self._y = v; },
        set: (x, y) => { self._x = x; self._y = y; }
      };
      this.pivot = { set: (x, y) => { this.pivot.x = x; this.pivot.y = y; }, x: 0, y: 0 };
      this.rotation = 0;
      this.visible = true;
    }
    get x() { return this._x; }
    set x(v) { this._x = v; }
    get y() { return this._y; }
    set y(v) { this._y = v; }
    addChild(c) { this.children.push(c); return c; }
    addChildAt(c, idx) { this.children.splice(idx, 0, c); return c; }
    removeChild(c) {
      const idx = this.children.indexOf(c);
      if (idx !== -1) this.children.splice(idx, 1);
      return c;
    }
    getChildIndex(c) { return this.children.indexOf(c); }
    destroy(opts) { this.destroyed = true; }
  },
  ParticleContainer: class {
    constructor(maxCount, properties) {
      this.maxCount = maxCount;
      this.properties = properties;
      this.children = [];
    }
    addChild(c) { this.children.push(c); return c; }
    removeChild(c) {
      const idx = this.children.indexOf(c);
      if (idx !== -1) this.children.splice(idx, 1);
      return c;
    }
    addParticle(p) { this.children.push(p); return p; }
    removeParticle(p) {
      const idx = this.children.indexOf(p);
      if (idx !== -1) this.children.splice(idx, 1);
      return p;
    }
  },
  Particle: class {
    constructor(opts) {
      this.x = opts.x || 0;
      this.y = opts.y || 0;
      this.rotation = opts.rotation || 0;
      this.texture = opts.texture;
    }
  },
  Graphics: class {
    constructor() {
      this.commands = [];
    }
    clear() { this.commands = [['clear']]; }
    moveTo(x, y) { this.commands.push(['moveTo', x, y]); }
    lineTo(x, y) { this.commands.push(['lineTo', x, y]); }
    stroke(opts) { this.commands.push(['stroke', opts]); }
    circle(x, y, r) { this.commands.push(['circle', x, y, r]); }
    rect(x, y, w, h) { this.commands.push(['rect', x, y, w, h]); }
    drawRect(x, y, w, h) { this.commands.push(['rect', x, y, w, h]); }
    fill(opts) { this.commands.push(['fill', opts]); }
  },
  Sprite: class {
    constructor(tex) {
      this.texture = tex;
      const self = this;
      this._x = 0;
      this._y = 0;
      this.position = {
        get x() { return self._x; },
        set x(v) { self._x = v; },
        get y() { return self._y; },
        set y(v) { self._y = v; },
        set: (x, y) => { self._x = x; self._y = y; }
      };
      this.pivot = { set: (x, y) => { this.pivot.x = x; this.pivot.y = y; }, x: 0, y: 0 };
      this.rotation = 0;
      this.visible = true;
      this.alpha = 1;
      this.tint = 0xffffff;
      this.width = 10;
      this.height = 10;
    }
    get x() { return this._x; }
    set x(v) { this._x = v; }
    get y() { return this._y; }
    set y(v) { this._y = v; }
  },
  Assets: {
    load: async () => {},
    get: () => ({ width: 32, height: 32 }),
  },
  Texture: {
    from: () => ({ width: 32, height: 32 }),
    WHITE: {},
  },
  RenderTexture: {
    create: () => ({}),
  },
};

global.Image = class {
  constructor() {
    this.width = 30;
    this.height = 30;
  }
};

let code = fs.readFileSync(path.resolve(__dirname, '../main.js'), 'utf8');
code = code.replace('const rawImages = {};', 'const rawImages = new Proxy({}, { get: () => ({ width: 30, height: 30 }) });');
code = code.replace('let app;', 'var app = global.app;');
code = code.replace(/init\(\)\.catch[\s\S]*$/, '');

let registeredTickerFn = null;
global.app = {
  stage: new PIXI.Container(),
  ticker: {
    add: (fn) => { registeredTickerFn = fn; },
    FPS: 60,
  }
};

const runCode = new Function(`
  ${code}
  return {
    setup,
    HULLS_DATA,
    ENGINES_DATA,
    FACTION_PAINTS,
    WEAPONS_DATA,
    buildShip,
    organizeFleets,
    getFleetLeader,
    getShipMaxWeaponRange,
    formFleet,
  };
`);

const exported = runCode();
const {
  setup,
  FACTION_PAINTS,
  buildShip,
  organizeFleets,
  getFleetLeader,
  getShipMaxWeaponRange,
  formFleet,
} = exported;

setup();
const handleShipHit = global.window.handleShipHit;
const updateNpcCombat = global.window.updateNpcCombat;
const findNearestHostile = global.window.findNearestHostile;

function runTests() {
  console.log("Starting Fleets & Retreat Verification Test Suite...\n");

  const redPaint = FACTION_PAINTS.find(p => p.name === 'Red');
  const bluePaint = FACTION_PAINTS.find(p => p.name === 'Blue');
  const greenPaint = FACTION_PAINTS.find(p => p.name === 'Green');

  // --- Part 1: Player Targeting Exemption ---
  console.log("--- 1. Testing Player Retaliatory Targeting Exemption ---");
  const playerShip = global.window.playerShip;
  const targetA = buildShip(null, null, bluePaint);
  const hostileShooter = buildShip(null, null, greenPaint);

  global.window.currentTargetId = targetA.data.id;
  playerShip.data.combatTarget = targetA;

  const projOnPlayer = {
    particle: { x: 500, y: 500, rotation: 0 },
    sprite: { x: 500, y: 500, rotation: 0 },
    shipId: hostileShooter.data.id,
    parentShip: hostileShooter,
    damage: 1,
  };
  handleShipHit(playerShip, projOnPlayer, [playerShip, targetA, hostileShooter]);

  assert.strictEqual(global.window.currentTargetId, targetA.data.id, 'Player currentTargetId must NOT change when hit by hostile projectile');
  assert.strictEqual(playerShip.data.combatTarget, targetA, 'Player combatTarget must remain targetA');
  console.log("✓ Player targeting is unaffected by incoming hostile projectile hits");

  // --- Part 2: Fleet Organization by Color and Lowest ID ---
  console.log("\n--- 2. Testing Fleet Organization by Color and Lowest ID ---");
  // Create 3 Red ships with known IDs
  const redLeader = buildShip(null, null, redPaint);
  const redFollower1 = buildShip(null, null, redPaint);
  const redFollower2 = buildShip(null, null, redPaint);
  assert(redLeader.data.id < redFollower1.data.id);
  assert(redFollower1.data.id < redFollower2.data.id);

  // Create 2 Blue ships
  const blueLeader = buildShip(null, null, bluePaint);
  const blueFollower = buildShip(null, null, bluePaint);
  assert(blueLeader.data.id < blueFollower.data.id);

  const testFleet = [redFollower2, blueFollower, redLeader, blueLeader, redFollower1];
  organizeFleets(testFleet);

  // Check Red fleet leader
  assert.strictEqual(redLeader.data.isFleetLeader, true, 'Red ship with lowest ID must be fleet leader');
  assert.strictEqual(redLeader.data.formationLeader, null, 'Red leader should have null formationLeader');
  assert.strictEqual(redFollower1.data.formationLeader, redLeader, 'redFollower1 must follow redLeader');
  assert.strictEqual(redFollower2.data.formationLeader, redLeader, 'redFollower2 must follow redLeader');
  assert.strictEqual(redFollower1.data.isFleetLeader, false, 'Follower isFleetLeader must be false');
  assert.strictEqual(redFollower2.data.isFleetLeader, false, 'Follower isFleetLeader must be false');

  // Verify hex grid formation offsets assigned to followers
  assert(redFollower1.data.formationOffset, 'Follower must receive formationOffset');
  assert(redFollower2.data.formationOffset, 'Follower must receive formationOffset');
  assert.notDeepStrictEqual(redFollower1.data.formationOffset, redFollower2.data.formationOffset, 'Followers should have distinct hex grid slots');

  // Check Blue fleet leader
  assert.strictEqual(blueLeader.data.isFleetLeader, true, 'Blue ship with lowest ID must be fleet leader');
  assert.strictEqual(blueFollower.data.formationLeader, blueLeader, 'blueFollower must follow blueLeader');
  console.log("✓ Ships correctly grouped into fleets by color with lowest ID designated as leader and hex slots assigned");

  // --- Part 3: Dynamic Leader Re-Assignment when Leader Destroyed ---
  console.log("\n--- 3. Testing Dynamic Leader Promotion on Leader Loss ---");
  redLeader.data.isDestroyed = true;
  const newRedLeader = getFleetLeader(redFollower1, testFleet);
  assert.strictEqual(newRedLeader, redFollower1, 'Next lowest ID active red ship should become the new leader');

  organizeFleets(testFleet);
  assert.strictEqual(redFollower1.data.isFleetLeader, true, 'redFollower1 promoted to leader');
  assert.strictEqual(redFollower2.data.formationLeader, redFollower1, 'redFollower2 now follows redFollower1');
  console.log("✓ Fleet leadership smoothly transfers to next lowest ID ship when previous leader is destroyed");

  // --- Part 4: Retreat toward Lead Ship ---
  console.log("\n--- 4. Testing Retreat Direction toward Lead Ship ---");
  // Setup green leader and follower vs Orange enemy (at war with Green)
  const orangePaint = FACTION_PAINTS.find(p => p.name === 'Orange') || FACTION_PAINTS[6];
  const greenLeader = buildShip(null, null, greenPaint);
  const greenFollower = buildShip(null, null, greenPaint);
  const enemyShip = buildShip(null, null, orangePaint);

  greenLeader.sprite.position.set(200, 200);
  greenLeader.data.vx = 0;
  greenLeader.data.vy = 0;

  // Place follower far away (1500px to the right of leader)
  greenFollower.sprite.position.set(1700, 200);
  greenFollower.sprite.rotation = 0; // facing up (away from leader)
  greenFollower.data.shield = 2.0; // < 25% of 10 -> triggers retreat
  greenFollower.data.maxShield = 10.0;
  greenFollower.data.isRetreating = false;

  const maxWeaponRange = getShipMaxWeaponRange(greenFollower);
  assert.strictEqual(maxWeaponRange, 315, 'Standard Light Blaster max weapon range should be 315px (lifetime 0.875s * speed 100 * 3.6)');
  const rendezvousThreshold = 2 * maxWeaponRange; // 630px

  const allCombatants = [greenLeader, greenFollower, enemyShip];

  // Run updateNpcCombat for follower
  updateNpcCombat(greenFollower, 1, 1/60, allCombatants);
  assert.strictEqual(greenFollower.data.isRetreating, true, 'Follower must enter retreat state');
  assert.strictEqual(greenFollower.data.aiState, 'RETREAT', 'Follower aiState must be RETREAT');

  // Update multiple ticks to allow follower to turn toward leader at (200, 200)
  for (let t = 0; t < 60; t++) {
    updateNpcCombat(greenFollower, 1, 1/60, allCombatants);
  }

  // Heading toward (200, 200) from (1700, 200) is to the left (-X, rotation ~ -PI/2)
  const angleToLeader = Math.PI / 2 + Math.atan2(0, -1500); // Math.PI / 2 + Math.PI = 3*PI/2 = -PI/2
  const diffAngle = Math.abs(greenFollower.sprite.rotation - (-Math.PI / 2));
  assert(diffAngle < 0.2 || Math.abs(diffAngle - 2 * Math.PI) < 0.2, `Follower should turn toward leader (expected ~-1.57 rad, got ${greenFollower.sprite.rotation})`);
  assert.strictEqual(greenFollower.data.engineLitSprite.visible, true, 'Engines must be lit pushing follower toward leader');
  console.log("✓ Retreating follower correctly steers and thrusts toward lead ship");

  // --- Part 5: Rendezvous within 2x Max Weapon Range and Attack ---
  console.log("\n--- 5. Testing Rendezvous Condition (<= 2x Max Weapon Range) and Re-engagement ---");
  // Move follower to 150px from leader (within 2x weapon range = 175px)
  greenFollower.sprite.position.set(350, 200); // 350 - 200 = 150px <= 175px
  assert.strictEqual(greenFollower.data.isRetreating, true, 'Still in retreat right before update');

  enemyShip.sprite.position.set(900, 400);

  updateNpcCombat(greenFollower, 1, 1/60, allCombatants);

  assert.strictEqual(greenFollower.data.isRetreating, false, 'Follower must exit retreat upon passing within 2x max weapon range (650px <= 700px)');
  assert.strictEqual(greenFollower.data.aiState, 'COMBAT', 'aiState must switch to COMBAT');
  assert.strictEqual(greenFollower.data.combatTarget, enemyShip, 'Follower must target nearest hostile ship upon rendezvous');
  console.log("✓ Follower re-engages, clears retreat, and attacks nearest enemy once within 2x max weapon range of leader");

  // --- Part 6: Retreat Hit Behavior with Partially and Fully Recovered Shields ---
  console.log("\n--- 6. Testing Retreat Hit Behavior: Partial vs Full Shield Recovery ---");
  {
    const blueLeader = buildShip(null, null, bluePaint);
    const blueFollower = buildShip(null, null, bluePaint);
    const hostileA = buildShip(null, null, redPaint);
    const hostileB = buildShip(null, null, redPaint);

    blueLeader.sprite.position.set(100, 100);
    blueFollower.sprite.position.set(1000, 100); // 900px away from leader
    hostileA.sprite.position.set(800, 300);
    hostileB.sprite.position.set(600, 300);

    // Trigger retreat on blueFollower
    blueFollower.data.shield = 2.0; // < 25% of 10
    blueFollower.data.maxShield = 10.0;
    blueFollower.data.isRetreating = false;
    blueFollower.data.combatTarget = null;

    const fleetCombatants = [blueLeader, blueFollower, hostileA, hostileB];
    updateNpcCombat(blueFollower, 1, 1/60, fleetCombatants);
    assert.strictEqual(blueFollower.data.isRetreating, true, 'Follower should be in retreat');
    assert.strictEqual(blueFollower.data.aiState, 'RETREAT', 'aiState should be RETREAT');

    // Case A: Hit while shields are still recovering (e.g. at 5.0 / 10.0) -> must continue retreating
    blueFollower.data.shield = 5.0; // partially recovered, not full
    const projFromHostileA = {
      shipId: hostileA.data.id,
      parentShip: hostileA,
      damage: 1,
    };

    handleShipHit(blueFollower, projFromHostileA, fleetCombatants);
    assert.strictEqual(blueFollower.data.isRetreating, true, 'Follower hit before full recovery must continue retreating');
    assert.strictEqual(blueFollower.data.aiState, 'RETREAT', 'Follower aiState must remain RETREAT');
    assert.strictEqual(blueFollower.data.combatTarget, null, 'Follower must not switch to fight attacker before shields recover');
    console.log("✓ Follower hit before shields have fully recovered continues retreating toward leader");

    // Case B: Shields fully recover (10.0 / 10.0), no hit yet -> still flies to leader
    blueFollower.data.shield = 10.0;
    updateNpcCombat(blueFollower, 1, 1/60, fleetCombatants);
    assert.strictEqual(blueFollower.data.isRetreating, true, 'Follower with fully recovered shields must still fly to leader if not hit');
    assert.strictEqual(blueFollower.data.strategySubState, 'TO LEADER', 'Follower substate must be TO LEADER');
    console.log("✓ Follower with fully recovered shields continues flying to its leader while unprovoked");

    // Case C: Hit on the way after shields have fully recovered -> switches to fight whoever hit it
    const projFromHostileB = {
      shipId: hostileB.data.id,
      parentShip: hostileB,
      damage: 1,
    };

    handleShipHit(blueFollower, projFromHostileB, fleetCombatants);
    assert.strictEqual(blueFollower.data.isRetreating, false, 'Follower hit after full recovery must exit retreat');
    assert.strictEqual(blueFollower.data.aiState, 'COMBAT', 'aiState must switch to COMBAT');
    assert.strictEqual(blueFollower.data.combatTarget, hostileB, 'Follower must switch to fight hostile B (the ship that hit it)');
    console.log("✓ Follower hit after full shield recovery switches to fight whoever hit it instead of continuing to retreat");
  }

  console.log("\n=== 8. Out-of-Energy Retreat Rule Across All Combat Strategies ===");
  {
    const hammerHull = HULLS_DATA.find((h) => h.name === 'Hammer');
    const strategies = ['turn_fight', 'joust', 'standoff'];

    // 8a. Every combat strategy flees toward leader when energy < 1 weapon shot (200 J) and does NOT re-engage until > 75% energy
    for (const strat of strategies) {
      const fLeader = buildShip(hammerHull, null, bluePaint);
      const fWingman = buildShip(hammerHull, null, bluePaint);
      const fHostile = buildShip(hammerHull, null, redPaint);
      const combatants = [fLeader, fWingman, fHostile];
      organizeFleets(combatants);
      // Force fLeader as leader explicitly
      fLeader.data.formationLeader = null;
      fWingman.data.formationLeader = fLeader;

      fLeader.sprite.position.set(100, 100);
      fWingman.sprite.position.set(2000, 100); // far from leader (> 2x range)
      fHostile.sprite.position.set(2150, 100); // close to wingman

      fWingman.data.combatStrategy = strat;
      fWingman.data.combatTarget = fHostile;
      fWingman.data.shield = fWingman.data.maxShield; // full shields!
      fWingman.data.energy = 199; // < 200 J (not enough for 1 Light Blaster shot)
      fWingman.data.isRetreating = false;
      fWingman.data.isEnergyRetreating = false;

      updateNpcCombat(fWingman, 1, 1 / 60, combatants);
      assert.strictEqual(fWingman.data.isRetreating, true, `[${strat}] Wingman out of energy (<200 J) must retreat even at full shields`);
      assert.strictEqual(fWingman.data.isEnergyRetreating, true, `[${strat}] Wingman must set isEnergyRetreating`);
      assert.strictEqual(fWingman.data.aiState, 'RETREAT', `[${strat}] Wingman aiState must be RETREAT`);
      assert.strictEqual(fWingman.data.strategySubState, 'TO LEADER', `[${strat}] Wingman must flee toward leader`);

      // Move wingman right next to leader (within 2x maxRange) while still at 75% energy (NOT > 75%)
      fWingman.sprite.position.set(150, 100);
      fWingman.data.energy = fWingman.data.maxEnergy * 0.75; // exactly 75% (not > 75%)
      updateNpcCombat(fWingman, 1, 1 / 60, combatants);
      assert.strictEqual(fWingman.data.isRetreating, true, `[${strat}] Must NOT re-engage at exactly 75% energy`);
      assert.strictEqual(fWingman.data.aiState, 'RETREAT', `[${strat}] Must remain in RETREAT until > 75% energy`);

      // Getting hit while at <= 75% energy must NOT interrupt energy retreat
      handleShipHit(fWingman, { shipId: fHostile.data.id, parentShip: fHostile, damage: 1 }, combatants);
      assert.strictEqual(fWingman.data.isRetreating, true, `[${strat}] Getting hit at <= 75% energy must continue retreating`);

      // Once energy rises strictly above 75%, wingman near leader exits retreat and re-engages!
      fWingman.data.energy = fWingman.data.maxEnergy * 0.75 + 1;
      updateNpcCombat(fWingman, 1, 1 / 60, combatants);
      assert.strictEqual(fWingman.data.isRetreating, false, `[${strat}] Must exit retreat once energy > 75% and near leader`);
      assert.strictEqual(fWingman.data.isEnergyRetreating, false, `[${strat}] isEnergyRetreating must clear on re-engagement`);
      assert.strictEqual(fWingman.data.aiState, 'COMBAT', `[${strat}] Must return to COMBAT`);
      assert.strictEqual(fWingman.data.combatTarget, fHostile, `[${strat}] Must re-engage hostile`);
    }

    // 8b. Lone ship / leader running out of energy flees hostiles until > 75% energy, then immediately re-engages (even with partial shields >= 25%)
    const lone = buildShip(hammerHull, null, greenPaint);
    const foe = buildShip(hammerHull, null, redPaint);
    const pair = [lone, foe];
    lone.data.formationLeader = null;
    lone.sprite.position.set(500, 500);
    foe.sprite.position.set(600, 500);
    lone.data.combatStrategy = 'standoff';
    lone.data.shield = lone.data.maxShield * 0.6; // 60% shields (not low-shield retreat)
    lone.data.energy = 0; // out of energy

    updateNpcCombat(lone, 1, 1 / 60, pair);
    assert.strictEqual(lone.data.isRetreating, true, 'Lone ship out of energy must retreat');
    assert.strictEqual(lone.data.strategySubState, 'FLEEING', 'Lone ship out of energy must flee hostiles');

    // At 75% energy, still fleeing
    lone.data.energy = lone.data.maxEnergy * 0.75;
    updateNpcCombat(lone, 1, 1 / 60, pair);
    assert.strictEqual(lone.data.isRetreating, true, 'Lone ship must keep fleeing at 75% energy');

    // At 76% energy (with shields at 60%, since shields were never low), exits retreat and re-engages
    lone.data.energy = lone.data.maxEnergy * 0.76;
    updateNpcCombat(lone, 1, 1 / 60, pair);
    assert.strictEqual(lone.data.isRetreating, false, 'Lone ship exits energy retreat once energy > 75%');
    assert.strictEqual(lone.data.aiState, 'COMBAT', 'Lone ship returns to COMBAT');

    // 8c. RECHARGING ship near leader must use real Newtonian turning & thrusters (never magically match velocity sideways!)
    const turboEng = ENGINES_DATA.find((e) => e.name === 'turbo_thruster');
    const recLeader = buildShip(hammerHull, turboEng, bluePaint);
    const recWing = buildShip(hammerHull, turboEng, bluePaint);
    const recFoe = buildShip(hammerHull, turboEng, redPaint);
    const recList = [recLeader, recWing, recFoe];
    recLeader.data.formationLeader = null;
    recWing.data.formationLeader = recLeader;
    recLeader.sprite.position.set(100, 100);
    recLeader.data.vx = 40; // leader moving East
    recLeader.data.vy = 0;
    recWing.sprite.position.set(140, 100); // within FORMATION_DISTANCE (40px <= 100px)
    recWing.sprite.rotation = 0; // facing North (90 deg off East thrust vector!)
    recWing.data.vx = 0;
    recWing.data.vy = 0;
    recWing.data.isRetreating = true;
    recWing.data.isEnergyRetreating = true;
    recWing.data.energy = 500; // <= 75% -> RECHARGING

    updateNpcCombat(recWing, 1, 1 / 60, recList);
    assert.strictEqual(recWing.data.strategySubState, 'RECHARGING', 'Wingman close to leader with low energy must be RECHARGING');
    assert(recWing.sprite.rotation > 0, 'RECHARGING wingman must turn clockwise toward East thrust vector');
    assert.strictEqual(recWing.data.vx, 0, 'Misaligned RECHARGING wingman must NOT magically accelerate East without turning');
    assert.strictEqual(recWing.data.vy, 0, 'Misaligned RECHARGING wingman must NOT magically accelerate North/South');
    assert.strictEqual(recWing.data.engineLitSprite.visible, false, 'Engines must stay OFF while turning to align');

    // Once aligned East (Math.PI / 2), wingman fires real forward thruster along East heading
    recWing.sprite.rotation = Math.PI / 2;
    updateNpcCombat(recWing, 1, 1 / 60, recList);
    assert(recWing.data.vx > 0, 'Aligned RECHARGING wingman must accelerate East using forward thruster');
    assert(Math.abs(recWing.data.vy) < 1e-6, 'Aligned East thrust must only apply along ship heading');
    assert.strictEqual(recWing.data.engineLitSprite.visible, true, 'Aligned RECHARGING wingman must show forward thruster flame');

    console.log("✓ All combat strategies (turn_fight, joust, standoff) retreat when out of weapon energy, use real Newtonian thrusters while recharging, and re-engage only above 75% energy");
  }

  console.log("\n=== 9. Ship Leader Cannot Be Hostile ===");
  {
    const playerShip = global.window.playerShip;
    const setPlayerFactionByPaint = global.window.setPlayerFactionByPaint;
    const setFactionRelation = global.window.setFactionRelation;
    global.window.ships.length = 0;

    // 9a. Player joins Blue (id=1, lowest ID), friendly Blue NPCs follow player
    setPlayerFactionByPaint(bluePaint);
    const blueNpc1 = buildShip(null, null, bluePaint);
    const blueNpc2 = buildShip(null, null, bluePaint);
    global.window.ships.push(blueNpc1, blueNpc2);
    const blueSquad = [playerShip, blueNpc1, blueNpc2];
    organizeFleets(blueSquad);
    assert.strictEqual(getFleetLeader(blueNpc1, blueSquad), playerShip, 'Friendly Blue NPC1 should have friendly Blue player as leader');
    assert.strictEqual(blueNpc1.data.formationLeader, playerShip, 'Friendly Blue NPC1 formationLeader should be player');

    // 9b. Player provokes Blue NPC1 (>= 10% maxShield damage) -> Blue NPCs drop player as leader and elect blueNpc1!
    const provokeDamage = Math.ceil(blueNpc1.data.maxShield * 0.15);
    handleShipHit(blueNpc1, { shipId: playerShip.data.id, parentShip: playerShip, damage: provokeDamage }, blueSquad, provokeDamage);
    assert.strictEqual(blueNpc1.data.hostileToPlayer, true, 'Blue NPC1 must become hostile to player');
    assert.strictEqual(blueNpc2.data.hostileToPlayer, true, 'Blue NPC2 must become hostile to player');
    assert.strictEqual(getFleetLeader(blueNpc1, blueSquad), blueNpc1, 'Hostile Blue NPC1 must NOT have hostile player as leader (leads itself)');
    assert.strictEqual(getFleetLeader(blueNpc2, blueSquad), blueNpc1, 'Hostile Blue NPC2 must elect non-hostile Blue NPC1 as leader instead of player');
    assert.strictEqual(blueNpc1.data.formationLeader, null, 'Blue NPC1 formationLeader must be null (it is now the leader)');
    assert.strictEqual(blueNpc2.data.formationLeader, blueNpc1, 'Blue NPC2 formationLeader must switch to Blue NPC1');

    // 9c. Retreating lone hostile Blue NPC must flee AWAY from hostile player, NOT fly toward player
    const loneBluePair = [playerShip, blueNpc1];
    playerShip.sprite.position.set(100, 100);
    blueNpc1.sprite.position.set(1500, 100);
    blueNpc1.data.shield = 1; // low shields -> retreat
    blueNpc1.data.isRetreating = false;
    updateNpcCombat(blueNpc1, 1, 1 / 60, loneBluePair);
    assert.strictEqual(blueNpc1.data.isRetreating, true, 'Low-shield lone hostile Blue NPC1 must retreat');
    assert.strictEqual(blueNpc1.data.strategySubState, 'FLEEING', 'Hostile Blue NPC1 must FLEE hostiles rather than flying TO LEADER (player)');

    // 9d. Even in God Mode, hostile NPC must never select hostile player as leader
    global.window.isGodMode = true;
    assert.strictEqual(getFleetLeader(blueNpc1, blueSquad), blueNpc1, 'Even with God Mode ON, hostile Blue NPC1 cannot select hostile player as leader');
    global.window.isGodMode = false;

    // 9e. formFleet must never assign a hostile leader
    blueNpc1.data.formationLeader = null;
    formFleet(playerShip, [blueNpc1]);
    assert.strictEqual(blueNpc1.data.formationLeader, null, 'formFleet must refuse to assign a hostile ship as formationLeader');

    // 9f. Diplomatic hostility (Wanted/Hunted standing) also prevents player from being faction leader
    setPlayerFactionByPaint(greenPaint);
    setFactionRelation('Player', 'Green', -60, 'wanted');
    const greenNpc = buildShip(null, null, greenPaint);
    const greenSquad = [playerShip, greenNpc];
    organizeFleets(greenSquad);
    assert.strictEqual(getFleetLeader(greenNpc, greenSquad), greenNpc, 'Green NPC must not pick Wanted player as leader');
    assert.strictEqual(greenNpc.data.formationLeader, null, 'Green NPC formationLeader must not be Wanted player');

    // 9g. NPC-vs-NPC direct hostility (combatTarget/lastAttacker) also prevents hostile leadership
    const npcA = buildShip(null, null, redPaint);
    const npcB = buildShip(null, null, redPaint);
    npcB.data.lastAttacker = npcA;
    assert.strictEqual(getFleetLeader(npcB, [npcA, npcB]), npcB, 'NPC B must not pick hostile attacker NPC A as its leader');

    console.log("✓ Fleet leadership strictly excludes hostile ships across getFleetLeader, organizeFleets, formFleet, provocation, diplomacy, and retreat");
  }

  console.log("\n=== 10. Stored formationLeaderId Caching & Lazy Re-Election on Retreat ===");
  {
    const setPerfProfiling = global.window.setPerfProfiling;
    const resetPerfStats = global.window.resetPerfStats;
    const getPerfStats = global.window.getPerfStats;
    const redLead = buildShip(null, null, redPaint);
    const redWing1 = buildShip(null, null, redPaint);
    const redWing2 = buildShip(null, null, redPaint);
    const blueFoe = buildShip(null, null, bluePaint);
    const squad = [redLead, redWing1, redWing2, blueFoe];
    organizeFleets(squad);

    // Verify leader IDs are stored
    assert.strictEqual(redLead.data.formationLeaderId, null, 'Fleet leader must store formationLeaderId = null');
    assert.strictEqual(redWing1.data.formationLeaderId, redLead.data.id, 'Follower 1 must store leader ID');
    assert.strictEqual(redWing2.data.formationLeaderId, redLead.data.id, 'Follower 2 must store leader ID');

    redLead.sprite.position.set(100, 100);
    redWing1.sprite.position.set(600, 100);
    redWing2.sprite.position.set(1800, 100);
    blueFoe.sprite.position.set(1900, 100);
    redWing2.data.combatTarget = blueFoe;
    redWing2.data.combatStrategy = 'standoff';

    const byId = new Map(squad.map((s) => [s.data.id, s]));

    // Normal combat (not retreating): ZERO getFleetLeader calls
    resetPerfStats();
    setPerfProfiling(true);
    redWing2.data.isRetreating = false;
    redWing2.data.shield = redWing2.data.maxShield;
    redWing2.data.energy = redWing2.data.maxEnergy;
    updateNpcCombat(redWing2, 1, 1 / 60, squad, byId);
    assert.strictEqual(getPerfStats().countersTotal.fleetLeaderCalls, 0, 'Non-retreating combat ship must NOT call getFleetLeader');

    // Retreating while stored leader is alive: resolved by ID in O(1) with ZERO getFleetLeader calls
    redWing2.data.shield = 1; // trigger low-shield retreat
    updateNpcCombat(redWing2, 1, 1 / 60, squad, byId);
    assert.strictEqual(redWing2.data.isRetreating, true);
    assert.strictEqual(redWing2.data.strategySubState, 'TO LEADER');
    assert.strictEqual(redWing2.data.formationLeaderId, redLead.data.id, 'Retreating ship must keep stored leader ID while leader is alive');
    assert.strictEqual(getPerfStats().countersTotal.fleetLeaderCalls, 0, 'Retreating with alive stored leader must NOT rescan via getFleetLeader');

    // Stored leader is destroyed (removed from active map): retreating ship re-elects redWing1 and updates formationLeaderId!
    redLead.data.isDestroyed = true;
    byId.delete(redLead.data.id);
    updateNpcCombat(redWing2, 1, 1 / 60, squad, byId);
    assert.strictEqual(redWing2.data.formationLeaderId, redWing1.data.id, 'Retreating ship must update formationLeaderId to new leader when old leader is destroyed');
    assert.strictEqual(redWing2.data.formationLeader, redWing1, 'formationLeader reference must update to redWing1');
    assert.strictEqual(getPerfStats().countersTotal.fleetLeaderCalls, 1, 'Exactly one getFleetLeader call should occur on leader loss');

    // Next retreat frame with new leader alive: back to ZERO getFleetLeader calls
    updateNpcCombat(redWing2, 1, 1 / 60, squad, byId);
    assert.strictEqual(getPerfStats().countersTotal.fleetLeaderCalls, 1, 'Subsequent retreat frames with new leader must stay O(1) without rescanning');

    setPerfProfiling(false);
    resetPerfStats();
    console.log("✓ Stored formationLeaderId resolves in O(1) with zero scans in combat/retreat and re-elects cleanly on leader destruction");
  }

  console.log("\nALL FLEETS & RETREAT TESTS PASSED SUCCESSFULLY! 🚀🛡️");
}

runTests();
