const path = require('path');
const fs = require('fs');

const mockElement = () => {
  const classes = new Set();
  return {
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
    addEventListener: () => {},
    appendChild: () => {},
    getContext: () => ({
      clearRect: () => {},
      fillRect: () => {},
      beginPath: () => {},
      arc: () => {},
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
  };
};

const domMap = new Map();
global.document = {
  getElementById: (id) => {
    if (!domMap.has(id)) domMap.set(id, mockElement());
    return domMap.get(id);
  },
  createElement: (tag) => {
    const el = mockElement();
    if (tag === 'canvas') {
      el.width = 100;
      el.height = 100;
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
      this.renderer = {
        resize: (w, h) => { global._lastResizedTo = { w, h }; },
      };
      this.ticker = {
        add: (fn) => { this._fn = fn; },
        FPS: 60,
      };
    }
  },
  Container: class {
    constructor() {
      this.children = [];
      this.pivot = { set: (x, y) => { this.pivot.x = x; this.pivot.y = y; }, x: 0, y: 0 };
      this.position = { set: (x, y) => { this.x = x; this.y = y; this.position.x = x; this.position.y = y; }, x: 0, y: 0 };
      this.x = 0;
      this.y = 0;
      this.rotation = 0;
      this.visible = true;
    }
    addChild(c) { this.children.push(c); return c; }
    addChildAt(c, idx) { this.children.splice(idx, 0, c); return c; }
    removeChild(c) {
      const idx = this.children.indexOf(c);
      if (idx !== -1) this.children.splice(idx, 1);
      return c;
    }
    getChildIndex(c) { return this.children.indexOf(c); }
  },
  Graphics: class {
    constructor() {}
    clear() {}
    moveTo() {}
    lineTo() {}
    stroke() {}
  },
  Sprite: class {
    constructor(tex) {
      this.texture = tex;
      this.pivot = { set: (x, y) => { this.pivot.x = x; this.pivot.y = y; }, x: 0, y: 0 };
      this.position = { set: (x, y) => { this.x = x; this.y = y; this.position.x = x; this.position.y = y; }, x: 0, y: 0 };
      this.x = 0;
      this.y = 0;
      this.rotation = 0;
      this.visible = true;
    }
    destroy() {}
  },
  Texture: {
    from: () => ({}),
  },
  Assets: {
    load: async () => {},
    get: () => ({}),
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

// Wrap in a test runner function
const runTest = new Function(`
  ${code}
  return {
    setup,
    HULLS_DATA,
    ENGINES_DATA,
    FACTION_PAINTS,
    buildShip,
    checkSpeed,
    formFleet,
    ACCEL_LIMIT
  };
`);

const { setup, HULLS_DATA, ENGINES_DATA, FACTION_PAINTS, buildShip, checkSpeed, formFleet, ACCEL_LIMIT } = runTest();

console.log('Testing setup() invocation (checking for initialization errors)...');
// Set up mock app.stage
let resizedTo = null;
global._lastResizedTo = null;
global.app = {
  stage: new PIXI.Container(),
  renderer: { resize: (w, h) => { resizedTo = { w, h }; } },
  ticker: { add: (fn) => {}, FPS: 60 }
};

setup();
console.log('setup() executed successfully without any TDZ or initialization errors!');

// Verify resizing the viewport NEVER mutates any space object coordinates — only adjusts camera offset & visible bounds
const initialPlayerX = global.window.playerShip.sprite.x;
const initialPlayerY = global.window.playerShip.sprite.y;
const initialPlanetX = global.window.planets[0].sprite.x;
const initialPlanetY = global.window.planets[0].sprite.y;
const initialCenterX = global.window.systemCenter.x;
const initialCenterY = global.window.systemCenter.y;
const initialNpcX = global.window.ships[0].sprite.x;
const initialNpcY = global.window.ships[0].sprite.y;

const newWidth = global.window.resizeGameViewport(1600, 800);
if (newWidth !== 1600 || global.window.viewportWidth !== 1600 || global.window.viewportHeight !== 800) {
  throw new Error(`Expected resized viewport 1600x800, got ${global.window.viewportWidth}x${global.window.viewportHeight}`);
}
const actualResize = resizedTo || global._lastResizedTo;
if (!actualResize || actualResize.w !== 1600 || actualResize.h !== 800) {
  throw new Error(`Expected app.renderer.resize(1600, 800), got ${JSON.stringify(actualResize)}`);
}
// Every single space object's world coordinates must remain strictly unchanged
if (global.window.playerShip.sprite.x !== initialPlayerX || global.window.playerShip.sprite.y !== initialPlayerY) {
  throw new Error(`Player world coordinates must NOT change on resize (${initialPlayerX},${initialPlayerY} -> ${global.window.playerShip.sprite.x},${global.window.playerShip.sprite.y})`);
}
if (global.window.planets[0].sprite.x !== initialPlanetX || global.window.planets[0].sprite.y !== initialPlanetY) {
  throw new Error('Planet world coordinates must NOT change on resize');
}
if (global.window.systemCenter.x !== initialCenterX || global.window.systemCenter.y !== initialCenterY) {
  throw new Error('systemCenter world coordinates must NOT change on resize');
}
if (global.window.ships[0].sprite.x !== initialNpcX || global.window.ships[0].sprite.y !== initialNpcY) {
  throw new Error('NPC ship world coordinates must NOT change on resize');
}
// Camera offset & visible bounds expand symmetrically around canonical center (500, 300)
const cam = global.window.getCameraOffset();
const bounds = global.window.getViewportBounds();
if (cam.x !== 300 || cam.y !== 100) {
  throw new Error(`Expected camera offset (300, 100) for 1600x800, got (${cam.x}, ${cam.y})`);
}
if (bounds.minX !== -300 || bounds.maxX !== 1300 || bounds.minY !== -100 || bounds.maxY !== 700) {
  throw new Error(`Unexpected viewport bounds for 1600x800: ${JSON.stringify(bounds)}`);
}
// Verify 50% taller vertical canvas (900px) and shorter clipped window (480px) keep player centered & world coords invariant
global.window.resizeGameViewport(1200, 900);
const camTall = global.window.getCameraOffset();
if (camTall.x !== 100 || camTall.y !== 150) {
  throw new Error(`Expected camera offset (100, 150) for 1200x900, got (${camTall.x}, ${camTall.y})`);
}
global.window.resizeGameViewport(1200, 480);
const camShort = global.window.getCameraOffset();
if (camShort.x !== 100 || camShort.y !== -60) {
  throw new Error(`Expected camera offset (100, -60) for 1200x480, got (${camShort.x}, ${camShort.y})`);
}
if (global.window.playerShip.sprite.x !== initialPlayerX || global.window.playerShip.sprite.y !== initialPlayerY) {
  throw new Error('Player world coordinates must remain invariant on vertical resize');
}

// Verify compact half-sized UI breakpoint toggles cleanly at < 800px width
const gameContainerEl = global.document.getElementById('game-container');
global.window.resizeGameViewport(799, 600);
if (global.window.isCompactUi !== true || !gameContainerEl.classList.contains('compact-ui')) {
  throw new Error('Expected compact half-sized UI mode when viewport width < 800px');
}
global.window.resizeGameViewport(800, 600);
if (global.window.isCompactUi !== false || gameContainerEl.classList.contains('compact-ui')) {
  throw new Error('Expected full-sized UI mode when viewport width >= 800px');
}
console.log('Invariant world coordinates, stage camera viewport resizing, and <800px compact UI breakpoint verified!');
