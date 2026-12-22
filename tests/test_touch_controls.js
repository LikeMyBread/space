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
assert(html.includes('id="touch-left-controls"'), 'Left-side touch control stack must exist');
assert(html.includes('id="touch-fire-btn"'), 'Bottom-left fire touch button must exist');
assert(html.includes('id="touch-interact-btn"'), 'Context-sensitive interact touch button must exist');
assert(html.includes('id="touch-target-prev-btn"'), 'Previous target (<) touch button must exist');
assert(html.includes('id="touch-target-hostile-btn"'), 'Target nearest enemy touch button must exist');
assert(html.includes('id="touch-target-next-btn"'), 'Next target (>) touch button must exist');
assert(!html.includes('id="touch-thrust-cluster"'), 'Removed #touch-thrust-cluster must not exist');
assert(!html.includes('id="touch-thrust-btn"'), 'Removed forward touch thrust button must not exist');
assert(!html.includes('id="touch-reverse-btn"'), 'Removed reverse touch thrust button must not exist');

// Verify vertical stacking order on bottom-left: target row -> interact -> fire
const posTargetRow = html.indexOf('id="touch-target-row"');
const posInteractBtn = html.indexOf('id="touch-interact-btn"');
const posFireBtn = html.indexOf('id="touch-fire-btn"');
assert(posTargetRow > 0 && posTargetRow < posInteractBtn && posInteractBtn < posFireBtn, 'Left touch controls must stack top-to-bottom: targeting row -> context interact -> fire button');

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
assert(html.includes('id="mobile-pause-btn"'), 'Mobile pause button must exist in index.html');
const fsBtnCss = styleBlock.match(/#fullscreen-btn\s*\{[^}]*\}/);
assert(fsBtnCss && fsBtnCss[0].includes('top:') && fsBtnCss[0].includes('right:'), 'Fullscreen button must sit in the upper-right corner');
const mobilePauseCss = styleBlock.match(/#mobile-pause-btn\s*\{[^}]*\}/);
assert(
  mobilePauseCss &&
  mobilePauseCss[0].includes('display: flex') &&
  !mobilePauseCss[0].includes('display: none') &&
  mobilePauseCss[0].includes('top: 168px') &&
  mobilePauseCss[0].includes('right: 8px'),
  'Pause button must be visible on all layouts (including desktop) tucked into the lower-right gap near the radar'
);
const pauseBtnMarkup = html.match(/<button id="mobile-pause-btn"[\s\S]*?<\/button>/);
assert(
  pauseBtnMarkup &&
  pauseBtnMarkup[0].includes('<path') &&
  pauseBtnMarkup[0].includes('<circle') &&
  !pauseBtnMarkup[0].includes('<rect'),
  'Pause button must render a question mark icon rather than pause bars'
);
const compactBlock = styleBlock.slice(styleBlock.indexOf('@media (max-width: 799px)'));
const compactPauseCss = compactBlock.match(/#mobile-pause-btn\s*\{[^}]*\}/);
assert(
  compactPauseCss &&
  !compactPauseCss[0].includes('display: none') &&
  compactPauseCss[0].includes('top: 128px') &&
  compactPauseCss[0].includes('right: 6px'),
  'Pause button must stay visible and tucked into the lower-right gap near the 75% radar on <800px viewports'
);
const gameContainerCss = styleBlock.match(/#game-container\s*\{[^}]*\}/);
assert(gameContainerCss && gameContainerCss[0].includes('100dvh'), '#game-container must use 100dvh so mobile browser toolbars do not clip the bottom joystick');
const touchNotifCss = styleBlock.match(/#game-container\.touch-controls-active\s+#game-notification\s*\{[^}]*\}/);
const touchNotifBottom = Number((touchNotifCss && touchNotifCss[0].match(/bottom:\s*(\d+)px/) || [])[1]);
assert(touchNotifBottom >= 240, `Touch notification must appear above the left control buttons (got bottom=${touchNotifBottom}px)`);
console.log('✓ HTML/CSS verified: translucent bottom-right joystick, enlarged left controls with wider margins, notifications above buttons, upper-right fullscreen button, and 100dvh mobile viewport');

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
  return { setup, ENGINES_DATA, FACTION_PAINTS, buildShip, isFiring };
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

// 4. Directional drag: turn first, fire forward engines once aligned, knob travels to outer perimeter (60px)
// Joystick center is (856 + 60, 456 + 60) = (916, 516); outer perimeter maxRadius = 120 / 2 = 60
// Deadzone is 25% of 60px = 15px
playerShip.sprite.rotation = 0; // North
playerShip.data.vx = 0;
playerShip.data.vy = 0;

let bubbled = true;
joystickBase.dispatch('pointerdown', {
  pointerId: 20,
  clientX: 916 + 60, // directly East at outer perimeter (full thrust)
  clientY: 516,
  stopPropagation: () => { bubbled = false; },
  preventDefault: () => {},
});
assert.strictEqual(bubbled, false, 'Joystick pointerdown must stop propagation');
assert.strictEqual(global.window.touchControlState.joystickActive, true);
assert(Math.abs(global.window.touchControlState.joystickAngle - Math.PI / 2) < 1e-6);
assert(Math.abs(global.window.touchControlState.joystickThrottle - 1) < 1e-6, 'Outer perimeter drag must yield full thrust (throttle=1)');
assert(joystickKnob.style.transform.includes('60.0px'), `Knob center must travel to outer perimeter 60.0px (got ${joystickKnob.style.transform})`);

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

// Drag beyond outer perimeter to West (-X) -> knob center clamps to -60.0px
joystickBase.dispatch('pointermove', {
  pointerId: 20,
  clientX: 916 - 200,
  clientY: 516,
  preventDefault: () => {},
});
assert(joystickKnob.style.transform.includes('-60.0px'), `Knob center must clamp at outer perimeter -60.0px (got ${joystickKnob.style.transform})`);
joystickBase.dispatch('pointerup', { pointerId: 20 });
assert.strictEqual(global.window.touchControlState.joystickActive, false);
assert.strictEqual(global.window.touchControlState.joystickThrottle, 0);
assert.strictEqual(global.window.touchControlState.joystickMode, 'idle');
assert.strictEqual(joystickKnob.style.transform, 'translate(-50%, -50%)');
console.log('✓ Joystick turns toward input direction, reaches outer perimeter (60px), and fires forward engines once aligned');

// 4b. Proportional analog thrust scaling from deadzone edge (0 thrust) to perimeter (full thrust)
{
  // Ensure deterministic reversible Standard Thruster before measuring forward & reverse acceleration
  engineSelect.value = stdEngine.name;
  engineSelect.dispatch('change', { target: engineSelect });

  // Aligned North (0), measure 1-frame acceleration at full perimeter (dist=60 -> throttle=1.0)
  playerShip.sprite.rotation = 0;
  playerShip.data.vx = 0;
  playerShip.data.vy = 0;
  joystickBase.dispatch('pointerdown', {
    pointerId: 22,
    clientX: 916,
    clientY: 516 - 60, // North at perimeter
    stopPropagation: () => {},
    preventDefault: () => {},
  });
  assert(Math.abs(global.window.touchControlState.joystickThrottle - 1.0) < 1e-6);
  tickerFn({ deltaTime: 1 });
  const fullDv = Math.abs(playerShip.data.vy);
  assert(fullDv > 0, 'Full perimeter thrust must accelerate ship');
  joystickBase.dispatch('pointerup', { pointerId: 22 });

  // Measure 1-frame acceleration halfway between deadzone edge (15px) and perimeter (60px) -> dist = 37.5px -> throttle = 0.5
  playerShip.sprite.rotation = 0;
  playerShip.data.vx = 0;
  playerShip.data.vy = 0;
  joystickBase.dispatch('pointerdown', {
    pointerId: 23,
    clientX: 916,
    clientY: 516 - 37.5, // halfway between deadzone (15px) and perimeter (60px)
    stopPropagation: () => {},
    preventDefault: () => {},
  });
  assert(Math.abs(global.window.touchControlState.joystickThrottle - 0.5) < 1e-6, `Midpoint drag must give 0.5 throttle (got ${global.window.touchControlState.joystickThrottle})`);
  tickerFn({ deltaTime: 1 });
  const halfDv = Math.abs(playerShip.data.vy);
  assert(Math.abs(halfDv - fullDv * 0.5) < 1e-6, `Midpoint thrust must apply 50% acceleration (halfDv=${halfDv}, fullDv=${fullDv})`);
  joystickBase.dispatch('pointerup', { pointerId: 23 });

  // Measure proportional reverse thrust at 50% throttle (South at 37.5px while facing North)
  playerShip.sprite.rotation = 0;
  playerShip.data.vx = 0;
  playerShip.data.vy = 0;
  joystickBase.dispatch('pointerdown', {
    pointerId: 24,
    clientX: 916,
    clientY: 516 + 37.5, // South at 50% throttle
    stopPropagation: () => {},
    preventDefault: () => {},
  });
  tickerFn({ deltaTime: 1 });
  assert.strictEqual(global.window.touchControlState.joystickMode, 'reverse_thrust');
  assert(Math.abs(playerShip.data.vy - fullDv * 0.5) < 1e-6, `50% reverse thrust must apply 50% backward acceleration (vy=${playerShip.data.vy}, expected=${fullDv * 0.5})`);
  joystickBase.dispatch('pointerup', { pointerId: 24 });
  console.log('✓ Proportional joystick thrust ratio (0 at deadzone edge -> 50% midpoint -> 100% perimeter) verified for forward & reverse');
}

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

// 6. Expanded deadzone (25% of 60px = 15px): press inside deadzone (e.g. 14px) must NOT thrust or turn
{
  const initialRot = Math.PI / 4;
  playerShip.sprite.rotation = initialRot;
  playerShip.data.vx = 0;
  playerShip.data.vy = 0;

  joystickBase.dispatch('pointerdown', {
    pointerId: 30,
    clientX: 916 + 14,
    clientY: 516,
    stopPropagation: () => {},
    preventDefault: () => {},
  });
  assert.strictEqual(global.window.touchControlState.joystickActive, true);
  assert.strictEqual(global.window.touchControlState.joystickAngle, null, '14px drag inside 15px expanded deadzone must have null angle');
  assert.strictEqual(global.window.touchControlState.joystickThrottle, 0, 'Drag inside deadzone must have 0 throttle');

  for (let i = 0; i < 5; i++) tickerFn({ deltaTime: 1 });
  assert.strictEqual(global.window.touchControlState.joystickMode, 'idle', 'Press inside deadzone must stay idle');
  assert.strictEqual(playerShip.sprite.rotation, initialRot, 'Press inside deadzone must NOT rotate ship');
  assert.strictEqual(playerShip.data.vx, 0, 'Press inside deadzone must NOT fire forward engines');
  assert.strictEqual(playerShip.data.vy, 0, 'Press inside deadzone must NOT fire forward engines');
  assert.strictEqual(playerShip.data.engineLitSprite.visible, false, 'Forward thruster flame must stay off inside deadzone');

  joystickBase.dispatch('pointerup', { pointerId: 30 });
  console.log('✓ Expanded deadzone (25% = 15px) stays idle without firing engines');
}

// 7. Bottom-left Fire button fires primary weapons & works simultaneously with joystick (multi-touch)
{
  const fireBtn = domMap.get('touch-fire-btn');
  let fireBubbled = true;
  playerShip.data.energy = playerShip.data.maxEnergy || 10000;
  const projCountBefore = global.window.projectiles ? global.window.projectiles.length : 0;

  fireBtn.dispatch('pointerdown', {
    pointerId: 50,
    stopPropagation: () => { fireBubbled = false; },
    preventDefault: () => {},
  });
  assert.strictEqual(fireBubbled, false, 'Fire button pointerdown must stop propagation');
  assert.strictEqual(exp.isFiring(), true, 'Holding fire touch button must engage isFiring()');
  assert.strictEqual(fireBtn.classList.contains('active'), true);

  // Also drag joystick with a second finger (#51) at the same time
  joystickBase.dispatch('pointerdown', {
    pointerId: 51,
    clientX: 916 + 34,
    clientY: 516,
    stopPropagation: () => {},
    preventDefault: () => {},
  });
  tickerFn({ deltaTime: 1 });
  const projCountAfter = global.window.projectiles ? global.window.projectiles.length : 0;
  assert(projCountAfter > projCountBefore, `Holding fire touch button must spawn primary weapon projectile (before=${projCountBefore}, after=${projCountAfter})`);

  // Releasing joystick finger #51 must NOT cancel fire finger #50
  joystickBase.dispatch('pointerup', { pointerId: 51 });
  assert.strictEqual(exp.isFiring(), true, 'Releasing joystick must not interrupt simultaneous fire button hold');

  fireBtn.dispatch('pointerup', { pointerId: 50 });
  assert.strictEqual(exp.isFiring(), false, 'Releasing fire touch button must stop firing');
  assert.strictEqual(fireBtn.classList.contains('active'), false);
  console.log('✓ Bottom-left Fire touch button & multi-touch independence with joystick verified');
}

// 8. Context-sensitive Interact button changes label/icon by target & triggers same E-key behavior
{
  const interactBtn = domMap.get('touch-interact-btn');
  const interactLabel = domMap.get('touch-interact-label');
  const iconPlanet = domMap.get('touch-interact-icon-planet');
  const iconWormhole = domMap.get('touch-interact-icon-wormhole');
  const iconBoard = domMap.get('touch-interact-icon-board');
  const iconHail = domMap.get('touch-interact-icon-hail');

  // Ensure we have a friendly ship, a disabled ship, a planet, and a wormhole
  const activeShip = exp.buildShip(null, null, exp.FACTION_PAINTS[0]);
  activeShip.data.shipName = 'CSV Envoy';
  activeShip.sprite.position.set(playerShip.sprite.x + 200, playerShip.sprite.y);
  const disabledShip = exp.buildShip(null, null, exp.FACTION_PAINTS[1]);
  disabledShip.data.shipName = 'CSV Hulk';
  disabledShip.data.isDisabled = true;
  disabledShip.sprite.position.set(playerShip.sprite.x + 250, playerShip.sprite.y);
  global.window.ships.push(activeShip, disabledShip);

  // Planet -> "Land"
  const planet = global.window.planets[0];
  assert(planet, 'Expected at least one planet in system');
  global.window.currentTargetId = planet.data.id;
  global.window.drawTargetView();
  assert.strictEqual(interactLabel.textContent, 'Land', 'Targeting a planet must label interact button "Land"');
  assert.strictEqual(interactBtn.classList.contains('context-planet'), true);
  assert.strictEqual(iconPlanet.classList.contains('hidden'), false);
  assert.strictEqual(iconHail.classList.contains('hidden'), true);

  // Wormhole -> "Jump"
  if (global.window.wormholes && global.window.wormholes.length > 0) {
    global.window.currentTargetId = global.window.wormholes[0].data.id;
    global.window.drawTargetView();
    assert.strictEqual(interactLabel.textContent, 'Jump', 'Targeting a wormhole must label interact button "Jump"');
    assert.strictEqual(interactBtn.classList.contains('context-wormhole'), true);
    assert.strictEqual(iconWormhole.classList.contains('hidden'), false);
  }

  // Disabled ship -> "Board"
  global.window.currentTargetId = disabledShip.data.id;
  global.window.drawTargetView();
  assert.strictEqual(interactLabel.textContent, 'Board', 'Targeting a disabled ship must label interact button "Board"');
  assert.strictEqual(interactBtn.classList.contains('context-disabled_ship'), true);
  assert.strictEqual(iconBoard.classList.contains('hidden'), false);

  // Non-disabled ship -> "Hail", and tapping triggers hail modal (same as E key)
  global.window.currentTargetId = activeShip.data.id;
  global.window.drawTargetView();
  assert.strictEqual(interactLabel.textContent, 'Hail', 'Targeting an active ship must label interact button "Hail"');
  assert.strictEqual(interactBtn.classList.contains('context-ship'), true);
  assert.strictEqual(iconHail.classList.contains('hidden'), false);

  const hailModal = domMap.get('hail-modal');
  hailModal.classList.add('hidden');
  interactBtn.dispatch('click', { stopPropagation: () => {} });
  assert.strictEqual(hailModal.classList.contains('hidden'), false, 'Tapping Interact button while targeting an active ship must open Hail modal (same as E key)');
  global.window.closeHailModal();
  console.log('✓ Context-sensitive Interact touch button (Land / Jump / Board / Hail + E-key behavior) verified');
}

// 9. Three targeting buttons (< previous, nearest hostile, > next)
{
  const prevBtn = domMap.get('touch-target-prev-btn');
  const hostileBtn = domMap.get('touch-target-hostile-btn');
  const nextBtn = domMap.get('touch-target-next-btn');

  // Set player faction to Red so Blue enemy is hostile
  playerShip.data.paint = exp.FACTION_PAINTS[0];
  global.window.ships.length = 0;

  const friendly = exp.buildShip(null, null, exp.FACTION_PAINTS[0]);
  friendly.sprite.position.set(playerShip.sprite.x + 80, playerShip.sprite.y);
  const nearHostile = exp.buildShip(null, null, exp.FACTION_PAINTS[1]); // Blue at war with Red
  nearHostile.sprite.position.set(playerShip.sprite.x + 180, playerShip.sprite.y);
  const farHostile = exp.buildShip(null, null, exp.FACTION_PAINTS[1]);
  farHostile.sprite.position.set(playerShip.sprite.x + 500, playerShip.sprite.y);
  global.window.ships.push(friendly, nearHostile, farHostile);

  // Start on friendly
  global.window.currentTargetId = friendly.data.id;
  assert.strictEqual(global.window.getCurrentTarget().data.id, friendly.data.id);

  // Next (>) advances to next target
  nextBtn.dispatch('click', { stopPropagation: () => {} });
  const afterNextId = global.window.getCurrentTarget().data.id;
  assert.notStrictEqual(afterNextId, friendly.data.id, 'Next (>) button must advance to the next target');

  // Previous (<) returns back to friendly
  prevBtn.dispatch('click', { stopPropagation: () => {} });
  assert.strictEqual(global.window.getCurrentTarget().data.id, friendly.data.id, 'Previous (<) button must cycle back to the previous target');

  // Nearest Enemy button targets nearHostile (ignoring closer friendly)
  hostileBtn.dispatch('click', { stopPropagation: () => {} });
  assert.strictEqual(global.window.getCurrentTarget().data.id, nearHostile.data.id, 'Nearest Enemy button must select nearest hostile ship');
  console.log('✓ Three targeting touch buttons (< previous, nearest enemy, > next) verified');
}

// 10. Mobile Pause button on the right under the radar toggles Pause modal
{
  const pauseBtn = domMap.get('mobile-pause-btn');
  const pauseModal = domMap.get('pause-modal');
  pauseModal.classList.add('hidden');
  let pauseBubbled = true;

  pauseBtn.dispatch('click', { stopPropagation: () => { pauseBubbled = false; } });
  assert.strictEqual(pauseBubbled, false, 'Mobile pause button click must stop propagation');
  assert.strictEqual(pauseModal.classList.contains('hidden'), false, 'Tapping mobile pause button must open Pause modal');

  pauseBtn.dispatch('click', { stopPropagation: () => {} });
  assert.strictEqual(pauseModal.classList.contains('hidden'), true, 'Tapping mobile pause button again must resume game');
  console.log('✓ Mobile pause button under radar toggles pause cleanly');
}

console.log('\nALL MOBILE TOUCHSCREEN JOYSTICK TESTS PASSED!');
