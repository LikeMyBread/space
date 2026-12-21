const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing New Targeting Selection Modes ---');

const mockElement = () => ({
  style: {},
  classList: {
    _classes: new Set(),
    add(c) { this._classes.add(c); },
    remove(c) { this._classes.delete(c); },
    contains(c) { return this._classes.has(c); },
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
          clientX: evt.clientX || 0,
          clientY: evt.clientY || 0,
          offsetX: evt.offsetX,
          offsetY: evt.offsetY,
          x: evt.x,
          y: evt.y,
          ...evt,
        });
      }
    }
  },
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 600 }),
  appendChild: () => {},
  getContext: () => ({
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
  }),
  textContent: '',
  className: '',
  value: '',
  blur: () => {},
  width: 1000,
  height: 600,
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
      el.width = 1000;
      el.height = 600;
    }
    return el;
  },
  body: mockElement(),
};

const windowListeners = {};
global.window = {
  addEventListener: (event, fn) => {
    if (!windowListeners[event]) windowListeners[event] = [];
    windowListeners[event].push(fn);
  },
};
function dispatchWindowKeydown(evt) {
  let prevented = false;
  const event = {
    ...evt,
    target: { tagName: 'BODY' },
    preventDefault: () => { prevented = true; },
  };
  if (windowListeners['keydown']) {
    for (const fn of windowListeners['keydown']) {
      fn(event);
    }
  }
  return { prevented };
}

global.performance = { now: () => 1000 };

global.PIXI = {
  Application: class {
    async init() {
      this.canvas = mockElement();
      this.canvas.width = 1000;
      this.canvas.height = 600;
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
    destroy() { this.destroyed = true; }
  },
  Graphics: class {
    constructor() {
      this.position = { set: () => {}, x: 0, y: 0 };
      this.pivot = { set: () => {}, x: 0, y: 0 };
      this.rotation = 0;
      this.visible = true;
    }
    clear() {}
    circle() {}
    fill() {}
    stroke() {}
    moveTo() {}
    lineTo() {}
    destroy() {}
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
    }
    get x() { return this._x; }
    set x(v) { this._x = v; }
    get y() { return this._y; }
    set y(v) { this._y = v; }
    destroy() { this.destroyed = true; }
  },
  Assets: {
    get: () => ({ width: 30, height: 30 }),
  },
  Texture: {
    from: () => ({ width: 30, height: 30 }),
    WHITE: { width: 3, height: 3 },
  },
};

let code = fs.readFileSync(path.resolve(__dirname, '../main.js'), 'utf-8');
code = code.replace('const rawImages = {};', 'const rawImages = new Proxy({}, { get: () => ({ width: 30, height: 30 }) });');
code = code.replace('let app;', 'var app = global.app;');
code = code.replace(/init\(\)\.catch[\s\S]*$/, '');

let registeredTickerFn = null;
global.app = {
  canvas: mockElement(),
  stage: new PIXI.Container(),
  ticker: {
    add: (fn) => { registeredTickerFn = fn; },
    FPS: 60,
  }
};
global.app.canvas.width = 1000;
global.app.canvas.height = 600;

const runCode = new Function(`
  ${code}
  return {
    setup,
    HULLS_DATA,
    ENGINES_DATA,
    FACTION_PAINTS,
    WEAPONS_DATA,
    buildShip,
    getRegisteredTicker: () => registeredTickerFn
  };
`);

const exp = runCode();
exp.setup();

const { FACTION_PAINTS, buildShip } = exp;
const playerShip = global.window.playerShip;
const ships = global.window.ships;
const radarCanvas = domMap.get('radar-canvas');
radarCanvas.width = 220;
radarCanvas.height = 200;
radarCanvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 220, height: 200 });

// Empty any default ships for clean testing
ships.length = 0;

console.log('1. Testing X key nearest hostile selection...');
// Player paint is FACTION_PAINTS[0] (Crimson Vanguard)
playerShip.data.paint = FACTION_PAINTS[0];
playerShip.sprite.position.set(500, 300);

// Friendly ship (same faction paint) close to player at distance 50px
const friendlyShip = buildShip(null, null, FACTION_PAINTS[0]);
friendlyShip.sprite.position.set(500, 350);
ships.push(friendlyShip);

// Hostile ship 1 (Blue) at distance 150px
const hostile1 = buildShip(null, null, FACTION_PAINTS[1]);
hostile1.sprite.position.set(500, 450);
ships.push(hostile1);

// Hostile ship 2 (Orange, at war with Red) at distance 300px
const hostile2 = buildShip(null, null, FACTION_PAINTS.find(p => p.name === 'Orange') || FACTION_PAINTS[6]);
hostile2.sprite.position.set(500, 600);
ships.push(hostile2);

// Set current target to friendly ship initially
global.window.getCurrentTarget();
assert.strictEqual(global.window.getCurrentTarget().data.id, friendlyShip.data.id, 'Initially starts on first targetable ship');

// Press X key
const keyRes = dispatchWindowKeydown({ code: 'KeyX', key: 'x', keyCode: 88 });
assert(keyRes.prevented, 'KeyX event should prevent default');
assert.strictEqual(global.window.getCurrentTarget().data.id, hostile1.data.id, 'X key must select nearest HOSTILE ship (hostile1 at 150px), ignoring closer friendly ship');
console.log('✓ X key correctly selects nearest hostile ship and ignores friendlies');

// Move hostile2 closer than hostile1
hostile2.sprite.position.set(500, 380); // distance 80px
dispatchWindowKeydown({ code: 'KeyX', key: 'X', keyCode: 88 });
assert.strictEqual(global.window.getCurrentTarget().data.id, hostile2.data.id, 'X key updates to hostile2 now that it is closer (80px vs 150px)');
console.log('✓ X key dynamically picks closest hostile when positions change');

console.log('2. Testing Main Screen click targeting...');
// Clicking on stage near hostile1 (500, 450)
global.app.canvas.click({ clientX: 510, clientY: 455 });
assert.strictEqual(global.window.getCurrentTarget().data.id, hostile1.data.id, 'Clicking near (500, 450) must target hostile1');

// Clicking near friendlyShip (500, 350)
global.app.canvas.click({ clientX: 495, clientY: 345 });
assert.strictEqual(global.window.getCurrentTarget().data.id, friendlyShip.data.id, 'Clicking near (500, 350) must target friendlyShip');

// Clicking near hostile2 (500, 380)
global.app.canvas.click({ clientX: 502, clientY: 382 });
assert.strictEqual(global.window.getCurrentTarget().data.id, hostile2.data.id, 'Clicking near (500, 380) must target hostile2');
console.log('✓ Main screen clicks select closest targetable ship (friendly or hostile)');

console.log('3. Testing Radar Screen click targeting...');
// Calculate radar dot positions for hostile1, hostile2, and friendlyShip
const dotFriendly = global.window.getRadarDotPosition(friendlyShip, playerShip);
const dotHostile1 = global.window.getRadarDotPosition(hostile1, playerShip);
const dotHostile2 = global.window.getRadarDotPosition(hostile2, playerShip);

assert(dotFriendly, 'Friendly ship must have radar position');
assert(dotHostile1, 'Hostile1 must have radar position');
assert(dotHostile2, 'Hostile2 must have radar position');

// Click on radar canvas right at dotHostile1's position
radarCanvas.click({ clientX: dotHostile1.rx, clientY: dotHostile1.ry });
assert.strictEqual(global.window.getCurrentTarget().data.id, hostile1.data.id, 'Clicking on hostile1 dot must target hostile1');

// Click on radar canvas right at dotFriendly's position
radarCanvas.click({ clientX: dotFriendly.rx, clientY: dotFriendly.ry });
assert.strictEqual(global.window.getCurrentTarget().data.id, friendlyShip.data.id, 'Clicking on friendly dot must target friendlyShip');

// Click on radar canvas right at dotHostile2's position
let radarPropagated = true;
radarCanvas.click({
  clientX: dotHostile2.rx,
  clientY: dotHostile2.ry,
  stopPropagation: () => { radarPropagated = false; },
});
assert.strictEqual(radarPropagated, false, 'Click inside circular radar scope must stopPropagation so it does not fall through to #game-container');
assert.strictEqual(global.window.getCurrentTarget().data.id, hostile2.data.id, 'Clicking on hostile2 dot must target hostile2');

// Simulate DOM bubbling to #game-container when clicking inside radar vs outside circle corner
const gameContainer = domMap.get('game-container');
// Position radar canvas in upper right of 1000x600 viewport (176x176 at left=814, top=10)
radarCanvas.width = 176;
radarCanvas.height = 176;
radarCanvas.getBoundingClientRect = () => ({ left: 814, top: 10, width: 176, height: 176 });
const dotHostile1Circle = global.window.getRadarDotPosition(hostile1, playerShip);
const screenClickX = 814 + dotHostile1Circle.rx;
const screenClickY = 10 + dotHostile1Circle.ry;

// Put friendlyShip directly underneath the radar's screen position to prove radar click does NOT fall through to it
friendlyShip.sprite.position.set(screenClickX, screenClickY);
let stopped = false;
const radarEvt = {
  target: radarCanvas,
  clientX: screenClickX,
  clientY: screenClickY,
  stopPropagation: () => { stopped = true; },
};
radarCanvas.click(radarEvt);
if (!stopped && gameContainer) {
  gameContainer.click(radarEvt);
}
assert.strictEqual(stopped, true, 'Click inside radar circle must call stopPropagation()');
assert.strictEqual(global.window.getCurrentTarget().data.id, hostile1.data.id, 'Click inside radar circle must select nearest radar dot (hostile1), NOT fall through to friendlyShip underneath');

// Click in outer transparent corner (0, 0) of 176x176 radar box -> outside circle -> does NOT stop propagation (falls through)
let cornerStopped = false;
const cornerEvt = {
  target: radarCanvas,
  clientX: 814 + 2,
  clientY: 10 + 2,
  stopPropagation: () => { cornerStopped = true; },
};
radarCanvas.click(cornerEvt);
assert.strictEqual(cornerStopped, false, 'Click in transparent corner outside radar circle should fall through');

// Clicking target-canvas and player-status-panel must stopPropagation (never fall through to space)
const targetCanvasEl = domMap.get('target-canvas');
const statusPanelEl = domMap.get('player-status-panel');
let targetPanelStopped = false;
let statusPanelStopped = false;
targetCanvasEl.click({ stopPropagation: () => { targetPanelStopped = true; } });
statusPanelEl.click({ stopPropagation: () => { statusPanelStopped = true; } });
assert.strictEqual(targetPanelStopped, true, 'Clicking #target-canvas must stopPropagation');
assert.strictEqual(statusPanelStopped, true, 'Clicking #player-status-panel must stopPropagation');
// Restore friendlyShip position
friendlyShip.sprite.position.set(500, 350);
console.log('✓ Radar screen clicks inside circle select nearest radar dot without falling through; outer corners fall through');

console.log('4. Testing Destroyed ship exclusion...');
hostile1.data.isDestroyed = true;
// Click near hostile1: should select the next closest non-destroyed ship
global.app.canvas.click({ clientX: 500, clientY: 450 });
assert.notStrictEqual(global.window.getCurrentTarget().data.id, hostile1.data.id, 'Destroyed ship cannot be targeted');
console.log('✓ Destroyed ships are properly excluded from selection');

console.log('5. Testing Auto-switch to nearest hostile (or no target) when targeted ship is destroyed...');
ships.length = 0;
playerShip.sprite.position.set(500, 300);

// Friendly ship very close (40px)
const closeFriendly = buildShip(null, null, FACTION_PAINTS[0]); // Red (same as player)
closeFriendly.sprite.position.set(500, 340);
ships.push(closeFriendly);

// Currently targeted hostile (100px)
const targetEnemy = buildShip(null, null, FACTION_PAINTS[1]); // Blue (hostile to Red)
targetEnemy.sprite.position.set(500, 400);
ships.push(targetEnemy);

// Farther hostile (300px)
const farEnemy = buildShip(null, null, FACTION_PAINTS[1]);
farEnemy.sprite.position.set(500, 600);
ships.push(farEnemy);

// Closer remaining hostile (180px)
const nearEnemy = buildShip(null, null, FACTION_PAINTS[1]);
nearEnemy.sprite.position.set(500, 480);
ships.push(nearEnemy);

// Destroying a non-targeted ship leaves current target unchanged
global.window.currentTargetId = targetEnemy.data.id;
global.window.destroyShip(farEnemy);
assert.strictEqual(global.window.getCurrentTarget().data.id, targetEnemy.data.id,
  'Destroying a non-targeted ship must not change the current target');

// Add another far hostile so we have 2 hostiles remaining when targetEnemy dies
const farEnemy2 = buildShip(null, null, FACTION_PAINTS[1]);
farEnemy2.sprite.position.set(500, 700);
ships.push(farEnemy2);

// Destroy currently targeted hostile -> must automatically switch to nearest hostile (nearEnemy at 180px, NOT closeFriendly at 40px!)
global.window.destroyShip(targetEnemy);
assert.strictEqual(global.window.getCurrentTarget().data.id, nearEnemy.data.id,
  'Destroying targeted ship must automatically switch to nearest hostile ship (nearEnemy), ignoring closer friendly');

// Destroy nearEnemy -> must switch to remaining hostile (farEnemy2)
global.window.destroyShip(nearEnemy);
assert.strictEqual(global.window.getCurrentTarget().data.id, farEnemy2.data.id,
  'Destroying next targeted hostile must switch to last remaining hostile (farEnemy2)');

// Destroy last remaining hostile (farEnemy2) while closeFriendly and planets still exist -> must switch to NO target (null)!
global.window.destroyShip(farEnemy2);
assert.strictEqual(global.window.currentTargetId, null, 'currentTargetId must be null when no hostiles remain');
assert.strictEqual(global.window.getCurrentTarget(), null, 'getCurrentTarget() must return null (no target) when no hostiles remain');
global.window.drawTargetView();
assert.strictEqual(global.window.getCurrentTarget(), null, 'Target must remain null after drawTargetView() when no hostiles remain');

// Tab cycling from no target re-acquires a target normally
global.window.cycleTarget(false);
assert(global.window.getCurrentTarget() !== null, 'Cycling targets from no-target state must re-acquire a target');
console.log('✓ Destroying targeted ship switches to nearest hostile, or clears to no target when no hostiles remain');

console.log('6. Testing X key clears target to no target when no hostile ships exist...');
// Currently targeting closeFriendly (friendly ship, no hostiles left in ships array)
global.window.currentTargetId = closeFriendly.data.id;
assert.strictEqual(global.window.getCurrentTarget().data.id, closeFriendly.data.id, 'Should currently target closeFriendly');
const noHostileKeyRes = dispatchWindowKeydown({ code: 'KeyX', key: 'x', keyCode: 88 });
assert(noHostileKeyRes.prevented, 'KeyX event should prevent default even when no hostiles exist');
assert.strictEqual(global.window.currentTargetId, null, 'Pressing X with no hostile ships must set currentTargetId to null');
assert.strictEqual(global.window.getCurrentTarget(), null, 'Pressing X with no hostile ships must clear targeting to no target (null)');
global.window.drawTargetView();
assert.strictEqual(global.window.getCurrentTarget(), null, 'Targeting must remain cleared after drawTargetView()');

// Also verify pressing X when targeting a planet with no hostiles clears to no target
if (global.window.planets && global.window.planets.length > 0) {
  global.window.currentTargetId = global.window.planets[0].data.id;
  assert.strictEqual(global.window.getCurrentTarget().data.id, global.window.planets[0].data.id);
  dispatchWindowKeydown({ code: 'KeyX', key: 'x', keyCode: 88 });
  assert.strictEqual(global.window.getCurrentTarget(), null, 'Pressing X while targeting a planet with no hostiles must clear to no target');
}
console.log('✓ Pressing X with no hostile ships clears targeting to no target');

console.log('7. Testing click targeting on 75%-sized (132x132) compact radar (<800px viewport)...');
{
  const eastShip = buildShip(null, null, FACTION_PAINTS[1]);
  eastShip.sprite.position.set(playerShip.sprite.x + 1200, playerShip.sprite.y);
  const westShip = buildShip(null, null, FACTION_PAINTS[2]);
  westShip.sprite.position.set(playerShip.sprite.x - 1200, playerShip.sprite.y);
  ships.push(eastShip, westShip);

  // Backing resolution stays 176x176 while CSS display box shrinks to 75%-size 132x132
  radarCanvas.width = 176;
  radarCanvas.height = 176;
  radarCanvas.getBoundingClientRect = () => ({ left: 500, top: 8, width: 132, height: 132 });

  const eastDot = global.window.getRadarDotPosition(eastShip, playerShip);
  const westDot = global.window.getRadarDotPosition(westShip, playerShip);
  assert(eastDot && westDot, 'Radar dot positions must resolve for east and west ships');

  // Click east dot in 132x132 CSS coordinates (75% of backing 176x176 coords)
  let stopped = false;
  global.window.onRadarScreenClick({
    clientX: 500 + eastDot.rx * 0.75,
    clientY: 8 + eastDot.ry * 0.75,
    stopPropagation: () => { stopped = true; },
  });
  assert.strictEqual(stopped, true, 'Click inside 75%-sized radar circle must stop propagation');
  assert.strictEqual(global.window.getCurrentTarget().data.id, eastShip.data.id, '75%-sized radar click must select eastShip');

  // Click west dot in 132x132 CSS coordinates
  global.window.onRadarScreenClick({
    clientX: 500 + westDot.rx * 0.75,
    clientY: 8 + westDot.ry * 0.75,
    stopPropagation: () => {},
  });
  assert.strictEqual(global.window.getCurrentTarget().data.id, westShip.data.id, '75%-sized radar click must select westShip');

  // Click transparent corner outside the 132x132 radar circle -> must return null and fall through
  const cornerRes = global.window.onRadarScreenClick({
    clientX: 500 + 3,
    clientY: 8 + 3,
    stopPropagation: () => { throw new Error('Corner click outside 75%-sized radar circle must not stop propagation'); },
  });
  assert.strictEqual(cornerRes, null, 'Corner click outside 75%-sized radar circle must return null');
  console.log('✓ 75%-sized (132x132) compact radar click hit-testing and corner fallthrough verified');
}

console.log('\nALL TARGETING SELECTION TESTS PASSED SUCCESSFULLY! 🎯');
