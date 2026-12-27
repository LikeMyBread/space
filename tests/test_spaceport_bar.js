'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Spaceport Bar Tab & Galactic News Reports ---');

// 1. Verify index.html markup for Spaceport Bar tab & Galactic News modal
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
const requiredIds = [
  'planet-tab-bar',
  'planet-panel-bar',
  'bar-title',
  'bar-description',
  'bar-actions',
  'bar-galactic-news-btn',
  'news-modal',
  'news-date-badge',
  'news-category-badge',
  'news-headline',
  'news-body',
  'news-next-btn',
  'news-close-btn',
];
for (const id of requiredIds) {
  assert(html.includes(`id="${id}"`), `index.html must include #${id}`);
}
assert(!html.includes('id="news-meta-strip"'), 'index.html must not include removed #news-meta-strip');
assert(html.includes('data-tab="bar">Bar</button>'), 'index.html must label the Bar tab as "Bar"');
assert(html.includes('Galactic News'), 'index.html must label the Galactic News button');
console.log('✓ 1. index.html includes Spaceport Bar tab and Galactic News modal elements');

// 2. Load data modules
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

Object.assign(
  globalThis,
  constantsMod,
  keybindingsMod,
  hullsMod,
  enginesMod,
  weaponsMod,
  outfitsMod,
  goodsMod,
  planetsMod,
  systemsMod,
  paintsMod,
  diplomacyMod,
  namesMod,
  assetsMod
);

// 3. Setup headless runtime & mock DOM
global.setTimeout = () => 0;
global.clearTimeout = () => {};

function createMockEl(tag, id = '') {
  const classes = new Set();
  if (id === 'planet-modal' || id === 'pause-modal' || id === 'news-modal' || id === 'planet-panel-bar') {
    classes.add('hidden');
  }
  const listeners = {};
  const el = {
    tagName: String(tag).toUpperCase(),
    id,
    style: {},
    className: '',
    textContent: '',
    disabled: false,
    src: '',
    alt: '',
    value: '',
    children: [],
    parentNode: null,
    _innerHTML: '',
    get innerHTML() { return this._innerHTML; },
    set innerHTML(val) {
      this._innerHTML = String(val);
      if (val === '') this.children = [];
    },
    classList: {
      add: (...n) => n.forEach((x) => classes.add(x)),
      remove: (...n) => n.forEach((x) => classes.delete(x)),
      contains: (x) => classes.has(x),
      toggle: (x, f) => {
        if (f === undefined) { if (classes.has(x)) classes.delete(x); else classes.add(x); }
        else if (f) classes.add(x); else classes.delete(x);
      },
    },
    setAttribute() {},
    getAttribute() { return null; },
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
    contains(node) {
      let cur = node;
      while (cur) {
        if (cur === el) return true;
        cur = cur.parentNode;
      }
      return false;
    },
    addEventListener(t, fn) { if (!listeners[t]) listeners[t] = []; listeners[t].push(fn); },
    dispatch(t, e = {}) { (listeners[t] || []).forEach((fn) => fn({ target: el, stopPropagation() {}, preventDefault() {}, ...e })); },
    click() { if (!this.disabled) this.dispatch('click'); },
    focus() { global.document.activeElement = el; },
    blur() { if (global.document.activeElement === el) global.document.activeElement = null; },
    querySelector() { return null; },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 640, height: 360 }),
    getContext: () => ({
      clearRect() {}, fillRect() {}, beginPath() {}, arc() {}, stroke() {}, fill() {},
      clip() {}, rect() {}, strokeRect() {}, moveTo() {}, lineTo() {}, closePath() {},
      fillText() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
      drawImage() {}, setLineDash() {}, measureText: () => ({ width: 10 }),
      createRadialGradient: () => ({ addColorStop() {} }),
      getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray((w || 1) * (h || 1) * 4) }),
      putImageData() {}, imageSmoothingEnabled: true,
    }),
    width: 176,
    height: 176,
  };
  return el;
}

const domMap = new Map();
const getMockEl = (id, tag = 'div') => {
  if (!domMap.has(id)) domMap.set(id, createMockEl(tag, id));
  return domMap.get(id);
};
const newsModalEl = getMockEl('news-modal', 'div');
const newsCloseBtnEl = getMockEl('news-close-btn', 'button');
const newsNextBtnEl = getMockEl('news-next-btn', 'button');
newsModalEl.appendChild(newsNextBtnEl);
newsModalEl.appendChild(newsCloseBtnEl);
const barTabBtnEl = getMockEl('planet-tab-bar', 'button');
const barPanelEl = getMockEl('planet-panel-bar', 'div');
const barNewsBtnEl = getMockEl('bar-galactic-news-btn', 'button');

global.document = {
  activeElement: null,
  getElementById: (id) => getMockEl(id),
  createElement: (tag) => createMockEl(tag),
  body: { tagName: 'BODY', appendChild() {} },
};

const windowListeners = {};
global.window = {
  innerWidth: 1000,
  innerHeight: 600,
  addEventListener(type, fn) {
    if (!windowListeners[type]) windowListeners[type] = [];
    windowListeners[type].push(fn);
  },
};
global.performance = { now: () => 5000 };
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
    this.scale = { x: 1, y: 1, set(sx, sy) { this.x = sx; this.y = sy != null ? sy : sx; } };
    this.pivot = { set: (x, y) => { this.pivot.x = x; this.pivot.y = y; }, x: 0, y: 0 };
    this.rotation = 0;
    this.visible = true;
  }
  get x() { return this._x; } set x(v) { this._x = v; }
  get y() { return this._y; } set y(v) { this._y = v; }
  addChild(c) { c.parent = this; this.children.push(c); return c; }
  addChildAt(c, idx) { c.parent = this; this.children.splice(idx, 0, c); return c; }
  getChildIndex(c) { return this.children.indexOf(c); }
  removeChild(c) { const i = this.children.indexOf(c); if (i !== -1) this.children.splice(i, 1); c.parent = null; }
  addParticle(p) { this.particleChildren.push(p); }
  removeParticle(p) { const i = this.particleChildren.indexOf(p); if (i !== -1) this.particleChildren.splice(i, 1); }
  destroy() {}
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

const runCode = new Function(`${code}\nreturn { setup };`);
const { setup } = runCode();
setup();

const W = global.window;

function pressKey(codeVal, keyVal, keyCodeVal) {
  let prevented = false;
  const evt = {
    code: codeVal,
    key: keyVal,
    keyCode: keyCodeVal,
    target: global.document.body,
    preventDefault() { prevented = true; },
  };
  (windowListeners.keydown || []).forEach((fn) => fn(evt));
  return prevented;
}

// 4. Test landing on a settled planet and opening the Spaceport Bar tab via click and B hotkey
const sugar = W.planets.find((p) => p.data && p.data.name === 'Sugar');
const pepper2 = W.planets.find((p) => p.data && p.data.name === 'Pepper II');
assert(sugar && pepper2, 'Spice must have settled Sugar and unsettled Pepper II');

W.landOnPlanet(sugar);
assert.strictEqual(W.isLanded, true, 'Player should land on Sugar');
assert.strictEqual(W.activePlanetTab, 'overview', 'Landing opens Overview tab by default');
assert(barPanelEl.classList.contains('hidden'), 'Spaceport Bar panel starts hidden');

// Switch to Spaceport Bar via B hotkey
const bPrevented = pressKey('KeyB', 'b', 66);
assert.strictEqual(bPrevented, true, 'B key while landed must preventDefault');
assert.strictEqual(W.activePlanetTab, 'bar', 'Pressing B while landed must switch to Spaceport Bar tab');
assert(!barPanelEl.classList.contains('hidden'), 'Spaceport Bar panel must be visible');
assert(barTabBtnEl.classList.contains('active'), 'Spaceport Bar tab button must be active');

const barTitle = document.getElementById('bar-title').textContent;
const barDesc = document.getElementById('bar-description').textContent;
assert(barTitle.length > 0, 'Bar must display a bar title');
assert(barDesc.includes('Sugar'), `Bar description on Sugar must mention Sugar (got "${barDesc}")`);
assert.strictEqual(barNewsBtnEl.disabled, false, 'Galactic News button must be enabled');
console.log(`✓ 2. Spaceport Bar opens on settled planet ("${barTitle}") via B hotkey and tab click`);

// Verify unsettled planet gets distinct frontier cantina description
const unsettledInfo = W.getSpaceportBarInfo(pepper2, W.currentSystem);
assert(unsettledInfo.description.includes('Pepper II'), 'Unsettled bar description must mention planet name');
assert.notStrictEqual(unsettledInfo.title, barTitle, 'Unsettled planet must have a different bar title than settled ice port');
console.log(`✓ 3. Unsettled outpost gets distinct bar description ("${unsettledInfo.title}")`);

// 5. Verify galaxy-wide highest & lowest commodity price scanner & news stories
const extremes = W.getGalaxyCommodityExtremes();
assert.strictEqual(extremes.size, goodsMod.GOODS_DATA.length, `Must compute galaxy-wide extremes for all ${goodsMod.GOODS_DATA.length} commodities`);

const stories = W.buildGalacticNewsStories();
assert.strictEqual(stories.length, goodsMod.GOODS_DATA.length * 2, `Must generate both highest and lowest price stories for every commodity (${goodsMod.GOODS_DATA.length * 2})`);
for (const st of stories) {
  assert(st.type === 'high' || st.type === 'low', 'Every story must be a high or low price report');
  assert(st.headline.includes(st.goodName), `Headline must name commodity (${st.headline})`);
  assert(st.body.includes(st.planetName) && st.body.includes(st.systemName), `Body must cite planet & system (${st.body})`);
  assert(st.body.includes(st.price.toLocaleString()), `Body must cite exact price (${st.body})`);
}

// Verify live price extremes dynamically track actual galaxy-wide highs & lows (and prefer in-stock for lows)
const aurumSys = systemsMod.getSystemById('aurum');
const aurumPlanet = aurumSys.planets[0];
const aurumMarket = W.getLivePlanetMarket('aurum', aurumPlanet);
let aurumFood = aurumMarket.find((m) => m.goodId === 'food');
if (!aurumFood) { aurumFood = { goodId: 'food', price: 80, quantity: 0 }; aurumMarket.push(aurumFood); }
aurumFood.price = 9876;
aurumFood.quantity = 0; // Highest-price shortage world with 0 stock must still be reported as galaxy-wide high!

const meridianSys = systemsMod.getSystemById('meridian');
const meridianPlanet = meridianSys.planets[0];
const meridianMarket = W.getLivePlanetMarket('meridian', meridianPlanet);
let meridianFood = meridianMarket.find((m) => m.goodId === 'food');
if (!meridianFood) { meridianFood = { goodId: 'food', price: 80, quantity: 0 }; meridianMarket.push(meridianFood); }
meridianFood.price = 0;
meridianFood.quantity = 0; // Out of stock -> should NOT beat an in-stock bargain!

const heliosSys = systemsMod.getSystemById('helios');
const heliosPlanet = heliosSys.planets[0];
const heliosMarket = W.getLivePlanetMarket('helios', heliosPlanet);
let heliosFood = heliosMarket.find((m) => m.goodId === 'food');
if (!heliosFood) { heliosFood = { goodId: 'food', price: 80, quantity: 50 }; heliosMarket.push(heliosFood); }
heliosFood.price = 3;
heliosFood.quantity = 42; // Lowest in-stock price galaxy-wide!

const updatedStories = W.buildGalacticNewsStories();
const foodHigh = updatedStories.find((s) => s.id === 'high:food');
const foodLow = updatedStories.find((s) => s.id === 'low:food');
assert.strictEqual(foodHigh.planetName, aurumPlanet.name, 'Food high story must pick galaxy-wide highest price planet');
assert.strictEqual(foodHigh.price, 9876, 'Food high story must report exact live peak price (9876 cr)');
assert.strictEqual(foodLow.planetName, heliosPlanet.name, 'Food low story must pick galaxy-wide lowest in-stock planet (skipping 0-stock)');
assert.strictEqual(foodLow.price, 3, 'Food low story must report exact live lowest in-stock price (3 cr)');
console.log(`✓ 4. Live Galactic News tracks exact galaxy-wide highs (${foodHigh.planetName} @ ${foodHigh.price} cr) and in-stock lows (${foodLow.planetName} @ ${foodLow.price} cr) across all ${goodsMod.GOODS_DATA.length} commodities`);

// 6. Test Galactic News button interaction, Read Another Story, Escape/Enter/Close, and Launch cleanup
barNewsBtnEl.click();
assert.strictEqual(W.isReadingNews, true, 'Clicking Galactic News must open news modal');
assert(!newsModalEl.classList.contains('hidden'), 'News modal must become visible');
assert(W.currentNewsStory && W.currentNewsStory.headline.length > 0, 'Must display a live news story');
assert.strictEqual(document.getElementById('news-headline').textContent, W.currentNewsStory.headline);
assert.strictEqual(document.getElementById('news-body').textContent, W.currentNewsStory.body);
assert.strictEqual(global.document.activeElement, newsCloseBtnEl, 'Close button must receive default focus');

const firstStoryId = W.currentNewsStory.id;
newsNextBtnEl.click();
assert.notStrictEqual(W.currentNewsStory.id, firstStoryId, 'Clicking Read Another Story must cycle to a different story');

// Pressing Escape closes news modal without unlanding or pausing
pressKey('Escape', 'Escape', 27);
assert.strictEqual(W.isReadingNews, false, 'Escape must close Galactic News modal');
assert(newsModalEl.classList.contains('hidden'), 'News modal must be hidden after Escape');
assert.strictEqual(W.isLanded, true, 'Closing news modal must keep player landed');
assert.strictEqual(W.isGamePaused, false, 'Closing news modal with Escape must not pause game');

// Re-open and close with Enter (activates focused Close button)
barNewsBtnEl.click();
assert.strictEqual(W.isReadingNews, true);
pressKey('Enter', 'Enter', 13);
assert.strictEqual(W.isReadingNews, false, 'Enter must close Galactic News modal via focused Close button');
assert.strictEqual(W.isLanded, true, 'Closing news modal with Enter must NOT launch the ship');

// Re-open and verify departPlanet closes news modal cleanly
barNewsBtnEl.click();
assert.strictEqual(W.isReadingNews, true);
W.departPlanet();
assert.strictEqual(W.isReadingNews, false, 'Launching from planet must also close news modal');
assert(newsModalEl.classList.contains('hidden'), 'News modal must be hidden after launch');
console.log('✓ 5. Galactic News button, Read Another Story, Escape/Enter/Close, and launch cleanup verified');

console.log('\nALL SPACEPORT BAR & GALACTIC NEWS TESTS PASSED!');
