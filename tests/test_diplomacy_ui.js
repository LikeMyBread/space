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
assert(!html.includes('diplomacy-header-row'), 'index.html must not include diplomacy-header-row');
assert(!html.includes('pause-modal-subtitle'), 'index.html must not include pause-modal-subtitle');
assert(html.includes('./data/diplomacy.js'), 'index.html must load ./data/diplomacy.js');
const styleBlock = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
const pauseTabsCss = styleBlock.match(/\.pause-tabs\s*\{[^}]*\}/);
assert(pauseTabsCss && pauseTabsCss[0].includes('flex-wrap: wrap'), '.pause-tabs must wrap onto multiple lines when needed');
const diplomacyTableCss = styleBlock.match(/\.diplomacy-table\s*\{[^}]*\}/);
assert(diplomacyTableCss && diplomacyTableCss[0].includes('min-width:'), '.diplomacy-table must enforce a minimum width for horizontal scrolling');
const diplomacyColsCss = styleBlock.match(/\.diplomacy-table\s+thead\s+th:not\(\.diplomacy-corner\)[\s\S]*?\{[^}]*\}/);
assert(diplomacyColsCss && diplomacyColsCss[0].includes('min-width:'), 'Diplomacy data columns must define minimum widths');
const diplomacyRowHeaderCss = styleBlock.match(/\.diplomacy-table\s+tbody\s+th\.diplomacy-row-header\s*\{[^}]*\}/);
assert(diplomacyRowHeaderCss && diplomacyRowHeaderCss[0].includes('min-width:'), 'Diplomacy row header column must define a minimum width');
console.log('✓ index.html contains Diplomacy tab button, panel, table, wrapping pause tabs, and minimum column widths');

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

// 3. Unit-test data/diplomacy.js symmetry, bounds, statuses, and Player standings
const entities = diplomacyMod.getDiplomacyEntities(paintsMod.FACTION_PAINTS);
assert.strictEqual(entities[0].name, 'Player', 'First diplomacy entity must be Player');
assert.strictEqual(entities.length, paintsMod.FACTION_PAINTS.length + 1, 'Entities must include Player + all factions');

const validFactionStatuses = ['war', 'peace', 'allies'];
const validPlayerStandings = ['hero', 'member', 'respected', 'unknown', 'distrusted', 'wanted', 'hunted'];
const initState = diplomacyMod.createInitialDiplomacyState(paintsMod.FACTION_PAINTS);
const seenFactionStatuses = new Set();

for (const a of entities) {
  for (const b of entities) {
    const relAB = diplomacyMod.getFactionRelation(initState, a.name, b.name);
    const relBA = diplomacyMod.getFactionRelation(initState, b.name, a.name);
    if (a.name === b.name) {
      assert.strictEqual(relAB.status, 'self', `Self relation for ${a.name} must have status 'self'`);
    } else if (a.name === 'Player' || b.name === 'Player') {
      assert(relAB.score >= -100 && relAB.score <= 100, `Player score with ${a.name}/${b.name} must be in [-100, 100]`);
      assert(validPlayerStandings.includes(relAB.status), `Invalid player standing: ${relAB.status}`);
      assert.strictEqual(relAB.score, relBA.score, 'Player relation score must be symmetric');
      assert.strictEqual(relAB.status, relBA.status, 'Player relation standing must be symmetric');
    } else {
      assert(relAB.score >= -100 && relAB.score <= 100, `Score for ${a.name}-${b.name} must be in [-100, 100], got ${relAB.score}`);
      assert(validFactionStatuses.includes(relAB.status), `Invalid status for ${a.name}-${b.name}: ${relAB.status}`);
      assert.strictEqual(relAB.score, relBA.score, `Relation score between ${a.name} and ${b.name} must be symmetric`);
      assert.strictEqual(relAB.status, relBA.status, `Relation status between ${a.name} and ${b.name} must be symmetric`);
      seenFactionStatuses.add(relAB.status);
    }
  }
}
assert(seenFactionStatuses.has('war') && seenFactionStatuses.has('peace') && seenFactionStatuses.has('allies'),
  'Initial diplomacy matrix must include war, peace, and allies relationships');

// Verify all 7 player standing labels and score mapping + Hero/Member mutual exclusivity
assert.strictEqual(diplomacyMod.formatDiplomacyStatusLabel('hero'), 'Hero');
assert.strictEqual(diplomacyMod.formatDiplomacyStatusLabel('member'), 'Member');
assert.strictEqual(diplomacyMod.formatDiplomacyStatusLabel('respected'), 'Respected');
assert.strictEqual(diplomacyMod.formatDiplomacyStatusLabel('unknown'), 'Unknown');
assert.strictEqual(diplomacyMod.formatDiplomacyStatusLabel('distrusted'), 'Distrusted');
assert.strictEqual(diplomacyMod.formatDiplomacyStatusLabel('wanted'), 'Wanted');
assert.strictEqual(diplomacyMod.formatDiplomacyStatusLabel('hunted'), 'Hunted');

assert.strictEqual(diplomacyMod.getPlayerStandingForScore(90, false), 'hero');
assert.strictEqual(diplomacyMod.getPlayerStandingForScore(90, true), 'member');
assert.strictEqual(diplomacyMod.getPlayerStandingForScore(45, false), 'respected');
assert.strictEqual(diplomacyMod.getPlayerStandingForScore(0, false), 'unknown');
assert.strictEqual(diplomacyMod.getPlayerStandingForScore(-25, false), 'distrusted');
assert.strictEqual(diplomacyMod.getPlayerStandingForScore(-55, false), 'wanted');
assert.strictEqual(diplomacyMod.getPlayerStandingForScore(-90, false), 'hunted');

// Hero and Member mutual exclusivity on state mutation
const asMember = diplomacyMod.setFactionRelation(initState, 'Player', 'Blue', 85, 'member');
assert.strictEqual(asMember.status, 'member');
assert.strictEqual(asMember.isMember, true);
const stillMember = diplomacyMod.setFactionRelation(initState, 'Player', 'Blue', 95);
assert.strictEqual(stillMember.status, 'member', 'Existing Member at high score stays Member rather than becoming Hero');
const asHero = diplomacyMod.setFactionRelation(initState, 'Player', 'Blue', 95, 'hero');
assert.strictEqual(asHero.status, 'hero');
assert.strictEqual(asHero.isMember, false, 'Setting Hero clears Member (mutually exclusive)');

// Test clamping and symmetric mutation
const clampedLow = diplomacyMod.setFactionRelation(initState, 'Red', 'Green', -150);
assert.strictEqual(clampedLow.score, -100, 'Score below -100 must clamp to -100');
assert.strictEqual(clampedLow.status, 'war', 'Score -100 must default to war status');
assert.strictEqual(diplomacyMod.getFactionRelation(initState, 'Green', 'Red').score, -100, 'Clamped update must be symmetric');

const clampedHigh = diplomacyMod.setFactionRelation(initState, 'Red', 'Green', 220);
assert.strictEqual(clampedHigh.score, 100, 'Score above 100 must clamp to 100');
assert.strictEqual(clampedHigh.status, 'allies', 'Score 100 must default to allies status');
assert.strictEqual(diplomacyMod.getFactionRelation(initState, 'Green', 'Red').status, 'allies', 'High clamped status must be symmetric');
console.log('✓ data/diplomacy.js symmetric faction & player relations, [-100, 100] clamping, and Hero/Member exclusivity verified');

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

// 6. Inspect rendered #diplomacy-table axes (Player + all factions) and intersections
const entityCount = entities.length; // Player + 8 factions = 9
assert.strictEqual(diplomacyTable.children.length, 2, 'Diplomacy table must render <thead> and <tbody>');
const thead = diplomacyTable.children[0];
const tbody = diplomacyTable.children[1];
assert.strictEqual(thead.tagName, 'THEAD');
assert.strictEqual(tbody.tagName, 'TBODY');

const headerCells = thead.children[0].children;
assert.strictEqual(headerCells.length, entityCount + 1, `Header row must have corner cell + ${entityCount} columns (Player + factions)`);
assert.strictEqual(headerCells[1].getAttribute('data-faction'), 'Player', 'First column must be Player');
for (let j = 0; j < entityCount; j++) {
  assert.strictEqual(headerCells[j + 1].getAttribute('data-faction'), entities[j].name,
    `Horizontal axis column ${j} must match entity ${entities[j].name}`);
}

assert.strictEqual(tbody.children.length, entityCount, `Table body must have ${entityCount} rows (Player + factions)`);
assert.strictEqual(tbody.children[0].children[0].getAttribute('data-faction'), 'Player', 'First row must be Player');
for (let i = 0; i < entityCount; i++) {
  const rowEntity = entities[i];
  const tr = tbody.children[i];
  assert.strictEqual(tr.children.length, entityCount + 1, `Row ${rowEntity.name} must have row header + ${entityCount} cells`);
  assert.strictEqual(tr.children[0].getAttribute('data-faction'), rowEntity.name,
    `Vertical axis row ${i} must match entity ${rowEntity.name}`);

  for (let j = 0; j < entityCount; j++) {
    const colEntity = entities[j];
    const td = tr.children[j + 1];
    if (i === j) {
      assert.strictEqual(td.getAttribute('data-status'), 'self', 'Diagonal intersection must be self');
      assert.strictEqual(td.textContent, '—', 'Diagonal intersection must display dash');
    } else {
      const rel = global.window.getFactionRelation(rowEntity.name, colEntity.name);
      const expectedScoreText = rel.score > 0 ? `+${rel.score}` : `${rel.score}`;
      const expectedStatusLabel = diplomacyMod.formatDiplomacyStatusLabel(rel.status);
      assert.strictEqual(Number(td.getAttribute('data-score')), rel.score, 'Cell data-score must match relation score');
      assert.strictEqual(td.getAttribute('data-status'), rel.status, 'Cell data-status must match relation status');
      assert.strictEqual(td.children[0].textContent, expectedScoreText, 'Cell must render numeric score (-100 to +100)');
      assert.strictEqual(td.children[1].textContent, expectedStatusLabel, 'Cell must render exact standing/status label');
    }
  }
}
console.log(`✓ Diplomacy table renders all ${entityCount}×${entityCount} (Player + factions) intersections with scores and standings/statuses`);

// 7. Dynamic updates for both faction-vs-faction and Player-vs-faction (all 7 player standings)
global.window.setFactionRelation('Red', 'Green', 85, 'allies');
global.window.setFactionRelation('Player', 'Blue', 95, 'hero');
global.window.setFactionRelation('Player', 'Gold', 80, 'member');
global.window.setFactionRelation('Player', 'Cyan', 40, 'respected');
global.window.setFactionRelation('Player', 'Purple', 0, 'unknown');
global.window.setFactionRelation('Player', 'Red', -25, 'distrusted');
global.window.setFactionRelation('Player', 'Pink', -55, 'wanted');
global.window.setFactionRelation('Player', 'Orange', -95, 'hunted');

const updatedBody = diplomacyTable.children[1];
const idxOf = (name) => entities.findIndex((e) => e.name === name);

// Faction-vs-faction symmetric update
const cellRG = updatedBody.children[idxOf('Red')].children[idxOf('Green') + 1];
const cellGR = updatedBody.children[idxOf('Green')].children[idxOf('Red') + 1];
assert.strictEqual(cellRG.children[0].textContent, '+85');
assert.strictEqual(cellRG.children[1].textContent, 'Allies');
assert.strictEqual(cellGR.children[0].textContent, '+85');
assert.strictEqual(cellGR.children[1].textContent, 'Allies');

// Player-vs-faction symmetric updates across all 7 standings
const expectedPlayerChecks = [
  ['Blue', '+95', 'Hero'],
  ['Gold', '+80', 'Member'],
  ['Cyan', '+40', 'Respected'],
  ['Purple', '0', 'Unknown'],
  ['Red', '-25', 'Distrusted'],
  ['Pink', '-55', 'Wanted'],
  ['Orange', '-95', 'Hunted'],
];
for (const [factionName, scoreStr, standingLabel] of expectedPlayerChecks) {
  const rowCell = updatedBody.children[idxOf('Player')].children[idxOf(factionName) + 1];
  const colCell = updatedBody.children[idxOf(factionName)].children[idxOf('Player') + 1];
  assert.strictEqual(rowCell.children[0].textContent, scoreStr, `Player row cell for ${factionName} score`);
  assert.strictEqual(rowCell.children[1].textContent, standingLabel, `Player row cell for ${factionName} standing`);
  assert.strictEqual(colCell.children[0].textContent, scoreStr, `Player col cell for ${factionName} score`);
  assert.strictEqual(colCell.children[1].textContent, standingLabel, `Player col cell for ${factionName} standing`);
}
console.log('✓ Live setFactionRelation symmetrically renders all 7 Player standings (Hero/Member/Respected/Unknown/Distrusted/Wanted/Hunted)');

// 8. Switching back to Controls removes diplomacy width class & hides Diplomacy panel
setPauseTab('controls');
assert.strictEqual(global.window.activePauseTab, 'controls');
assert(diplomacyPanel.classList.contains('hidden'), 'Diplomacy panel hidden when switching back to Controls');
assert(!pauseModalContentEl.classList.contains('pause-diplomacy-active'), 'Diplomacy width class removed on Controls tab');
console.log('✓ Switching away from Diplomacy cleanly restores modal state');

console.log('\nALL DIPLOMACY TAB & FACTION RELATIONS TESTS PASSED! 🤝⚔️');
