'use strict';

const path = require('path');
const fs = require('fs');
const assert = require('assert');

console.log('--- Testing Mobile Touchscreen Joystick Controls (90° Rear Reverse Cone, No Thrust Buttons / Tap-to-Thrust) ---');

// 1. Verify HTML & CSS markup: joystick present, forward/reverse touch buttons removed
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
const styleBlock = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));

assert(html.includes('id="touch-controls-layer" class="hidden"'), '#touch-controls-layer must start hidden by default');
assert(html.includes('id="touch-joystick-base"'), 'Draggable joystick base must exist');
assert(html.includes('id="touch-joystick-knob"'), 'Draggable joystick knob must exist');
assert(!html.includes('id="touch-thrust-cluster"'), 'Removed #touch-thrust-cluster must not exist');
assert(!html.includes('id="touch-thrust-btn"'), 'Removed forward touch thrust button must not exist');
assert(!html.includes('id="touch-reverse-btn"'), 'Removed reverse touch thrust button must not exist');

// Verify elements live inside #game-container
const posGame = html.indexOf('id="game-container"');
const posTouchLayer = html.indexOf('id="touch-controls-layer"');
const posControls = html.indexOf('id="controls-panel"');
assert(posTouchLayer > posGame && posTouchLayer < posControls, '#touch-controls-layer must live inside #game-container');

// Verify translucent circular styling & bottom-right positioning + fullscreen button + 100dvh mobile height
const joystickBaseCss = styleBlock.match(/#touch-joystick-base\s*\{[^}]*\}/);
assert(
  joystickBaseCss &&
  joystickBaseCss[0].includes('bottom:') &&
  joystickBaseCss[0].includes('right:') &&
  joystickBaseCss[0].includes('border-radius: 50%') &&
  joystickBaseCss[0].includes('rgba('),
  'Joystick must be a translucent circle at bottom-right'
);
assert(html.includes('id="fullscreen-btn"'), 'Fullscreen toggle button must exist in index.html');
const fsBtnCss = styleBlock.match(/#fullscreen-btn\s*\{[^}]*\}/);
assert(fsBtnCss && fsBtnCss[0].includes('top:') && fsBtnCss[0].includes('right:'), 'Fullscreen button must sit in the upper-right corner');
const gameContainerCss = styleBlock.match(/#game-container\s*\{[^}]*\}/);
assert(gameContainerCss && gameContainerCss[0].includes('100dvh'), '#game-container must use 100dvh so mobile browser toolbars do not clip the bottom joystick');
console.log('✓ HTML/CSS verified: translucent bottom-right joystick, upper-right fullscreen button, and 100dvh mobile viewport');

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
  return { setup, ENGINES_DATA };
`);
const exp = runCode();
exp.setup();

const layer = domMap.get('touch-controls-layer');
const container = domMap.get('game-container');
const joystickBase = domMap.get('touch-joystick-base');
const joystickKnob = domMap.get('touch-joystick-knob');
const engineSelect = domMap.get('engine-select');
const playerShip = global.window.playerShip;
const stdEngine = exp.ENGINES_DATA.find((e) => e.reversible === true);
const turboEngine = exp.ENGINES_DATA.find((e) => e.reversible === false);

// 3. Non-touch desktop hides touch controls by default; cross-browser & large-screen touchscreen detection enables them
assert.strictEqual(global.window.detectTouchscreenDevice(), false, 'Desktop without touch signals must return false');
assert.strictEqual(global.window.touchControlState.enabled, false, 'Touch controls must be disabled on non-touch desktop');
assert.strictEqual(layer.classList.contains('hidden'), true, '#touch-controls-layer must remain hidden on non-touch desktop');

// Test Android UA detection (e.g., large Android phone or tablet where maxTouchPoints may be masked)
global.navigator.userAgent = 'Mozilla/5.0 (Linux; Android 14; Pixel 8 Pro) AppleWebKit/537.36 Chrome/125.0.0.0 Mobile Safari/537.36';
assert.strictEqual(global.window.detectTouchscreenDevice(), true, 'Large Android phone UA must be detected as touchscreen');
global.navigator.userAgent = '';

// Test tablet / iPad / coarse-hover media query detection regardless of screen width
global.window.matchMedia = (q) => ({ matches: q === '(any-hover: none)' });
assert.strictEqual(global.window.detectTouchscreenDevice(), true, '(any-hover: none) must detect touch devices across browsers');
global.window.matchMedia = () => ({ matches: false });

// Test capture-phase runtime pointerdown(pointerType='touch') enables controls even on wide screens (>= 800px)
global.window.resizeGameViewport(1024, 768); // Tablet-sized screen
for (const fn of (windowListeners.pointerdown || [])) {
  fn({ pointerType: 'touch' });
}
assert.strictEqual(global.window.touchControlState.enabled, true, 'Touch pointerdown must auto-enable touch controls even on wide tablet/phone screens');
assert.strictEqual(layer.classList.contains('hidden'), false, '#touch-controls-layer must be visible once enabled on wide touchscreen');
assert.strictEqual(container.classList.contains('touch-controls-active'), true);

// Also verify maxTouchPoints detection
global.navigator.maxTouchPoints = 5;
assert.strictEqual(global.window.detectTouchscreenDevice(), true, 'Device with maxTouchPoints > 0 must be detected as touchscreen');
console.log('✓ Cross-browser & all-screen-size touchscreen detection (Android UA, hover:none, touch pointerdown, tablets) verified');

// 3b. Fullscreen toggle button (native Fullscreen API + pseudo-fullscreen fallback)
{
  const fsBtn = domMap.get('fullscreen-btn');
  const enterIcon = domMap.get('fullscreen-icon-enter');
  const exitIcon = domMap.get('fullscreen-icon-exit');
  let fsBubble = true;

  // Without native requestFullscreen -> falls back cleanly to CSS pseudo-fullscreen (e.g. iOS Safari)
  assert.strictEqual(global.window.isGameFullscreen(), false);
  fsBtn.dispatch('click', { stopPropagation: () => { fsBubble = false; } });
  assert.strictEqual(fsBubble, false, 'Fullscreen button click must stop propagation');
  assert.strictEqual(global.window.isGameFullscreen(), true, 'Clicking fullscreen button must enter fullscreen');
  assert.strictEqual(container.classList.contains('pseudo-fullscreen'), true, 'Fallback mode must apply .pseudo-fullscreen');
  assert.strictEqual(fsBtn.classList.contains('active'), true);
  assert.strictEqual(enterIcon.classList.contains('hidden'), true);
  assert.strictEqual(exitIcon.classList.contains('hidden'), false);

  // Clicking again exits pseudo-fullscreen cleanly
  fsBtn.dispatch('click', { stopPropagation: () => {} });
  assert.strictEqual(global.window.isGameFullscreen(), false, 'Second click must exit fullscreen');
  assert.strictEqual(container.classList.contains('pseudo-fullscreen'), false);
  assert.strictEqual(enterIcon.classList.contains('hidden'), false);
  assert.strictEqual(exitIcon.classList.contains('hidden'), true);

  // With native requestFullscreen / exitFullscreen -> invokes native API
  let nativeRequested = false;
  let nativeExited = false;
  container.requestFullscreen = () => {
    nativeRequested = true;
    global.document.fullscreenElement = container;
  };
  global.document.exitFullscreen = () => {
    nativeExited = true;
    global.document.fullscreenElement = null;
  };
  fsBtn.dispatch('click', { stopPropagation: () => {} });
  assert.strictEqual(nativeRequested, true, 'Must call native requestFullscreen when supported');
  assert.strictEqual(global.window.isGameFullscreen(), true);
  fsBtn.dispatch('click', { stopPropagation: () => {} });
  assert.strictEqual(nativeExited, true, 'Must call native exitFullscreen when active');
  assert.strictEqual(global.window.isGameFullscreen(), false);
  delete container.requestFullscreen;
  delete global.document.exitFullscreen;
  console.log('✓ Fullscreen toggle button (native API + pseudo-fullscreen fallback) verified');
}

// 4. Directional drag: turn first, fire forward engines once aligned
// Joystick center is (856 + 60, 456 + 60) = (916, 516); maxRadius = (120 - 52)/2 = 34
playerShip.sprite.rotation = 0; // North
playerShip.data.vx = 0;
playerShip.data.vy = 0;

let bubbled = true;
joystickBase.dispatch('pointerdown', {
  pointerId: 20,
  clientX: 916 + 34, // directly East (+90 deg)
  clientY: 516,
  stopPropagation: () => { bubbled = false; },
  preventDefault: () => {},
});
assert.strictEqual(bubbled, false, 'Joystick pointerdown must stop propagation');
assert.strictEqual(global.window.touchControlState.joystickActive, true);
assert(Math.abs(global.window.touchControlState.joystickAngle - Math.PI / 2) < 1e-6);
assert(joystickKnob.style.transform.includes('34.0px'));

// Step 5 frames while turning: must NOT fire engines yet while unaligned
for (let i = 0; i < 5; i++) tickerFn({ deltaTime: 1 });
assert(playerShip.sprite.rotation > 0 && playerShip.sprite.rotation < Math.PI / 2);
assert.strictEqual(playerShip.data.turnDirection, 'right');
assert.strictEqual(global.window.touchControlState.joystickMode, 'forward_turn');
assert.strictEqual(playerShip.data.vx, 0, 'Forward engines must NOT fire before alignment');
assert.strictEqual(playerShip.data.vy, 0, 'Forward engines must NOT fire before alignment');

// Step until aligned -> forward engines fire East
for (let i = 0; i < 45; i++) tickerFn({ deltaTime: 1 });
assert(Math.abs(playerShip.sprite.rotation - Math.PI / 2) < 1e-6);
assert.strictEqual(playerShip.data.turnDirection, null);
assert.strictEqual(global.window.touchControlState.joystickMode, 'forward_thrust');
assert(playerShip.data.vx > 0 && Math.abs(playerShip.data.vy) < 1e-4);
assert.strictEqual(playerShip.data.engineLitSprite.visible, true);

// Drag beyond outer radius to West (-X) -> knob clamps to -34px
joystickBase.dispatch('pointermove', {
  pointerId: 20,
  clientX: 916 - 200,
  clientY: 516,
  preventDefault: () => {},
});
assert(joystickKnob.style.transform.includes('-34.0px'));
joystickBase.dispatch('pointerup', { pointerId: 20 });
assert.strictEqual(global.window.touchControlState.joystickActive, false);
assert.strictEqual(global.window.touchControlState.joystickMode, 'idle');
assert.strictEqual(joystickKnob.style.transform, 'translate(-50%, -50%)');
console.log('✓ Joystick turns toward input direction and fires forward engines once aligned');

// 5. 90-degree rear reverse cone (±45° from directly backward)
{
  const deg = (d) => (d * Math.PI) / 180;
  engineSelect.value = stdEngine.name;
  engineSelect.dispatch('change', { target: engineSelect });

  // 140 deg is 40 deg off directly backward (180 deg) -> INSIDE ±45 deg (90 deg total rear cone)!
  playerShip.sprite.rotation = 0;
  playerShip.data.vx = 0;
  playerShip.data.vy = 0;
  const insideAngle = deg(140);
  joystickBase.dispatch('pointerdown', {
    pointerId: 25,
    clientX: 916 + Math.sin(insideAngle) * 34,
    clientY: 516 - Math.cos(insideAngle) * 34,
    stopPropagation: () => {},
    preventDefault: () => {},
  });

  // First 3 frames: turns CCW toward -40 deg without firing reverse yet
  for (let i = 0; i < 3; i++) tickerFn({ deltaTime: 1 });
  assert.strictEqual(global.window.touchControlState.joystickMode, 'reverse_turn', '140 deg (40 deg from backward) must enter reverse_turn inside ±45° cone');
  assert(playerShip.sprite.rotation < 0, `Ship must turn CCW toward -40 deg (got ${playerShip.sprite.rotation})`);
  assert.strictEqual(playerShip.data.vx, 0);
  assert.strictEqual(playerShip.data.vy, 0);

  // Align to -40 deg -> fires reverse thrusters accelerating toward +140 deg
  for (let i = 0; i < 30; i++) tickerFn({ deltaTime: 1 });
  assert(Math.abs(playerShip.sprite.rotation - deg(-40)) < 1e-6, `Ship must face directly away (-40 deg) from 140 deg input (got ${(playerShip.sprite.rotation * 180 / Math.PI).toFixed(2)} deg)`);
  assert.strictEqual(global.window.touchControlState.joystickMode, 'reverse_thrust');
  assert.strictEqual(playerShip.data.engineReverseSprite.visible, true);
  assert.strictEqual(playerShip.data.engineLitSprite.visible, false);
  const velAngle = Math.atan2(playerShip.data.vx, -playerShip.data.vy);
  assert(Math.abs(velAngle - insideAngle) < 1e-4, `Reverse thrust velocity must point toward 140 deg (got ${(velAngle * 180 / Math.PI).toFixed(2)} deg)`);
  joystickBase.dispatch('pointerup', { pointerId: 25 });

  // 130 deg is 50 deg off directly backward -> OUTSIDE ±45 deg cone -> must use forward_turn!
  playerShip.sprite.rotation = 0;
  playerShip.data.vx = 0;
  playerShip.data.vy = 0;
  const outsideAngle = deg(130);
  joystickBase.dispatch('pointerdown', {
    pointerId: 26,
    clientX: 916 + Math.sin(outsideAngle) * 34,
    clientY: 516 - Math.cos(outsideAngle) * 34,
    stopPropagation: () => {},
    preventDefault: () => {},
  });
  tickerFn({ deltaTime: 1 });
  assert.strictEqual(global.window.touchControlState.joystickMode, 'forward_turn', '130 deg (50 deg from backward) must be outside ±45° cone and use forward_turn');
  assert(playerShip.sprite.rotation > 0, 'Outside ±45° cone must turn clockwise toward 130 deg');
  joystickBase.dispatch('pointerup', { pointerId: 26 });

  // Inside ±45 deg cone WITHOUT reversible engine (Turbo Thruster) -> must turn forward instead
  engineSelect.value = turboEngine.name;
  engineSelect.dispatch('change', { target: engineSelect });
  playerShip.sprite.rotation = 0;
  playerShip.data.vx = 0;
  playerShip.data.vy = 0;
  joystickBase.dispatch('pointerdown', {
    pointerId: 27,
    clientX: 916 + Math.sin(insideAngle) * 34,
    clientY: 516 - Math.cos(insideAngle) * 34,
    stopPropagation: () => {},
    preventDefault: () => {},
  });
  tickerFn({ deltaTime: 1 });
  assert.strictEqual(global.window.touchControlState.joystickMode, 'forward_turn', 'Non-reversible ship must NOT reverse inside 90° rear cone');
  assert(playerShip.sprite.rotation > 0);
  joystickBase.dispatch('pointerup', { pointerId: 27 });

  engineSelect.value = stdEngine.name;
  engineSelect.dispatch('change', { target: engineSelect });
  console.log('✓ 90-degree total rear reverse cone (±45° from backward, with & without reverse thrusters) verified');
}

// 6. Tap / center press in deadzone must NOT thrust or turn (tap-to-thrust removed)
{
  const initialRot = Math.PI / 4;
  playerShip.sprite.rotation = initialRot;
  playerShip.data.vx = 0;
  playerShip.data.vy = 0;

  joystickBase.dispatch('pointerdown', {
    pointerId: 30,
    clientX: 916 + 1,
    clientY: 516 + 1,
    stopPropagation: () => {},
    preventDefault: () => {},
  });
  assert.strictEqual(global.window.touchControlState.joystickActive, true);
  assert.strictEqual(global.window.touchControlState.joystickAngle, null);

  for (let i = 0; i < 5; i++) tickerFn({ deltaTime: 1 });
  assert.strictEqual(global.window.touchControlState.joystickMode, 'idle', 'Center tap inside deadzone must stay idle');
  assert.strictEqual(playerShip.sprite.rotation, initialRot, 'Center tap must NOT rotate ship');
  assert.strictEqual(playerShip.data.vx, 0, 'Center tap must NOT fire forward engines');
  assert.strictEqual(playerShip.data.vy, 0, 'Center tap must NOT fire forward engines');
  assert.strictEqual(playerShip.data.engineLitSprite.visible, false, 'Forward thruster flame must stay off on center tap');

  joystickBase.dispatch('pointerup', { pointerId: 30 });
  console.log('✓ Tap-to-thrust removed: center press stays idle without firing engines');
}

console.log('\nALL MOBILE TOUCHSCREEN JOYSTICK TESTS PASSED!');
