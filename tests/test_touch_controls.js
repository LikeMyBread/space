'use strict';

const path = require('path');
const fs = require('fs');
const assert = require('assert');

console.log('--- Testing Mobile Touchscreen Controls (Joystick, Forward Thrust, Conditional Reverse Thrust) ---');

// 1. Verify HTML & CSS markup for translucent circular touch controls
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
const styleBlock = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));

assert(html.includes('id="touch-controls-layer" class="hidden"'), '#touch-controls-layer must start hidden by default');
assert(html.includes('id="touch-thrust-btn"'), 'Forward thrust touch button must exist');
assert(html.includes('id="touch-reverse-btn"'), 'Reverse thrust touch button must exist');
assert(html.includes('id="touch-joystick-base"'), 'Draggable joystick base must exist');
assert(html.includes('id="touch-joystick-knob"'), 'Draggable joystick knob must exist');

// Verify elements live inside #game-container
const posGame = html.indexOf('id="game-container"');
const posTouchLayer = html.indexOf('id="touch-controls-layer"');
const posControls = html.indexOf('id="controls-panel"');
assert(posTouchLayer > posGame && posTouchLayer < posControls, '#touch-controls-layer must live inside #game-container');

// Verify upward and downward arrow icons inside thrust buttons
const thrustBtnSlice = html.slice(html.indexOf('id="touch-thrust-btn"'), html.indexOf('id="touch-reverse-btn"'));
const reverseBtnSlice = html.slice(html.indexOf('id="touch-reverse-btn"'), html.indexOf('id="touch-joystick-base"'));
assert(thrustBtnSlice.includes('<svg') && thrustBtnSlice.includes('M12 4l-7 8'), 'Forward thrust button must contain upward arrow SVG');
assert(reverseBtnSlice.includes('<svg') && reverseBtnSlice.includes('M12 20l7-8'), 'Reverse thrust button must contain downward arrow SVG');

// Verify translucent circular styling & bottom-left / bottom-right positioning
const thrustClusterCss = styleBlock.match(/#touch-thrust-cluster\s*\{[^}]*\}/);
const actionBtnCss = styleBlock.match(/\.touch-action-btn\s*\{[^}]*\}/);
const joystickBaseCss = styleBlock.match(/#touch-joystick-base\s*\{[^}]*\}/);
assert(thrustClusterCss && thrustClusterCss[0].includes('bottom:') && thrustClusterCss[0].includes('left:'), 'Thrust buttons must sit at bottom-left');
assert(actionBtnCss && actionBtnCss[0].includes('border-radius: 50%') && actionBtnCss[0].includes('rgba('), 'Thrust buttons must be translucent circles');
assert(joystickBaseCss && joystickBaseCss[0].includes('bottom:') && joystickBaseCss[0].includes('right:') && joystickBaseCss[0].includes('border-radius: 50%') && joystickBaseCss[0].includes('rgba('), 'Joystick must be a translucent circle at bottom-right');
console.log('✓ HTML/CSS markup verified for translucent circular joystick & thrust/reverse buttons');

// 2. Build mock DOM & PIXI environment to test runtime behavior
const mockElement = (id = '') => {
  const classes = new Set();
  const listeners = {};
  const el = {
    id,
    style: {},
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      contains: (c) => classes.has(c),
      toggle: (c, force) => {
        const next = force !== undefined ? Boolean(force) : !classes.has(c);
        if (next) classes.add(c);
        else classes.delete(c);
        return next;
      },
    },
    _listeners: listeners,
    addEventListener(evt, fn) {
      if (!listeners[evt]) listeners[evt] = [];
      listeners[evt].push(fn);
    },
    dispatch(evt, payload = {}) {
      const fns = listeners[evt] || [];
      for (const fn of fns) fn(payload);
    },
    setPointerCapture: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 120, height: 120 }),
    appendChild: () => {},
    getContext: () => ({
      clearRect: () => {},
      fillRect: () => {},
      beginPath: () => {},
      arc: () => {},
      rect: () => {},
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
    width: 176,
    height: 176,
  };
  if (id === 'touch-controls-layer') classes.add('hidden');
  if (id === 'touch-joystick-base') {
    el.getBoundingClientRect = () => ({ left: 856, top: 456, width: 120, height: 120 });
  }
  if (id === 'touch-joystick-knob') {
    el.getBoundingClientRect = () => ({ left: 890, top: 490, width: 52, height: 52 });
  }
  return el;
};

const domMap = new Map();
global.document = {
  getElementById: (id) => {
    if (!domMap.has(id)) domMap.set(id, mockElement(id));
    return domMap.get(id);
  },
  createElement: (tag) => {
    const el = mockElement(tag);
    if (tag === 'canvas') { el.width = 200; el.height = 200; }
    return el;
  },
  body: mockElement('body'),
};

const windowListeners = {};
global.window = {
  addEventListener: (evt, fn) => {
    if (!windowListeners[evt]) windowListeners[evt] = [];
    windowListeners[evt].push(fn);
  },
  matchMedia: () => ({ matches: false }),
};
Object.defineProperty(global, 'navigator', {
  value: { maxTouchPoints: 0 },
  configurable: true,
  writable: true,
});
global.performance = { now: () => 1000 };

global.PIXI = {
  Application: class {
    async init() {
      this.canvas = mockElement('pixi-canvas');
      this.stage = new PIXI.Container();
      this.ticker = { add: () => {}, FPS: 60 };
    }
  },
  Container: class {
    constructor() {
      this.children = [];
      this.position = { x: 0, y: 0, set: (x, y) => { this.position.x = x; this.position.y = y; } };
      this.pivot = { x: 0, y: 0, set: (x, y) => { this.pivot.x = x; this.pivot.y = y; } };
      this.scale = { x: 1, y: 1, set: (x, y) => { this.scale.x = x; this.scale.y = y !== undefined ? y : x; } };
      this.rotation = 0;
      this.visible = true;
    }
    addChild(c) { this.children.push(c); return c; }
    removeChild(c) {
      const idx = this.children.indexOf(c);
      if (idx !== -1) this.children.splice(idx, 1);
      return c;
    }
    get x() { return this.position.x; }
    set x(v) { this.position.x = v; }
    get y() { return this.position.y; }
    set y(v) { this.position.y = v; }
    destroy() { this.destroyed = true; }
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
  Sprite: class {
    constructor(tex) {
      this.texture = tex;
      this.position = { x: 0, y: 0, set: (x, y) => { this.position.x = x; this.position.y = y; } };
      this.pivot = { x: 0, y: 0, set: (x, y) => { this.pivot.x = x; this.pivot.y = y; } };
      this.scale = { x: 1, y: 1, set: (x, y) => { this.scale.x = x; this.scale.y = y !== undefined ? y : x; } };
      this.rotation = 0;
      this.visible = true;
      this.alpha = 1;
    }
    get x() { return this.position.x; }
    set x(v) { this.position.x = v; }
    get y() { return this.position.y; }
    set y(v) { this.position.y = v; }
    destroy() { this.destroyed = true; }
  },
  Assets: { get: () => ({ width: 30, height: 30 }) },
  Texture: { from: () => ({ width: 30, height: 30 }), WHITE: { width: 3, height: 3 } },
};

let code = fs.readFileSync(path.resolve(__dirname, '../main.js'), 'utf8');
code = code.replace('const rawImages = {};', 'const rawImages = new Proxy({}, { get: () => ({ width: 30, height: 30 }) });');
code = code.replace('let app;', 'var app = global.app;');
code = code.replace(/init\(\)\.catch[\s\S]*$/, '');

let tickerFn = null;
global.app = {
  canvas: mockElement('pixi-canvas'),
  stage: new PIXI.Container(),
  ticker: { add: (fn) => { tickerFn = fn; }, FPS: 60 },
};

const runCode = new Function(`
  ${code}
  return { setup, ENGINES_DATA, isThrusting, isReversing };
`);
const exp = runCode();
exp.setup();

const layer = domMap.get('touch-controls-layer');
const container = domMap.get('game-container');
const thrustBtn = domMap.get('touch-thrust-btn');
const reverseBtn = domMap.get('touch-reverse-btn');
const joystickBase = domMap.get('touch-joystick-base');
const joystickKnob = domMap.get('touch-joystick-knob');
const playerShip = global.window.playerShip;

// 3. Non-touch desktop hides touch controls by default
assert.strictEqual(global.window.detectTouchscreenDevice(), false, 'Desktop without touch points must return false');
assert.strictEqual(global.window.touchControlState.enabled, false, 'Touch controls must be disabled on non-touch desktop');
assert.strictEqual(layer.classList.contains('hidden'), true, '#touch-controls-layer must remain hidden on non-touch desktop');
assert.strictEqual(container.classList.contains('touch-controls-active'), false);

// 4. Touchscreen detection enables controls (maxTouchPoints / coarse pointer)
global.navigator.maxTouchPoints = 5;
assert.strictEqual(global.window.detectTouchscreenDevice(), true, 'Device with maxTouchPoints > 0 must be detected as touchscreen');
global.window.setTouchControlsEnabled(true);
assert.strictEqual(layer.classList.contains('hidden'), false, '#touch-controls-layer must be visible when touch controls enabled');
assert.strictEqual(container.classList.contains('touch-controls-active'), true, '#game-container must gain touch-controls-active class');
console.log('✓ Touchscreen detection and layer visibility toggle verified');

// 5. Conditional reverse button visibility based on engine.reversible
const stdEngine = exp.ENGINES_DATA.find((e) => e.reversible === true);
const turboEngine = exp.ENGINES_DATA.find((e) => e.reversible === false);
assert(stdEngine && turboEngine, 'Expected both reversible and non-reversible engines in ENGINES_DATA');

const engineSelect = domMap.get('engine-select');
engineSelect.value = stdEngine.name;
engineSelect.dispatch('change', { target: engineSelect });
assert.strictEqual(reverseBtn.classList.contains('hidden'), false, 'Reverse button must show when player engine is reversible');

// Hold reverse button, then swap to non-reversible engine -> button hides & cancels active reversing
reverseBtn.dispatch('pointerdown', { pointerId: 11, stopPropagation: () => {}, preventDefault: () => {} });
assert.strictEqual(exp.isReversing(), true, 'Holding reverse touch button must engage reverse thrust');

engineSelect.value = turboEngine.name;
engineSelect.dispatch('change', { target: engineSelect });
assert.strictEqual(reverseBtn.classList.contains('hidden'), true, 'Reverse button must hide when player ship lacks reverse thrust capability');
assert.strictEqual(exp.isReversing(), false, 'Losing reverse capability must cancel any active reverse touch input');

// Switch back to reversible engine
engineSelect.value = stdEngine.name;
engineSelect.dispatch('change', { target: engineSelect });
assert.strictEqual(reverseBtn.classList.contains('hidden'), false, 'Reverse button must reappear when switching back to a reversible engine');
console.log('✓ Reverse thrust button conditionally shows only for ships with reverse capability');

// 6. Forward & reverse thrust touch buttons drive player ship acceleration
playerShip.sprite.rotation = 0; // facing North (-Y)
playerShip.data.vx = 0;
playerShip.data.vy = 0;
let bubbled = true;
thrustBtn.dispatch('pointerdown', {
  pointerId: 1,
  stopPropagation: () => { bubbled = false; },
  preventDefault: () => {},
});
assert.strictEqual(bubbled, false, 'Thrust button pointerdown must stop propagation so space click-targeting is not triggered');
assert.strictEqual(exp.isThrusting(), true, 'Thrust button pointerdown must engage forward thrust');
assert.strictEqual(thrustBtn.classList.contains('active'), true);

tickerFn({ deltaTime: 1 });
assert(playerShip.data.vy < 0, `Forward thrust while facing North must produce negative vy (got ${playerShip.data.vy})`);

thrustBtn.dispatch('pointerup', { pointerId: 1 });
assert.strictEqual(exp.isThrusting(), false, 'Thrust button pointerup must disengage forward thrust');
assert.strictEqual(thrustBtn.classList.contains('active'), false);

// Reverse thrust button drives backward acceleration (+Y while facing North)
playerShip.data.vx = 0;
playerShip.data.vy = 0;
reverseBtn.dispatch('pointerdown', { pointerId: 2, stopPropagation: () => {}, preventDefault: () => {} });
assert.strictEqual(exp.isReversing(), true);
tickerFn({ deltaTime: 1 });
assert(playerShip.data.vy > 0, `Reverse thrust while facing North must produce positive vy (got ${playerShip.data.vy})`);
reverseBtn.dispatch('pointerup', { pointerId: 2 });
assert.strictEqual(exp.isReversing(), false);
console.log('✓ Forward and reverse touch thrust buttons verified');

// 7. Experimental joystick movement: turn first, fire engines once aligned
// Joystick center is (856 + 60, 456 + 60) = (916, 516); maxRadius = (120 - 52)/2 = 34
playerShip.sprite.rotation = 0; // North
playerShip.data.vx = 0;
playerShip.data.vy = 0;

// Drag East (+X = +90 deg) without holding manual thrust button
joystickBase.dispatch('pointerdown', {
  pointerId: 20,
  clientX: 916 + 34, // directly East
  clientY: 516,
  stopPropagation: () => {},
  preventDefault: () => {},
});
assert.strictEqual(global.window.touchControlState.joystickActive, true);
assert(Math.abs(global.window.touchControlState.joystickAngle - Math.PI / 2) < 1e-6, 'Dragging East must target +PI/2 heading');
assert(joystickKnob.classList.contains('active'), 'Joystick knob must show active state while dragging');
assert(joystickKnob.style.transform.includes('34.0px'), `Joystick knob must move to clamped drag offset (got ${joystickKnob.style.transform})`);

// Step 5 frames while turning: ship turns clockwise toward East, engines must NOT fire yet while unaligned
for (let i = 0; i < 5; i++) tickerFn({ deltaTime: 1 });
assert(playerShip.sprite.rotation > 0 && playerShip.sprite.rotation < Math.PI / 2, `Ship must turn clockwise toward East (rot=${playerShip.sprite.rotation})`);
assert.strictEqual(playerShip.data.turnDirection, 'right', 'Ship turnDirection must reflect clockwise turn');
assert.strictEqual(global.window.touchControlState.joystickMode, 'forward_turn', 'Joystick must be in forward_turn mode while turning');
assert.strictEqual(playerShip.data.vx, 0, 'Forward engines must NOT fire before ship is aligned with joystick direction');
assert.strictEqual(playerShip.data.vy, 0, 'Forward engines must NOT fire before ship is aligned with joystick direction');

// Step enough frames to align with East (+PI/2) -> engines must automatically fire East!
for (let i = 0; i < 45; i++) tickerFn({ deltaTime: 1 });
assert(Math.abs(playerShip.sprite.rotation - Math.PI / 2) < 1e-6, `Ship must settle exactly on East heading (rot=${playerShip.sprite.rotation})`);
assert.strictEqual(playerShip.data.turnDirection, null, 'turnDirection must clear once aligned');
assert.strictEqual(global.window.touchControlState.joystickMode, 'forward_thrust', 'Joystick must enter forward_thrust once aligned');
assert(playerShip.data.vx > 0 && Math.abs(playerShip.data.vy) < 1e-4, `Once aligned East, forward engines must accelerate East (vx=${playerShip.data.vx}, vy=${playerShip.data.vy})`);
assert.strictEqual(playerShip.data.engineLitSprite.visible, true, 'Forward engine flame must be visible once aligned');

// Drag beyond outer radius to West (-X) -> knob clamps to -34px
joystickBase.dispatch('pointermove', {
  pointerId: 20,
  clientX: 916 - 200,
  clientY: 516,
  preventDefault: () => {},
});
assert(joystickKnob.style.transform.includes('-34.0px'), `Joystick knob must clamp to -maxRadius (got ${joystickKnob.style.transform})`);
joystickBase.dispatch('pointerup', { pointerId: 20 });
assert.strictEqual(global.window.touchControlState.joystickActive, false);
assert.strictEqual(global.window.touchControlState.joystickMode, 'idle');
assert.strictEqual(joystickKnob.style.transform, 'translate(-50%, -50%)', 'Releasing joystick must recenter knob');
console.log('✓ Joystick turns ship toward input direction and fires forward engines once aligned');

// 8. Reverse cone (within 30 deg of directly backward) with reversible thrusters
{
  const deg = (d) => (d * Math.PI) / 180;
  // Ship facing North (0), drag to 160 deg (20 deg off directly backward 180 deg)
  playerShip.sprite.rotation = 0;
  playerShip.data.vx = 0;
  playerShip.data.vy = 0;
  const inputAngle = deg(160);
  joystickBase.dispatch('pointerdown', {
    pointerId: 25,
    clientX: 916 + Math.sin(inputAngle) * 34,
    clientY: 516 - Math.cos(inputAngle) * 34,
    stopPropagation: () => {},
    preventDefault: () => {},
  });

  // First 3 frames: should turn CCW toward -20 deg (directly away from 160 deg) without firing reverse yet
  for (let i = 0; i < 3; i++) tickerFn({ deltaTime: 1 });
  assert.strictEqual(global.window.touchControlState.joystickMode, 'reverse_turn', 'Within 30 deg of backward must enter reverse_turn');
  assert(playerShip.sprite.rotation < 0, `Ship must turn CCW toward -20 deg (got ${playerShip.sprite.rotation})`);
  assert.strictEqual(playerShip.data.vx, 0, 'Reverse thrusters must wait until aligned away from input');
  assert.strictEqual(playerShip.data.vy, 0, 'Reverse thrusters must wait until aligned away from input');

  // Step to finish aligning to -20 deg -> should fire reverse thrusters accelerating toward +160 deg!
  for (let i = 0; i < 20; i++) tickerFn({ deltaTime: 1 });
  assert(Math.abs(playerShip.sprite.rotation - deg(-20)) < 1e-6, `Ship must face directly away (-20 deg) from 160 deg input (got ${(playerShip.sprite.rotation * 180 / Math.PI).toFixed(2)} deg)`);
  assert.strictEqual(global.window.touchControlState.joystickMode, 'reverse_thrust', 'Once aligned away from backward input, must enter reverse_thrust');
  assert.strictEqual(playerShip.data.engineReverseSprite.visible, true, 'Reverse thruster flame must be lit');
  assert.strictEqual(playerShip.data.engineLitSprite.visible, false, 'Forward thruster flame must stay off in reverse mode');
  const velAngle = Math.atan2(playerShip.data.vx, -playerShip.data.vy);
  assert(Math.abs(velAngle - inputAngle) < 1e-4, `Reverse thrust velocity must point in input direction 160 deg (got ${(velAngle * 180 / Math.PI).toFixed(2)} deg)`);

  joystickBase.dispatch('pointerup', { pointerId: 25 });

  // Outside 30 deg cone (140 deg = 40 deg from backward) -> must use forward turn, NOT reverse
  playerShip.sprite.rotation = 0;
  playerShip.data.vx = 0;
  playerShip.data.vy = 0;
  const outsideConeAngle = deg(140);
  joystickBase.dispatch('pointerdown', {
    pointerId: 26,
    clientX: 916 + Math.sin(outsideConeAngle) * 34,
    clientY: 516 - Math.cos(outsideConeAngle) * 34,
    stopPropagation: () => {},
    preventDefault: () => {},
  });
  tickerFn({ deltaTime: 1 });
  assert.strictEqual(global.window.touchControlState.joystickMode, 'forward_turn', '40 deg from backward (outside 30 deg cone) must use forward_turn');
  assert(playerShip.sprite.rotation > 0, 'Outside 30 deg cone must turn clockwise toward 140 deg');
  joystickBase.dispatch('pointerup', { pointerId: 26 });

  // Inside 30 deg cone WITHOUT reversible engine (Turbo Thruster) -> must turn forward instead of reversing
  engineSelect.value = turboEngine.name;
  engineSelect.dispatch('change', { target: engineSelect });
  playerShip.sprite.rotation = 0;
  playerShip.data.vx = 0;
  playerShip.data.vy = 0;
  joystickBase.dispatch('pointerdown', {
    pointerId: 27,
    clientX: 916 + Math.sin(inputAngle) * 34,
    clientY: 516 - Math.cos(inputAngle) * 34,
    stopPropagation: () => {},
    preventDefault: () => {},
  });
  tickerFn({ deltaTime: 1 });
  assert.strictEqual(global.window.touchControlState.joystickMode, 'forward_turn', 'Non-reversible ship must NOT reverse inside 30 deg backward cone');
  assert(playerShip.sprite.rotation > 0, 'Non-reversible ship must turn forward toward 160 deg');
  joystickBase.dispatch('pointerup', { pointerId: 27 });

  // Restore reversible engine
  engineSelect.value = stdEngine.name;
  engineSelect.dispatch('change', { target: engineSelect });
  console.log('✓ 30-degree backward reverse cone (with & without reverse thrusters) verified');
}

// 9. Pressing joystick in center (without a direction) fires forward engines in current facing
{
  const initialRot = Math.PI / 4; // Northeast (45 deg)
  playerShip.sprite.rotation = initialRot;
  playerShip.data.vx = 0;
  playerShip.data.vy = 0;

  joystickBase.dispatch('pointerdown', {
    pointerId: 30,
    clientX: 916 + 2,
    clientY: 516 + 1,
    stopPropagation: () => {},
    preventDefault: () => {},
  });
  assert.strictEqual(global.window.touchControlState.joystickActive, true);
  assert.strictEqual(global.window.touchControlState.joystickAngle, null, 'Center press inside deadzone must have null direction angle');

  for (let i = 0; i < 3; i++) tickerFn({ deltaTime: 1 });
  assert.strictEqual(global.window.touchControlState.joystickMode, 'center_thrust', 'Center press must activate center_thrust mode');
  assert.strictEqual(playerShip.sprite.rotation, initialRot, 'Center press must NOT rotate the ship');
  assert.strictEqual(playerShip.data.turnDirection, null);
  assert.strictEqual(playerShip.data.engineLitSprite.visible, true, 'Center press must fire forward engines');
  assert(playerShip.data.vx > 0 && playerShip.data.vy < 0, `Center press while facing NE must accelerate NE (vx=${playerShip.data.vx}, vy=${playerShip.data.vy})`);

  joystickBase.dispatch('pointerup', { pointerId: 30 });
  tickerFn({ deltaTime: 1 });
  assert.strictEqual(playerShip.data.engineLitSprite.visible, false, 'Releasing center press must cut forward engines');
  console.log('✓ Center joystick press fires forward engines along current facing without turning');
}

// 10. Multi-touch independence: manual thrust button + joystick simultaneously
{
  playerShip.sprite.rotation = 0;
  playerShip.data.vx = 0;
  playerShip.data.vy = 0;
  thrustBtn.dispatch('pointerdown', { pointerId: 10, stopPropagation: () => {}, preventDefault: () => {} });
  joystickBase.dispatch('pointerdown', {
    pointerId: 40,
    clientX: 916 + 34,
    clientY: 516,
    stopPropagation: () => {},
    preventDefault: () => {},
  });
  tickerFn({ deltaTime: 1 });
  assert(Math.hypot(playerShip.data.vx, playerShip.data.vy) > 0, 'Manual thrust button must still fire engines immediately during multi-touch joystick turn');

  // Releasing joystick finger #40 must NOT release thrust finger #10
  joystickBase.dispatch('pointerup', { pointerId: 40 });
  assert.strictEqual(global.window.touchControlState.joystickActive, false);
  assert.strictEqual(exp.isThrusting(), true, 'Releasing joystick must not cancel simultaneous thrust touch');
  thrustBtn.dispatch('pointerup', { pointerId: 10 });
  assert.strictEqual(exp.isThrusting(), false);
  console.log('✓ Multi-touch independence between manual thrust button and joystick verified');
}

console.log('\nALL MOBILE TOUCHSCREEN CONTROL TESTS PASSED!');
