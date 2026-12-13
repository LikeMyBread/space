'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Pause Menu Diplomacy Tab & Faction Relations Matrix ---');

// 1. Verify index.html structure
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
assert(html.includes('id="pause-tab-diplomacy"'), 'index.html must include #pause-tab-diplomacy tab button');
assert(html.includes('id="pause-panel-diplomacy"'), 'index.html must include #pause-panel-diplomacy panel');
assert(html.includes('id="diplomacy-table"'), 'index.html must include #diplomacy-table');
assert(html.includes('./data/diplomacy.js'), 'index.html must load ./data/diplomacy.js');
console.log('✓ index.html contains Diplomacy tab button, panel, table, and script tag');

// 2. Load all data modules into globalThis
const constantsMod = require('../data/constants.js');
const keybindingsMod = require('../data/keybindings.js');
const hullsMod = require('../data/hulls.js');
const enginesMod = require('../data/engines.js');
const weaponsMod = require('../data/weapons.js');
const goodsMod = require('../data/goods.js');
const planetsMod = require('../data/planets.js');
const systemsMod = require('../data/systems.js');
const paintsMod = require('../data/paints.js');
const diplomacyMod = require('../data/diplomacy.js');
const assetsMod = require('../data/assets.js');

Object.assign(globalThis, constantsMod);
Object.assign(globalThis, keybindingsMod);
Object.assign(globalThis, hullsMod);
Object.assign(globalThis, enginesMod);
Object.assign(globalThis, weaponsMod);
Object.assign(globalThis, goodsMod);
Object.assign(globalThis, planetsMod);
Object.assign(globalThis, systemsMod);
Object.assign(globalThis, paintsMod);
Object.assign(globalThis, diplomacyMod);
Object.assign(globalThis, assetsMod);

// 3. Unit-test data/diplomacy.js symmetry, bounds, and statuses
const initState = diplomacyMod.createInitialDiplomacyState(paintsMod.FACTION_PAINTS);
const seenStatuses = new Set();
for (const a of paintsMod.FACTION_PAINTS) {
  for (const b of paintsMod.FACTION_PAINTS) {
    const relAB = diplomacyMod.getFactionRelation(initState, a.name, b.name);
    const relBA = diplomacyMod.getFactionRelation(initState, b.name, a.name);
    if (a.name === b.name) {
      assert.strictEqual(relAB.status, 'self', `Self relation for ${a.name} must have status 'self'`);
    } else {
      assert(relAB.score >= -100 && relAB.score <= 100, `Score for ${a.name}-${b.name} must be in [-100, 100], got ${relAB.score}`);
      assert(['war', 'peace', 'allies'].includes(relAB.status), `Invalid status for ${a.name}-${b.name}: ${relAB.status}`);
      assert.strictEqual(relAB.score, relBA.score, `Relation score between ${a.name} and ${b.name} must be symmetric`);
      assert.strictEqual(relAB.status, relBA.status, `Relation status between ${a.name} and ${b.name} must be symmetric`);
      seenStatuses.add(relAB.status);
    }
  }
}
assert(seenStatuses.has('war') && seenStatuses.has('peace') && seenStatuses.has('allies'),
  'Initial diplomacy matrix must include war, peace, and allies relationships');

// Test clamping and symmetric mutation
const clampedLow = diplomacyMod.setFactionRelation(initState, 'Red', 'Green', -150);
assert.strictEqual(clampedLow.score, -100, 'Score below -100 must clamp to -100');
assert.strictEqual(clampedLow.status, 'war', 'Score -100 must default to war status');
assert.strictEqual(diplomacyMod.getFactionRelation(initState, 'Green', 'Red').score, -100, 'Clamped update must be symmetric');

const clampedHigh = diplomacyMod.setFactionRelation(initState, 'Red', 'Green', 220);
assert.strictEqual(clampedHigh.score, 100, 'Score above 100 must clamp to 100');
assert.strictEqual(clampedHigh.status, 'allies', 'Score 100 must default to allies status');
assert.strictEqual(diplomacyMod.getFactionRelation(initState, 'Green', 'Red').status, 'allies', 'High clamped status must be symmetric');
console.log('✓ data/diplomacy.js symmetric relations, [-100, 100] clamping, and war/peace/allies statuses verified');

// 4. Setup headless mock DOM with full tree tracking so we can inspect rendered #diplomacy-table
function createMockEl(tag, id = '') {
  const classes = new Set();
  const attrs = new Map();
  const listeners = {};
  const el = {
    tagName: String(tag).toUpperCase(),
    id,
    style: {},
    className: '',
    textContent: '',
    title: '',
    children: [],
    parentNode: null,
    attributes: attrs,
    _innerHTML: '',
    get innerHTML() { return this._innerHTML; },
    set innerHTML(val) {
      this._innerHTML = String(val);
      if (val === '') this.children = [];
    },
    classList: {
      add: (...names) => names.forEach((n) => classes.add(n)),
      remove: (...names) => names.forEach((n) => classes.delete(n)),
      contains: (n) => classes.has(n),
      toggle: (n, force) => {
        if (force === undefined) {
          if (classes.has(n)) classes.delete(n); else classes.add(n);
        } else if (force) classes.add(n); else classes.delete(n);
      },
    },
    setAttribute(k, v) { attrs.set(k, String(v)); },
    getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    },
    addEventListener(type, fn) {
      if (!listeners[type]) listeners[type] = [];
      listeners[type].push(fn);
    },
    click() {
      (listeners.click || []).forEach((fn) => fn({ target: el, stopPropagation() {}, preventDefault() {} }));
    },
    querySelector(sel) {
      if (sel === '.pause-modal-content' && el._modalContent) return el._modalContent;
      return null;
    },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 632, height: 295 }),
    getContext: () => ({
      clearRect() {}, fillRect() {}, beginPath() {}, arc() {}, stroke() {}, fill() {},
      clip() {}, rect() {}, strokeRect() {},
      moveTo() {}, lineTo() {}, closePath() {}, fillText() {}, save() {}, restore() {},
      translate() {}, rotate() {}, scale() {}, drawImage() {}, setLineDash() {},
      measureText: () => ({ width: 10 }),
      createRadialGradient: () => ({ addColorStop() {} }),
      getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray((w || 1) * (h || 1) * 4) }),
      putImageData() {},
    }),
    width: 632,
    height: 295,
    value: 'Anvil',
  };
  return el;
}

const domMap = new Map();
const pauseModalEl = createMockEl('div', 'pause-modal');
pauseModalEl.classList.add('hidden');
const pauseModalContentEl = createMockEl('div', '');
pauseModalEl._modalContent = pauseModalContentEl;
domMap.set('pause-modal', pauseModalEl);

const controlsTabBtn = createMockEl('button', 'pause-tab-controls');
controlsTabBtn.classList.add('active');
domMap.set('pause-tab-controls', controlsTabBtn);

const mapTabBtn = createMockEl('button', 'pause-tab-map');
domMap.set('pause-tab-map', mapTabBtn);

const diplomacyTabBtn = createMockEl('button', 'pause-tab-diplomacy');
domMap.set('pause-tab-diplomacy', diplomacyTabBtn);

const controlsPanel = createMockEl('div', 'pause-panel-controls');
domMap.set('pause-panel-controls', controlsPanel);

const mapPanel = createMockEl('div', 'pause-panel-map');
mapPanel.classList.add('hidden');
domMap.set('pause-panel-map', mapPanel);

const diplomacyPanel = createMockEl('div', 'pause-panel-diplomacy');
diplomacyPanel.classList.add('hidden');
domMap.set('pause-panel-diplomacy', diplomacyPanel);

const diplomacyTable = createMockEl('table', 'diplomacy-table');
domMap.set('diplomacy-table', diplomacyTable);

global.document = {
  getElementById: (id) => {
    if (!domMap.has(id)) domMap.set(id, createMockEl('div', id));
    return domMap.get(id);
  },
  createElement: (tag) => createMockEl(tag),
  body: { appendChild() {} },
};
global.window = { addEventListener() {}, innerWidth: 1000, innerHeight: 600 };
global.performance = { now: () => 1000 };
global.Image = class { constructor() { this.width = 30; this.height = 30; } };

class MockContainer {
  constructor() {
    this.children = [];
    this.particleChildren = [];
    this._x = 0; this._y = 0;
    const self = this;
    this.position = {
      get x() { return self._x; }, set x(v) { self._x = v; },
      get y() { return self._y; }, set y(v) { self._y = v; },
      set: (x, y) => { this._x = x; this._y = y; },
    };
    this.scale = { set() {} };
    this.pivot = { set: (x, y) => { this.pivot.x = x; this.pivot.y = y; }, x: 0, y: 0 };
    this.rotation = 0;
    this.visible = true;
  }
  get x() { return this._x; } set x(v) { this._x = v; }
  get y() { return this._y; } set y(v) { this._y = v; }
  addChild(c) { this.children.push(c); return c; }
  addChildAt(c, idx) { this.children.splice(idx, 0, c); return c; }
  getChildIndex(c) { return this.children.indexOf(c); }
  removeChild(c) { const i = this.children.indexOf(c); if (i !== -1) this.children.splice(i, 1); }
  addParticle(p) { this.particleChildren.push(p); }
  removeParticle(p) { const i = this.particleChildren.indexOf(p); if (i !== -1) this.particleChildren.splice(i, 1); }
}

global.PIXI = {
  Assets: { get: () => ({ width: 30, height: 30 }), load: async () => ({}) },
  Container: MockContainer,
  ParticleContainer: MockContainer,
  Particle: class { constructor(opts = {}) { Object.assign(this, opts); } },
  Sprite: class extends MockContainer { constructor(tex) { super(); this.texture = tex || {}; } },
  Graphics: class extends MockContainer {
    clear() {} circle() { return this; } rect() { return this; }
    moveTo() { return this; } lineTo() { return this; } stroke() { return this; } fill() { return this; }
  },
  Texture: { from: () => ({ width: 30, height: 30 }), WHITE: { width: 3, height: 3 } },
  RenderTexture: { create: () => ({}) },
};

global.app = {
  stage: new MockContainer(),
  ticker: { add: () => {}, FPS: 60 },
  renderer: { resize() {} },
};

let code = fs.readFileSync(path.resolve(__dirname, '../main.js'), 'utf8');
code = code.replace('const rawImages = {};', 'const rawImages = new Proxy({}, { get: () => ({ width: 30, height: 30 }) });');
code = code.replace('let app;', 'var app = global.app;');
code = code.replace(/init\(\)\.catch[\s\S]*$/, '');

const runCode = new Function(`
  ${code}
  return { setup, setPauseTab, pauseGame, unpauseGame };
`);
const { setup, setPauseTab, pauseGame } = runCode();
setup();

// 5. Verify pause tab switching to Diplomacy
pauseGame('controls');
assert.strictEqual(global.window.activePauseTab, 'controls');
assert(!controlsPanel.classList.contains('hidden'), 'Controls panel visible initially');
assert(diplomacyPanel.classList.contains('hidden'), 'Diplomacy panel hidden initially');

diplomacyTabBtn.click();
assert.strictEqual(global.window.activePauseTab, 'diplomacy', 'Clicking Diplomacy tab must switch activePauseTab to diplomacy');
assert(diplomacyTabBtn.classList.contains('active'), 'Diplomacy tab button must have active class');
assert(!controlsTabBtn.classList.contains('active'), 'Controls tab button must not be active');
assert(!mapTabBtn.classList.contains('active'), 'Map tab button must not be active');
assert(!diplomacyPanel.classList.contains('hidden'), 'Diplomacy panel must be visible');
assert(controlsPanel.classList.contains('hidden'), 'Controls panel must be hidden');
assert(mapPanel.classList.contains('hidden'), 'Map panel must be hidden');
assert(pauseModalContentEl.classList.contains('pause-diplomacy-active'), 'Pause modal content must widen for diplomacy matrix');
console.log('✓ Clicking Diplomacy tab activates Diplomacy panel and hides Controls/Map panels');

// 6. Inspect rendered #diplomacy-table axes and intersections
const factionCount = paintsMod.FACTION_PAINTS.length;
assert.strictEqual(diplomacyTable.children.length, 2, 'Diplomacy table must render <thead> and <tbody>');
const thead = diplomacyTable.children[0];
const tbody = diplomacyTable.children[1];
assert.strictEqual(thead.tagName, 'THEAD');
assert.strictEqual(tbody.tagName, 'TBODY');

const headerCells = thead.children[0].children;
assert.strictEqual(headerCells.length, factionCount + 1, `Header row must have corner cell + ${factionCount} faction columns`);
for (let j = 0; j < factionCount; j++) {
  assert.strictEqual(headerCells[j + 1].getAttribute('data-faction'), paintsMod.FACTION_PAINTS[j].name,
    `Horizontal axis column ${j} must match faction ${paintsMod.FACTION_PAINTS[j].name}`);
}

assert.strictEqual(tbody.children.length, factionCount, `Table body must have ${factionCount} faction rows`);
for (let i = 0; i < factionCount; i++) {
  const rowFaction = paintsMod.FACTION_PAINTS[i];
  const tr = tbody.children[i];
  assert.strictEqual(tr.children.length, factionCount + 1, `Row ${rowFaction.name} must have row header + ${factionCount} cells`);
  assert.strictEqual(tr.children[0].getAttribute('data-faction'), rowFaction.name,
    `Vertical axis row ${i} must match faction ${rowFaction.name}`);

  for (let j = 0; j < factionCount; j++) {
    const colFaction = paintsMod.FACTION_PAINTS[j];
    const td = tr.children[j + 1];
    if (i === j) {
      assert.strictEqual(td.getAttribute('data-status'), 'self', 'Diagonal intersection must be self');
      assert.strictEqual(td.textContent, '—', 'Diagonal intersection must display dash');
    } else {
      const rel = global.window.getFactionRelation(rowFaction.name, colFaction.name);
      const expectedScoreText = rel.score > 0 ? `+${rel.score}` : `${rel.score}`;
      const expectedStatusLabel = diplomacyMod.formatDiplomacyStatusLabel(rel.status);
      assert.strictEqual(Number(td.getAttribute('data-score')), rel.score, 'Cell data-score must match relation score');
      assert.strictEqual(td.getAttribute('data-status'), rel.status, 'Cell data-status must match relation status');
      assert.strictEqual(td.children[0].textContent, expectedScoreText, 'Cell must render numeric score (-100 to +100)');
      assert.strictEqual(td.children[1].textContent, expectedStatusLabel, 'Cell must render War / Peace / Allies status');
    }
  }
}
console.log(`✓ Diplomacy table renders all ${factionCount}×${factionCount} faction intersections with scores (-100..100) and War/Peace/Allies statuses`);

// 7. Dynamic update while Diplomacy tab is open re-renders symmetric cells
global.window.setFactionRelation('Red', 'Green', 85, 'allies');
const updatedBody = diplomacyTable.children[1];
const redRowIdx = paintsMod.FACTION_PAINTS.findIndex((f) => f.name === 'Red');
const greenRowIdx = paintsMod.FACTION_PAINTS.findIndex((f) => f.name === 'Green');
const cellRG = updatedBody.children[redRowIdx].children[greenRowIdx + 1];
const cellGR = updatedBody.children[greenRowIdx].children[redRowIdx + 1];
assert.strictEqual(cellRG.children[0].textContent, '+85', 'Red-Green cell score must update to +85');
assert.strictEqual(cellRG.children[1].textContent, 'Allies', 'Red-Green cell status must update to Allies');
assert.strictEqual(cellGR.children[0].textContent, '+85', 'Green-Red symmetric cell score must update to +85');
assert.strictEqual(cellGR.children[1].textContent, 'Allies', 'Green-Red symmetric cell status must update to Allies');
console.log('✓ Live setFactionRelation symmetrically updates rendered Diplomacy matrix');

// 8. Switching back to Controls removes diplomacy width class & hides Diplomacy panel
setPauseTab('controls');
assert.strictEqual(global.window.activePauseTab, 'controls');
assert(diplomacyPanel.classList.contains('hidden'), 'Diplomacy panel hidden when switching back to Controls');
assert(!pauseModalContentEl.classList.contains('pause-diplomacy-active'), 'Diplomacy width class removed on Controls tab');
console.log('✓ Switching away from Diplomacy cleanly restores modal state');

console.log('\nALL DIPLOMACY TAB & FACTION RELATIONS TESTS PASSED! 🤝⚔️');
