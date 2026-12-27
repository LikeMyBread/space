'use strict';

// Load external data modules if running in Node.js (e.g. test runner)
const _proc = typeof process !== 'undefined'
  ? process
  : (typeof Function === 'function' ? Function('return typeof process !== "undefined" ? process : null')() : null);

const _req = typeof require !== 'undefined'
  ? require
  : (_proc && _proc.mainModule && typeof _proc.mainModule.require === 'function')
    ? _proc.mainModule.require
    : (_proc && typeof _proc.getBuiltinModule === 'function')
      ? _proc.getBuiltinModule('module').createRequire(_proc.cwd() + '/')
      : null;

if (_req && _proc) {
  try {
    const _path = _req('path');
    const _fs = _req('fs');
    let _baseDir = _path.resolve('data');
    if (!_fs.existsSync(_baseDir)) {
      if (typeof __dirname !== 'undefined') {
        if (_fs.existsSync(_path.resolve(__dirname, 'data'))) {
          _baseDir = _path.resolve(__dirname, 'data');
        } else if (_fs.existsSync(_path.resolve(__dirname, '../data'))) {
          _baseDir = _path.resolve(__dirname, '../data');
        }
      }
    }
    const _loadData = (file) => {
      const mod = _req(_path.resolve(_baseDir, file));
      if (mod && typeof globalThis !== 'undefined') {
        Object.assign(globalThis, mod);
      }
      return mod;
    };
    _loadData('constants.js');
    _loadData('keybindings.js');
    _loadData('weapons.js');
    _loadData('outfits.js');
    _loadData('hulls.js');
    _loadData('engines.js');
    _loadData('planets.js');
    _loadData('paints.js');
    _loadData('assets.js');
  } catch (_e) {}
}

const DEBUG = document.getElementById("debug");
const fpsDisplay = document.getElementById("fps-counter");
const shipCountDisplay = document.getElementById("ship-count");
const spawnBtn = document.getElementById("spawn-btn");
const spawnTenBtn = document.getElementById("spawn-ten-btn");
const cloneBtn = document.getElementById("clone-btn");
const godModeBtn = document.getElementById("god-mode-btn");
const hitboxBtn = document.getElementById("hitbox-btn");
const pivotBtn = document.getElementById("pivot-btn");
const bodySelect = document.getElementById("body-select");
const engineSelect = document.getElementById("engine-select");
const paintSelect = document.getElementById("paint-select");
const strategySelect = document.getElementById("strategy-select");
const pauseDebugFpsDisplay = document.getElementById("pause-debug-fps-counter");
const pauseDebugShipCountDisplay = document.getElementById("pause-debug-ship-count");
const pauseDebugSpawnBtn = document.getElementById("pause-debug-spawn-btn");
const pauseDebugSpawnTenBtn = document.getElementById("pause-debug-spawn-ten-btn");
const pauseDebugCloneBtn = document.getElementById("pause-debug-clone-btn");
const pauseDebugGodModeBtn = document.getElementById("pause-debug-god-mode-btn");
const pauseDebugHitboxBtn = document.getElementById("pause-debug-hitbox-btn");
const pauseDebugPivotBtn = document.getElementById("pause-debug-pivot-btn");
const pauseDebugBodySelect = document.getElementById("pause-debug-body-select");
const pauseDebugEngineSelect = document.getElementById("pause-debug-engine-select");
const pauseDebugPaintSelect = document.getElementById("pause-debug-paint-select");
const pauseDebugStrategySelect = document.getElementById("pause-debug-strategy-select");
const radarCanvas = document.getElementById("radar-canvas");
const radarCtx = radarCanvas ? radarCanvas.getContext("2d") : null;

const targetCanvas = document.getElementById("target-canvas");
const targetCtx = targetCanvas ? targetCanvas.getContext("2d") : null;
const targetIdBadge = document.getElementById("target-id-badge");
const targetHullVal = document.getElementById("target-hull-val");
const targetFactionVal = document.getElementById("target-faction-val");
const targetDistVal = document.getElementById("target-dist-val");
const targetStateVal = document.getElementById("target-state-val");
const targetShieldVal = document.getElementById("target-shield-val");
const targetShieldBar = document.getElementById("target-shield-bar");
const targetArmorVal = document.getElementById("target-armor-val");
const targetArmorBar = document.getElementById("target-armor-bar");

const shieldVal = document.getElementById("shield-val");
const shieldBar = document.getElementById("shield-bar");
const armorVal = document.getElementById("armor-val");
const armorBar = document.getElementById("armor-bar");
const energyVal = document.getElementById("energy-val");
const energyBar = document.getElementById("energy-bar");
const fuelVal = document.getElementById("fuel-val");
const fuelSegmentsContainer = document.getElementById("fuel-segments-container");
const statusHullName = document.getElementById("status-hull-name");
const statusEngineName = document.getElementById("status-engine-name");
const statusSpeedVal = document.getElementById("status-speed-val");
const statusMassVal = document.getElementById("status-mass-val");
const statusSystemName = document.getElementById("status-system-name");
const statusDateVal = document.getElementById("status-date-val");
const statusCreditsVal = document.getElementById("status-credits-val");
const statusCargoVal = document.getElementById("status-cargo-val");
const statusCargoList = document.getElementById("status-cargo-list");

let onTabPressed = null;
let onSelectNearestHostile = null;
let onSelectStellarByIndex = null;
let onInteractPressed = null;
let onLaunchPressed = null;
let onPlanetTabRequested = null;
let onRefuelPressed = null;
let onPauseMapOpened = null;
let onPauseShipOpened = null;
let onPauseDiplomacyOpened = null;
let onPauseDebugOpened = null;
let isLanded = false;
let isHailing = false;
let isRecovering = false;
let isBoarding = false;
let isReadingNews = false;
let isGamePaused = false;
let activePauseTab = 'controls';
let currentLandedPlanet = null;
let currentHailedShip = null;
let currentBoardedShip = null;
let currentNewsStory = null;
let boardingViewMode = 'choice';
let lastRecoveryReport = null;

let notificationTimeout = null;
let notificationFadeTimeout = null;

function showGameNotification(message) {
  const el = document.getElementById("game-notification");
  if (!el) return;

  if (notificationTimeout) {
    clearTimeout(notificationTimeout);
    notificationTimeout = null;
  }
  if (notificationFadeTimeout) {
    clearTimeout(notificationFadeTimeout);
    notificationFadeTimeout = null;
  }

  el.textContent = message;
  el.classList.remove("fade-out");
  el.classList.add("visible");

  notificationTimeout = setTimeout(() => {
    el.classList.remove("visible");
    el.classList.add("fade-out");
    notificationFadeTimeout = setTimeout(() => {
      el.classList.remove("fade-out");
      el.textContent = "";
      notificationFadeTimeout = null;
    }, 800);
    notificationTimeout = null;
  }, 5000);
}

function setPauseTab(tabName) {
  const normalized = tabName === 'map'
    ? 'map'
    : (tabName === 'diplomacy'
        ? 'diplomacy'
        : (tabName === 'ship'
            ? 'ship'
            : (tabName === 'debug' ? 'debug' : 'controls')));
  activePauseTab = normalized;

  const controlsTabBtn = document.getElementById('pause-tab-controls');
  const shipTabBtn = document.getElementById('pause-tab-ship');
  const mapTabBtn = document.getElementById('pause-tab-map');
  const diplomacyTabBtn = document.getElementById('pause-tab-diplomacy');
  const debugTabBtn = document.getElementById('pause-tab-debug');
  const controlsPanel = document.getElementById('pause-panel-controls');
  const shipPanel = document.getElementById('pause-panel-ship');
  const mapPanel = document.getElementById('pause-panel-map');
  const diplomacyPanel = document.getElementById('pause-panel-diplomacy');
  const debugPanel = document.getElementById('pause-panel-debug');
  const pauseModalEl = document.getElementById('pause-modal');
  const pauseContentEl = pauseModalEl && typeof pauseModalEl.querySelector === 'function'
    ? pauseModalEl.querySelector('.pause-modal-content')
    : null;

  if (controlsTabBtn) {
    if (normalized === 'controls') controlsTabBtn.classList.add('active');
    else controlsTabBtn.classList.remove('active');
  }
  if (shipTabBtn) {
    if (normalized === 'ship') shipTabBtn.classList.add('active');
    else shipTabBtn.classList.remove('active');
  }
  if (mapTabBtn) {
    if (normalized === 'map') mapTabBtn.classList.add('active');
    else mapTabBtn.classList.remove('active');
  }
  if (diplomacyTabBtn) {
    if (normalized === 'diplomacy') diplomacyTabBtn.classList.add('active');
    else diplomacyTabBtn.classList.remove('active');
  }
  if (debugTabBtn) {
    if (normalized === 'debug') debugTabBtn.classList.add('active');
    else debugTabBtn.classList.remove('active');
  }
  if (controlsPanel) {
    if (normalized === 'controls') controlsPanel.classList.remove('hidden');
    else controlsPanel.classList.add('hidden');
  }
  if (shipPanel) {
    if (normalized === 'ship') shipPanel.classList.remove('hidden');
    else shipPanel.classList.add('hidden');
  }
  if (mapPanel) {
    if (normalized === 'map') mapPanel.classList.remove('hidden');
    else mapPanel.classList.add('hidden');
  }
  if (diplomacyPanel) {
    if (normalized === 'diplomacy') diplomacyPanel.classList.remove('hidden');
    else diplomacyPanel.classList.add('hidden');
  }
  if (debugPanel) {
    if (normalized === 'debug') debugPanel.classList.remove('hidden');
    else debugPanel.classList.add('hidden');
  }
  if (pauseContentEl && pauseContentEl.classList) {
    if (normalized === 'map') pauseContentEl.classList.add('pause-map-active');
    else pauseContentEl.classList.remove('pause-map-active');
    if (normalized === 'diplomacy') pauseContentEl.classList.add('pause-diplomacy-active');
    else pauseContentEl.classList.remove('pause-diplomacy-active');
  }

  if (normalized === 'ship' && typeof onPauseShipOpened === 'function') {
    onPauseShipOpened();
  }
  if (normalized === 'map' && typeof onPauseMapOpened === 'function') {
    onPauseMapOpened();
  }
  if (normalized === 'diplomacy' && typeof onPauseDiplomacyOpened === 'function') {
    onPauseDiplomacyOpened();
  }
  if (normalized === 'debug' && typeof onPauseDebugOpened === 'function') {
    onPauseDebugOpened();
  }
}

function isElementVisibleInModal(el, modalEl) {
  if (!el || !modalEl) return false;
  if (el.disabled) return false;
  if (typeof modalEl.contains === 'function' && !modalEl.contains(el)) return false;
  let cur = el;
  while (cur && cur !== modalEl) {
    if (cur.classList && typeof cur.classList.contains === 'function' && cur.classList.contains('hidden')) {
      return false;
    }
    cur = cur.parentNode || cur.parentElement || null;
  }
  return true;
}

function activateHighlightedModalButton() {
  let modalEl = null;
  let fallbackBtnId = null;

  if (isGamePaused) {
    modalEl = document.getElementById('pause-modal');
    fallbackBtnId = 'pause-resume-btn';
  } else if (isRecovering) {
    modalEl = document.getElementById('recovery-modal');
    fallbackBtnId = 'recovery-continue-btn';
  } else if (isBoarding) {
    modalEl = document.getElementById('boarding-modal');
    fallbackBtnId = boardingViewMode === 'plunder' ? 'boarding-plunder-close-btn' : 'boarding-undock-btn';
  } else if (isHailing) {
    modalEl = document.getElementById('hail-modal');
    fallbackBtnId = 'hail-close-btn';
  } else if (isReadingNews) {
    modalEl = document.getElementById('news-modal');
    fallbackBtnId = 'news-close-btn';
  } else if (isLanded) {
    modalEl = document.getElementById('planet-modal');
    fallbackBtnId = 'planet-depart-btn';
  } else {
    return false;
  }

  const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
  const activeTag = activeEl && activeEl.tagName ? activeEl.tagName.toLowerCase() : '';
  if (activeEl && activeTag === 'button' && isElementVisibleInModal(activeEl, modalEl)) {
    if (typeof activeEl.click === 'function') {
      activeEl.click();
      return true;
    }
  }

  const fallbackBtn = fallbackBtnId ? document.getElementById(fallbackBtnId) : null;
  if (fallbackBtn && !fallbackBtn.disabled && !(fallbackBtn.classList && fallbackBtn.classList.contains('hidden'))) {
    if (typeof fallbackBtn.click === 'function') {
      fallbackBtn.click();
      return true;
    }
  }

  return false;
}

function focusDefaultModalButton(btnId) {
  const btn = document.getElementById(btnId);
  if (btn && !btn.disabled && typeof btn.focus === 'function') {
    btn.focus();
  }
}

function pauseGame(tabName = 'controls') {
  isGamePaused = true;
  for (const k in keyState) {
    keyState[k] = false;
  }
  resetTouchControls();
  const modal = document.getElementById('pause-modal');
  if (modal) {
    modal.classList.remove('hidden');
  }
  setPauseTab(tabName);
  focusDefaultModalButton('pause-resume-btn');
}

function unpauseGame() {
  isGamePaused = false;
  for (const k in keyState) {
    keyState[k] = false;
  }
  const modal = document.getElementById('pause-modal');
  if (modal) {
    modal.classList.add('hidden');
  }
  if (isLanded) {
    focusDefaultModalButton('planet-depart-btn');
  }
}

function togglePause(tabName = 'controls') {
  if (isGamePaused) {
    unpauseGame();
  } else {
    pauseGame(tabName);
  }
}

function closeHailModal() {
  isHailing = false;
  currentHailedShip = null;
  for (const k in keyState) {
    keyState[k] = false;
  }
  const modal = document.getElementById('hail-modal');
  if (modal) {
    modal.classList.add('hidden');
  }
}

function closeRecoveryModal() {
  isRecovering = false;
  for (const k in keyState) {
    keyState[k] = false;
  }
  const modal = document.getElementById('recovery-modal');
  if (modal) {
    modal.classList.add('hidden');
  }
}

function closeBoardingModal() {
  isBoarding = false;
  currentBoardedShip = null;
  boardingViewMode = 'choice';
  for (const k in keyState) {
    keyState[k] = false;
  }
  const modal = document.getElementById('boarding-modal');
  if (modal) {
    modal.classList.add('hidden');
  }
}

function closeNewsModal() {
  isReadingNews = false;
  for (const k in keyState) {
    keyState[k] = false;
  }
  const modal = document.getElementById('news-modal');
  if (modal) {
    modal.classList.add('hidden');
  }
}

if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'isLanded', {
    get: () => isLanded,
    set: (val) => { isLanded = val; },
    configurable: true
  });
  Object.defineProperty(window, 'isHailing', {
    get: () => isHailing,
    set: (val) => { isHailing = val; },
    configurable: true
  });
  Object.defineProperty(window, 'isRecovering', {
    get: () => isRecovering,
    set: (val) => { isRecovering = !!val; },
    configurable: true
  });
  Object.defineProperty(window, 'isBoarding', {
    get: () => isBoarding,
    set: (val) => { isBoarding = !!val; },
    configurable: true
  });
  Object.defineProperty(window, 'isReadingNews', {
    get: () => isReadingNews,
    set: (val) => { isReadingNews = !!val; },
    configurable: true
  });
  Object.defineProperty(window, 'currentNewsStory', {
    get: () => currentNewsStory,
    configurable: true
  });
  Object.defineProperty(window, 'currentBoardedShip', {
    get: () => currentBoardedShip,
    set: (val) => { currentBoardedShip = val; },
    configurable: true
  });
  Object.defineProperty(window, 'boardingViewMode', {
    get: () => boardingViewMode,
    configurable: true
  });
  Object.defineProperty(window, 'lastRecoveryReport', {
    get: () => lastRecoveryReport,
    configurable: true
  });
  Object.defineProperty(window, 'currentHailedShip', {
    get: () => currentHailedShip,
    set: (val) => { currentHailedShip = val; },
    configurable: true
  });
  Object.defineProperty(window, 'isGamePaused', {
    get: () => isGamePaused,
    set: (val) => { isGamePaused = val; },
    configurable: true
  });
  Object.defineProperty(window, 'activePauseTab', {
    get: () => activePauseTab,
    set: (val) => { setPauseTab(val); },
    configurable: true
  });
  Object.defineProperty(window, 'currentLandedPlanet', {
    get: () => currentLandedPlanet,
    set: (val) => { currentLandedPlanet = val; },
    configurable: true
  });
  window.showGameNotification = showGameNotification;
  window.activateHighlightedModalButton = activateHighlightedModalButton;
  window.setPauseTab = setPauseTab;
  window.pauseGame = pauseGame;
  window.unpauseGame = unpauseGame;
  window.togglePause = togglePause;
  window.closeHailModal = closeHailModal;
  window.closeNewsModal = closeNewsModal;
}

const GAME_WIDTH = typeof globalThis.GAME_WIDTH !== 'undefined' ? globalThis.GAME_WIDTH : 1000;
const GAME_HEIGHT = typeof globalThis.GAME_HEIGHT !== 'undefined' ? globalThis.GAME_HEIGHT : 600;
let viewportWidth = GAME_WIDTH;
let viewportHeight = GAME_HEIGHT;

function getViewportDimensions() {
  const container = document.getElementById("game-container");
  const w = (container && typeof container.clientWidth === 'number' && container.clientWidth > 0)
    ? Math.round(container.clientWidth)
    : viewportWidth;
  const h = (container && typeof container.clientHeight === 'number' && container.clientHeight > 0)
    ? Math.round(container.clientHeight)
    : viewportHeight;
  return { width: w, height: h };
}

function getCameraOffset() {
  return {
    x: (viewportWidth - GAME_WIDTH) / 2,
    y: (viewportHeight - GAME_HEIGHT) / 2,
  };
}

function getViewportBounds() {
  const cam = getCameraOffset();
  return {
    minX: -cam.x,
    maxX: GAME_WIDTH + cam.x,
    minY: -cam.y,
    maxY: GAME_HEIGHT + cam.y,
    width: viewportWidth,
    height: viewportHeight,
  };
}

function applyCameraOffset() {
  if (app && app.stage) {
    const cam = getCameraOffset();
    if (app.stage.position && typeof app.stage.position.set === 'function') {
      app.stage.position.set(cam.x, cam.y);
    } else {
      app.stage.x = cam.x;
      app.stage.y = cam.y;
    }
  }
}
const OFFSCREEN = typeof globalThis.OFFSCREEN !== 'undefined' ? globalThis.OFFSCREEN : 100;
const PIXELS_PER_METER = typeof globalThis.PIXELS_PER_METER !== 'undefined' ? globalThis.PIXELS_PER_METER : 1;
const SIM_TIME_PER_REAL_SEC = typeof globalThis.SIM_TIME_PER_REAL_SEC !== 'undefined' ? globalThis.SIM_TIME_PER_REAL_SEC : 3.6;
const STANDOFF_RANGE_MULT = typeof globalThis.STANDOFF_RANGE_MULT !== 'undefined' ? globalThis.STANDOFF_RANGE_MULT : 1.05;
const JOUST_ATTACK_RANGE_MULT = typeof globalThis.JOUST_ATTACK_RANGE_MULT !== 'undefined' ? globalThis.JOUST_ATTACK_RANGE_MULT : 1.05;
const COMBAT_RETARGET_AVG_INTERVAL_SEC = typeof globalThis.COMBAT_RETARGET_AVG_INTERVAL_SEC !== 'undefined' ? globalThis.COMBAT_RETARGET_AVG_INTERVAL_SEC : 60;
const PLAYER_PROVOCATION_SHIELD_FRACTION = typeof globalThis.PLAYER_PROVOCATION_SHIELD_FRACTION !== 'undefined' ? globalThis.PLAYER_PROVOCATION_SHIELD_FRACTION : 0.1;
const TURN_RATE = typeof globalThis.TURN_RATE !== 'undefined' ? globalThis.TURN_RATE : 0.04; // rad/frame
const ACCEL_LIMIT = typeof globalThis.ACCEL_LIMIT !== 'undefined' ? globalThis.ACCEL_LIMIT : 5; // seconds
const FORMATION_DISTANCE = typeof globalThis.FORMATION_DISTANCE !== 'undefined' ? globalThis.FORMATION_DISTANCE : 100; // px
const DISABLED_ARMOR_THRESHOLD = typeof globalThis.DISABLED_ARMOR_THRESHOLD !== 'undefined' ? globalThis.DISABLED_ARMOR_THRESHOLD : 0.2; // 20% armor threshold for disabling ships
const DEFAULT_MAX_SHIELD = typeof globalThis.DEFAULT_MAX_SHIELD !== 'undefined' ? globalThis.DEFAULT_MAX_SHIELD : 100;
const DEFAULT_SHIELD_REGEN_RATE = typeof globalThis.DEFAULT_SHIELD_REGEN_RATE !== 'undefined' ? globalThis.DEFAULT_SHIELD_REGEN_RATE : 1; // points per second
const PIVOT_SIZE = typeof globalThis.PIVOT_SIZE !== 'undefined' ? globalThis.PIVOT_SIZE : 3; // px - size of pivot highlight for high-res visibility
const PIVOT_HALF = typeof globalThis.PIVOT_HALF !== 'undefined' ? globalThis.PIVOT_HALF : Math.floor(PIVOT_SIZE / 2);
const LANDING_SPEED_LIMIT = typeof globalThis.LANDING_SPEED_LIMIT !== 'undefined' ? globalThis.LANDING_SPEED_LIMIT : 10;
const WORMHOLE_DISTANCE = typeof globalThis.WORMHOLE_DISTANCE !== 'undefined' ? globalThis.WORMHOLE_DISTANCE : 10000;
const WORMHOLE_DISTANCE_SCATTER = typeof globalThis.WORMHOLE_DISTANCE_SCATTER !== 'undefined' ? globalThis.WORMHOLE_DISTANCE_SCATTER : 800;
const WORMHOLE_ANGLE_SCATTER = typeof globalThis.WORMHOLE_ANGLE_SCATTER !== 'undefined' ? globalThis.WORMHOLE_ANGLE_SCATTER : 0.06;
const WORMHOLE_RADIUS = typeof globalThis.WORMHOLE_RADIUS !== 'undefined' ? globalThis.WORMHOLE_RADIUS : 100;
const WORMHOLE_FUEL_COST = typeof globalThis.WORMHOLE_FUEL_COST !== 'undefined' ? globalThis.WORMHOLE_FUEL_COST : 1;
const WORMHOLE_CULL_MARGIN = typeof globalThis.WORMHOLE_CULL_MARGIN !== 'undefined' ? globalThis.WORMHOLE_CULL_MARGIN : 160;
const STARTING_CREDITS = typeof globalThis.STARTING_CREDITS !== 'undefined' ? globalThis.STARTING_CREDITS : 2000;
const DEFAULT_FUEL_PRICE = typeof globalThis.DEFAULT_FUEL_PRICE !== 'undefined' ? globalThis.DEFAULT_FUEL_PRICE : 60;
const DEFAULT_PLAYER_SHIP_NAME = typeof globalThis.DEFAULT_PLAYER_SHIP_NAME !== 'undefined' ? globalThis.DEFAULT_PLAYER_SHIP_NAME : 'SS Wanderer';
const CREW_DAILY_WAGE = typeof globalThis.CREW_DAILY_WAGE !== 'undefined' ? globalThis.CREW_DAILY_WAGE : 100;
const ESCORT_HIRE_FEE_RATIO = typeof globalThis.ESCORT_HIRE_FEE_RATIO !== 'undefined' ? globalThis.ESCORT_HIRE_FEE_RATIO : 0.05;
const ESCORT_DAILY_FEE_RATIO = typeof globalThis.ESCORT_DAILY_FEE_RATIO !== 'undefined' ? globalThis.ESCORT_DAILY_FEE_RATIO : 0.005;
const MAX_NPC_FLEET_ESCORTS = typeof globalThis.MAX_NPC_FLEET_ESCORTS !== 'undefined' ? globalThis.MAX_NPC_FLEET_ESCORTS : 4;
const GALACTIC_START_YEAR = typeof globalThis.GALACTIC_START_YEAR !== 'undefined' ? globalThis.GALACTIC_START_YEAR : 2943;
const GALACTIC_START_MONTH = typeof globalThis.GALACTIC_START_MONTH !== 'undefined' ? globalThis.GALACTIC_START_MONTH : 3;
const GALACTIC_START_DAY = typeof globalThis.GALACTIC_START_DAY !== 'undefined' ? globalThis.GALACTIC_START_DAY : 30;
const GALACTIC_MONTH_NAMES = typeof globalThis.GALACTIC_MONTH_NAMES !== 'undefined'
  ? globalThis.GALACTIC_MONTH_NAMES
  : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const _importedIsMerchantHullClass = typeof globalThis.isMerchantHullClass === 'function' ? globalThis.isMerchantHullClass : null;
const _importedGenerateShipName = typeof globalThis.generateShipName === 'function' ? globalThis.generateShipName : null;
const MERCHANT_HULL_CLASSES_LOCAL = Array.isArray(globalThis.MERCHANT_HULL_CLASSES)
  ? globalThis.MERCHANT_HULL_CLASSES
  : ['Utility', 'Courier', 'Light Freighter', 'Light Shuttle'];
const usedShipNames = new Set();

function isMerchantHullClassLocal(hullClass) {
  if (_importedIsMerchantHullClass) return _importedIsMerchantHullClass(hullClass);
  return typeof hullClass === 'string' && MERCHANT_HULL_CLASSES_LOCAL.includes(hullClass);
}

function isMerchantHull(hull) {
  return !!(hull && isMerchantHullClassLocal(hull.hullClass));
}

function getHullCrew(hullOrShipOrRecord) {
  if (!hullOrShipOrRecord) return 1;
  if (hullOrShipOrRecord.data && hullOrShipOrRecord.data.hull) {
    const c = hullOrShipOrRecord.data.hull.crew;
    return Math.max(1, Math.round(c != null ? Number(c) : 1));
  }
  if (hullOrShipOrRecord.hull && typeof hullOrShipOrRecord.hull === 'object') {
    const c = hullOrShipOrRecord.hull.crew;
    return Math.max(1, Math.round(c != null ? Number(c) : 1));
  }
  if (hullOrShipOrRecord.crew != null) {
    return Math.max(1, Math.round(Number(hullOrShipOrRecord.crew) || 1));
  }
  const hName = typeof hullOrShipOrRecord === 'string'
    ? hullOrShipOrRecord
    : (hullOrShipOrRecord.hullName || hullOrShipOrRecord.name || null);
  if (hName && typeof HULLS_DATA !== 'undefined' && Array.isArray(HULLS_DATA)) {
    const found = HULLS_DATA.find((h) => h && h.name === hName);
    if (found && found.crew != null) return Math.max(1, Math.round(Number(found.crew) || 1));
  }
  return 1;
}

function getLeadShipCrewWage(shipOrRecord) {
  return Math.max(0, getHullCrew(shipOrRecord) - 1) * CREW_DAILY_WAGE;
}

function generateIdealGunsPerCargo() {
  // Varied across NPCs: guns per 1,000 kg of pooled fleet cargo capacity (0.25 .. 1.40)
  return Math.round((0.25 + Math.random() * 1.15) * 100) / 100;
}

function getShipGunCount(shipOrRecordOrHull) {
  if (!shipOrRecordOrHull) return 0;
  const d = shipOrRecordOrHull.data ? shipOrRecordOrHull.data : shipOrRecordOrHull;
  if (Array.isArray(d.weapons)) return d.weapons.length;
  if (d.hull && Array.isArray(d.hull.hardpoints)) return d.hull.hardpoints.length;
  if (Array.isArray(d.hardpoints)) return d.hardpoints.length;
  if (d.hullName && typeof HULLS_DATA !== 'undefined' && Array.isArray(HULLS_DATA)) {
    const found = HULLS_DATA.find((h) => h && h.name === d.hullName);
    if (found && Array.isArray(found.hardpoints)) return found.hardpoints.length;
  }
  return 0;
}

function isMerchantShip(ship) {
  return !!(
    ship &&
    ship.data &&
    !ship.data.isPlayer &&
    ship.data.escortOwnerId == null &&
    isMerchantHull(ship.data.hull)
  );
}

function isShipDockingTransition(ship) {
  const act = ship && ship.data && ship.data.tradeState ? ship.data.tradeState.activity : null;
  return act === 'LANDING' || act === 'TAKING_OFF';
}

function generateShipNameLocal(hullClass) {
  if (_importedGenerateShipName) {
    return _importedGenerateShipName(hullClass, usedShipNames);
  }
  const prefix = isMerchantHullClassLocal(hullClass) ? 'MV' : 'ISV';
  const fallbackNames = ['Starling', 'Meridian', 'Horizon', 'Venture', 'Kestrel', 'Finch', 'Courier', 'Drift'];
  for (let i = 0; i < 32; i++) {
    const candidate = `${prefix} ${fallbackNames[Math.floor(Math.random() * fallbackNames.length)]} ${Math.floor(10 + Math.random() * 89)}`;
    if (!usedShipNames.has(candidate)) {
      usedShipNames.add(candidate);
      return candidate;
    }
  }
  const unique = `${prefix} Vessel ${usedShipNames.size + 1}`;
  usedShipNames.add(unique);
  return unique;
}

function createInitialTradeState(overrides = null) {
  return {
    activity: 'IN_FLIGHT', // 'IN_FLIGHT' | 'LANDING' | 'LANDED' | 'TAKING_OFF' | 'JUMPING'
    landAnimProgress: 0,
    landOffsetX: 0,
    landOffsetY: 0,
    landedPlanetName: null,
    pausedUntilDay: null,
    pendingAction: null, // null | 'TAKE_OFF' | 'EMERGE_FROM_WORMHOLE'
    pendingJumpFromSystemId: null,
    plan: null,
    ...(overrides || {}),
  };
}

let galacticDateObj = new Date(Date.UTC(GALACTIC_START_YEAR, GALACTIC_START_MONTH - 1, GALACTIC_START_DAY));
let galacticDayCount = 0;
let onGalacticDayAdvancedHook = null;

function formatGalacticDate(dateObj = galacticDateObj) {
  const d = dateObj instanceof Date ? dateObj : galacticDateObj;
  const year = d.getUTCFullYear();
  const monthName = GALACTIC_MONTH_NAMES[d.getUTCMonth()] || 'Jan';
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `GD ${year}-${monthName}-${day}`;
}

function getGalacticDate() {
  return formatGalacticDate(galacticDateObj);
}

function getGalacticDayCount() {
  return galacticDayCount;
}

function updateGalacticDateUI() {
  const dateStr = getGalacticDate();
  const el = statusDateVal || document.getElementById("status-date-val");
  if (el) {
    el.textContent = dateStr;
  }
  return dateStr;
}

function advanceGalacticDate(days = 1) {
  const deltaDays = Math.trunc(days);
  if (Number.isFinite(deltaDays) && deltaDays !== 0) {
    galacticDateObj.setUTCDate(galacticDateObj.getUTCDate() + deltaDays);
    galacticDayCount += deltaDays;
    if (deltaDays > 0 && typeof onGalacticDayAdvancedHook === 'function') {
      onGalacticDayAdvancedHook(deltaDays, galacticDayCount);
    }
  }
  return updateGalacticDateUI();
}
const WRAPAROUND_RADIUS = typeof globalThis.WRAPAROUND_RADIUS !== 'undefined' ? globalThis.WRAPAROUND_RADIUS : (159 * 159);
const WRAPAROUND_RADIUS_SQ = typeof globalThis.WRAPAROUND_RADIUS_SQ !== 'undefined' ? globalThis.WRAPAROUND_RADIUS_SQ : (WRAPAROUND_RADIUS * WRAPAROUND_RADIUS);
let showHitboxes = false;
let showPivots = false;

/**
 * Spatial wraparound around an origin (player position) using squared-distance comparison
 * to avoid square roots on every frame and every normal boundary crossing.
 * Conserves object velocity and momentum (only position is warped to the opposite side).
 */
function wrapPositionAroundOrigin(posObj, originX, originY, radiusSq = WRAPAROUND_RADIUS_SQ) {
  if (!posObj) return false;
  const dx = posObj.x - originX;
  const dy = posObj.y - originY;
  const distSq = dx * dx + dy * dy;
  if (distSq <= radiusSq) return false;

  if (distSq <= radiusSq * 1.02) {
    // Zero-sqrt circle-inversion reflection: maps R + delta -> -(R - delta) strictly inside R
    const scale = -radiusSq / distSq;
    posObj.x = originX + dx * scale;
    posObj.y = originY + dy * scale;
  } else {
    // Fallback for objects placed far outside the boundary: place right inside the opposite edge
    const radius = radiusSq === WRAPAROUND_RADIUS_SQ ? WRAPAROUND_RADIUS : Math.sqrt(radiusSq);
    const dist = Math.sqrt(distSq);
    const scale = -(radius - 1) / dist;
    posObj.x = originX + dx * scale;
    posObj.y = originY + dy * scale;
  }
  return true;
}

function evalAntipodalWrapDist(theta, ax, ay, bx, by, radius) {
  const ex = radius * Math.cos(theta);
  const ey = radius * Math.sin(theta);
  return Math.hypot(ex - ax, ey - ay) + Math.hypot(bx + ex, by + ey);
}

/**
 * Computes the shortest path vector from (fromX, fromY) to (toX, toY) considering both
 * the direct Euclidean path and wrapping around the circular boundary of radius R centered
 * at (originX, originY).
 *
 * When directDistSq <= R^2, the triangle inequality guarantees directDist <= wrapDist,
 * so the wraparound search is skipped completely.
 */
function getShortestWrappedVector(fromX, fromY, toX, toY, originX, originY, radius = WRAPAROUND_RADIUS) {
  const directDx = toX - fromX;
  const directDy = toY - fromY;
  const directDistSq = directDx * directDx + directDy * directDy;
  const radiusSq = radius === WRAPAROUND_RADIUS ? WRAPAROUND_RADIUS_SQ : (radius * radius);

  if (directDistSq <= radiusSq || originX == null || originY == null) {
    return {
      dx: directDx,
      dy: directDy,
      dist: Math.sqrt(directDistSq),
      distSq: directDistSq,
      wrapped: false,
      edgeX: null,
      edgeY: null,
    };
  }

  const directDist = Math.sqrt(directDistSq);
  const ax = fromX - originX;
  const ay = fromY - originY;
  const bx = toX - originX;
  const by = toY - originY;

  const ra = Math.hypot(ax, ay);
  const rb = Math.hypot(bx, by);
  const wa = 1 / Math.max(1, radius - ra);
  const wb = 1 / Math.max(1, radius - rb);

  const candidates = [
    Math.atan2(wa * ay - wb * by, wa * ax - wb * bx),
    Math.atan2(ay - by, ax - bx),
    Math.atan2(ay, ax),
    Math.atan2(-by, -bx),
  ];

  let bestTheta = candidates[0];
  let bestDist = evalAntipodalWrapDist(bestTheta, ax, ay, bx, by, radius);
  for (let i = 1; i < candidates.length; i++) {
    const d = evalAntipodalWrapDist(candidates[i], ax, ay, bx, by, radius);
    if (d < bestDist) {
      bestDist = d;
      bestTheta = candidates[i];
    }
  }

  // Monotonic coordinate refinement on boundary angle
  let step = 0.25;
  for (let iter = 0; iter < 10; iter++) {
    const dLeft = evalAntipodalWrapDist(bestTheta - step, ax, ay, bx, by, radius);
    const dRight = evalAntipodalWrapDist(bestTheta + step, ax, ay, bx, by, radius);
    if (dLeft < bestDist) {
      bestDist = dLeft;
      bestTheta -= step;
    } else if (dRight < bestDist) {
      bestDist = dRight;
      bestTheta += step;
    } else {
      step *= 0.5;
    }
  }

  if (bestDist < directDist) {
    const ex = radius * Math.cos(bestTheta);
    const ey = radius * Math.sin(bestTheta);
    const edgeX = originX + ex;
    const edgeY = originY + ey;
    const sx = edgeX - fromX;
    const sy = edgeY - fromY;
    const sLen = Math.hypot(sx, sy);
    const ux = sLen > 1e-4 ? sx / sLen : ex / radius;
    const uy = sLen > 1e-4 ? sy / sLen : ey / radius;
    return {
      dx: ux * bestDist,
      dy: uy * bestDist,
      dist: bestDist,
      distSq: bestDist * bestDist,
      wrapped: true,
      edgeX,
      edgeY,
    };
  }

  return {
    dx: directDx,
    dy: directDy,
    dist: directDist,
    distSq: directDistSq,
    wrapped: false,
    edgeX: null,
    edgeY: null,
  };
}

/**
 * Shortest squared distance considering wraparound. Avoids Math.sqrt whenever directDistSq <= R^2.
 */
function getShortestWrappedDistSq(fromX, fromY, toX, toY, originX, originY, radius = WRAPAROUND_RADIUS) {
  const directDx = toX - fromX;
  const directDy = toY - fromY;
  const directDistSq = directDx * directDx + directDy * directDy;
  const radiusSq = radius === WRAPAROUND_RADIUS ? WRAPAROUND_RADIUS_SQ : (radius * radius);
  if (directDistSq <= radiusSq || originX == null || originY == null) {
    return directDistSq;
  }
  return getShortestWrappedVector(fromX, fromY, toX, toY, originX, originY, radius).distSq;
}

// Radar exponential display constants and mapping function
// Maps distances 0..4000m continuously using an exponential/logarithmic curve.
// Ring distances: 500m (innermost), 1000m, 2000m, and 4000m (outermost ring).
// Contacts at 4000m+ are clamped to the outermost ring via a separate check.
const RADAR_MAX_DIST = typeof globalThis.RADAR_MAX_DIST !== 'undefined' ? globalThis.RADAR_MAX_DIST : 4000;
const RADAR_LOG_K = typeof globalThis.RADAR_LOG_K !== 'undefined' ? globalThis.RADAR_LOG_K : 500;
const RADAR_LOG_NORM = typeof globalThis.RADAR_LOG_NORM !== 'undefined' ? globalThis.RADAR_LOG_NORM : (1 / Math.log1p(RADAR_MAX_DIST / RADAR_LOG_K));
const RADAR_RINGS = typeof globalThis.RADAR_RINGS !== 'undefined' ? globalThis.RADAR_RINGS : [500, 1000, 2000, 4000];
const RADAR_RADIUS = typeof globalThis.RADAR_RADIUS !== 'undefined' ? globalThis.RADAR_RADIUS : 86;
const RADAR_MAX_R = typeof globalThis.RADAR_MAX_R !== 'undefined' ? globalThis.RADAR_MAX_R : 83;
const RADAR_CANVAS_SIZE = (RADAR_RADIUS + 2) * 2; // 176px circular scope canvas

function getRadarRadiusFraction(dist) {
  if (dist <= 0) return 0;
  if (dist >= RADAR_MAX_DIST) return 1.0;
  return Math.log1p(dist / RADAR_LOG_K) * RADAR_LOG_NORM;
}

function getRadarDotPosition(targetShip, playerShip) {
  if (!targetShip || !targetShip.sprite || !playerShip || !playerShip.sprite) return null;
  const width = (radarCanvas && radarCanvas.width) ? radarCanvas.width : RADAR_CANVAS_SIZE;
  const height = (radarCanvas && radarCanvas.height) ? radarCanvas.height : RADAR_CANVAS_SIZE;
  const cx = width / 2;
  const cy = height / 2;
  const maxR = RADAR_MAX_R; // Scope radius 86 minus margin 3

  const dx = targetShip.sprite.x - playerShip.sprite.x;
  const dy = targetShip.sprite.y - playerShip.sprite.y;
  const dist = Math.hypot(dx, dy);

  let r;
  if (dist >= RADAR_MAX_DIST) {
    r = maxR;
  } else if (dist <= 0) {
    r = 0;
  } else {
    r = maxR * getRadarRadiusFraction(dist);
  }

  const scaleR = dist > 0 ? (r / dist) : 0;
  return {
    rx: cx + dx * scaleR,
    ry: cy + dy * scaleR,
  };
}

if (typeof window !== 'undefined') {
  window.getRadarRadiusFraction = getRadarRadiusFraction;
  window.getRadarDotPosition = getRadarDotPosition;
  window.RADAR_RINGS = RADAR_RINGS;
  window.RADAR_MAX_DIST = RADAR_MAX_DIST;
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomChoice(choices) {
  return choices[randomInt(0, choices.length - 1)];
}

function normalizeAngle(angle) {
  while (angle > Math.PI) angle -= 2 * Math.PI;
  while (angle < -Math.PI) angle += 2 * Math.PI;
  return angle;
}

const keyState = {};

const DEFAULT_KEYBINDINGS = (typeof globalThis.DEFAULT_KEYBINDINGS !== 'undefined') ? globalThis.DEFAULT_KEYBINDINGS : null;
const GAME_KEYS = (typeof globalThis.GAME_KEYS !== 'undefined') ? globalThis.GAME_KEYS : new Set([
  'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight',
  'ShiftLeft', 'ShiftRight',
  'Space', ' ', 'space',
  'arrowup', 'arrowleft', 'arrowdown', 'arrowright',
  'shift'
]);

function getNumberKeyIndex(event) {
  if (!event) return -1;
  const code = event.code || '';
  const key = event.key || '';
  const kc = event.keyCode;
  let digit = -1;
  if (/^Digit([0-9])$/.test(code)) {
    digit = Number(code.slice(5));
  } else if (/^Numpad([0-9])$/.test(code)) {
    digit = Number(code.slice(6));
  } else if (/^[0-9]$/.test(key)) {
    digit = Number(key);
  } else if (kc >= 48 && kc <= 57) {
    digit = kc - 48;
  } else if (kc >= 96 && kc <= 105) {
    digit = kc - 96;
  }
  if (digit === -1) return -1;
  return digit === 0 ? 9 : digit - 1;
}

function toggleControlsPanel() {
  const panel = document.getElementById('controls-panel');
  if (!panel || !panel.classList) return false;
  const nowHidden = panel.classList.toggle('hidden');
  return !nowHidden;
}

function handleKeydown(event) {
  if (!event || !event.target) return;
  const tag = event.target.tagName ? event.target.tagName.toLowerCase() : '';
  // Make sure keys can still be inputted if a form or dropdown is focused.
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || event.target.isContentEditable) return;

  const code = event.code;
  const key = event.key ? event.key.toLowerCase() : '';
  const hasModifier = !!(event.ctrlKey || event.metaKey || event.altKey);

  // Developer debug toggle: backtick (`) shows or hides the bottom controls panel
  if (!hasModifier && (code === 'Backquote' || key === '`' || event.keyCode === 192)) {
    event.preventDefault();
    toggleControlsPanel();
    return;
  }

  // When ship recovery modal is open, Escape or Enter closes it and other inputs are blocked
  if (isRecovering && !isGamePaused) {
    if (code === 'Escape' || key === 'escape' || event.keyCode === 27) {
      event.preventDefault();
      closeRecoveryModal();
      return;
    }
    if (code === 'Enter' || code === 'NumpadEnter' || key === 'enter' || event.keyCode === 13) {
      event.preventDefault();
      activateHighlightedModalButton();
      return;
    }
    return;
  }

  // When boarding/repair docking modal is open, Escape or Enter closes/activates and other inputs are blocked
  if (isBoarding && !isGamePaused) {
    if (code === 'Escape' || key === 'escape' || event.keyCode === 27) {
      event.preventDefault();
      closeBoardingModal();
      return;
    }
    if (code === 'Enter' || code === 'NumpadEnter' || key === 'enter' || event.keyCode === 13) {
      event.preventDefault();
      activateHighlightedModalButton();
      return;
    }
    return;
  }

  // When hail modal is open, Escape or Enter closes it and other inputs are blocked
  if (isHailing && !isGamePaused) {
    if (code === 'Escape' || key === 'escape' || event.keyCode === 27) {
      event.preventDefault();
      closeHailModal();
      return;
    }
    if (code === 'Enter' || code === 'NumpadEnter' || key === 'enter' || event.keyCode === 13) {
      event.preventDefault();
      activateHighlightedModalButton();
      return;
    }
    return;
  }

  // When Galactic News modal is open, Escape closes it and Enter activates its highlighted button
  if (isReadingNews && !isGamePaused) {
    if (code === 'Escape' || key === 'escape' || event.keyCode === 27) {
      event.preventDefault();
      closeNewsModal();
      return;
    }
    if (code === 'Enter' || code === 'NumpadEnter' || key === 'enter' || event.keyCode === 13) {
      event.preventDefault();
      activateHighlightedModalButton();
      return;
    }
    return;
  }

  // Escape or P pauses or unpauses the game equivalently
  if (
    code === 'Escape' || key === 'escape' || event.keyCode === 27 ||
    (!hasModifier && (code === 'KeyP' || key === 'p' || event.keyCode === 80))
  ) {
    event.preventDefault();
    togglePause('controls');
    return;
  }

  // M opens the pause screen directly to the Galaxy Map tab (in flight or on a planet),
  // switches to Map tab if paused on Controls, or closes if already on Map
  if (!hasModifier && (code === 'KeyM' || key === 'm' || event.keyCode === 77)) {
    event.preventDefault();
    if (isGamePaused) {
      if (activePauseTab === 'map') {
        unpauseGame();
      } else {
        setPauseTab('map');
      }
    } else {
      pauseGame('map');
    }
    return;
  }

  // Return/Enter activates the highlighted button in an active UI window (Pause or Planet modal)
  if (code === 'Enter' || code === 'NumpadEnter' || key === 'enter' || event.keyCode === 13) {
    if (isGamePaused || isLanded) {
      event.preventDefault();
      activateHighlightedModalButton();
      return;
    }
  }

  // When paused, block all planet and flight/combat inputs
  if (isGamePaused) {
    return;
  }

  // Planet UI window hotkeys when landed
  if (isLanded) {
    if (!hasModifier && (code === 'KeyT' || key === 't' || event.keyCode === 84)) {
      event.preventDefault();
      if (typeof onPlanetTabRequested === 'function') {
        onPlanetTabRequested('trade');
      }
      return;
    }
    if (!hasModifier && (code === 'KeyO' || key === 'o' || event.keyCode === 79)) {
      event.preventDefault();
      if (typeof onPlanetTabRequested === 'function') {
        onPlanetTabRequested('overview');
      }
      return;
    }
    if (!hasModifier && (code === 'KeyF' || key === 'f' || event.keyCode === 70)) {
      event.preventDefault();
      if (typeof onPlanetTabRequested === 'function') {
        onPlanetTabRequested('outfitter');
      }
      return;
    }
    if (!hasModifier && (code === 'KeyS' || key === 's' || event.keyCode === 83)) {
      event.preventDefault();
      if (typeof onPlanetTabRequested === 'function') {
        onPlanetTabRequested('shipyard');
      }
      return;
    }
    if (!hasModifier && (code === 'KeyB' || key === 'b' || event.keyCode === 66)) {
      event.preventDefault();
      if (typeof onPlanetTabRequested === 'function') {
        onPlanetTabRequested('bar');
      }
      return;
    }
    if (!hasModifier && (code === 'KeyL' || key === 'l' || event.keyCode === 76)) {
      event.preventDefault();
      if (typeof onLaunchPressed === 'function') {
        onLaunchPressed();
      }
      return;
    }
    if (!hasModifier && (code === 'KeyR' || key === 'r' || event.keyCode === 82)) {
      event.preventDefault();
      if (typeof onRefuelPressed === 'function') {
        onRefuelPressed();
      }
      return;
    }
    return;
  }

  if (code === 'Tab' || key === 'tab' || event.keyCode === 9) {
    event.preventDefault();
    if (typeof onTabPressed === 'function') {
      onTabPressed(event.shiftKey);
    }
    return;
  }

  // Number keys (1-9, 0) in flight target stellar objects (planets & wormholes) by index
  if (!hasModifier) {
    const stellarIndex = getNumberKeyIndex(event);
    if (stellarIndex !== -1) {
      event.preventDefault();
      if (typeof onSelectStellarByIndex === 'function') {
        onSelectStellarByIndex(stellarIndex);
      }
      return;
    }
  }

  // The X key selects the nearest hostile ship
  if (!hasModifier && (code === 'KeyX' || key === 'x' || event.keyCode === 88)) {
    event.preventDefault();
    if (typeof onSelectNearestHostile === 'function') {
      onSelectNearestHostile();
    }
    return;
  }

  // The E key interacts with the currently targeted planet, disabled ship, active ship, or wormhole
  if (!hasModifier && (code === 'KeyE' || key === 'e' || event.keyCode === 69)) {
    event.preventDefault();
    if (typeof onInteractPressed === 'function') {
      onInteractPressed();
    }
    return;
  }

  if (GAME_KEYS.has(code) || GAME_KEYS.has(key)) {
    if (code) keyState[code] = true;
    if (key) keyState[key] = true;
    if (event.keyCode) keyState[event.keyCode] = true;
    event.preventDefault();
  }
}

function handleKeyup(event) {
  if (!event || !event.target) return;
  const tag = event.target.tagName ? event.target.tagName.toLowerCase() : '';
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || event.target.isContentEditable) return;

  const code = event.code;
  const key = event.key ? event.key.toLowerCase() : '';

  if (code) keyState[code] = false;
  if (key) keyState[key] = false;
  if (event.keyCode) keyState[event.keyCode] = false;
}

// 90-degree total rear reverse cone (±45° from directly backward)
const JOYSTICK_REVERSE_CONE_RAD = (45 * Math.PI) / 180;
const JOYSTICK_DEADZONE = 0.25;

const touchControlState = {
  enabled: false,
  firing: false,
  firePointerId: null,
  interactContext: 'none',
  joystickActive: false,
  joystickDx: 0,
  joystickDy: 0,
  joystickAngle: null,
  joystickMagnitude: 0,
  joystickThrottle: 0,
  joystickMode: 'idle',
  joystickPointerId: null,
};

function detectTouchscreenDevice() {
  if (typeof window === 'undefined') return false;
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  const doc = typeof document !== 'undefined' ? document : null;
  const hasMaxTouchPoints = !!(nav && ((nav.maxTouchPoints > 0) || (nav.msMaxTouchPoints > 0)));
  const hasTouchEvent = ('ontouchstart' in window) ||
    !!(doc && doc.documentElement && ('ontouchstart' in doc.documentElement));
  const hasDocumentTouch = !!(typeof window.DocumentTouch !== 'undefined' && doc && (doc instanceof window.DocumentTouch));
  const hasTouchMedia = typeof window.matchMedia === 'function' && (
    window.matchMedia('(pointer: coarse)').matches ||
    window.matchMedia('(any-pointer: coarse)').matches ||
    window.matchMedia('(hover: none)').matches ||
    window.matchMedia('(any-hover: none)').matches
  );
  const hasMobileClientHint = !!(nav && nav.userAgentData && nav.userAgentData.mobile === true);
  const ua = (nav && typeof nav.userAgent === 'string') ? nav.userAgent : '';
  const hasTouchUserAgent = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini|silk|kindle|tablet|mobile/i.test(ua);
  return !!(hasMaxTouchPoints || hasTouchEvent || hasDocumentTouch || hasTouchMedia || hasMobileClientHint || hasTouchUserAgent);
}

function resetTouchControls() {
  touchControlState.firing = false;
  touchControlState.firePointerId = null;
  touchControlState.joystickActive = false;
  touchControlState.joystickDx = 0;
  touchControlState.joystickDy = 0;
  touchControlState.joystickAngle = null;
  touchControlState.joystickMagnitude = 0;
  touchControlState.joystickThrottle = 0;
  touchControlState.joystickMode = 'idle';
  touchControlState.joystickPointerId = null;

  if (typeof document !== 'undefined' && typeof document.getElementById === 'function') {
    const fireBtn = document.getElementById('touch-fire-btn');
    const knob = document.getElementById('touch-joystick-knob');
    if (fireBtn && fireBtn.classList) fireBtn.classList.remove('active');
    if (knob) {
      if (knob.classList) knob.classList.remove('active');
      if (knob.style) knob.style.transform = 'translate(-50%, -50%)';
    }
  }
}

window.addEventListener('keydown', handleKeydown);
window.addEventListener('keyup', handleKeyup);
window.addEventListener('blur', () => {
  for (const k in keyState) {
    keyState[k] = false;
  }
  resetTouchControls();
});

function isThrusting() {
  return !!(keyState['ArrowUp'] || keyState['arrowup'] || keyState[38]);
}

function isReversing() {
  return !!(keyState['ArrowDown'] || keyState['arrowdown'] || keyState[40]);
}

function isTurningLeft() {
  const isShift = keyState['ShiftLeft'] || keyState['ShiftRight'] || keyState['shift'] || keyState[16];
  return !!((keyState['ArrowLeft'] || keyState['arrowleft'] || keyState[37]) && !isShift);
}

function isTurningRight() {
  return !!(keyState['ArrowRight'] || keyState['arrowright'] || keyState[39]);
}

function isFiring() {
  return !!(keyState['Space'] || keyState[' '] || keyState['space'] || keyState[32] || touchControlState.firing);
}

let app;

// Game data definitions imported from data/
const NEUTRAL_PAINT = (typeof globalThis.NEUTRAL_PAINT !== 'undefined' && globalThis.NEUTRAL_PAINT)
  ? globalThis.NEUTRAL_PAINT
  : { name: 'Neutral', hex: '#e8e4dc', r: 232, g: 228, b: 220, label: 'Neutral', isNeutral: true };
const FACTION_PAINTS = (typeof globalThis.FACTION_PAINTS !== 'undefined') ? globalThis.FACTION_PAINTS : [];
const WEAPONS_DATA = (typeof globalThis.WEAPONS_DATA !== 'undefined') ? globalThis.WEAPONS_DATA : {};
const HULLS_DATA = (typeof globalThis.HULLS_DATA !== 'undefined') ? globalThis.HULLS_DATA : [];
const ENGINES_DATA = (typeof globalThis.ENGINES_DATA !== 'undefined') ? globalThis.ENGINES_DATA : [];
const GOODS_DATA = (typeof globalThis.GOODS_DATA !== 'undefined' && Array.isArray(globalThis.GOODS_DATA)) ? globalThis.GOODS_DATA : [];
const CONSUMER_GOOD_IDS = (typeof globalThis.CONSUMER_GOOD_IDS !== 'undefined' && Array.isArray(globalThis.CONSUMER_GOOD_IDS))
  ? globalThis.CONSUMER_GOOD_IDS
  : GOODS_DATA.filter((g) => g && g.isConsumerGood).map((g) => g.id);
const RAW_MATERIAL_IDS = (typeof globalThis.RAW_MATERIAL_IDS !== 'undefined' && Array.isArray(globalThis.RAW_MATERIAL_IDS))
  ? globalThis.RAW_MATERIAL_IDS
  : GOODS_DATA.filter((g) => g && g.isRawMaterial).map((g) => g.id);
const INDUSTRIES_DATA = (typeof globalThis.INDUSTRIES_DATA !== 'undefined' && Array.isArray(globalThis.INDUSTRIES_DATA))
  ? globalThis.INDUSTRIES_DATA
  : [];
const INDUSTRIES_BY_ID = (typeof globalThis.INDUSTRIES_BY_ID !== 'undefined' && globalThis.INDUSTRIES_BY_ID)
  ? globalThis.INDUSTRIES_BY_ID
  : {};
const PLANET_PRICE_MIN = typeof globalThis.PLANET_PRICE_MIN !== 'undefined' ? globalThis.PLANET_PRICE_MIN : 0;
const PLANET_DAILY_PRICE_STEP = typeof globalThis.PLANET_DAILY_PRICE_STEP !== 'undefined' ? globalThis.PLANET_DAILY_PRICE_STEP : 0.025;
const PLANET_PRODUCER_STOCKPILE_DAYS = typeof globalThis.PLANET_PRODUCER_STOCKPILE_DAYS !== 'undefined' ? globalThis.PLANET_PRODUCER_STOCKPILE_DAYS : 5;
const PLANETS_DATA = (typeof globalThis.PLANETS_DATA !== 'undefined') ? globalThis.PLANETS_DATA : [];
const DEFAULT_SYSTEM_ID = (typeof globalThis.DEFAULT_SYSTEM_ID !== 'undefined') ? globalThis.DEFAULT_SYSTEM_ID : 'spice';
const SYSTEMS_DATA = (typeof globalThis.SYSTEMS_DATA !== 'undefined' && Array.isArray(globalThis.SYSTEMS_DATA) && globalThis.SYSTEMS_DATA.length > 0)
  ? globalThis.SYSTEMS_DATA
  : [
      {
        id: DEFAULT_SYSTEM_ID,
        name: 'Spice',
        faction: 'Gold',
        x: 0,
        y: 0,
        starColor: '#fbbf24',
        description: 'A bustling trade hub.',
        connections: [],
        planets: PLANETS_DATA,
      },
    ];
const ASSET_PATHS = (typeof globalThis.ASSET_PATHS !== 'undefined') ? globalThis.ASSET_PATHS : [];
const OUTFITS_DATA = (typeof globalThis.OUTFITS_DATA !== 'undefined') ? globalThis.OUTFITS_DATA : {};
const OUTFIT_DISPLAY_ORDER = (typeof globalThis.OUTFIT_DISPLAY_ORDER !== 'undefined')
  ? globalThis.OUTFIT_DISPLAY_ORDER
  : Object.keys(OUTFITS_DATA);

const _importedGetSystemById = (typeof globalThis.getSystemById === 'function') ? globalThis.getSystemById : null;
const _importedComputeWormholePosition = (typeof globalThis.computeWormholePosition === 'function') ? globalThis.computeWormholePosition : null;
const _importedGetGoodById = (typeof globalThis.getGoodById === 'function') ? globalThis.getGoodById : null;
const _importedGetGalacticPriceRating = (typeof globalThis.getGalacticPriceRating === 'function') ? globalThis.getGalacticPriceRating : null;
const _importedGetOutfitById = (typeof globalThis.getOutfitById === 'function') ? globalThis.getOutfitById : null;
const _importedComputeOutfitsStats = (typeof globalThis.computeOutfitsStats === 'function') ? globalThis.computeOutfitsStats : null;
const _importedCanMountWeaponOnHardpoint = (typeof globalThis.canMountWeaponOnHardpoint === 'function') ? globalThis.canMountWeaponOnHardpoint : null;
const _importedGetHardpointSupportedWeaponTypes = (typeof globalThis.getHardpointSupportedWeaponTypes === 'function') ? globalThis.getHardpointSupportedWeaponTypes : null;
const HARDPOINT_RATINGS = (typeof globalThis.HARDPOINT_RATINGS !== 'undefined')
  ? globalThis.HARDPOINT_RATINGS
  : { LIGHT: 'Light', LIGHT_TURRET: 'Light Turret' };
const WEAPON_MOUNT_TYPES = (typeof globalThis.WEAPON_MOUNT_TYPES !== 'undefined')
  ? globalThis.WEAPON_MOUNT_TYPES
  : { FIXED: 'fixed', TURRET: 'turret' };

function canMountWeaponOnHardpointLocal(weapon, hardpoint) {
  if (_importedCanMountWeaponOnHardpoint && _importedCanMountWeaponOnHardpoint !== canMountWeaponOnHardpointLocal) {
    return _importedCanMountWeaponOnHardpoint(weapon, hardpoint);
  }
  if (!weapon || !hardpoint) return false;
  const hpRating = hardpoint.rating || (hardpoint.allowsTurret ? HARDPOINT_RATINGS.LIGHT_TURRET : HARDPOINT_RATINGS.LIGHT);
  const weaponRating = weapon.rating || (weapon.size === 0 ? HARDPOINT_RATINGS.LIGHT : null);
  const isTurretWeapon = weapon.mountType === WEAPON_MOUNT_TYPES.TURRET || weapon.isTurret === true;
  if (hpRating === HARDPOINT_RATINGS.LIGHT_TURRET) {
    return weaponRating === HARDPOINT_RATINGS.LIGHT;
  }
  if (hpRating === HARDPOINT_RATINGS.LIGHT) {
    return weaponRating === HARDPOINT_RATINGS.LIGHT && !isTurretWeapon;
  }
  return false;
}

function getHardpointSupportedWeaponTypesLocal(hardpoint) {
  if (_importedGetHardpointSupportedWeaponTypes && _importedGetHardpointSupportedWeaponTypes !== getHardpointSupportedWeaponTypesLocal) {
    return _importedGetHardpointSupportedWeaponTypes(hardpoint);
  }
  if (!hardpoint) return [];
  const hpRating = hardpoint.rating || (hardpoint.allowsTurret ? HARDPOINT_RATINGS.LIGHT_TURRET : HARDPOINT_RATINGS.LIGHT);
  if (hpRating === HARDPOINT_RATINGS.LIGHT_TURRET) return ['Light Fixed', 'Light Turret'];
  if (hpRating === HARDPOINT_RATINGS.LIGHT) return ['Light Fixed'];
  return [];
}

function formatHullHardpointsSummary(hull) {
  if (!hull || !Array.isArray(hull.hardpoints) || hull.hardpoints.length === 0) return 'None';
  const counts = new Map();
  for (let i = 0; i < hull.hardpoints.length; i++) {
    const hp = hull.hardpoints[i];
    const rating = (hp && hp.rating) || HARDPOINT_RATINGS.LIGHT;
    counts.set(rating, (counts.get(rating) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([rating, count]) => `${count}× ${rating}`)
    .join(', ');
}

function getOutfitByIdLocal(id) {
  if (_importedGetOutfitById && _importedGetOutfitById !== getOutfitByIdLocal) {
    const found = _importedGetOutfitById(id);
    if (found) return found;
  }
  return (id && OUTFITS_DATA && OUTFITS_DATA[id]) || null;
}

function computeOutfitsStatsLocal(outfitsMap) {
  if (_importedComputeOutfitsStats && _importedComputeOutfitsStats !== computeOutfitsStatsLocal) {
    return _importedComputeOutfitsStats(outfitsMap);
  }
  let mass = 0;
  let hasJumpDrive = false;
  let maxJumpFuel = 0;
  let energyGeneration = 0;
  let maxEnergy = 0;
  let maxShield = 0;
  let shieldRegenRate = 0;
  let shieldPowerAtFullRate = 0;

  if (outfitsMap && typeof outfitsMap === 'object') {
    const keys = Object.keys(outfitsMap);
    for (let i = 0; i < keys.length; i++) {
      const id = keys[i];
      const qty = Number(outfitsMap[id]) || 0;
      if (qty <= 0) continue;
      const outfit = getOutfitByIdLocal(id);
      if (!outfit) continue;
      if (outfit.mass) mass += outfit.mass * qty;
      if (outfit.enablesJump) hasJumpDrive = true;
      if (outfit.fuelCapacity) maxJumpFuel += outfit.fuelCapacity * qty;
      if (outfit.energyGeneration) energyGeneration += outfit.energyGeneration * qty;
      if (outfit.energyCapacity) maxEnergy += outfit.energyCapacity * qty;
      if (outfit.shieldCapacity) maxShield += outfit.shieldCapacity * qty;
      if (outfit.shieldRegenRate) {
        const addedRate = outfit.shieldRegenRate * qty;
        shieldRegenRate += addedRate;
        shieldPowerAtFullRate += addedRate * (outfit.shieldEnergyCost || 0);
      }
    }
  }

  const shieldEnergyCost = shieldRegenRate > 0 ? (shieldPowerAtFullRate / shieldRegenRate) : 0;
  return {
    mass,
    hasJumpDrive,
    maxJumpFuel,
    energyGeneration,
    maxEnergy,
    maxShield,
    shieldRegenRate,
    shieldEnergyCost,
  };
}

function getDefaultOutfitsForHull(hull) {
  const result = {};
  if (hull && hull.defaultOutfits && typeof hull.defaultOutfits === 'object') {
    const keys = Object.keys(hull.defaultOutfits);
    for (let i = 0; i < keys.length; i++) {
      const id = keys[i];
      const qty = Number(hull.defaultOutfits[id]) || 0;
      if (qty > 0) {
        result[id] = qty;
      }
    }
  }
  return result;
}

function getShipOutfitsMass(ship) {
  if (!ship || !ship.data) return 0;
  return computeOutfitsStatsLocal(ship.data.outfits).mass;
}

function hasShipJumpDrive(ship) {
  if (!ship || !ship.data) return false;
  if (ship.data.outfits && typeof ship.data.outfits === 'object') {
    return computeOutfitsStatsLocal(ship.data.outfits).hasJumpDrive;
  }
  return !!ship.data.hasJumpDrive;
}

function getGoodByIdLocal(id) {
  if (_importedGetGoodById && _importedGetGoodById !== getGoodByIdLocal) {
    const found = _importedGetGoodById(id);
    if (found) return found;
  }
  return GOODS_DATA.find((g) => g.id === id) || null;
}

function getIndustryByIdLocal(id) {
  if (!id) return null;
  if (INDUSTRIES_BY_ID && INDUSTRIES_BY_ID[id]) return INDUSTRIES_BY_ID[id];
  return INDUSTRIES_DATA.find((ind) => ind && ind.id === id) || null;
}

function getGalacticPriceRatingLocal(goodOrId, price) {
  if (_importedGetGalacticPriceRating && _importedGetGalacticPriceRating !== getGalacticPriceRatingLocal) {
    return _importedGetGalacticPriceRating(goodOrId, price);
  }
  const good = typeof goodOrId === 'string' ? getGoodByIdLocal(goodOrId) : goodOrId;
  if (!good || !good.basePrice || good.basePrice <= 0 || price == null) {
    return { tier: 'medium', label: 'Medium', ratio: 1 };
  }
  const ratio = price / good.basePrice;
  if (ratio < 0.9) return { tier: 'low', label: 'Low', ratio };
  if (ratio >= 1.15) return { tier: 'high', label: 'High', ratio };
  return { tier: 'medium', label: 'Medium', ratio };
}

function getShipDryMass(ship) {
  if (!ship || !ship.data || !ship.data.hull) return 0;
  const hull = ship.data.hull;
  const engine = ship.data.engine;
  const mounts = getEngineMounts(hull);
  const engineCount = mounts.length || 1;
  const engineMass = engine && engine.mass != null ? (Number(engine.mass) || 0) * engineCount : 0;
  return (
    (Number(hull.mass) || 0) +
    engineMass +
    getShipOutfitsMass(ship) +
    getShipWeaponsMass(ship)
  );
}

function getShipMassLimit(ship) {
  if (!ship || !ship.data || !ship.data.hull) return 0;
  const hull = ship.data.hull;
  if (hull.massLimit != null) return Number(hull.massLimit) || 0;
  if (hull.cargoCapacity != null) return getShipDryMass(ship) + (Number(hull.cargoCapacity) || 0);
  return 0;
}

function getShipCargoCapacity(ship) {
  if (!ship || !ship.data || !ship.data.hull) return 0;
  const massLimit = getShipMassLimit(ship);
  return Math.max(0, massLimit - getShipDryMass(ship));
}

function getShipAvailableMass(ship) {
  if (!ship || !ship.data || !ship.data.hull) return 0;
  return Math.max(0, getShipMassLimit(ship) - getShipTotalMass(ship));
}

function getShipCargoMass(ship) {
  if (!ship || !ship.data || !ship.data.cargo) return 0;
  let total = 0;
  for (const goodId in ship.data.cargo) {
    const entry = ship.data.cargo[goodId];
    if (!entry || entry.quantity <= 0) continue;
    const good = getGoodByIdLocal(goodId);
    const unitMass = (entry.unitMass != null) ? entry.unitMass : (good && good.unitMass != null ? good.unitMass : 0);
    total += entry.quantity * unitMass;
  }
  return total;
}

function getShipCargoEntries(ship) {
  if (!ship || !ship.data || !ship.data.cargo) return [];
  const entries = [];
  for (const goodId in ship.data.cargo) {
    const entry = ship.data.cargo[goodId];
    if (!entry || entry.quantity <= 0) continue;
    const good = getGoodByIdLocal(goodId);
    const name = (good && good.name) ? good.name : (entry.name || goodId);
    const unitMass = (entry.unitMass != null) ? entry.unitMass : (good && good.unitMass != null ? good.unitMass : 0);
    entries.push({
      goodId,
      name,
      quantity: entry.quantity,
      unitMass,
      totalMass: entry.quantity * unitMass,
      avgPrice: entry.avgPrice != null ? entry.avgPrice : (good ? good.basePrice : 0),
    });
  }
  entries.sort((a, b) => a.name.localeCompare(b.name));
  return entries;
}

function getShipWeaponsMass(ship) {
  if (!ship || !ship.data || !Array.isArray(ship.data.weapons)) return 0;
  let total = 0;
  for (let i = 0; i < ship.data.weapons.length; i++) {
    const slot = ship.data.weapons[i];
    if (slot && slot.weapon && slot.weapon.mass != null) {
      total += Number(slot.weapon.mass) || 0;
    }
  }
  return total;
}

function getShipTotalMass(ship) {
  if (!ship || !ship.data || !ship.data.hull || !ship.data.engine) return 0;
  const mounts = getEngineMounts(ship.data.hull);
  const engineCount = mounts.length || 1;
  return (
    ship.data.hull.mass +
    ship.data.engine.mass * engineCount +
    getShipOutfitsMass(ship) +
    getShipWeaponsMass(ship) +
    getShipCargoMass(ship)
  );
}

function recalculateShipPhysics(ship) {
  if (!ship || !ship.data || !ship.data.hull || !ship.data.engine) return;
  const hull = ship.data.hull;
  const engine = ship.data.engine;
  const mounts = getEngineMounts(hull);
  const engineCount = mounts.length || 1;
  const totalEngineMass = engine.mass * engineCount;
  const outfitStats = computeOutfitsStatsLocal(ship.data.outfits);
  const outfitsMass = outfitStats.mass;
  const weaponsMass = getShipWeaponsMass(ship);
  const cargoMass = getShipCargoMass(ship);
  const totalMass = hull.mass + totalEngineMass + outfitsMass + weaponsMass + cargoMass;
  const totalThrust = engine.thrust * engineCount;

  const accel = (totalThrust * 1000) / totalMass; // m/s/s
  const maxSpeed = accel * ACCEL_LIMIT; // px/s
  const timeToTurnAround = Math.PI / (TURN_RATE * 60);
  const distanceRequiredToStop = (maxSpeed * maxSpeed) / (2 * accel);
  const stoppingDistance = (maxSpeed * timeToTurnAround) + distanceRequiredToStop;

  ship.data.outfitsMass = outfitsMass;
  ship.data.weaponsMass = weaponsMass;
  ship.data.hasJumpDrive = outfitStats.hasJumpDrive;
  ship.data.maxJumpFuel = outfitStats.maxJumpFuel;
  if (ship.data.jumpFuel != null) {
    ship.data.jumpFuel = Math.max(0, Math.min(outfitStats.maxJumpFuel, ship.data.jumpFuel));
  } else {
    ship.data.jumpFuel = outfitStats.maxJumpFuel;
  }
  ship.data.energyGeneration = outfitStats.energyGeneration;
  ship.data.maxEnergy = outfitStats.maxEnergy;
  if (ship.data.energy != null) {
    ship.data.energy = Math.max(0, Math.min(outfitStats.maxEnergy, ship.data.energy));
  } else {
    ship.data.energy = outfitStats.maxEnergy;
  }
  ship.data.maxShield = outfitStats.maxShield;
  if (ship.data.shield != null) {
    ship.data.shield = Math.max(0, Math.min(outfitStats.maxShield, ship.data.shield));
  } else {
    ship.data.shield = outfitStats.maxShield;
  }
  ship.data.shieldRegenRate = outfitStats.shieldRegenRate;
  ship.data.shieldEnergyCost = outfitStats.shieldEnergyCost;

  ship.data.massLimit = getShipMassLimit(ship);
  ship.data.cargoCapacity = getShipCargoCapacity(ship);
  ship.data.cargoMass = cargoMass;
  ship.data.totalMass = totalMass;
  ship.data.accel = accel;
  ship.data.maxSpeed = maxSpeed;
  ship.data.timeToTurnAround = timeToTurnAround;
  ship.data.distanceRequiredToStop = distanceRequiredToStop;
  ship.data.stoppingDistance = stoppingDistance;

  if (typeof checkSpeed === 'function') {
    const clamped = checkSpeed(ship.data.vx || 0, ship.data.vy || 0, maxSpeed);
    ship.data.vx = clamped.vx;
    ship.data.vy = clamped.vy;
  }
}

function getSystemByIdLocal(id) {
  if (_importedGetSystemById && _importedGetSystemById !== getSystemByIdLocal) {
    const found = _importedGetSystemById(id);
    if (found) return found;
  }
  return SYSTEMS_DATA.find((s) => s.id === id) || SYSTEMS_DATA[0] || null;
}

function computeWormholePositionLocal(sourceSystem, targetSystem) {
  if (_importedComputeWormholePosition && _importedComputeWormholePosition !== computeWormholePositionLocal) {
    return _importedComputeWormholePosition(sourceSystem, targetSystem);
  }
  if (!sourceSystem || !targetSystem) return null;
  const dx = targetSystem.x - sourceSystem.x;
  const dy = targetSystem.y - sourceSystem.y;
  const baseAngle = Math.atan2(dy, dx);
  const distance = WORMHOLE_DISTANCE;
  const worldX = Math.cos(baseAngle) * distance;
  const worldY = Math.sin(baseAngle) * distance;
  return {
    worldX,
    worldY,
    x: GAME_WIDTH / 2 + worldX,
    y: GAME_HEIGHT / 2 + worldY,
    distance,
    angle: baseAngle,
    baseAngle,
    radius: WORMHOLE_RADIUS,
  };
}

let cachedWormholeTextures = null;

function getWormholeTextures() {
  if (cachedWormholeTextures) return cachedWormholeTextures;
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;

  const makeTex = (size, drawFn) => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (ctx) {
      try {
        drawFn(ctx, size);
      } catch (e) {
        // Safe fallback for minimal mock 2D contexts
      }
    }
    const tex = (typeof PIXI !== 'undefined' && PIXI.Texture && typeof PIXI.Texture.from === 'function')
      ? PIXI.Texture.from(canvas)
      : null;
    return { canvas, texture: tex };
  };

  // 1. Gravitational lensing outer halo (240x240, ~planet diameter 200px + soft aura)
  const halo = makeTex(240, (ctx, size) => {
    const c = size / 2;
    if (typeof ctx.createRadialGradient === 'function') {
      const grad = ctx.createRadialGradient(c, c, 12, c, c, c);
      grad.addColorStop(0.0, 'rgba(6, 2, 22, 0.92)');
      grad.addColorStop(0.28, 'rgba(24, 9, 64, 0.78)');
      grad.addColorStop(0.55, 'rgba(139, 92, 246, 0.34)');
      grad.addColorStop(0.76, 'rgba(56, 189, 248, 0.28)');
      grad.addColorStop(0.88, 'rgba(192, 132, 252, 0.16)');
      grad.addColorStop(1.0, 'rgba(15, 23, 42, 0.0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(c, c, c, 0, Math.PI * 2);
      ctx.fill();
    }
    // Subtle Einstein-ring caustics
    for (let i = 0; i < 4; i++) {
      const start = (i * Math.PI) / 2 + 0.25;
      ctx.beginPath();
      ctx.arc(c, c, 94 + (i % 2) * 5, start, start + 0.95);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(192, 132, 252, 0.38)' : 'rgba(56, 189, 248, 0.32)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  });

  // 2. Swirling spacetime rift core (220x220)
  const vortex = makeTex(220, (ctx, size) => {
    const c = size / 2;
    const arms = 6;
    for (let a = 0; a < arms; a++) {
      const baseTheta = (a * Math.PI * 2) / arms;
      ctx.beginPath();
      for (let step = 0; step <= 48; step++) {
        const t = step / 48;
        const r = 100 * (1 - t * 0.72);
        const theta = baseTheta + t * 2.9;
        const x = c + Math.cos(theta) * r;
        const y = c + Math.sin(theta) * r;
        if (step === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = a % 2 === 0 ? 'rgba(168, 85, 247, 0.42)' : 'rgba(56, 189, 248, 0.36)';
      ctx.lineWidth = a % 2 === 0 ? 3 : 2;
      ctx.stroke();
    }

    // Dark warped event-horizon center
    if (typeof ctx.createRadialGradient === 'function') {
      const coreGrad = ctx.createRadialGradient(c, c, 4, c, c, 44);
      coreGrad.addColorStop(0.0, 'rgba(2, 1, 10, 0.98)');
      coreGrad.addColorStop(0.65, 'rgba(17, 7, 46, 0.85)');
      coreGrad.addColorStop(0.88, 'rgba(168, 85, 247, 0.35)');
      coreGrad.addColorStop(1.0, 'rgba(56, 189, 248, 0.0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(c, c, 44, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 3. Counter-rotating shimmer interference bands (220x220)
  const shimmer = makeTex(220, (ctx, size) => {
    const c = size / 2;
    for (let i = 0; i < 8; i++) {
      const r = 38 + i * 8;
      const start = i * 0.85;
      ctx.beginPath();
      ctx.arc(c, c, r, start, start + Math.PI * 0.75);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(216, 180, 254, 0.32)' : 'rgba(125, 211, 252, 0.28)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  });

  // 4. Ripple displacement map for subtle PixiJS DisplacementFilter warping (128x128)
  const displacement = makeTex(128, (ctx, size) => {
    if (typeof ctx.createImageData === 'function' && typeof ctx.putImageData === 'function') {
      const imgData = ctx.createImageData(size, size);
      const data = imgData.data;
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const idx = (y * size + x) * 4;
          const u = (x / size) * Math.PI * 4;
          const v = (y / size) * Math.PI * 4;
          data[idx] = Math.round(128 + 100 * Math.sin(u + Math.cos(v)));
          data[idx + 1] = Math.round(128 + 100 * Math.cos(v + Math.sin(u)));
          data[idx + 2] = 128;
          data[idx + 3] = 255;
        }
      }
      ctx.putImageData(imgData, 0, 0);
    }
  });

  cachedWormholeTextures = {
    haloTexture: halo.texture,
    vortexTexture: vortex.texture,
    shimmerTexture: shimmer.texture,
    displacementTexture: displacement.texture,
  };
  return cachedWormholeTextures;
}

// Preloaded HTMLImageElements for direct pixel manipulation in memory
const rawImages = {};

function preloadRawImages(paths) {
  return Promise.all(
    paths.map((path) => {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          rawImages[path] = img;
          resolve(img);
        };
        img.onerror = () => {
          reject(new Error(`Failed to load image: ${path}`));
        };
        img.src = path;
      });
    })
  );
}

function getEngineMounts(hull) {
  if (hull && Array.isArray(hull.engine_mounts) && hull.engine_mounts.length > 0) {
    return hull.engine_mounts;
  }
  if (hull && hull.engine_mount) {
    return [hull.engine_mount];
  }
  return [];
}

const AVOCADO_TURRET_CHANCE = 0.75;
const BOAT_TURRET_CHANCE = 1.0;

function isTurretWeapon(weapon) {
  return !!(weapon && (weapon.isTurret === true || weapon.mountType === WEAPON_MOUNT_TYPES.TURRET));
}

function getDefaultWeaponsForHull(hull) {
  if (!hull || !Array.isArray(hull.hardpoints)) return [];
  let useTurretForTurretHardpoints = false;
  if (hull.name === 'Avocado') {
    useTurretForTurretHardpoints = Math.random() < AVOCADO_TURRET_CHANCE;
  } else if (hull.name === 'Boat') {
    useTurretForTurretHardpoints = Math.random() < BOAT_TURRET_CHANCE;
  }

  const result = [];
  for (let i = 0; i < hull.hardpoints.length; i++) {
    const hp = hull.hardpoints[i];
    let chosen = WEAPONS_DATA.light_blaster;
    if (
      useTurretForTurretHardpoints &&
      WEAPONS_DATA.light_blaster_turret &&
      canMountWeaponOnHardpointLocal(WEAPONS_DATA.light_blaster_turret, hp)
    ) {
      chosen = WEAPONS_DATA.light_blaster_turret;
    }
    if (canMountWeaponOnHardpointLocal(chosen, hp)) {
      result.push({
        weapon: chosen,
        hardpoint: hp,
        lastFired: -Infinity,
        turretLocalRotation: 0,
        turretWorldRotation: 0,
        turretInRange: false,
        turretSprite: null,
      });
    }
  }
  return result;
}

function getStockWeaponsForHull(hull) {
  if (!hull || !Array.isArray(hull.hardpoints)) return [];
  const result = [];
  for (let i = 0; i < hull.hardpoints.length; i++) {
    const hp = hull.hardpoints[i];
    const wantsTurret = !!(hp && (hp.allowsTurret || hp.rating === HARDPOINT_RATINGS.LIGHT_TURRET));
    let chosen = WEAPONS_DATA.light_blaster;
    if (
      wantsTurret &&
      WEAPONS_DATA.light_blaster_turret &&
      canMountWeaponOnHardpointLocal(WEAPONS_DATA.light_blaster_turret, hp)
    ) {
      chosen = WEAPONS_DATA.light_blaster_turret;
    }
    if (canMountWeaponOnHardpointLocal(chosen, hp)) {
      result.push({
        weapon: chosen,
        hardpoint: hp,
        lastFired: -Infinity,
        turretLocalRotation: 0,
        turretWorldRotation: 0,
        turretInRange: false,
        turretSprite: null,
      });
    }
  }
  return result;
}

function attachTurretSprites(shipContainer, staticSprite, weapons) {
  const turretSprites = [];
  if (!shipContainer || !Array.isArray(weapons)) return turretSprites;
  for (let i = 0; i < weapons.length; i++) {
    const slot = weapons[i];
    if (!slot || !slot.weapon || !slot.hardpoint) continue;
    if (slot.turretLocalRotation == null) slot.turretLocalRotation = 0;
    if (slot.turretWorldRotation == null) slot.turretWorldRotation = 0;
    if (slot.turretInRange == null) slot.turretInRange = false;
    if (!isTurretWeapon(slot.weapon)) {
      slot.turretSprite = null;
      continue;
    }
    const tex = (typeof PIXI !== 'undefined' && PIXI.Assets && typeof PIXI.Assets.get === 'function')
      ? PIXI.Assets.get(slot.weapon.img)
      : null;
    const sprite = new PIXI.Sprite(tex);
    if (sprite.pivot && typeof sprite.pivot.set === 'function') {
      sprite.pivot.set(slot.weapon.attachmentPoint.x, slot.weapon.attachmentPoint.y);
    }
    if (sprite.position && typeof sprite.position.set === 'function') {
      sprite.position.set(slot.hardpoint.location.x, slot.hardpoint.location.y);
    } else {
      sprite.x = slot.hardpoint.location.x;
      sprite.y = slot.hardpoint.location.y;
    }
    sprite.rotation = slot.turretLocalRotation || 0;
    if (!slot.hardpoint.onTop && typeof shipContainer.addChildAt === 'function') {
      const staticIdx = (staticSprite && typeof shipContainer.getChildIndex === 'function')
        ? shipContainer.getChildIndex(staticSprite)
        : 0;
      shipContainer.addChildAt(sprite, Math.max(0, staticIdx));
    } else {
      shipContainer.addChild(sprite);
    }
    slot.turretSprite = sprite;
    turretSprites.push(sprite);
  }
  return turretSprites;
}

// In-memory cache for baked static ship textures: (hull + engine + paintColor + static weapons)
const bakedTextureCache = new Map();

function getBakedShipTexture(hull, engineData, paintColor, weapons = []) {
  const staticWeapons = Array.isArray(weapons)
    ? weapons.filter((w) => w && w.weapon && w.hardpoint && !isTurretWeapon(w.weapon))
    : [];
  const weaponKey = staticWeapons
    .map((w) => `${w.weapon.name}_${w.hardpoint.location.x},${w.hardpoint.location.y}_${w.hardpoint.onTop}`)
    .join(';');
  const cacheKey = `${hull.name}_${engineData.name}_${paintColor.name}_${weaponKey}`;

  if (bakedTextureCache.has(cacheKey)) {
    return bakedTextureCache.get(cacheKey);
  }

  const hullImg = rawImages[hull.img];
  const engineImg = rawImages[engineData.img];
  const engineMounts = getEngineMounts(hull);

  let minX = 0;
  let minY = 0;
  let maxX = hullImg.width;
  let maxY = hullImg.height;

  for (const mount of engineMounts) {
    const ex = mount.x - engineData.pivot.x;
    const ey = mount.y - engineData.pivot.y;
    minX = Math.min(minX, ex);
    minY = Math.min(minY, ey);
    maxX = Math.max(maxX, ex + engineImg.width);
    maxY = Math.max(maxY, ey + engineImg.height);
  }

  const weaponDrawList = staticWeapons.map((slot) => {
    const wImg = rawImages[slot.weapon.img];
    const wx = slot.hardpoint.location.x - slot.weapon.attachmentPoint.x;
    const wy = slot.hardpoint.location.y - slot.weapon.attachmentPoint.y;
    minX = Math.min(minX, wx);
    minY = Math.min(minY, wy);
    maxX = Math.max(maxX, wx + wImg.width);
    maxY = Math.max(maxY, wy + wImg.height);
    return { img: wImg, x: wx, y: wy, onTop: slot.hardpoint.onTop };
  });

  const offsetX = -minX;
  const offsetY = -minY;
  const canvasWidth = maxX - minX;
  const canvasHeight = maxY - minY;

  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  const ctx = canvas.getContext('2d');

  // 1. Draw weapons with onTop === false (underneath hull)
  for (const w of weaponDrawList) {
    if (!w.onTop) {
      ctx.drawImage(w.img, w.x + offsetX, w.y + offsetY);
    }
  }

  // 2. Draw hull image at (offsetX, offsetY)
  ctx.drawImage(hullImg, offsetX, offsetY);

  // Replace exact matching red pixels (RGB: 212, 33, 33) with the selected paint color
  const imgData = ctx.getImageData(0, 0, canvasWidth, canvasHeight);
  const data = imgData.data;
  const targetR = 212;
  const targetG = 33;
  const targetB = 33;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i] === targetR && data[i + 1] === targetG && data[i + 2] === targetB && data[i + 3] === 255) {
      data[i] = paintColor.r;
      data[i + 1] = paintColor.g;
      data[i + 2] = paintColor.b;
    }
  }
  ctx.putImageData(imgData, 0, 0);

  // 3. Draw static engine(s) on top at mount positions
  for (const mount of engineMounts) {
    const ex = mount.x - engineData.pivot.x;
    const ey = mount.y - engineData.pivot.y;
    ctx.drawImage(engineImg, ex + offsetX, ey + offsetY);
  }

  // 4. Draw weapons with onTop === true (on top of hull and engine)
  for (const w of weaponDrawList) {
    if (w.onTop) {
      ctx.drawImage(w.img, w.x + offsetX, w.y + offsetY);
    }
  }

  const texture = PIXI.Texture.from(canvas);
  const result = { texture, offsetX, offsetY, canvas };
  bakedTextureCache.set(cacheKey, result);
  return result;
}

function updateShipEngineVisuals(ship, thrustingState, reversingState) {
  if (activeSimCtx && activeSimCtx.headless) return;
  if (!ship || !ship.data || !ship.data.engineLitSprites) return;
  const data = ship.data;
  const hull = data.hull;
  const litSprites = data.engineLitSprites;
  const revSprites = data.engineReverseSprites || [];
  if (!litSprites || litSprites.length === 0) return;

  const isThrusting = (thrustingState !== undefined)
    ? !!thrustingState
    : (data.engineLitSprite ? !!data.engineLitSprite._isThrusting : false);

  const isReversing = (reversingState !== undefined)
    ? !!reversingState
    : (data.engineReverseSprite ? !!data.engineReverseSprite._isReversing : false);

  if (data.isDisabled || data.isDestroyed) {
    for (let i = 0; i < litSprites.length; i++) {
      litSprites[i].visible = false;
    }
    for (let i = 0; i < revSprites.length; i++) {
      revSprites[i].visible = false;
    }
    return;
  }

  // Single-engine ships:
  if (litSprites.length < 2) {
    litSprites[0].visible = isThrusting;
    if (revSprites.length > 0) {
      revSprites[0].visible = isReversing;
    }
    return;
  }

  // For multi-engine ships: identify turning direction ('left', 'right', or null)
  let turnDir = data._turnDirection || data.turnDirection || null;
  if (!turnDir && ship.sprite) {
    if (typeof playerShip !== 'undefined' && ship === playerShip) {
      const left = typeof isTurningLeft === 'function' && isTurningLeft();
      const right = typeof isTurningRight === 'function' && isTurningRight();
      if (left && !right) turnDir = 'left';
      else if (right && !left) turnDir = 'right';
    } else if (data._prevRotation !== undefined) {
      const dRot = normalizeAngle(ship.sprite.rotation - data._prevRotation);
      if (dRot < -0.0001) turnDir = 'left';
      else if (dRot > 0.0001) turnDir = 'right';
    }
  }

  const mounts = getEngineMounts(hull);
  const pivotX = (hull && hull.pivot) ? hull.pivot.x : 0;

  for (let i = 0; i < litSprites.length; i++) {
    const mount = mounts[i] || { x: pivotX };
    const isLeft = (mount.x < pivotX) || (litSprites.length === 2 && i === 0 && mounts[1] && mount.x <= mounts[1].x);
    const isRight = (mount.x > pivotX) || (litSprites.length === 2 && i === 1 && mounts[0] && mount.x >= mounts[0].x);

    const isTurningToward = (turnDir === 'left' && isLeft) || (turnDir === 'right' && isRight);
    const isTurningAway = (turnDir === 'left' && isRight) || (turnDir === 'right' && isLeft);

    let litVis = false;
    let revVis = false;

    if (isThrusting) {
      // If the ship is turning and thrusting, it should not show the engine it's turning toward reversing, just not firing.
      litVis = !isTurningToward;
      revVis = false;
    } else if (isReversing) {
      // Reversing via reverse throttle
      litVis = false;
      revVis = true;
    } else if (turnDir === 'left' || turnDir === 'right') {
      // Turning but not thrusting:
      // "shows the engine on the side it's turning away from burning and the engine on the side it's turning toward reverses if applicable"
      litVis = isTurningAway;
      revVis = isTurningToward;
    } else {
      litVis = false;
      revVis = false;
    }

    litSprites[i].visible = litVis;
    if (revSprites[i]) {
      revSprites[i].visible = revVis;
    }
  }
}

function createEngineLitProxy(shipObj, sprites) {
  let isThrusting = false;
  const primary = sprites[0];
  return new Proxy(primary, {
    get(target, prop, receiver) {
      if (prop === 'visible') {
        return isThrusting;
      }
      if (prop === '_isThrusting') {
        return isThrusting;
      }
      if (prop === '_sprites') {
        return sprites;
      }
      return Reflect.get(target, prop, receiver);
    },
    set(target, prop, value, receiver) {
      if (prop === 'visible') {
        isThrusting = !!value;
        updateShipEngineVisuals(shipObj, isThrusting, undefined);
        return true;
      }
      if (prop === '_isThrusting') {
        isThrusting = !!value;
        return true;
      }
      if (prop === 'texture' || prop === 'tint') {
        for (const s of sprites) {
          s[prop] = value;
        }
      }
      return Reflect.set(target, prop, value, receiver);
    }
  });
}

function createEngineReverseProxy(shipObj, sprites) {
  let isReversing = false;
  const primary = sprites[0];
  return new Proxy(primary, {
    get(target, prop, receiver) {
      if (prop === 'visible') {
        return isReversing;
      }
      if (prop === '_isReversing') {
        return isReversing;
      }
      if (prop === '_sprites') {
        return sprites;
      }
      return Reflect.get(target, prop, receiver);
    },
    set(target, prop, value, receiver) {
      if (prop === 'visible') {
        isReversing = !!value;
        updateShipEngineVisuals(shipObj, undefined, isReversing);
        return true;
      }
      if (prop === '_isReversing') {
        isReversing = !!value;
        return true;
      }
      if (prop === 'texture' || prop === 'tint') {
        for (const s of sprites) {
          s[prop] = value;
        }
      }
      return Reflect.set(target, prop, value, receiver);
    }
  });
}

let nextShipId = 1;

function buildShip(hullChoice, engineChoice, paintChoice, weaponsChoice, outfitsChoice) {
  const newShip = new PIXI.Container();
  const hull = hullChoice || randomChoice(HULLS_DATA);
  const engineData = engineChoice || randomChoice(ENGINES_DATA);
  const paintColor = paintChoice || randomChoice(FACTION_PAINTS);

  // Default weapon setup: Light Blaster (or 75% Light Blaster Turret / 25% Light Blaster on Avocado)
  const rawWeapons = weaponsChoice || getDefaultWeaponsForHull(hull);
  const weapons = rawWeapons
    .filter((slot) => slot && canMountWeaponOnHardpointLocal(slot.weapon, slot.hardpoint))
    .map((slot) => {
      if (slot.lastFired == null) slot.lastFired = -Infinity;
      if (slot.turretLocalRotation == null) slot.turretLocalRotation = 0;
      if (slot.turretWorldRotation == null) slot.turretWorldRotation = 0;
      if (slot.turretInRange == null) slot.turretInRange = false;
      return slot;
    });

  // Default outfits installed for this hull (Jump Drive, Jump Fuel Cells, Reactor, Shield Generator)
  const outfits = outfitsChoice ? { ...outfitsChoice } : getDefaultOutfitsForHull(hull);
  const outfitStats = computeOutfitsStatsLocal(outfits);

  // Bake static components (body + engine + fixed weapons with custom paint color) into a single image texture
  const baked = getBakedShipTexture(hull, engineData, paintColor, weapons);
  const staticSprite = new PIXI.Sprite(baked.texture);
  staticSprite.position.set(-baked.offsetX, -baked.offsetY);
  newShip.addChild(staticSprite);
  newShip.pivot.set(hull.pivot.x, hull.pivot.y);

  const engineMounts = getEngineMounts(hull);
  const engineCount = engineMounts.length || 1;

  const engineLitSprites = engineMounts.map((mount) => {
    const sprite = new PIXI.Sprite(PIXI.Assets.get(engineData.imgLit));
    sprite.pivot.set(engineData.pivot.x, engineData.pivot.y);
    sprite.position.set(mount.x, mount.y);
    newShip.addChild(sprite);
    sprite.visible = false;
    return sprite;
  });

  const engineReverseSprites = engineData.reversible ? engineMounts.map((mount) => {
    const sprite = new PIXI.Sprite(PIXI.Assets.get(engineData.imgReverse));
    sprite.pivot.set(engineData.pivot.x, engineData.pivot.y);
    sprite.position.set(mount.x, mount.y);
    newShip.addChild(sprite);
    sprite.visible = false;
    return sprite;
  }) : [];

  // Attach rotatable turret sprites dynamically (not baked statically)
  const turretSprites = attachTurretSprites(newShip, staticSprite, weapons);

  const totalEngineMass = engineData.mass * engineCount;
  const totalThrust = engineData.thrust * engineCount;
  const outfitsMass = outfitStats.mass;
  let weaponsMass = 0;
  for (let i = 0; i < weapons.length; i++) {
    const slot = weapons[i];
    if (slot && slot.weapon && slot.weapon.mass != null) {
      weaponsMass += Number(slot.weapon.mass) || 0;
    }
  }
  const totalMass = hull.mass + totalEngineMass + outfitsMass + weaponsMass;

  const accel = (totalThrust * 1000) / totalMass; // m/s/s
  const maxSpeed = accel * ACCEL_LIMIT; // px/s
  const timeToTurnAround = Math.PI / (TURN_RATE * 60); // seconds to turn 180 degrees
  const distanceRequiredToStop = (maxSpeed * maxSpeed) / (2 * accel); // px
  const stoppingDistance = (maxSpeed * timeToTurnAround) + distanceRequiredToStop; // px

  const shipObj = { sprite: newShip, data: null };
  const engineLit = createEngineLitProxy(shipObj, engineLitSprites);
  const engineReverse = engineReverseSprites.length > 0 ? createEngineReverseProxy(shipObj, engineReverseSprites) : null;

  const baseArmor = (hull && hull.armor != null) ? hull.armor : 10;
  const hullMassLimit = (hull && hull.massLimit != null)
    ? Number(hull.massLimit)
    : (totalMass + ((hull && hull.cargoCapacity != null) ? Number(hull.cargoCapacity) : 0));
  const hullCargoCap = Math.max(0, hullMassLimit - totalMass);
  const isMerchant = isMerchantHull(hull);
  const initialCredits = isMerchant
    ? Math.max(STARTING_CREDITS, Math.round(hullCargoCap * 3 + 2000))
    : STARTING_CREDITS;
  const generatedName = generateShipNameLocal(hull && hull.hullClass);

  const newData = {
    id: nextShipId++,
    shipName: generatedName,
    isPlayer: false,
    npcRole: isMerchant ? 'merchant' : 'escort',
    tradeState: createInitialTradeState(),
    vx: 0,
    vy: 0,
    accel,
    maxSpeed,
    timeToTurnAround,
    distanceRequiredToStop,
    stoppingDistance,
    shield: outfitStats.maxShield,
    maxShield: outfitStats.maxShield,
    shieldRegenRate: outfitStats.shieldRegenRate,
    shieldEnergyCost: outfitStats.shieldEnergyCost,
    hullHealth: baseArmor,
    maxHullHealth: baseArmor,
    armor: baseArmor,
    maxArmor: baseArmor,
    shieldHitTimer: 0,
    shieldDownDelay: 0,
    isDisabled: false,
    isDestroyed: false,
    energy: outfitStats.maxEnergy,
    maxEnergy: outfitStats.maxEnergy,
    energyGeneration: outfitStats.energyGeneration,
    hasJumpDrive: outfitStats.hasJumpDrive,
    jumpFuel: outfitStats.maxJumpFuel,
    maxJumpFuel: outfitStats.maxJumpFuel,
    outfits,
    outfitsMass,
    weaponsMass,
    credits: initialCredits,
    boardingProtectedCredits: null,
    plunderTarget: null,
    repairTarget: null,
    fuelTransferTarget: null,
    fuelRequestDonor: null,
    escortOwnerId: null,
    escortPurchasePrice: 0,
    escortDailyFee: 0,
    idealGunsPerCargo: isMerchant ? generateIdealGunsPerCargo() : null,
    cargo: {},
    massLimit: hullMassLimit,
    cargoCapacity: hullCargoCap,
    cargoMass: 0,
    totalMass,
    hull,
    engine: engineData,
    paint: paintColor,
    weapons,
    turretSprites,
    staticSprite,
    engineLitSprites,
    engineReverseSprites,
    engineLitSprite: engineLit,
    engineReverseSprite: engineReverse,
    bakedCanvas: baked.canvas,
    bakedOffsetX: baked.offsetX,
    bakedOffsetY: baked.offsetY,
    aiState: 'APPROACH',
    combatStrategy: null,
    combatTarget: null,
    isRetreating: false,
    isShieldRetreating: false,
    isEnergyRetreating: false,
    playerDamageDealt: 0,
    hostileToPlayer: false,
    formationLeaderId: null,
    isFleetLeader: false,
    formationSlot: null,
    formationOffset: { x: 0, y: FORMATION_DISTANCE },
  };

  let _formationLeader = null;
  Object.defineProperty(newData, 'formationLeader', {
    get() { return _formationLeader; },
    set(val) {
      _formationLeader = val || null;
      newData.formationLeaderId = (_formationLeader && _formationLeader.data && _formationLeader.data.id != null)
        ? _formationLeader.data.id
        : null;
    },
    configurable: true,
    enumerable: true,
  });

  let _turnDir = null;
  Object.defineProperty(newData, 'turnDirection', {
    get() { return _turnDir; },
    set(val) {
      _turnDir = val;
      updateShipEngineVisuals(shipObj);
    },
    configurable: true,
    enumerable: true,
  });

  shipObj.data = newData;
  return shipObj;
}

// Hexagonal Grid and Fleet Formation System (HEX_DIRECTIONS imported from data/constants.js)

function getHexRing(radius) {
  const results = [];
  let hex = {
    q: HEX_DIRECTIONS[4].q * radius,
    r: HEX_DIRECTIONS[4].r * radius,
    s: HEX_DIRECTIONS[4].s * radius,
  };
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < radius; j++) {
      results.push({ q: hex.q, r: hex.r, s: hex.s });
      hex.q += HEX_DIRECTIONS[i].q;
      hex.r += HEX_DIRECTIONS[i].r;
      hex.s += HEX_DIRECTIONS[i].s;
    }
  }
  return results;
}

function hexToPixel(q, r, spacing = FORMATION_DISTANCE) {
  return {
    x: spacing * (q + r / 2),
    y: spacing * (r * Math.sqrt(3) / 2),
  };
}

function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = array[i];
    array[i] = array[j];
    array[j] = temp;
  }
  return array;
}

/**
 * Calculates an arbitrary ordering of hexagonal grid positions around the formation leader.
 * Concentric rings expand outward so the fleet remains cohesive, while positions within each
 * ring are arranged in an arbitrary ordering calculated at fleet formation time.
 */
function calculateArbitraryFormationOrdering(count, spacing = FORMATION_DISTANCE) {
  const slots = [];
  let ringRadius = 1;
  while (slots.length < count) {
    const ringHexes = getHexRing(ringRadius);
    const ringSlots = ringHexes.map((h) => ({
      q: h.q,
      r: h.r,
      ring: ringRadius,
      ...hexToPixel(h.q, h.r, spacing),
    }));

    // Arbitrary ordering: shuffle positions within each ring
    shuffleArray(ringSlots);

    for (const slot of ringSlots) {
      slots.push(slot);
      if (slots.length === count) break;
    }
    ringRadius++;
  }
  return slots;
}

/**
 * Forms or re-forms the fleet, assigning each follower ship a position relative
 * to the leader based on the calculated arbitrary hexagonal grid ordering.
 */
let _doesShipConsiderHostileFn = null;

function isLeaderHostileToShip(ship, candidateLeader) {
  if (!ship || !candidateLeader || ship === candidateLeader || !ship.data || !candidateLeader.data) return false;
  if (typeof _doesShipConsiderHostileFn === 'function') {
    return !!_doesShipConsiderHostileFn(ship, candidateLeader);
  }
  if (ship.data.lastAttacker === candidateLeader) return true;
  if (ship.data.combatTarget === candidateLeader) return true;
  if (ship.data.hostileToPlayer && typeof window !== 'undefined' && candidateLeader === window.playerShip) {
    return true;
  }
  return false;
}

function formFleet(leader, followerShips, spacing = FORMATION_DISTANCE) {
  if (!followerShips || followerShips.length === 0) return;

  const activeFollowers = followerShips.filter(
    (s) => s && s !== leader && s.data && !s.data.isDestroyed && !s.data.isDisabled && !isLeaderHostileToShip(s, leader)
  );
  if (activeFollowers.length === 0) return;

  const orderedSlots = calculateArbitraryFormationOrdering(activeFollowers.length, spacing);

  for (let i = 0; i < activeFollowers.length; i++) {
    const ship = activeFollowers[i];
    const slot = orderedSlots[i];
    ship.data.formationLeader = leader;
    ship.data.isFleetLeader = false;
    ship.data.formationSlot = slot;
    ship.data.formationOffset = { x: slot.x, y: slot.y };
  }
}

/**
 * Resolves a ship's stored leader by formationLeaderId in O(1) when valid,
 * only falling back to a full getFleetLeader scan if the stored leader is
 * missing (e.g. destroyed, disabled, or became hostile) or not yet assigned.
 */
function resolveStoredFleetLeader(ship, allShipsList, shipByIdMap) {
  if (!ship || !ship.data) return null;
  const shipData = ship.data;
  const myColor = shipData.paint ? shipData.paint.name : null;

  // Hired escorts always treat their fleet owner as their leader (regardless of paint)
  if (shipData.escortOwnerId != null) {
    const ownerId = shipData.escortOwnerId;
    let owner = null;
    if (shipByIdMap) {
      owner = shipByIdMap.get(ownerId) || null;
    } else if (shipData.formationLeader && shipData.formationLeader.data && shipData.formationLeader.data.id === ownerId) {
      owner = shipData.formationLeader;
    } else if (Array.isArray(allShipsList)) {
      for (let i = 0; i < allShipsList.length; i++) {
        const s = allShipsList[i];
        if (s && s.data && s.data.id === ownerId) {
          owner = s;
          break;
        }
      }
    }
    const ownerValid = !!(
      owner &&
      owner !== ship &&
      owner.sprite &&
      !owner.sprite.destroyed &&
      owner.data &&
      !owner.data.isDestroyed &&
      !owner.data.isDisabled
    );
    if (ownerValid) {
      if (shipData.formationLeader !== owner) {
        shipData.formationLeader = owner;
      }
      shipData.isFleetLeader = false;
      return owner;
    }
    shipData.formationLeader = null;
    shipData.isFleetLeader = false;
    return null;
  }

  const leaderId = shipData.formationLeaderId;
  if (leaderId != null) {
    let leader = null;
    if (shipByIdMap) {
      leader = shipByIdMap.get(leaderId) || null;
    } else if (shipData.formationLeader && shipData.formationLeader.data && shipData.formationLeader.data.id === leaderId) {
      leader = shipData.formationLeader;
    } else if (Array.isArray(allShipsList)) {
      for (let i = 0; i < allShipsList.length; i++) {
        const s = allShipsList[i];
        if (s && s.data && s.data.id === leaderId) {
          leader = s;
          break;
        }
      }
    }

    const isValid = !!(
      leader &&
      leader !== ship &&
      leader.sprite &&
      !leader.sprite.destroyed &&
      leader.data &&
      !leader.data.isDestroyed &&
      !leader.data.isDisabled &&
      leader.data.paint &&
      leader.data.paint.name === myColor &&
      !isLeaderHostileToShip(ship, leader)
    );
    if (isValid) {
      if (shipData.formationLeader !== leader) {
        shipData.formationLeader = leader;
      }
      return leader;
    }

    // Stored leader was not found (destroyed/disabled/hostile/changed faction): elect a new leader
    const newLeader = getFleetLeader(ship, allShipsList);
    if (newLeader && newLeader !== ship) {
      shipData.formationLeader = newLeader;
      shipData.isFleetLeader = false;
      return newLeader;
    }
    shipData.formationLeader = null;
    shipData.isFleetLeader = true;
    return null;
  }

  // Already designated as its own fleet leader: no separate leader to retreat to
  if (shipData.isFleetLeader) {
    return null;
  }

  // Unassigned ship (never organized yet): resolve once and store the result
  const elected = getFleetLeader(ship, allShipsList);
  if (elected && elected !== ship) {
    shipData.formationLeader = elected;
    shipData.isFleetLeader = false;
    return elected;
  }
  shipData.formationLeader = null;
  shipData.isFleetLeader = true;
  return null;
}

function getShipMaxWeaponRange(ship, target) {
  const defaultRange = (typeof WEAPONS_DATA !== 'undefined' && WEAPONS_DATA.light_blaster && WEAPONS_DATA.light_blaster.projectile)
    ? WEAPONS_DATA.light_blaster.projectile.speed * WEAPONS_DATA.light_blaster.projectile.lifetime * SIM_TIME_PER_REAL_SEC
    : 100 * 0.875 * SIM_TIME_PER_REAL_SEC;
  if (!ship || !ship.data) return defaultRange;
  let maxRange = 0;
  let relativeClosingSpeed = 0;
  if (target && target.sprite && target.data && ship.sprite && ship.data) {
    const dx = target.sprite.x - ship.sprite.x;
    const dy = target.sprite.y - ship.sprite.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0) {
      const losX = dx / dist;
      const losY = dy / dist;
      const relVx = (ship.data.vx || 0) - (target.data.vx || 0);
      const relVy = (ship.data.vy || 0) - (target.data.vy || 0);
      relativeClosingSpeed = relVx * losX + relVy * losY;
    }
  }
  if (ship.data.weapons && ship.data.weapons.length > 0) {
    for (let i = 0; i < ship.data.weapons.length; i++) {
      const slot = ship.data.weapons[i];
      if (slot && slot.weapon && slot.weapon.projectile) {
        const effectiveSpeed = Math.max(0, slot.weapon.projectile.speed + relativeClosingSpeed);
        const r = effectiveSpeed * slot.weapon.projectile.lifetime * SIM_TIME_PER_REAL_SEC;
        if (r > maxRange) maxRange = r;
      }
    }
  }
  const baseRange = maxRange > 0 ? maxRange : defaultRange;
  const targetHitboxRadius = (target && target.data)
    ? (target.data.hull && target.data.hull.hullRadius != null
        ? target.data.hull.hullRadius
        : (target.data.hullRadius != null
            ? target.data.hullRadius
            : (target.data.hitboxRadius != null ? target.data.hitboxRadius : 0)))
    : 0;
  return baseRange + targetHitboxRadius;
}

let perfProfilingEnabled = false;
function perfNow() {
  return typeof globalThis !== 'undefined' && typeof globalThis.__realPerfNow === 'function'
    ? globalThis.__realPerfNow()
    : (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());
}

const PERF_PHASE_NAMES = [
  'playerUpdate',
  'shieldsRegen',
  'projectiles',
  'npcUpdate',
  'cullingAndStellar',
  'overlayGraphics',
  'radar',
  'targetView',
  'statusUI',
  'totalFrame',
];

function createEmptyPerfState() {
  const phases = {};
  for (let i = 0; i < PERF_PHASE_NAMES.length; i++) {
    phases[PERF_PHASE_NAMES[i]] = { totalMs: 0, maxMs: 0 };
  }
  return {
    frames: 0,
    phases,
    counters: {
      projectileCollisionChecks: 0,
      canHitChecks: 0,
      fleetLeaderCalls: 0,
      fleetLeaderScans: 0,
      nearestHostileCalls: 0,
      nearestHostileScans: 0,
      hostilityChecks: 0,
      factionNameLookups: 0,
      shieldCirclesDrawn: 0,
      visibleShipsSum: 0,
      activeProjectilesSum: 0,
    },
  };
}

let perfState = createEmptyPerfState();

function recordPerfPhase(name, ms) {
  const entry = perfState.phases[name];
  if (!entry) return;
  entry.totalMs += ms;
  if (ms > entry.maxMs) entry.maxMs = ms;
}

function getFleetLeader(ship, allShipsList) {
  if (!ship || !ship.data || !ship.data.paint) return null;
  const myColor = ship.data.paint.name;
  const list = allShipsList || (typeof window !== 'undefined' && window.ships && window.playerShip ? [window.playerShip, ...window.ships] : []);
  if (perfProfilingEnabled) {
    perfState.counters.fleetLeaderCalls++;
    perfState.counters.fleetLeaderScans += list.length;
  }
  let best = null;
  for (let i = 0; i < list.length; i++) {
    const s = list[i];
    if (!s || !s.data || s.data.isDestroyed || s.data.isDisabled) continue;
    if (!s.data.paint || s.data.paint.name !== myColor) continue;
    if (s !== ship && isLeaderHostileToShip(ship, s)) continue;
    if (!best || s.data.id < best.data.id) {
      best = s;
    }
  }
  return best;
}

function organizeFleets(allShipsList) {
  const list = allShipsList || (typeof window !== 'undefined' && window.ships && window.playerShip ? [window.playerShip, ...window.ships] : []);
  const activeShips = list.filter((s) => s && s.data && !s.data.isDestroyed && !s.data.isDisabled);
  const activeById = new Map();
  for (let i = 0; i < activeShips.length; i++) {
    activeById.set(activeShips[i].data.id, activeShips[i]);
  }

  // 1. Assign hired escorts directly to their fleet owner first
  const followersByLeader = new Map();
  const nonEscortShips = [];
  for (let i = 0; i < activeShips.length; i++) {
    const s = activeShips[i];
    if (s.data.escortOwnerId != null) {
      const owner = activeById.get(s.data.escortOwnerId) || null;
      if (owner && owner !== s) {
        s.data.isFleetLeader = false;
        s.data.formationLeader = owner;
        if (!followersByLeader.has(owner)) {
          followersByLeader.set(owner, []);
        }
        followersByLeader.get(owner).push(s);
      } else {
        s.data.isFleetLeader = false;
        s.data.formationLeader = null;
        s.data.formationSlot = null;
      }
    } else {
      nonEscortShips.push(s);
    }
  }

  // 2. Group remaining independent ships by faction paint color
  const fleetsByColor = new Map();
  for (let i = 0; i < nonEscortShips.length; i++) {
    const s = nonEscortShips[i];
    const color = (s.data.paint && s.data.paint.name) || 'default';
    if (!fleetsByColor.has(color)) {
      fleetsByColor.set(color, []);
    }
    fleetsByColor.get(color).push(s);
  }

  for (const [, fleet] of fleetsByColor.entries()) {
    fleet.sort((a, b) => a.data.id - b.data.id);

    for (let i = 0; i < fleet.length; i++) {
      const s = fleet[i];
      let chosenLeader = s;
      // Ships that command hired escorts always lead their own fleet
      if (!followersByLeader.has(s)) {
        for (let j = 0; j < fleet.length; j++) {
          const cand = fleet[j];
          if (cand === s || !isLeaderHostileToShip(s, cand)) {
            chosenLeader = cand;
            break;
          }
        }
      }

      if (chosenLeader === s) {
        s.data.formationLeader = null;
        s.data.isFleetLeader = true;
        s.data.formationSlot = null;
      } else {
        s.data.isFleetLeader = false;
        s.data.formationLeader = chosenLeader;
        if (!followersByLeader.has(chosenLeader)) {
          followersByLeader.set(chosenLeader, []);
        }
        followersByLeader.get(chosenLeader).push(s);
      }
    }
  }

  for (const [leader, followers] of followersByLeader.entries()) {
    if (followers.length > 0) {
      formFleet(leader, followers, FORMATION_DISTANCE);
    }
  }
}

const stars = [];
const projectiles = [];
let starContainer = null;
let projectileContainerUnder = null;
let projectileContainerOver = null;

// Active offscreen headless simulation context (null during normal onscreen gameLoop).
// When set, combat/navigation/projectile/shield helpers read time, camera, wrap origin,
// planets, wormholes, and active entity arrays from this context so offscreen battles
// execute the exact same 60 Hz rules and mechanics as onscreen fights without graphics.
let activeSimCtx = null;

function getSimNow() {
  return activeSimCtx ? activeSimCtx.simTimeMs : performance.now();
}

function getSimProjectiles() {
  return activeSimCtx ? activeSimCtx.projectiles : projectiles;
}

function removeProjectile(proj) {
  if (!proj) return;
  if (proj.container && proj.particle) {
    proj.container.removeParticle(proj.particle);
    proj.particle = null;
  } else if (proj.sprite) {
    if (typeof app !== 'undefined' && app && app.stage && typeof app.stage.removeChild === 'function') {
      app.stage.removeChild(proj.sprite);
    }
    if (!proj.sprite.destroyed && typeof proj.sprite.destroy === 'function') {
      proj.sprite.destroy();
    }
    proj.sprite = null;
  }
}

function checkSpeed(vx, vy, speedLimit) {
  const speedSq = vx * vx + vy * vy;
  const limitSq = speedLimit * speedLimit;
  if (speedSq > limitSq && speedSq > 0) {
    const SPEED = Math.sqrt(speedSq);
    const ratio = speedLimit / SPEED;
    return { vx: vx * ratio, vy: vy * ratio };
  }
  return { vx: vx, vy: vy };
}

function applyThrust(ship, delta, accelLimit, throttle = 1) {
  const speedLimit = ship.data.accel * accelLimit;
  const effThrottle = Math.max(0, Math.min(1, Number.isFinite(throttle) ? throttle : 1));
  const dvx = ship.data.accel * effThrottle * delta * (60 / 1000) * Math.sin(ship.sprite.rotation);
  const dvy = ship.data.accel * effThrottle * delta * (60 / 1000) * Math.cos(ship.sprite.rotation);
  const vx = ship.data.vx + dvx;
  const vy = ship.data.vy - dvy;

  return checkSpeed(vx, vy, speedLimit);
}

function applyReverseThrust(ship, delta, accelLimit, throttle = 1) {
  const speedLimit = ship.data.accel * accelLimit;
  const effThrottle = Math.max(0, Math.min(1, Number.isFinite(throttle) ? throttle : 1));
  const dvx = ship.data.accel * effThrottle * delta * (60 / 1000) * Math.sin(ship.sprite.rotation);
  const dvy = ship.data.accel * effThrottle * delta * (60 / 1000) * Math.cos(ship.sprite.rotation);
  const vx = ship.data.vx - dvx;
  const vy = ship.data.vy + dvy;

  return checkSpeed(vx, vy, speedLimit);
}

function getProjectileFadeFactor(proj, now) {
  if (!proj) return 0;
  const fadeStart = (proj.fadeStart != null && Number.isFinite(proj.fadeStart) && proj.fadeStart > 0)
    ? proj.fadeStart
    : 0;
  const baseLifetime = (proj.baseLifetime != null && Number.isFinite(proj.baseLifetime) && proj.baseLifetime > 0)
    ? proj.baseLifetime
    : (proj.lifetime || 0);
  const fadeDuration = (proj.fadeDuration != null && Number.isFinite(proj.fadeDuration))
    ? proj.fadeDuration
    : (fadeStart * baseLifetime);

  const elapsed = (now - proj.originTime) / 1000;
  const remaining = Math.max(0, proj.lifetime - elapsed);
  if (remaining <= 0) return 0;
  if (fadeDuration <= 0 || remaining >= fadeDuration) return 1;
  return Math.max(0, Math.min(1, remaining / fadeDuration));
}

function getProjectileEffectiveDamage(proj, now) {
  if (!proj) return 0;
  const fadeFactor = getProjectileFadeFactor(proj, now);
  const baseDmg = proj.baseDamage != null ? proj.baseDamage : (proj.damage != null ? proj.damage : 1);
  const absorbed = proj.absorbedDamage || 0;
  return Math.max(0, baseDmg * fadeFactor - absorbed);
}

let _getShipSelectedTargetFn = null;

function getShipSelectedTarget(ship) {
  if (!ship || !ship.data) return null;
  if (typeof _getShipSelectedTargetFn === 'function') {
    return _getShipSelectedTargetFn(ship);
  }
  const t = ship.data.combatTarget || null;
  if (!t || !t.data || t.data.isDestroyed || t.data.isPlanet || t.data.isWormhole) {
    return null;
  }
  return t;
}

function spawnProjectile(ship, weaponSlot, selectedTargetOverride) {
  const weapon = weaponSlot.weapon;
  const hardpoint = weaponSlot.hardpoint;
  const projData = weapon.projectile;

  // Record the target the parent ship had selected at the moment of firing
  const rawTarget = selectedTargetOverride !== undefined
    ? selectedTargetOverride
    : getShipSelectedTarget(ship);
  const firedTarget = (rawTarget && rawTarget.data && !rawTarget.data.isPlanet && !rawTarget.data.isWormhole)
    ? rawTarget
    : null;
  const firedTargetId = (firedTarget && firedTarget.data && firedTarget.data.id != null)
    ? firedTarget.data.id
    : null;

  const hullRotation = ship.sprite.rotation;
  const cosHull = Math.cos(hullRotation);
  const sinHull = Math.sin(hullRotation);

  // Hardpoint world coordinates (center of attachment pivot)
  const hpRelX = hardpoint.location.x - ship.sprite.pivot.x;
  const hpRelY = hardpoint.location.y - ship.sprite.pivot.y;
  const hpWorldX = ship.sprite.x + (hpRelX * cosHull - hpRelY * sinHull);
  const hpWorldY = ship.sprite.y + (hpRelX * sinHull + hpRelY * cosHull);

  // Muzzle offset relative to weapon attachmentPoint
  const muzzleLocalX = weapon.projectileOrigin.x - weapon.attachmentPoint.x;
  const muzzleLocalY = weapon.projectileOrigin.y - weapon.attachmentPoint.y;

  // Aiming angle: hull heading for fixed weapons, or hull heading + live turret rotation for turrets
  const turretLocalRot = isTurretWeapon(weapon)
    ? (weaponSlot.turretLocalRotation != null
        ? weaponSlot.turretLocalRotation
        : (weaponSlot.turretSprite ? (weaponSlot.turretSprite.rotation || 0) : 0))
    : 0;
  const aimRotation = hullRotation + turretLocalRot;
  const cosAim = Math.cos(aimRotation);
  const sinAim = Math.sin(aimRotation);
  const spawnX = hpWorldX + (muzzleLocalX * cosAim - muzzleLocalY * sinAim);
  const spawnY = hpWorldY + (muzzleLocalX * sinAim + muzzleLocalY * cosAim);

  // Apply weapon inaccuracy (degrees +/- around aiming direction)
  const inaccuracyDeg = (weapon.inaccuracy != null && Number.isFinite(weapon.inaccuracy) && weapon.inaccuracy > 0)
    ? weapon.inaccuracy
    : 0;
  const inaccuracyRad = inaccuracyDeg > 0
    ? ((Math.random() * 2 - 1) * inaccuracyDeg * Math.PI) / 180
    : 0;
  const fireAngle = aimRotation + inaccuracyRad;

  // Apply duration variability (percent max random shortening applied to projectile lifetime on spawn)
  const rawDurationVar = weapon.durationVariability != null
    ? weapon.durationVariability
    : (projData.durationVariability != null ? projData.durationVariability : 0);
  const durationVarPct = (Number.isFinite(rawDurationVar) && rawDurationVar > 0) ? rawDurationVar : 0;
  const durationMultiplier = durationVarPct > 0
    ? 1 - (Math.random() * (durationVarPct / 100))
    : 1;
  const projectileLifetime = Math.max(0, projData.lifetime * durationMultiplier);

  // Fade-out configuration based on the weapon's expected (base) lifetime
  const rawFadeStart = weapon.fadeStart != null
    ? weapon.fadeStart
    : (projData.fadeStart != null ? projData.fadeStart : 0);
  const fadeStart = (Number.isFinite(rawFadeStart) && rawFadeStart > 0) ? rawFadeStart : 0;
  const baseLifetime = projData.lifetime;
  const fadeDuration = fadeStart > 0 && baseLifetime > 0 ? fadeStart * baseLifetime : 0;
  const baseDamage = projData.damage !== undefined ? projData.damage : 1;
  const originTime = getSimNow();
  const initialFadeFactor = fadeDuration > 0 && projectileLifetime < fadeDuration
    ? Math.max(0, Math.min(1, projectileLifetime / fadeDuration))
    : 1;

  // Velocity: parent ship velocity + weapon velocity in fired direction
  const muzzleSpeed = projData.speed;
  const dirX = Math.sin(fireAngle);
  const dirY = -Math.cos(fireAngle);
  const vx = ship.data.vx + muzzleSpeed * dirX;
  const vy = ship.data.vy + muzzleSpeed * dirY;

  const spinSpeed = projData.rotation !== undefined ? projData.rotation : (projData.rotationSpeed !== undefined ? projData.rotationSpeed : 0.1);

  if (activeSimCtx && activeSimCtx.headless) {
    const headlessSprite = { x: spawnX, y: spawnY, rotation: fireAngle, alpha: initialFadeFactor };
    activeSimCtx.projectiles.push({
      sprite: headlessSprite,
      particle: headlessSprite,
      container: null,
      img: projData.img,
      pivot: projData.pivot || { x: 2, y: 2 },
      onTop: !!hardpoint.onTop,
      vx,
      vy,
      rotation: spinSpeed,
      rotationSpeed: spinSpeed,
      shipId: ship.data.id,
      parentShip: ship,
      ship: ship,
      parent: ship,
      target: firedTarget,
      targetShip: firedTarget,
      targetShipId: firedTargetId,
      originTime,
      baseLifetime,
      lifetime: projectileLifetime,
      fadeStart,
      fadeDuration,
      fadeFactor: initialFadeFactor,
      baseDamage,
      absorbedDamage: 0,
      damage: baseDamage * initialFadeFactor,
    });
    return;
  }

  const texture = (typeof PIXI !== 'undefined' && PIXI.Assets && typeof PIXI.Assets.get === 'function') ? PIXI.Assets.get(projData.img) : null;
  const hasParticleSupport = typeof PIXI !== 'undefined' && typeof PIXI.ParticleContainer === 'function' && typeof PIXI.Particle === 'function';
  const targetContainer = hardpoint.onTop ? projectileContainerOver : projectileContainerUnder;

  if (hasParticleSupport && targetContainer) {
    const texW = (texture && texture.width) ? texture.width : 5;
    const texH = (texture && texture.height) ? texture.height : 5;
    const anchorX = projData.pivot ? ((projData.pivot.x + 0.5) / texW) : 0.5;
    const anchorY = projData.pivot ? ((projData.pivot.y + 0.5) / texH) : 0.5;

    const particle = new PIXI.Particle({
      texture: texture,
      x: spawnX,
      y: spawnY,
      rotation: fireAngle,
      anchorX: anchorX,
      anchorY: anchorY,
    });
    particle.alpha = initialFadeFactor;

    targetContainer.addParticle(particle);

    projectiles.push({
      particle,
      sprite: particle,
      container: targetContainer,
      img: projData.img,
      pivot: projData.pivot || { x: 2, y: 2 },
      onTop: !!hardpoint.onTop,
      vx,
      vy,
      rotation: spinSpeed,
      rotationSpeed: spinSpeed,
      shipId: ship.data.id,
      parentShip: ship,
      ship: ship,
      parent: ship,
      target: firedTarget,
      targetShip: firedTarget,
      targetShipId: firedTargetId,
      originTime,
      baseLifetime,
      lifetime: projectileLifetime,
      fadeStart,
      fadeDuration,
      fadeFactor: initialFadeFactor,
      baseDamage,
      absorbedDamage: 0,
      damage: baseDamage * initialFadeFactor,
    });
  } else {
    // Fallback if ParticleContainer is unavailable (e.g. headless unit tests)
    const sprite = (typeof PIXI !== 'undefined' && typeof PIXI.Sprite === 'function') ? new PIXI.Sprite(texture) : { x: spawnX, y: spawnY, rotation: fireAngle };
    if (sprite.pivot && typeof sprite.pivot.set === 'function') {
      sprite.pivot.set(projData.pivot.x + 0.5, projData.pivot.y + 0.5);
    }
    if (sprite.position && typeof sprite.position.set === 'function') {
      sprite.position.set(spawnX, spawnY);
    } else {
      sprite.x = spawnX;
      sprite.y = spawnY;
    }
    sprite.rotation = fireAngle;
    sprite.alpha = initialFadeFactor;

    if (typeof app !== 'undefined' && app && app.stage) {
      const shipIndex = typeof app.stage.getChildIndex === 'function' ? app.stage.getChildIndex(ship.sprite) : -1;
      if (shipIndex !== -1 && typeof app.stage.addChildAt === 'function') {
        if (hardpoint.onTop) {
          app.stage.addChildAt(sprite, shipIndex + 1);
        } else {
          app.stage.addChildAt(sprite, shipIndex);
        }
      } else if (typeof app.stage.addChild === 'function') {
        app.stage.addChild(sprite);
      }
    }

    projectiles.push({
      sprite,
      particle: sprite,
      container: null,
      img: projData.img,
      pivot: projData.pivot || { x: 2, y: 2 },
      onTop: !!hardpoint.onTop,
      vx,
      vy,
      rotation: spinSpeed,
      rotationSpeed: spinSpeed,
      shipId: ship.data.id,
      parentShip: ship,
      ship: ship,
      parent: ship,
      target: firedTarget,
      targetShip: firedTarget,
      targetShipId: firedTargetId,
      originTime,
      baseLifetime,
      lifetime: projectileLifetime,
      fadeStart,
      fadeDuration,
      fadeFactor: initialFadeFactor,
      baseDamage,
      absorbedDamage: 0,
      damage: baseDamage * initialFadeFactor,
    });
  }
}

function getShipWeaponGroups(ship) {
  if (!ship.data.weapons || ship.data.weapons.length === 0) return [];
  if (ship.data.weaponGroups && ship.data._weaponsRef === ship.data.weapons) {
    return ship.data.weaponGroups;
  }

  const groupMap = new Map();
  for (const slot of ship.data.weapons) {
    const key = slot.weapon.name || slot.weapon.img;
    if (!groupMap.has(key)) {
      groupMap.set(key, {
        weapon: slot.weapon,
        slots: [],
        lastFired: -Infinity,
        nextIndex: 0,
      });
    }
    groupMap.get(key).slots.push(slot);
  }

  ship.data.weaponGroups = Array.from(groupMap.values());
  ship.data._weaponsRef = ship.data.weapons;
  return ship.data.weaponGroups;
}

const ENERGY_RETREAT_REENGAGE_FRACTION = 0.75;

function getShipMinWeaponEnergyCost(ship) {
  if (!ship || !ship.data || !Array.isArray(ship.data.weapons) || ship.data.weapons.length === 0) {
    return 0;
  }
  let minCost = Infinity;
  for (let i = 0; i < ship.data.weapons.length; i++) {
    const slot = ship.data.weapons[i];
    const w = slot && slot.weapon;
    if (!w) continue;
    const cost = w.energyCost != null ? Math.max(0, Number(w.energyCost) || 0) : 0;
    if (cost > 0 && cost < minCost) {
      minCost = cost;
    }
  }
  return Number.isFinite(minCost) ? minCost : 0;
}

function isShipOutOfWeaponEnergy(ship) {
  const minShotCost = getShipMinWeaponEnergyCost(ship);
  if (minShotCost <= 0) return false;
  const currentEnergy = (ship && ship.data && ship.data.energy != null) ? ship.data.energy : 0;
  return currentEnergy < minShotCost;
}

function hasShipRecoveredEnergy(ship) {
  if (!ship || !ship.data) return true;
  const maxEnergy = ship.data.maxEnergy != null ? ship.data.maxEnergy : 0;
  if (maxEnergy <= 0) return true;
  const currentEnergy = ship.data.energy != null ? ship.data.energy : 0;
  return currentEnergy > maxEnergy * ENERGY_RETREAT_REENGAGE_FRACTION;
}

function fireShipWeapons(ship, options = {}) {
  const now = getSimNow();
  const groups = getShipWeaponGroups(ship);
  if (!groups || groups.length === 0) return;

  const turretsOnly = !!(options && options.turretsOnly);
  const fixedOnly = !!(options && options.fixedOnly);
  const requireTurretInRange = !!(options && options.requireTurretInRange);
  const targetOverride = (options && options.target !== undefined) ? options.target : undefined;

  for (const group of groups) {
    const count = group.slots.length;
    if (count === 0) continue;

    const groupIsTurret = isTurretWeapon(group.weapon);
    if (turretsOnly && !groupIsTurret) continue;
    if (fixedOnly && groupIsTurret) continue;

    const cooldownMs = 1000 / group.weapon.fireRate;
    const staggerInterval = cooldownMs / count;
    const energyCost = (group.weapon && group.weapon.energyCost != null)
      ? Math.max(0, group.weapon.energyCost)
      : 0;

    // If the weapon group has been idle for at least a full weapon cooldown,
    // reset to the first weapon so it fires immediately upon engaging weapons.
    if (now - group.lastFired >= cooldownMs) {
      group.nextIndex = 0;
    }

    // Check if the stagger interval has passed since the group last fired
    if (now - group.lastFired >= staggerInterval) {
      const slot = group.slots[group.nextIndex];
      if (groupIsTurret && requireTurretInRange && !slot.turretInRange) {
        continue;
      }
      // Verify that this individual weapon slot has cooled down
      if (now - slot.lastFired >= cooldownMs) {
        if (energyCost > 0) {
          const currentEnergy = (ship && ship.data && ship.data.energy != null) ? ship.data.energy : 0;
          if (currentEnergy < energyCost) {
            continue;
          }
          ship.data.energy = Math.max(0, currentEnergy - energyCost);
        }
        slot.lastFired = now;
        group.lastFired = now;
        group.nextIndex = (group.nextIndex + 1) % count;
        spawnProjectile(ship, slot, targetOverride);
      }
    }
  }
}

function setup() {
  galacticDateObj = new Date(Date.UTC(GALACTIC_START_YEAR, GALACTIC_START_MONTH - 1, GALACTIC_START_DAY));
  updateGalacticDateUI();
  applyCameraOffset();
  const numberOfStars = 20;
  const initBounds = getViewportBounds();
  const hasParticleSupport = typeof PIXI !== 'undefined' && typeof PIXI.ParticleContainer === 'function' && typeof PIXI.Particle === 'function';
  const starTexture = (typeof PIXI !== 'undefined' && PIXI.Assets && typeof PIXI.Assets.get === 'function') ? PIXI.Assets.get("img/stars/Star.png") : null;

  const STAR_DISTANCE_MOD_MIN = 0.75;
  const STAR_DISTANCE_MOD_RANGE = 0.2; // distanceMod spans [0.75, 0.95)
  const STAR_BRIGHTNESS_FAR_AVG = 0.35;
  const STAR_BRIGHTNESS_NEAR_AVG = 0.9;
  const STAR_BRIGHTNESS_JITTER = 0.15;
  const STAR_BRIGHTNESS_MIN = 0.2;
  const STAR_BRIGHTNESS_MAX = 1.0;

  function computeStarBrightness(distanceMod) {
    const depthNorm = Math.max(0, Math.min(1, (distanceMod - STAR_DISTANCE_MOD_MIN) / STAR_DISTANCE_MOD_RANGE));
    const avgBrightness = STAR_BRIGHTNESS_FAR_AVG + depthNorm * (STAR_BRIGHTNESS_NEAR_AVG - STAR_BRIGHTNESS_FAR_AVG);
    const jitter = (Math.random() * 2 - 1) * STAR_BRIGHTNESS_JITTER;
    return Math.max(STAR_BRIGHTNESS_MIN, Math.min(STAR_BRIGHTNESS_MAX, avgBrightness + jitter));
  }

  function assignStarDepthAndBrightness(star) {
    const distanceMod = Math.random() * STAR_DISTANCE_MOD_RANGE + STAR_DISTANCE_MOD_MIN;
    const brightness = computeStarBrightness(distanceMod);
    star.distanceMod = distanceMod;
    star.brightness = brightness;
    star.alpha = brightness;
  }

  if (hasParticleSupport) {
    starContainer = new PIXI.ParticleContainer({
      texture: starTexture,
      dynamicProperties: {
        position: true,
        rotation: false,
        vertex: false,
        uvs: false,
        color: true,
      }
    });
    app.stage.addChild(starContainer);

    for (let i = 0; i < numberOfStars; i++) {
      let x = randomInt(Math.floor(initBounds.minX - OFFSCREEN), Math.ceil(initBounds.maxX + OFFSCREEN));
      let y = randomInt(Math.floor(initBounds.minY - OFFSCREEN), Math.ceil(initBounds.maxY + OFFSCREEN));

      const distanceMod = Math.random() * STAR_DISTANCE_MOD_RANGE + STAR_DISTANCE_MOD_MIN;
      const brightness = computeStarBrightness(distanceMod);
      const star = new PIXI.Particle({
        texture: starTexture,
        x: x,
        y: y,
        anchorX: 0.5,
        anchorY: 0.5,
        alpha: brightness,
      });
      star.distanceMod = distanceMod;
      star.brightness = brightness;

      stars.push(star);
      starContainer.addParticle(star);
    }
  } else {
    for (let i = 0; i < numberOfStars; i++) {
      let star = (typeof PIXI !== 'undefined' && typeof PIXI.Sprite === 'function') ? new PIXI.Sprite(starTexture) : { x: 0, y: 0 };
      let x = randomInt(Math.floor(initBounds.minX - OFFSCREEN), Math.ceil(initBounds.maxX + OFFSCREEN));
      let y = randomInt(Math.floor(initBounds.minY - OFFSCREEN), Math.ceil(initBounds.maxY + OFFSCREEN));

      star.x = x;
      star.y = y;
      assignStarDepthAndBrightness(star);

      stars.push(star);
      if (app && app.stage && typeof app.stage.addChild === 'function') {
        app.stage.addChild(star);
      }
    }
  }

  // Planet container underneath ships and projectiles (rendered above stars, beneath projectiles)
  const planetContainer = (typeof PIXI !== 'undefined' && typeof PIXI.Container === 'function') ? new PIXI.Container() : null;
  if (planetContainer && app && app.stage && typeof app.stage.addChild === 'function') {
    app.stage.addChild(planetContainer);
  }

  // Wormhole container underneath ships and projectiles (alongside planets)
  const wormholeContainer = (typeof PIXI !== 'undefined' && typeof PIXI.Container === 'function') ? new PIXI.Container() : null;
  if (wormholeContainer && app && app.stage && typeof app.stage.addChild === 'function') {
    app.stage.addChild(wormholeContainer);
  }

  const planetTextureContainers = new Map();
  const planetMarketsByKey = new Map();
  const planets = [];
  const wormholes = [];
  const systemCenter = { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 };

  let currentSystem = getSystemByIdLocal(DEFAULT_SYSTEM_ID);
  let currentSystemId = currentSystem ? currentSystem.id : DEFAULT_SYSTEM_ID;
  let selectedMapSystemId = currentSystemId;
  let wormholeAnimTime = 0;

  function createWormholeVisual(def) {
    const x = def.x;
    const y = def.y;
    const radius = def.radius || WORMHOLE_RADIUS;

    if (typeof PIXI === 'undefined' || typeof PIXI.Container !== 'function') {
      const stub = {
        x,
        y,
        visible: true,
        pivot: { x: 0, y: 0, set: (px, py) => { stub.pivot.x = px; stub.pivot.y = py; } },
        position: {
          get x() { return stub.x; },
          set x(v) { stub.x = v; },
          get y() { return stub.y; },
          set y(v) { stub.y = v; },
          set: (nx, ny) => { stub.x = nx; stub.y = ny; }
        },
        _wormholeVisual: { phase: 0, radius },
      };
      return stub;
    }

    const container = new PIXI.Container();
    if (container.position && typeof container.position.set === 'function') {
      container.position.set(x, y);
    }
    container.x = x;
    container.y = y;

    const textures = getWormholeTextures();
    let haloSprite = null;
    let vortexSprite = null;
    let shimmerSprite = null;
    let displacementSprite = null;

    if (textures && typeof PIXI.Sprite === 'function') {
      if (textures.haloTexture) {
        haloSprite = new PIXI.Sprite(textures.haloTexture);
        if (haloSprite.anchor && typeof haloSprite.anchor.set === 'function') haloSprite.anchor.set(0.5);
        container.addChild(haloSprite);
      }
      if (textures.vortexTexture) {
        vortexSprite = new PIXI.Sprite(textures.vortexTexture);
        if (vortexSprite.anchor && typeof vortexSprite.anchor.set === 'function') vortexSprite.anchor.set(0.5);
        container.addChild(vortexSprite);
      }
      if (textures.shimmerTexture) {
        shimmerSprite = new PIXI.Sprite(textures.shimmerTexture);
        if (shimmerSprite.anchor && typeof shimmerSprite.anchor.set === 'function') shimmerSprite.anchor.set(0.5);
        shimmerSprite.alpha = 0.65;
        container.addChild(shimmerSprite);
      }
      // Subtle spacetime ripple displacement filter when supported by PixiJS WebGL renderer
      if (textures.displacementTexture && typeof PIXI.DisplacementFilter === 'function') {
        try {
          displacementSprite = new PIXI.Sprite(textures.displacementTexture);
          if (displacementSprite.anchor && typeof displacementSprite.anchor.set === 'function') {
            displacementSprite.anchor.set(0.5);
          }
          displacementSprite.scale && typeof displacementSprite.scale.set === 'function' && displacementSprite.scale.set(2.2);
          displacementSprite.renderable = false;
          container.addChild(displacementSprite);
          const filter = new PIXI.DisplacementFilter({
            sprite: displacementSprite,
            scale: { x: 14, y: 14 },
          });
          container.filters = [filter];
        } catch (e) {
          displacementSprite = null;
        }
      }
    }

    const ringGraphics = typeof PIXI.Graphics === 'function' ? new PIXI.Graphics() : null;
    if (ringGraphics) {
      container.addChild(ringGraphics);
    }

    container._wormholeVisual = {
      haloSprite,
      vortexSprite,
      shimmerSprite,
      displacementSprite,
      ringGraphics,
      phase: (def.angle || 0) * 3.1,
      radius,
    };

    if (wormholeContainer && typeof wormholeContainer.addChild === 'function') {
      wormholeContainer.addChild(container);
    } else if (app && app.stage && typeof app.stage.addChild === 'function') {
      app.stage.addChild(container);
    }

    return container;
  }

  function clearSystemCelestials() {
    for (let i = 0; i < planets.length; i++) {
      const p = planets[i];
      if (!p) continue;
      if (p.container && typeof p.container.removeParticle === 'function' && p.particle) {
        p.container.removeParticle(p.particle);
      } else if (p.sprite && p.sprite.parent && typeof p.sprite.parent.removeChild === 'function') {
        p.sprite.parent.removeChild(p.sprite);
      }
    }
    planets.length = 0;

    for (const pc of planetTextureContainers.values()) {
      pc.visible = false;
    }

    for (let i = 0; i < wormholes.length; i++) {
      const w = wormholes[i];
      if (!w || !w.sprite) continue;
      if (w.sprite.parent && typeof w.sprite.parent.removeChild === 'function') {
        w.sprite.parent.removeChild(w.sprite);
      }
      if (typeof w.sprite.destroy === 'function') {
        w.sprite.destroy({ children: true });
      }
    }
    wormholes.length = 0;
  }

  function populateSystemCelestials(sys, offsetX = 0, offsetY = 0) {
    clearSystemCelestials();
    systemCenter.x = GAME_WIDTH / 2 + offsetX;
    systemCenter.y = GAME_HEIGHT / 2 + offsetY;
    if (!sys) return;

    const systemPlanets = Array.isArray(sys.planets) ? sys.planets : [];
    for (const def of systemPlanets) {
      const spawnX = def.x + offsetX;
      const spawnY = def.y + offsetY;
      let texture = null;
      if (typeof PIXI !== 'undefined') {
        if (PIXI.Assets && typeof PIXI.Assets.get === 'function') {
          texture = PIXI.Assets.get(def.img);
        }
        if (!texture && PIXI.Texture && typeof PIXI.Texture.from === 'function') {
          texture = PIXI.Texture.from(def.img);
        }
      }

      let particleOrSprite;
      let pContainer = null;

      if (hasParticleSupport) {
        if (!planetTextureContainers.has(def.img)) {
          const pc = new PIXI.ParticleContainer({
            texture: texture,
            dynamicProperties: {
              position: true,
              rotation: false,
              vertex: false,
              uvs: false,
              color: false,
            }
          });
          if (planetContainer) {
            planetContainer.addChild(pc);
          } else if (app && app.stage && typeof app.stage.addChild === 'function') {
            app.stage.addChild(pc);
          }
          planetTextureContainers.set(def.img, pc);
        }
        pContainer = planetTextureContainers.get(def.img);
        pContainer.visible = true;

        const particle = new PIXI.Particle({
          texture: texture,
          x: spawnX,
          y: spawnY,
          anchorX: 0.5,
          anchorY: 0.5,
        });

        // Provide compatibility properties for radar, targeting, and inspection
        particle.pivot = {
          x: def.radius,
          y: def.radius,
          set: (px, py) => { particle.pivot.x = px; particle.pivot.y = py; }
        };
        particle.position = {
          get x() { return particle.x; },
          set x(v) { particle.x = v; },
          get y() { return particle.y; },
          set y(v) { particle.y = v; },
          set: (nx, ny) => { particle.x = nx; particle.y = ny; }
        };
        particle.visible = true;

        pContainer.addParticle(particle);
        particleOrSprite = particle;
      } else if (typeof PIXI !== 'undefined' && typeof PIXI.Sprite === 'function') {
        const sprite = new PIXI.Sprite(texture);
        if (sprite.pivot && typeof sprite.pivot.set === 'function') {
          sprite.pivot.set(def.radius, def.radius);
        }
        if (sprite.position && typeof sprite.position.set === 'function') {
          sprite.position.set(spawnX, spawnY);
        } else {
          sprite.x = spawnX;
          sprite.y = spawnY;
        }
        if (planetContainer) {
          planetContainer.addChild(sprite);
        } else if (app && app.stage && typeof app.stage.addChild === 'function') {
          app.stage.addChild(sprite);
        }
        particleOrSprite = sprite;
      } else {
        particleOrSprite = {
          x: spawnX,
          y: spawnY,
          pivot: { x: def.radius, y: def.radius, set: (px, py) => { particleOrSprite.pivot.x = px; particleOrSprite.pivot.y = py; } },
          position: {
            get x() { return particleOrSprite.x; },
            set x(v) { particleOrSprite.x = v; },
            get y() { return particleOrSprite.y; },
            set y(v) { particleOrSprite.y = v; },
            set: (nx, ny) => { particleOrSprite.x = nx; particleOrSprite.y = ny; }
          },
          visible: true,
        };
      }

      const marketKey = `${sys.id}:${def.name}`;
      if (!planetMarketsByKey.has(marketKey)) {
        const clonedMarket = Array.isArray(def.market)
          ? def.market.map((m) => ({
              goodId: m.goodId,
              price: m.price,
              quantity: m.quantity,
              initialQuantity: m.initialQuantity != null ? m.initialQuantity : m.quantity,
            }))
          : [];
        planetMarketsByKey.set(marketKey, clonedMarket);
      }

      const planetObj = {
        sprite: particleOrSprite,
        particle: particleOrSprite,
        container: pContainer,
        data: {
          id: nextShipId++,
          name: def.name,
          description: def.description,
          isPlanet: true,
          isDestroyed: false,
          radius: def.radius,
          img: def.img,
          settled: def.settled === true,
          population: def.population != null ? Number(def.population) : (def.settled === true ? 1200 : 200),
          industry: def.industry || null,
          fuelPrice: def.settled === true ? (def.fuelPrice != null ? def.fuelPrice : DEFAULT_FUEL_PRICE) : null,
          market: planetMarketsByKey.get(marketKey),
          vx: 0,
          vy: 0,
          shield: 0,
          maxShield: 0,
          hullHealth: 0,
          maxHullHealth: 0,
        }
      };
      planets.push(planetObj);
    }

    // Spawn wormholes leading to each connected system (~10,000m in galaxy-map direction)
    const connections = Array.isArray(sys.connections) ? sys.connections : [];
    for (const targetId of connections) {
      const targetSys = getSystemByIdLocal(targetId);
      if (!targetSys) continue;
      const pos = computeWormholePositionLocal(sys, targetSys);
      if (!pos) continue;

      const whDef = {
        x: pos.x + offsetX,
        y: pos.y + offsetY,
        worldX: pos.worldX,
        worldY: pos.worldY,
        distance: pos.distance,
        angle: pos.angle,
        baseAngle: pos.baseAngle,
        radius: pos.radius || WORMHOLE_RADIUS,
        targetSystemId: targetSys.id,
        targetSystemName: targetSys.name,
        name: `Wormhole (${targetSys.name})`,
      };

      const whVisual = createWormholeVisual(whDef);
      const wormholeObj = {
        sprite: whVisual,
        data: {
          id: nextShipId++,
          name: whDef.name,
          targetSystemId: whDef.targetSystemId,
          targetSystemName: whDef.targetSystemName,
          sourceSystemId: sys.id,
          isWormhole: true,
          isPlanet: false,
          isDestroyed: false,
          radius: whDef.radius,
          worldX: whDef.worldX,
          worldY: whDef.worldY,
          distance: whDef.distance,
          angle: whDef.angle,
          baseAngle: whDef.baseAngle,
          fuelCost: WORMHOLE_FUEL_COST,
          vx: 0,
          vy: 0,
          shield: 0,
          maxShield: 0,
          hullHealth: 0,
          maxHullHealth: 0,
        },
      };
      wormholes.push(wormholeObj);
    }

    if (statusSystemName) {
      statusSystemName.textContent = sys.name;
    }
    const pauseSystemBadge = document.getElementById('pause-system-badge');
    if (pauseSystemBadge) {
      pauseSystemBadge.textContent = `SYSTEM: ${sys.name.toUpperCase()}`;
    }
  }

  populateSystemCelestials(currentSystem, 0, 0);

  if (hasParticleSupport) {
    // Projectile container underneath ships (for hardpoints with onTop = false), positioned above planets
    projectileContainerUnder = new PIXI.ParticleContainer({
      dynamicProperties: {
        position: true,
        rotation: true,
        vertex: false,
        uvs: false,
        color: true,
      }
    });
    app.stage.addChild(projectileContainerUnder);
  }

  // === FACTION & PLAYER DIPLOMACY STATE ===
  const getDiplomacyEntitiesFn = typeof globalThis.getDiplomacyEntities === 'function'
    ? globalThis.getDiplomacyEntities
    : (factionsList) => [{ name: 'Player', label: 'Player', hex: '#38bdf8', isPlayer: true }, ...(factionsList || [])];
  const createDiplomacyFn = typeof globalThis.createInitialDiplomacyState === 'function'
    ? globalThis.createInitialDiplomacyState
    : (factionsList) => {
        const entities = getDiplomacyEntitiesFn(factionsList);
        const fallback = {};
        for (const a of entities) {
          fallback[a.name] = {};
          for (const b of entities) {
            if (a.name === b.name) {
              fallback[a.name][b.name] = { score: 100, status: 'self' };
            } else if (a.name === 'Player' || b.name === 'Player') {
              fallback[a.name][b.name] = { score: 0, status: 'unknown', isMember: false };
            } else {
              fallback[a.name][b.name] = { score: 0, status: 'peace' };
            }
          }
        }
        const defaultPairs = [
          ['Red', 'Blue', -75, 'war'], ['Red', 'Purple', 65, 'allies'], ['Red', 'Orange', -45, 'war'],
          ['Blue', 'Gold', 55, 'allies'], ['Blue', 'Cyan', 80, 'allies'], ['Blue', 'Orange', -85, 'war'],
          ['Green', 'Gold', 60, 'allies'], ['Green', 'Orange', -50, 'war'],
          ['Gold', 'Orange', -70, 'war'],
          ['Purple', 'Cyan', -55, 'war'], ['Purple', 'Pink', 70, 'allies'],
          ['Cyan', 'Orange', -90, 'war'], ['Orange', 'Pink', -60, 'war'],
        ];
        for (const [a, b, s, st] of defaultPairs) {
          if (fallback[a] && fallback[b]) {
            fallback[a][b] = { score: s, status: st };
            fallback[b][a] = { score: s, status: st };
          }
        }
        return fallback;
      };
  const getRelationFn = typeof globalThis.getFactionRelation === 'function'
    ? globalThis.getFactionRelation
    : (state, a, b) => {
        const resolveKey = (raw) => {
          const name = typeof raw === 'string' ? raw : (raw && raw.name);
          if (!name) return null;
          if (state && state[name]) return name;
          const lower = name.toLowerCase();
          if (state) {
            for (const k of Object.keys(state)) {
              if (k.toLowerCase() === lower) return k;
            }
          }
          return name;
        };
        const na = resolveKey(a);
        const nb = resolveKey(b);
        if (!na || !nb) return { score: 0, status: 'peace' };
        if (na === nb) return { score: 100, status: 'self' };
        if (state && state[na] && state[na][nb]) {
          return { score: state[na][nb].score, status: state[na][nb].status, isMember: !!state[na][nb].isMember };
        }
        return (na === 'Player' || nb === 'Player')
          ? { score: 0, status: 'unknown', isMember: false }
          : { score: 0, status: 'peace' };
      };
  const getAlliedFactionsFn = typeof globalThis.getAlliedFactions === 'function'
    ? globalThis.getAlliedFactions
    : (state, faction) => {
        const name = typeof faction === 'string' ? faction : (faction && faction.name);
        if (!state || !name || name === 'Player') return [];
        const key = state[name] ? name : Object.keys(state).find((k) => k.toLowerCase() === name.toLowerCase());
        if (!key || !state[key]) return [];
        return Object.keys(state[key]).filter((k) => k !== key && k !== 'Player' && state[key][k] && state[key][k].status === 'allies');
      };
  const getPlayerStandingForScoreFn = typeof globalThis.getPlayerStandingForScore === 'function'
    ? globalThis.getPlayerStandingForScore
    : (score, isMember = false) => {
        const clamped = Math.max(-100, Math.min(100, Math.round(Number(score) || 0)));
        if (clamped <= -75) return 'hunted';
        if (clamped <= -40) return 'wanted';
        if (clamped <= -15) return 'distrusted';
        if (clamped < 20) return 'unknown';
        if (clamped < 75) return 'respected';
        return isMember ? 'member' : 'hero';
      };
  const setRelationFn = typeof globalThis.setFactionRelation === 'function'
    ? globalThis.setFactionRelation
    : (state, a, b, score, status) => {
        const resolveKey = (raw) => {
          const name = typeof raw === 'string' ? raw : (raw && raw.name);
          if (!name) return null;
          if (state && state[name]) return name;
          const lower = name.toLowerCase();
          if (state) {
            for (const k of Object.keys(state)) {
              if (k.toLowerCase() === lower) return k;
            }
          }
          return name;
        };
        const na = resolveKey(a);
        const nb = resolveKey(b);
        if (!state || !na || !nb || na === nb) return null;
        const clamped = Math.max(-100, Math.min(100, Math.round(Number(score) || 0)));
        if (!state[na]) state[na] = {};
        if (!state[nb]) state[nb] = {};
        if (na === 'Player' || nb === 'Player') {
          const validPlayer = ['hero', 'member', 'respected', 'unknown', 'distrusted', 'wanted', 'hunted'];
          const prev = state[na][nb] || {};
          const resolved = validPlayer.includes(status)
            ? status
            : getPlayerStandingForScoreFn(clamped, !!prev.isMember && clamped >= 0);
          const isMember = resolved === 'member';
          state[na][nb] = { score: clamped, status: resolved, isMember };
          state[nb][na] = { score: clamped, status: resolved, isMember };
          return { score: clamped, status: resolved, isMember };
        }
        const resolved = (status === 'war' || status === 'peace' || status === 'allies')
          ? status
          : (clamped <= -40 ? 'war' : (clamped >= 50 ? 'allies' : 'peace'));
        state[na][nb] = { score: clamped, status: resolved };
        state[nb][na] = { score: clamped, status: resolved };
        return { score: clamped, status: resolved };
      };
  const formatStatusLabelFn = typeof globalThis.formatDiplomacyStatusLabel === 'function'
    ? globalThis.formatDiplomacyStatusLabel
    : (status) => {
        const map = {
          war: 'War', peace: 'Peace', allies: 'Allies',
          hero: 'Hero', member: 'Member', respected: 'Respected',
          unknown: 'Unknown', distrusted: 'Distrusted', wanted: 'Wanted', hunted: 'Hunted',
        };
        return map[status] || 'Peace';
      };

  const REPUTATION_DELTAS_LOCAL = (typeof globalThis.REPUTATION_DELTAS === 'object' && globalThis.REPUTATION_DELTAS)
    ? globalThis.REPUTATION_DELTAS
    : {
        ATTACK_PROVOKE: -1,
        DISABLE_SHIP: -2,
        BOARD_SHIP: -1,
        REPAIR_SHIP: 1,
        DESTROY_SHIP: -5,
      };
  const getWarringFactionsFn = typeof globalThis.getWarringFactions === 'function'
    ? globalThis.getWarringFactions
    : (state, faction) => {
        const raw = typeof faction === 'string' ? faction : (faction && faction.name);
        if (!state || !raw || raw === 'Player') return [];
        const key = state[raw] ? raw : Object.keys(state).find((k) => k.toLowerCase() === raw.toLowerCase());
        if (!key || !state[key]) return [];
        return Object.keys(state[key]).filter((k) => k !== key && k !== 'Player' && state[key][k] && state[key][k].status === 'war');
      };
  const applyPlayerReputationChangeFn = typeof globalThis.applyPlayerReputationChange === 'function'
    ? globalThis.applyPlayerReputationChange
    : (state, targetFaction, delta) => {
        if (!state || !targetFaction || !Number.isFinite(Number(delta)) || Number(delta) === 0) return null;
        const d = Number(delta);
        const prev = getRelationFn(state, 'Player', targetFaction);
        const newRelation = setRelationFn(state, 'Player', targetFaction, (prev ? prev.score : 0) + d);
        const warDelta = Math.round((-d * 0.5) * 100) / 100;
        const warring = getWarringFactionsFn(state, targetFaction);
        const warSpillovers = [];
        for (let i = 0; i < warring.length; i++) {
          const rival = warring[i];
          const rPrev = getRelationFn(state, 'Player', rival);
          const rNew = setRelationFn(state, 'Player', rival, (rPrev ? rPrev.score : 0) + warDelta);
          warSpillovers.push({ faction: rival, delta: warDelta, previousScore: rPrev ? rPrev.score : 0, newRelation: rNew });
        }
        return { targetFaction, delta: d, previousScore: prev ? prev.score : 0, newRelation, warSpillovers };
      };
  const syncPlayerDiplomacyWithFactionFn = typeof globalThis.syncPlayerDiplomacyWithFaction === 'function'
    ? globalThis.syncPlayerDiplomacyWithFaction
    : (state, factionName) => {
        if (!state || !factionName || factionName === 'Player' || !state[factionName]) return null;
        const updated = {};
        updated[factionName] = setRelationFn(state, 'Player', factionName, 100, 'member');
        for (const otherKey of Object.keys(state)) {
          if (otherKey === 'Player' || otherKey === factionName) continue;
          const fRel = getRelationFn(state, factionName, otherKey);
          const score = fRel ? fRel.score : 0;
          updated[otherKey] = setRelationFn(state, 'Player', otherKey, score, getPlayerStandingForScoreFn(score, false));
        }
        return updated;
      };

  const diplomacyState = createDiplomacyFn(FACTION_PAINTS);
  const systemHostileFactions = new Set();

  function getLiveFactionRelation(factionA, factionB) {
    return getRelationFn(diplomacyState, factionA, factionB);
  }

  function setLiveFactionRelation(factionA, factionB, score, status) {
    const updated = setRelationFn(diplomacyState, factionA, factionB, score, status);
    if (updated && activePauseTab === 'diplomacy' && typeof renderDiplomacyTable === 'function') {
      renderDiplomacyTable();
    }
    return updated;
  }

  function adjustPlayerReputationForFaction(targetFaction, delta) {
    if (!targetFaction || !Number.isFinite(Number(delta)) || Number(delta) === 0) return null;
    const result = applyPlayerReputationChangeFn(diplomacyState, targetFaction, Number(delta));
    if (result && activePauseTab === 'diplomacy' && typeof renderDiplomacyTable === 'function') {
      renderDiplomacyTable();
    }
    return result;
  }

  // Daily log of player reputation actions against specific ship IDs (cleared each galactic day).
  const dailyPlayerRepActions = new Set();
  const dailyPlayerRepLog = [];

  /**
   * Applies a player reputation change for a specific action against a specific ship
   * at most once per galactic day per ship (preventing disable/repair or re-provoke farming).
   */
  function applyPlayerShipReputationAction(targetShip, actionKey, delta) {
    if (!targetShip || !targetShip.data || targetShip === playerShip || !actionKey) return null;
    const shipId = targetShip.data.id;
    if (shipId == null) return null;
    const targetFaction = getShipFactionName(targetShip);
    if (!targetFaction) return null;
    const key = `${shipId}:${actionKey}`;
    if (dailyPlayerRepActions.has(key)) {
      return null;
    }
    dailyPlayerRepActions.add(key);
    const result = adjustPlayerReputationForFaction(targetFaction, delta);
    if (result) {
      dailyPlayerRepLog.push({
        day: getSimDayCount(),
        shipId,
        actionKey,
        faction: targetFaction,
        delta: Number(delta),
      });
    }
    return result;
  }

  function getPlanetGoverningFaction(planetOrData, systemId = null) {
    const pData = planetOrData && planetOrData.data ? planetOrData.data : planetOrData;
    const rawFromPlanet = pData && pData.faction ? pData.faction : null;
    let rawFaction = rawFromPlanet;
    if (!rawFaction) {
      const sysId = systemId || getSimSystemId();
      const sys = getSystemByIdLocal(sysId);
      rawFaction = sys && sys.faction ? sys.faction : null;
    }
    if (!rawFaction) return null;
    const cached = factionNameByPaintName.get(rawFaction);
    if (cached !== undefined) return cached;
    const lower = String(rawFaction).toLowerCase();
    const cachedLower = factionNameByPaintName.get(lower);
    return cachedLower !== undefined ? cachedLower : null;
  }

  function getEntityFactionForLanding(shipOrRecord) {
    if (!shipOrRecord) return { isPlayer: false, faction: null };
    if (
      shipOrRecord === 'Player' ||
      shipOrRecord === playerShip ||
      shipOrRecord.isPlayer ||
      (shipOrRecord.data && shipOrRecord.data.isPlayer)
    ) {
      return {
        isPlayer: true,
        faction: playerShip ? getShipFactionName(playerShip) : null,
      };
    }
    if (shipOrRecord.data) {
      return { isPlayer: false, faction: getShipFactionName(shipOrRecord) };
    }
    if (shipOrRecord.paint) {
      return { isPlayer: false, faction: getShipFactionName({ data: shipOrRecord }) };
    }
    if (shipOrRecord.paintName) {
      return { isPlayer: false, faction: getRecordFactionName(shipOrRecord) };
    }
    if (shipOrRecord.faction) {
      const cached = factionNameByPaintName.get(shipOrRecord.faction);
      if (cached !== undefined) return { isPlayer: false, faction: cached };
      const cachedLower = factionNameByPaintName.get(String(shipOrRecord.faction).toLowerCase());
      if (cachedLower !== undefined) return { isPlayer: false, faction: cachedLower };
      return { isPlayer: false, faction: shipOrRecord.faction };
    }
    return { isPlayer: false, faction: null };
  }

  /**
   * Checks whether a ship (player or NPC) is permitted to land on a planet.
   * Planets governed by a faction at war with the ship's faction or with a negative
   * opinion (score < 0) refuse permission to land.
   */
  function canShipLandOnPlanet(shipOrRecord, planetOrData, systemId = null) {
    const planetFaction = getPlanetGoverningFaction(planetOrData, systemId);
    if (!planetFaction) {
      return { allowed: true, faction: null, score: 0 };
    }
    const entity = getEntityFactionForLanding(shipOrRecord);
    if (entity.isPlayer) {
      const playerRel = getLiveFactionRelation('Player', planetFaction);
      const playerScore = playerRel ? playerRel.score : 0;
      if (playerScore < 0) {
        return { allowed: false, faction: planetFaction, score: playerScore, reason: 'negative_player_reputation' };
      }
      if (entity.faction && entity.faction !== planetFaction) {
        const factionRel = getLiveFactionRelation(planetFaction, entity.faction);
        if (factionRel && (factionRel.status === 'war' || factionRel.score < 0)) {
          return {
            allowed: false,
            faction: planetFaction,
            score: factionRel.score,
            reason: factionRel.status === 'war' ? 'faction_at_war' : 'negative_faction_relation',
          };
        }
      }
      return { allowed: true, faction: planetFaction, score: playerScore };
    }

    const npcFaction = entity.faction;
    if (!npcFaction) {
      return { allowed: true, faction: planetFaction, score: 0 };
    }
    if (npcFaction === planetFaction) {
      return { allowed: true, faction: planetFaction, score: 100 };
    }
    const rel = getLiveFactionRelation(planetFaction, npcFaction);
    const score = rel ? rel.score : 0;
    if (rel && (rel.status === 'war' || score < 0)) {
      return {
        allowed: false,
        faction: planetFaction,
        score,
        reason: rel.status === 'war' ? 'faction_at_war' : 'negative_faction_relation',
      };
    }
    return { allowed: true, faction: planetFaction, score };
  }

  function getPaintByName(name) {
    if (!name) return NEUTRAL_PAINT;
    const lower = String(name).toLowerCase();
    if (lower === 'neutral') return NEUTRAL_PAINT;
    return FACTION_PAINTS.find((p) => p.name.toLowerCase() === lower) || null;
  }

  // Precomputed O(1) lookup map from paint name or faction label (canonical & lowercase) to canonical faction name
  const factionNameByPaintName = new Map();
  factionNameByPaintName.set('Neutral', null);
  factionNameByPaintName.set('neutral', null);
  for (let i = 0; i < FACTION_PAINTS.length; i++) {
    const p = FACTION_PAINTS[i];
    if (p && p.name) {
      factionNameByPaintName.set(p.name, p.name);
      factionNameByPaintName.set(p.name.toLowerCase(), p.name);
      if (p.label) {
        factionNameByPaintName.set(p.label, p.name);
        factionNameByPaintName.set(p.label.toLowerCase(), p.name);
      }
    }
  }

  function getShipFactionName(ship) {
    if (perfProfilingEnabled) perfState.counters.factionNameLookups++;
    if (!ship || !ship.data) return null;
    const paint = ship.data.paint;
    if (paint) {
      if (paint.isNeutral) return null;
      const pName = paint.name;
      if (pName) {
        const cached = factionNameByPaintName.get(pName);
        if (cached !== undefined) return cached;
        const lower = String(pName).toLowerCase();
        const cachedLower = factionNameByPaintName.get(lower);
        const resolved = cachedLower !== undefined ? cachedLower : pName;
        factionNameByPaintName.set(pName, resolved);
        return resolved;
      }
    }
    return ship.data.faction || null;
  }

  // Player ship starts with Neutral (off-white) paint, default blaster, and a jump-capable hull
  const jumpCapableHulls = HULLS_DATA.filter((h) => h && h.defaultOutfits && h.defaultOutfits.jump_drive > 0);
  const initialPlayerHull = jumpCapableHulls.length > 0 ? randomChoice(jumpCapableHulls) : null;
  const playerShip = buildShip(initialPlayerHull, null, NEUTRAL_PAINT);
  playerShip.data.shipName = DEFAULT_PLAYER_SHIP_NAME;
  playerShip.data.isPlayer = true;
  playerShip.data.credits = STARTING_CREDITS;
  playerShip.data.npcRole = 'player';
  playerShip.sprite.position.set(GAME_WIDTH / 2, GAME_HEIGHT / 2);
  app.stage.addChild(playerShip.sprite);

  let isGodMode = false;
  let prevStatusKey = null;

  function updatePlayerStatusUI() {
    if (!playerShip || !playerShip.data) return;

    const data = playerShip.data;
    const maxFuel = Math.max(0, Math.round(data.maxJumpFuel != null ? data.maxJumpFuel : 0));
    const currentFuel = Math.max(0, Math.min(maxFuel, Math.round(data.jumpFuel != null ? data.jumpFuel : 0)));

    const maxShield = Math.max(1, Math.round(data.maxShield != null ? data.maxShield : DEFAULT_MAX_SHIELD));
    const currentShield = Math.max(0, Math.min(maxShield, data.shield != null ? data.shield : maxShield));
    const shieldPct = Math.max(0, Math.min(100, (currentShield / maxShield) * 100));

    const maxArmor = Math.max(1, Math.round(data.maxHullHealth != null ? data.maxHullHealth : (data.maxArmor != null ? data.maxArmor : 10)));
    const currentArmor = Math.max(0, Math.min(maxArmor, data.hullHealth != null ? data.hullHealth : (data.armor != null ? data.armor : maxArmor)));
    const armorPct = Math.max(0, Math.min(100, (currentArmor / maxArmor) * 100));

    const maxEnergy = Math.max(0, Number(data.maxEnergy != null ? data.maxEnergy : 0));
    const currentEnergy = Math.max(0, Math.min(maxEnergy, Number(data.energy != null ? data.energy : 0)));
    const energyPct = maxEnergy > 0 ? Math.max(0, Math.min(100, (currentEnergy / maxEnergy) * 100)) : 0;

    const hullName = data.hull ? data.hull.name : '';
    const engineName = data.engine ? data.engine.name : '';
    const maxSpeed = Math.round(data.maxSpeed || 0);
    const credits = Math.round(data.credits != null ? data.credits : STARTING_CREDITS);
    const cargoEntries = getShipCargoEntries(playerShip);
    const cargoMass = getShipCargoMass(playerShip);
    const cargoCapacity = getShipCargoCapacity(playerShip);
    const totalMass = getShipTotalMass(playerShip);
    const cargoSig = cargoEntries.map((c) => `${c.goodId}:${c.quantity}`).join(',');
    const dateStr = getGalacticDate();

    const statusKey = `${Math.ceil(currentShield)}_${maxShield}_${shieldPct.toFixed(1)}_${Math.ceil(currentArmor)}_${maxArmor}_${armorPct.toFixed(1)}_${Math.round(currentEnergy)}_${Math.round(maxEnergy)}_${currentFuel}_${maxFuel}_${hullName}_${engineName}_${maxSpeed}_${totalMass}_${credits}_${cargoCapacity}_${cargoSig}_${dateStr}_${isGodMode}`;
    if (statusKey === prevStatusKey) return;
    prevStatusKey = statusKey;

    // Shield
    const shieldText = `${Math.ceil(currentShield)} / ${maxShield} kJ`;
    if (shieldVal) shieldVal.textContent = shieldText;
    if (shieldBar) shieldBar.style.width = `${shieldPct}%`;
    const hudShieldRow = document.getElementById('hud-shield-row');
    if (hudShieldRow) hudShieldRow.title = `Shield: ${shieldText}`;

    // Armor
    const armorText = `${Math.ceil(currentArmor)} / ${maxArmor}`;
    if (armorVal) armorVal.textContent = armorText;
    if (armorBar) armorBar.style.width = `${armorPct}%`;
    const hudArmorRow = document.getElementById('hud-armor-row');
    if (hudArmorRow) hudArmorRow.title = `Armor: ${armorText}`;

    // Energy
    let energyText = '0 J';
    if (maxEnergy >= 1000) {
      energyText = `${(currentEnergy / 1000).toFixed(1)} / ${(maxEnergy / 1000).toFixed(1)} kJ`;
    } else if (maxEnergy > 0) {
      energyText = `${Math.round(currentEnergy)} / ${Math.round(maxEnergy)} J`;
    }
    if (energyVal) energyVal.textContent = energyText;
    if (energyBar) energyBar.style.width = `${energyPct}%`;
    const hudEnergyRow = document.getElementById('hud-energy-row');
    if (hudEnergyRow) hudEnergyRow.title = `Energy: ${energyText}`;

    // Jump Fuel (Segmented)
    const fuelText = `${currentFuel} / ${maxFuel}`;
    if (fuelVal) fuelVal.textContent = fuelText;
    const hudFuelRow = document.getElementById('hud-fuel-row');
    if (hudFuelRow) hudFuelRow.title = `Jump Fuel: ${fuelText}`;
    if (fuelSegmentsContainer) {
      fuelSegmentsContainer.innerHTML = '';
      if (maxFuel > 0) {
        for (let i = 0; i < maxFuel; i++) {
          const seg = document.createElement('div');
          seg.className = i < currentFuel ? 'fuel-segment filled' : 'fuel-segment empty';
          fuelSegmentsContainer.appendChild(seg);
        }
      } else {
        const emptyTrack = document.createElement('div');
        emptyTrack.className = 'fuel-segment empty';
        fuelSegmentsContainer.appendChild(emptyTrack);
      }
    }

    // Ship Specs
    updateGalacticDateUI();
    if (statusHullName && data.hull) statusHullName.textContent = data.hull.name;
    if (statusEngineName && data.engine) {
      statusEngineName.textContent = data.engine.name === 'turbo_thruster' ? 'Turbo Thruster' : 'Std Thruster';
    }
    if (statusSpeedVal) statusSpeedVal.textContent = `${maxSpeed} px/s`;
    if (statusMassVal && data.hull && data.engine) {
      statusMassVal.textContent = `${Math.round(totalMass).toLocaleString()} kg`;
    }
    if (statusCreditsVal) {
      statusCreditsVal.textContent = `${credits.toLocaleString()} cr`;
    }
    if (statusCargoVal) {
      statusCargoVal.textContent = `${Math.round(cargoMass).toLocaleString()} / ${Math.round(cargoCapacity).toLocaleString()} kg`;
    }
    if (statusCargoList) {
      statusCargoList.innerHTML = '';
      if (cargoEntries.length === 0) {
        const emptyEl = document.createElement('div');
        emptyEl.className = 'cargo-empty';
        emptyEl.textContent = 'Empty';
        statusCargoList.appendChild(emptyEl);
      } else {
        for (const item of cargoEntries) {
          const row = document.createElement('div');
          row.className = 'cargo-item-row';
          const nameSpan = document.createElement('span');
          nameSpan.textContent = item.name;
          const qtySpan = document.createElement('span');
          qtySpan.className = 'cargo-item-qty';
          qtySpan.textContent = `x${item.quantity}`;
          row.appendChild(nameSpan);
          row.appendChild(qtySpan);
          statusCargoList.appendChild(row);
        }
      }
    }

    const playerStatusBadge = document.getElementById("player-status-badge");
    if (playerStatusBadge) {
      if (isGodMode) {
        playerStatusBadge.textContent = 'GOD MODE';
        playerStatusBadge.className = 'status-badge status-warning';
      } else if (data.isDestroyed) {
        playerStatusBadge.textContent = 'DESTROYED';
        playerStatusBadge.className = 'status-badge status-critical';
      } else if (data.isDisabled) {
        playerStatusBadge.textContent = 'DISABLED';
        playerStatusBadge.className = 'status-badge status-critical';
      } else if (currentShield === 0) {
        playerStatusBadge.textContent = 'SHIELD DOWN';
        playerStatusBadge.className = 'status-badge status-warning';
      } else {
        playerStatusBadge.textContent = 'NOMINAL';
        playerStatusBadge.className = 'status-badge';
      }
    }
  }

  let lastTouchInteractContext = null;

  function getTouchInteractContextInfo(target) {
    if (!target || !target.data || target.data.isDestroyed) {
      return { mode: 'none', label: 'Interact', iconId: null };
    }
    if (target.data.isPlanet) {
      return { mode: 'planet', label: 'Land', iconId: 'touch-interact-icon-planet' };
    }
    if (target.data.isWormhole) {
      return { mode: 'wormhole', label: 'Jump', iconId: 'touch-interact-icon-wormhole' };
    }
    if (target.data.isDisabled) {
      return { mode: 'disabled_ship', label: 'Board', iconId: 'touch-interact-icon-board' };
    }
    return { mode: 'ship', label: 'Hail', iconId: 'touch-interact-icon-hail' };
  }

  function updateTouchInteractButton(targetOverride) {
    let target = targetOverride;
    if (target === undefined) {
      try {
        target = typeof getCurrentTarget === 'function' ? getCurrentTarget() : null;
      } catch (_err) {
        target = null;
      }
    }
    const info = getTouchInteractContextInfo(target);
    touchControlState.interactContext = info.mode;
    if (info.mode === lastTouchInteractContext) return info;
    lastTouchInteractContext = info.mode;

    if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return info;
    const btn = document.getElementById('touch-interact-btn');
    const labelEl = document.getElementById('touch-interact-label');
    const allContexts = ['context-none', 'context-planet', 'context-wormhole', 'context-disabled_ship', 'context-ship'];
    const allIconIds = [
      'touch-interact-icon-planet',
      'touch-interact-icon-wormhole',
      'touch-interact-icon-board',
      'touch-interact-icon-hail',
    ];
    if (btn) {
      if (btn.classList) {
        for (const cls of allContexts) btn.classList.remove(cls);
        btn.classList.add(`context-${info.mode}`);
      }
      if (typeof btn.setAttribute === 'function') {
        btn.setAttribute('aria-label', info.label);
        btn.setAttribute('title', info.label);
      } else {
        btn.title = info.label;
      }
    }
    if (labelEl) {
      labelEl.textContent = info.label;
    }
    for (const iconId of allIconIds) {
      const iconEl = document.getElementById(iconId);
      if (iconEl && iconEl.classList) {
        if (iconId === info.iconId) iconEl.classList.remove('hidden');
        else iconEl.classList.add('hidden');
      }
    }
    return info;
  }

  function setTouchControlsEnabled(enabled) {
    const next = !!enabled;
    touchControlState.enabled = next;
    if (!next) {
      resetTouchControls();
    }
    if (typeof document !== 'undefined' && typeof document.getElementById === 'function') {
      const layer = document.getElementById('touch-controls-layer');
      const containerEl = document.getElementById('game-container');
      if (layer && layer.classList) {
        if (next) layer.classList.remove('hidden');
        else layer.classList.add('hidden');
      }
      if (containerEl && containerEl.classList) {
        if (next) containerEl.classList.add('touch-controls-active');
        else containerEl.classList.remove('touch-controls-active');
      }
    }
    updateTouchInteractButton();
    return touchControlState.enabled;
  }

  function initTouchControls() {
    if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;

    const fireBtn = document.getElementById('touch-fire-btn');
    const interactBtn = document.getElementById('touch-interact-btn');
    const prevTargetBtn = document.getElementById('touch-target-prev-btn');
    const hostileTargetBtn = document.getElementById('touch-target-hostile-btn');
    const nextTargetBtn = document.getElementById('touch-target-next-btn');
    const joystickBase = document.getElementById('touch-joystick-base');
    const joystickKnob = document.getElementById('touch-joystick-knob');

    const bindTapActionButton = (btn, onTap) => {
      if (!btn || typeof btn.addEventListener !== 'function') return;
      btn.addEventListener('pointerdown', (e) => {
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        if (btn.classList) btn.classList.add('active');
      });
      const clearActive = () => {
        if (btn.classList) btn.classList.remove('active');
      };
      btn.addEventListener('pointerup', clearActive);
      btn.addEventListener('pointercancel', clearActive);
      btn.addEventListener('pointerleave', clearActive);
      btn.addEventListener('click', (e) => {
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        clearActive();
        if (isGamePaused || isLanded) return;
        onTap();
        updateTouchInteractButton();
        if (typeof btn.blur === 'function') btn.blur();
      });
    };

    if (fireBtn && typeof fireBtn.addEventListener === 'function') {
      fireBtn.addEventListener('click', (e) => {
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
      });
      fireBtn.addEventListener('pointerdown', (e) => {
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (isGamePaused || isLanded) return;
        const pid = e && e.pointerId != null ? e.pointerId : 1;
        touchControlState.firePointerId = pid;
        touchControlState.firing = true;
        if (fireBtn.classList) fireBtn.classList.add('active');
        if (typeof fireBtn.setPointerCapture === 'function' && e && e.pointerId != null) {
          try { fireBtn.setPointerCapture(e.pointerId); } catch (_err) {}
        }
      });
      const endFire = (e) => {
        const pid = e && e.pointerId != null ? e.pointerId : null;
        if (pid !== null && touchControlState.firePointerId !== null && touchControlState.firePointerId !== pid) return;
        touchControlState.firePointerId = null;
        touchControlState.firing = false;
        if (fireBtn.classList) fireBtn.classList.remove('active');
      };
      fireBtn.addEventListener('pointerup', endFire);
      fireBtn.addEventListener('pointercancel', endFire);
      fireBtn.addEventListener('lostpointercapture', endFire);

      if (typeof window === 'undefined' || typeof window.PointerEvent === 'undefined') {
        fireBtn.addEventListener('touchstart', (e) => {
          if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
          if (e && typeof e.preventDefault === 'function') e.preventDefault();
          if (isGamePaused || isLanded) return;
          const t = e && e.changedTouches && e.changedTouches[0];
          touchControlState.firePointerId = t ? t.identifier : 1;
          touchControlState.firing = true;
          if (fireBtn.classList) fireBtn.classList.add('active');
        }, { passive: false });
        const endTouchFire = (e) => {
          const touches = e && e.changedTouches;
          if (touches && touchControlState.firePointerId !== null) {
            for (let i = 0; i < touches.length; i++) {
              if (touches[i] && touches[i].identifier === touchControlState.firePointerId) {
                touchControlState.firePointerId = null;
                touchControlState.firing = false;
                if (fireBtn.classList) fireBtn.classList.remove('active');
                return;
              }
            }
            return;
          }
          touchControlState.firePointerId = null;
          touchControlState.firing = false;
          if (fireBtn.classList) fireBtn.classList.remove('active');
        };
        fireBtn.addEventListener('touchend', endTouchFire);
        fireBtn.addEventListener('touchcancel', endTouchFire);
      }
    }

    bindTapActionButton(interactBtn, () => {
      interactWithTarget();
    });
    bindTapActionButton(prevTargetBtn, () => {
      cycleTarget(true);
    });
    bindTapActionButton(hostileTargetBtn, () => {
      selectNearestHostile();
    });
    bindTapActionButton(nextTargetBtn, () => {
      cycleTarget(false);
    });

    const updateJoystickFromPoint = (clientX, clientY) => {
      if (!joystickBase) return;
      const rect = typeof joystickBase.getBoundingClientRect === 'function'
        ? joystickBase.getBoundingClientRect()
        : { left: 0, top: 0, width: 120, height: 120 };
      const baseW = rect.width > 0 ? rect.width : 120;
      const baseH = rect.height > 0 ? rect.height : 120;
      const cx = rect.left + baseW / 2;
      const cy = rect.top + baseH / 2;

      // Movable circle's center can travel all the way to the perimeter of the outer circle
      const maxRadius = Math.max(12, Math.min(baseW, baseH) / 2);

      const rawDx = clientX - cx;
      const rawDy = clientY - cy;
      const dist = Math.hypot(rawDx, rawDy);
      const clampedDist = Math.min(dist, maxRadius);
      const scale = dist > 0 ? (clampedDist / dist) : 0;
      const clampedX = rawDx * scale;
      const clampedY = rawDy * scale;

      const normMag = maxRadius > 0 ? Math.min(1, dist / maxRadius) : 0;
      const outsideDeadzone = normMag > JOYSTICK_DEADZONE;
      const throttle = outsideDeadzone
        ? Math.max(0, Math.min(1, (normMag - JOYSTICK_DEADZONE) / (1 - JOYSTICK_DEADZONE)))
        : 0;

      touchControlState.joystickActive = true;
      touchControlState.joystickDx = maxRadius > 0 ? (clampedX / maxRadius) : 0;
      touchControlState.joystickDy = maxRadius > 0 ? (clampedY / maxRadius) : 0;
      touchControlState.joystickMagnitude = normMag;
      touchControlState.joystickThrottle = throttle;
      touchControlState.joystickAngle = outsideDeadzone
        ? Math.atan2(rawDx, -rawDy)
        : null;

      if (joystickKnob) {
        if (joystickKnob.classList) joystickKnob.classList.add('active');
        if (joystickKnob.style) {
          joystickKnob.style.transform = `translate(calc(-50% + ${clampedX.toFixed(1)}px), calc(-50% + ${clampedY.toFixed(1)}px))`;
        }
      }
    };

    const releaseJoystick = (pointerId = null) => {
      if (pointerId !== null && touchControlState.joystickPointerId !== pointerId) return;
      touchControlState.joystickPointerId = null;
      touchControlState.joystickActive = false;
      touchControlState.joystickDx = 0;
      touchControlState.joystickDy = 0;
      touchControlState.joystickAngle = null;
      touchControlState.joystickMagnitude = 0;
      touchControlState.joystickThrottle = 0;
      touchControlState.joystickMode = 'idle';
      if (joystickKnob) {
        if (joystickKnob.classList) joystickKnob.classList.remove('active');
        if (joystickKnob.style) joystickKnob.style.transform = 'translate(-50%, -50%)';
      }
    };

    if (joystickBase && typeof joystickBase.addEventListener === 'function') {
      joystickBase.addEventListener('click', (e) => {
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
      });
      joystickBase.addEventListener('pointerdown', (e) => {
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (isGamePaused || isLanded) return;
        const pid = e && e.pointerId != null ? e.pointerId : 1;
        touchControlState.joystickPointerId = pid;
        if (typeof joystickBase.setPointerCapture === 'function' && e && e.pointerId != null) {
          try { joystickBase.setPointerCapture(e.pointerId); } catch (_err) {}
        }
        if (e && typeof e.clientX === 'number' && typeof e.clientY === 'number') {
          updateJoystickFromPoint(e.clientX, e.clientY);
        }
      });
      joystickBase.addEventListener('pointermove', (e) => {
        if (touchControlState.joystickPointerId === null) return;
        const pid = e && e.pointerId != null ? e.pointerId : 1;
        if (pid !== touchControlState.joystickPointerId) return;
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (e && typeof e.clientX === 'number' && typeof e.clientY === 'number') {
          updateJoystickFromPoint(e.clientX, e.clientY);
        }
      });
      const endJoystick = (e) => {
        const pid = e && e.pointerId != null ? e.pointerId : null;
        releaseJoystick(pid);
      };
      joystickBase.addEventListener('pointerup', endJoystick);
      joystickBase.addEventListener('pointercancel', endJoystick);
      joystickBase.addEventListener('lostpointercapture', endJoystick);

      // Legacy touch-events fallback for mobile browsers/WebViews lacking PointerEvent
      if (typeof window === 'undefined' || typeof window.PointerEvent === 'undefined') {
        const findTouchById = (touchList, id) => {
          if (!touchList) return null;
          for (let i = 0; i < touchList.length; i++) {
            if (touchList[i] && touchList[i].identifier === id) return touchList[i];
          }
          return null;
        };
        joystickBase.addEventListener('touchstart', (e) => {
          if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
          if (e && typeof e.preventDefault === 'function') e.preventDefault();
          if (isGamePaused || isLanded) return;
          const t = e && e.changedTouches && e.changedTouches[0];
          if (!t) return;
          touchControlState.joystickPointerId = t.identifier;
          updateJoystickFromPoint(t.clientX, t.clientY);
        }, { passive: false });
        joystickBase.addEventListener('touchmove', (e) => {
          if (touchControlState.joystickPointerId === null) return;
          const t = findTouchById(e && e.changedTouches, touchControlState.joystickPointerId);
          if (!t) return;
          if (e && typeof e.preventDefault === 'function') e.preventDefault();
          updateJoystickFromPoint(t.clientX, t.clientY);
        }, { passive: false });
        const endTouchJoystick = (e) => {
          if (touchControlState.joystickPointerId === null) return;
          const t = findTouchById(e && e.changedTouches, touchControlState.joystickPointerId);
          if (t) releaseJoystick(t.identifier);
        };
        joystickBase.addEventListener('touchend', endTouchJoystick);
        joystickBase.addEventListener('touchcancel', endTouchJoystick);
      }
    }

    setTouchControlsEnabled(detectTouchscreenDevice());

    // Capture-phase runtime fallback: enable touch controls immediately on any real touch or touch pointer
    // (handles large Android phones, tablets, foldables, desktop-site mode, and hybrid laptops)
    if (!touchControlState.enabled && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      const enableOnFirstTouch = () => {
        if (!touchControlState.enabled) {
          setTouchControlsEnabled(true);
        }
        if (typeof window.removeEventListener === 'function') {
          window.removeEventListener('touchstart', enableOnFirstTouch, true);
          window.removeEventListener('pointerdown', enableOnTouchPointer, true);
        }
      };
      const enableOnTouchPointer = (e) => {
        if (e && e.pointerType === 'touch') {
          enableOnFirstTouch();
        }
      };
      window.addEventListener('touchstart', enableOnFirstTouch, { passive: true, capture: true });
      window.addEventListener('pointerdown', enableOnTouchPointer, { passive: true, capture: true });
    }
  }

  initTouchControls();

  let isPseudoFullscreen = false;

  function getNativeFullscreenElement() {
    if (typeof document === 'undefined') return null;
    return document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement ||
      null;
  }

  function isGameFullscreen() {
    return !!(getNativeFullscreenElement() || isPseudoFullscreen);
  }

  function updateFullscreenButtonUI() {
    if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
    const active = isGameFullscreen();
    const btn = document.getElementById('fullscreen-btn');
    const enterIcon = document.getElementById('fullscreen-icon-enter');
    const exitIcon = document.getElementById('fullscreen-icon-exit');
    if (btn) {
      if (btn.classList) {
        if (active) btn.classList.add('active');
        else btn.classList.remove('active');
      }
      const label = active ? 'Exit Fullscreen' : 'Enter Fullscreen';
      if (typeof btn.setAttribute === 'function') {
        btn.setAttribute('aria-label', label);
        btn.setAttribute('title', label);
      } else {
        btn.title = label;
      }
    }
    if (enterIcon && enterIcon.classList) {
      if (active) enterIcon.classList.add('hidden');
      else enterIcon.classList.remove('hidden');
    }
    if (exitIcon && exitIcon.classList) {
      if (active) exitIcon.classList.remove('hidden');
      else exitIcon.classList.add('hidden');
    }
  }

  function applyPseudoFullscreen(active) {
    isPseudoFullscreen = !!active;
    if (typeof document !== 'undefined') {
      const containerEl = typeof document.getElementById === 'function'
        ? document.getElementById('game-container')
        : null;
      if (containerEl && containerEl.classList) {
        if (isPseudoFullscreen) containerEl.classList.add('pseudo-fullscreen');
        else containerEl.classList.remove('pseudo-fullscreen');
      }
      if (document.body && document.body.classList) {
        if (isPseudoFullscreen) document.body.classList.add('pseudo-fullscreen-active');
        else document.body.classList.remove('pseudo-fullscreen-active');
      }
    }
    if (isPseudoFullscreen && typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      try { window.scrollTo(0, 1); } catch (_err) {}
    }
    updateFullscreenButtonUI();
    if (typeof resizeGameViewport === 'function') {
      resizeGameViewport();
    }
  }

  function enterGameFullscreen() {
    if (typeof document === 'undefined') return Promise.resolve(false);
    const targetEl = (typeof document.getElementById === 'function' && document.getElementById('game-container')) ||
      document.documentElement;
    const reqFn = targetEl && (
      targetEl.requestFullscreen ||
      targetEl.webkitRequestFullscreen ||
      targetEl.mozRequestFullScreen ||
      targetEl.msRequestFullscreen
    );
    if (typeof reqFn === 'function') {
      try {
        const res = reqFn.call(targetEl);
        if (res && typeof res.then === 'function') {
          return res.then(() => {
            updateFullscreenButtonUI();
            if (typeof resizeGameViewport === 'function') resizeGameViewport();
            return true;
          }).catch(() => {
            applyPseudoFullscreen(true);
            return true;
          });
        }
        updateFullscreenButtonUI();
        if (typeof resizeGameViewport === 'function') resizeGameViewport();
        return Promise.resolve(true);
      } catch (_err) {
        applyPseudoFullscreen(true);
        return Promise.resolve(true);
      }
    }
    applyPseudoFullscreen(true);
    return Promise.resolve(true);
  }

  function exitGameFullscreen() {
    if (isPseudoFullscreen) {
      applyPseudoFullscreen(false);
      return Promise.resolve(false);
    }
    if (typeof document === 'undefined') return Promise.resolve(false);
    const exitFn = document.exitFullscreen ||
      document.webkitExitFullscreen ||
      document.mozCancelFullScreen ||
      document.msExitFullscreen;
    if (getNativeFullscreenElement() && typeof exitFn === 'function') {
      try {
        const res = exitFn.call(document);
        if (res && typeof res.then === 'function') {
          return res.then(() => {
            updateFullscreenButtonUI();
            if (typeof resizeGameViewport === 'function') resizeGameViewport();
            return false;
          }).catch(() => {
            updateFullscreenButtonUI();
            return false;
          });
        }
      } catch (_err) {}
    }
    updateFullscreenButtonUI();
    if (typeof resizeGameViewport === 'function') resizeGameViewport();
    return Promise.resolve(false);
  }

  function toggleGameFullscreen() {
    if (isGameFullscreen()) {
      return exitGameFullscreen();
    }
    return enterGameFullscreen();
  }

  function initFullscreenButton() {
    if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
    const btn = document.getElementById('fullscreen-btn');
    if (btn && typeof btn.addEventListener === 'function') {
      btn.addEventListener('pointerdown', (e) => {
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
      });
      btn.addEventListener('click', (e) => {
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        toggleGameFullscreen();
        if (typeof btn.blur === 'function') btn.blur();
      });
    }
    const mobilePauseBtn = document.getElementById('mobile-pause-btn');
    if (mobilePauseBtn && typeof mobilePauseBtn.addEventListener === 'function') {
      mobilePauseBtn.addEventListener('pointerdown', (e) => {
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        if (mobilePauseBtn.classList) mobilePauseBtn.classList.add('active');
      });
      const clearPauseActive = () => {
        if (mobilePauseBtn.classList) mobilePauseBtn.classList.remove('active');
      };
      mobilePauseBtn.addEventListener('pointerup', clearPauseActive);
      mobilePauseBtn.addEventListener('pointercancel', clearPauseActive);
      mobilePauseBtn.addEventListener('pointerleave', clearPauseActive);
      mobilePauseBtn.addEventListener('click', (e) => {
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        clearPauseActive();
        if (isHailing || isBoarding || isRecovering) return;
        togglePause('controls');
        if (typeof mobilePauseBtn.blur === 'function') mobilePauseBtn.blur();
      });
    }
    const onFsChange = () => {
      if (!getNativeFullscreenElement() && isPseudoFullscreen) {
        // Leave pseudo-fullscreen untouched if not driven by native exit
      }
      updateFullscreenButtonUI();
      if (typeof resizeGameViewport === 'function') {
        resizeGameViewport();
      }
    };
    if (typeof document.addEventListener === 'function') {
      document.addEventListener('fullscreenchange', onFsChange);
      document.addEventListener('webkitfullscreenchange', onFsChange);
      document.addEventListener('mozfullscreenchange', onFsChange);
      document.addEventListener('MSFullscreenChange', onFsChange);
    }
    updateFullscreenButtonUI();
  }

  initFullscreenButton();

  if (typeof window !== 'undefined') {
    window.detectTouchscreenDevice = detectTouchscreenDevice;
    window.setTouchControlsEnabled = setTouchControlsEnabled;
    window.resetTouchControls = resetTouchControls;
    window.updateTouchInteractButton = updateTouchInteractButton;
    window.touchControlState = touchControlState;
    window.isGameFullscreen = isGameFullscreen;
    window.toggleGameFullscreen = toggleGameFullscreen;
  }

  // Initial update for player status display
  updatePlayerStatusUI();

  const ships = [];

  if (hasParticleSupport) {
    // Projectile container over ships (for hardpoints with onTop = true)
    projectileContainerOver = new PIXI.ParticleContainer({
      dynamicProperties: {
        position: true,
        rotation: true,
        vertex: false,
        uvs: false,
        color: true,
      }
    });
    app.stage.addChild(projectileContainerOver);
  }

  // Shield impact bubble rendering:
  // Uses a single pre-baked circular shield texture + pooled PixiJS v8 ParticleContainer
  // when available (1 batched GPU draw call, zero per-frame vector tessellation),
  // falling back to PIXI.Graphics in minimal headless environments.
  const shieldGraphics = new PIXI.Graphics();
  app.stage.addChild(shieldGraphics);

  const SHIELD_TEX_SIZE = 64;
  const SHIELD_TEX_RADIUS = 28;
  let shieldParticleContainer = null;
  let shieldBubbleTexture = null;
  const shieldActiveParticles = [];
  const shieldParticlePool = [];

  if (
    hasParticleSupport &&
    typeof PIXI.Texture !== 'undefined' &&
    typeof PIXI.Texture.from === 'function' &&
    typeof document !== 'undefined' &&
    typeof document.createElement === 'function'
  ) {
    const sCanvas = document.createElement('canvas');
    sCanvas.width = SHIELD_TEX_SIZE;
    sCanvas.height = SHIELD_TEX_SIZE;
    const sCtx = sCanvas && typeof sCanvas.getContext === 'function' ? sCanvas.getContext('2d') : null;
    if (sCtx && typeof sCtx.arc === 'function' && typeof sCtx.fill === 'function' && typeof sCtx.stroke === 'function') {
      const half = SHIELD_TEX_SIZE / 2;
      sCtx.clearRect(0, 0, SHIELD_TEX_SIZE, SHIELD_TEX_SIZE);
      sCtx.beginPath();
      sCtx.arc(half, half, SHIELD_TEX_RADIUS, 0, Math.PI * 2);
      sCtx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      sCtx.fill();
      sCtx.lineWidth = 2.5;
      sCtx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      sCtx.stroke();
      shieldBubbleTexture = PIXI.Texture.from(sCanvas);
      shieldParticleContainer = new PIXI.ParticleContainer({
        texture: shieldBubbleTexture,
        dynamicProperties: {
          position: true,
          rotation: false,
          vertex: true,
          uvs: false,
          color: true,
        },
      });
      app.stage.addChild(shieldParticleContainer);
    }
  }

  // Tactical targeting bracket graphics in the main view
  const targetBracketGraphics = new PIXI.Graphics();
  app.stage.addChild(targetBracketGraphics);

  // Hull hitbox overlay graphics in the main view
  const hitboxGraphics = new PIXI.Graphics();
  app.stage.addChild(hitboxGraphics);

  // Ship pivot overlay graphics in the main view
  const pivotGraphics = new PIXI.Graphics();
  app.stage.addChild(pivotGraphics);

  function getSimOriginX() {
    if (activeSimCtx) return activeSimCtx.wrapOriginX;
    return playerShip && playerShip.sprite ? playerShip.sprite.x : GAME_WIDTH / 2;
  }

  function getSimOriginY() {
    if (activeSimCtx) return activeSimCtx.wrapOriginY;
    return playerShip && playerShip.sprite ? playerShip.sprite.y : GAME_HEIGHT / 2;
  }

  function getSimCameraVx() {
    if (activeSimCtx) return activeSimCtx.cameraVx;
    return playerShip && playerShip.data ? (playerShip.data.vx || 0) : 0;
  }

  function getSimCameraVy() {
    if (activeSimCtx) return activeSimCtx.cameraVy;
    return playerShip && playerShip.data ? (playerShip.data.vy || 0) : 0;
  }

  function getSimSystemId() {
    return activeSimCtx ? activeSimCtx.systemId : currentSystemId;
  }

  function getSimDayCount() {
    return activeSimCtx ? activeSimCtx.dayCount : galacticDayCount;
  }

  function getSimPlanets() {
    return activeSimCtx ? activeSimCtx.planets : planets;
  }

  function getSimWormholes() {
    return activeSimCtx ? activeSimCtx.wormholes : wormholes;
  }

  function markShipDisabled(ship, dayCountOverride = null) {
    if (!ship || !ship.data) return;
    const wasDisabled = !!ship.data.isDisabled;
    ship.data.isDisabled = true;
    ship.data.aiState = 'DISABLED';
    if (!wasDisabled || ship.data.disabledSinceDay == null) {
      ship.data.disabledSinceDay = dayCountOverride != null ? dayCountOverride : getSimDayCount();
    }
    ensureBoardingCreditFloor(ship);
  }

  function regenerateShields(dtSec, shipsListOverride = null) {
    const allShips = shipsListOverride || [playerShip, ...ships];
    for (let i = 0; i < allShips.length; i++) {
      const s = allShips[i];
      if (!s || !s.data || s.data.isDestroyed || s.data.isDisabled) continue;
      const maxS = s.data.maxShield != null ? Math.max(0, s.data.maxShield) : DEFAULT_MAX_SHIELD;
      const maxE = s.data.maxEnergy != null ? Math.max(0, s.data.maxEnergy) : 0;
      const genW = s.data.energyGeneration != null ? Math.max(0, s.data.energyGeneration) : 0;
      const curE = s.data.energy != null ? Math.max(0, s.data.energy) : maxE;
      const generatedE = genW * dtSec;

      // Delay shield recharging by 1 second after shields go down (reactor still charges capacitor)
      if (s.data.shieldDownDelay > 0) {
        s.data.shieldDownDelay = Math.max(0, s.data.shieldDownDelay - dtSec);
        s.data.energy = Math.min(maxE, curE + generatedE);
        continue;
      }

      const availableE = curE + generatedE;
      if (s.data.shield < maxS) {
        const rate = (s.data.shieldRegenRate != null) ? s.data.shieldRegenRate : 0;
        const costPerPt = (s.data.shieldEnergyCost != null) ? Math.max(0, s.data.shieldEnergyCost) : 0;
        const desiredRestore = Math.max(0, Math.min(maxS - s.data.shield, dtSec * rate));
        if (desiredRestore > 0) {
          if (costPerPt > 0) {
            const energyNeeded = desiredRestore * costPerPt;
            const energySpent = Math.min(availableE, energyNeeded);
            const actualRestore = energySpent / costPerPt;
            s.data.shield = Math.min(maxS, s.data.shield + actualRestore);
            s.data.energy = Math.max(0, Math.min(maxE, availableE - energySpent));
          } else {
            s.data.shield = Math.min(maxS, s.data.shield + desiredRestore);
            s.data.energy = Math.max(0, Math.min(maxE, availableE));
          }
        } else {
          s.data.energy = Math.max(0, Math.min(maxE, availableE));
        }
      } else {
        s.data.energy = Math.max(0, Math.min(maxE, availableE));
      }

      if (s.data.isRetreating && s.data.shield >= maxS - 0.01) {
        s.data.retreatShieldsRecovered = true;
      }
    }
  }

  function updateShieldEffects(dtSec) {
    const vb = getViewportBounds();
    const allShips = [playerShip, ...ships];

    if (shieldParticleContainer && shieldBubbleTexture) {
      let activeIdx = 0;
      for (let i = 0; i < allShips.length; i++) {
        const s = allShips[i];
        if (!s || !s.sprite || !s.data || s.data.isDestroyed) continue;
        if (s.data.shieldHitTimer > 0) {
          s.data.shieldHitTimer = Math.max(0, s.data.shieldHitTimer - dtSec);
          const r = (s.data.hull && s.data.hull.shieldRadius) ? s.data.hull.shieldRadius : 20;

          // Offscreen culling: skip shield bubble if outside viewport
          if (s.sprite.x + r < vb.minX || s.sprite.x - r > vb.maxX || s.sprite.y + r < vb.minY || s.sprite.y - r > vb.maxY) {
            continue;
          }

          const alpha = Math.min(1, s.data.shieldHitTimer / 0.25);
          if (alpha > 0) {
            if (perfProfilingEnabled) perfState.counters.shieldCirclesDrawn++;
            let p;
            if (activeIdx < shieldActiveParticles.length) {
              p = shieldActiveParticles[activeIdx];
            } else {
              p = shieldParticlePool.length > 0
                ? shieldParticlePool.pop()
                : new PIXI.Particle({
                    texture: shieldBubbleTexture,
                    x: 0,
                    y: 0,
                    anchorX: 0.5,
                    anchorY: 0.5,
                  });
              shieldParticleContainer.addParticle(p);
              shieldActiveParticles.push(p);
            }
            const scale = r / SHIELD_TEX_RADIUS;
            p.x = s.sprite.x;
            p.y = s.sprite.y;
            p.scaleX = scale;
            p.scaleY = scale;
            p.alpha = alpha;
            activeIdx++;
          }
        }
      }

      // Return unused particles from previous frame to the pool
      while (shieldActiveParticles.length > activeIdx) {
        const removed = shieldActiveParticles.pop();
        shieldParticleContainer.removeParticle(removed);
        shieldParticlePool.push(removed);
      }
      return;
    }

    if (!shieldGraphics) return;
    shieldGraphics.clear();
    for (let i = 0; i < allShips.length; i++) {
      const s = allShips[i];
      if (!s || !s.sprite || !s.data || s.data.isDestroyed) continue;
      if (s.data.shieldHitTimer > 0) {
        s.data.shieldHitTimer = Math.max(0, s.data.shieldHitTimer - dtSec);
        const r = (s.data.hull && s.data.hull.shieldRadius) ? s.data.hull.shieldRadius : 20;

        // Offscreen culling: skip drawing shield graphics if outside viewport
        if (s.sprite.x + r < vb.minX || s.sprite.x - r > vb.maxX || s.sprite.y + r < vb.minY || s.sprite.y - r > vb.maxY) {
          continue;
        }

        const alpha = Math.min(1, s.data.shieldHitTimer / 0.25);
        if (alpha > 0) {
          if (perfProfilingEnabled) perfState.counters.shieldCirclesDrawn++;
          shieldGraphics.circle(s.sprite.x, s.sprite.y, r);
          shieldGraphics.fill({ color: 0x38bdf8, alpha: 0.22 * alpha });
          shieldGraphics.stroke({ width: 2, color: 0x38bdf8, alpha: 0.85 * alpha });
        }
      }
    }
  }

  function updateHitboxGraphics() {
    if (!hitboxGraphics) return;
    hitboxGraphics.clear();
    if (!showHitboxes) return;

    const allShips = [playerShip, ...ships];
    for (let i = 0; i < allShips.length; i++) {
      const s = allShips[i];
      if (!s || !s.sprite || !s.data || s.data.isDestroyed) continue;

      const r = (s.data.hull && s.data.hull.hullRadius) ? s.data.hull.hullRadius : 6;

      // Offscreen culling: skip drawing if outside viewport
      const vb = getViewportBounds();
      if (s.sprite.x + r < vb.minX || s.sprite.x - r > vb.maxX || s.sprite.y + r < vb.minY || s.sprite.y - r > vb.maxY) {
        continue;
      }

      hitboxGraphics.circle(s.sprite.x, s.sprite.y, r);
      hitboxGraphics.fill({ color: 0xef4444, alpha: 0.3 });
      hitboxGraphics.stroke({ width: 1.5, color: 0xef4444, alpha: 0.9 });
    }
  }

  function updatePivotGraphics() {
    if (!pivotGraphics) return;
    pivotGraphics.clear();
    if (!showPivots) return;

    const allShips = [playerShip, ...ships];
    for (let i = 0; i < allShips.length; i++) {
      const s = allShips[i];
      if (!s || !s.sprite || !s.data || s.data.isDestroyed) continue;

      const px = Math.round(s.sprite.x);
      const py = Math.round(s.sprite.y);

      // Offscreen culling: skip drawing if outside viewport
      const vb = getViewportBounds();
      if (px + PIVOT_HALF < vb.minX || px - PIVOT_HALF > vb.maxX || py + PIVOT_HALF < vb.minY || py - PIVOT_HALF > vb.maxY) {
        continue;
      }

      if (typeof pivotGraphics.rect === 'function') {
        pivotGraphics.rect(px - PIVOT_HALF, py - PIVOT_HALF, PIVOT_SIZE, PIVOT_SIZE);
      } else if (typeof pivotGraphics.drawRect === 'function') {
        pivotGraphics.drawRect(px - PIVOT_HALF, py - PIVOT_HALF, PIVOT_SIZE, PIVOT_SIZE);
      } else {
        pivotGraphics.circle(px, py, PIVOT_SIZE / 2);
      }
      if (typeof pivotGraphics.fill === 'function') {
        pivotGraphics.fill({ color: 0xc084fc, alpha: 1.0 });
      }
    }
  }

  // =========================================================================
  // PERSISTENT GALAXY NPC REGISTRY, DAILY MARKET REPLENISHMENT & TRADING AI
  // =========================================================================
  const galaxyNpcRegistry = new Map(); // shipId -> persistent NPC record
  const escortIdsByOwner = new Map(); // ownerId -> Set<escortId> (O(1) fleet escort lookup)
  const escortOwnerByEscortId = new Map(); // escortId -> ownerId

  function syncEscortOwnerIndex(escortId, newOwnerId) {
    if (escortId == null) return;
    const prevOwner = escortOwnerByEscortId.get(escortId);
    if (prevOwner === newOwnerId) return;
    if (prevOwner != null) {
      const prevSet = escortIdsByOwner.get(prevOwner);
      if (prevSet) {
        prevSet.delete(escortId);
        if (prevSet.size === 0) escortIdsByOwner.delete(prevOwner);
      }
    }
    if (newOwnerId != null) {
      let nextSet = escortIdsByOwner.get(newOwnerId);
      if (!nextSet) {
        nextSet = new Set();
        escortIdsByOwner.set(newOwnerId, nextSet);
      }
      nextSet.add(escortId);
      escortOwnerByEscortId.set(escortId, newOwnerId);
    } else {
      escortOwnerByEscortId.delete(escortId);
    }
  }

  const _origRegistrySet = galaxyNpcRegistry.set.bind(galaxyNpcRegistry);
  const _origRegistryDelete = galaxyNpcRegistry.delete.bind(galaxyNpcRegistry);
  const _origRegistryClear = galaxyNpcRegistry.clear.bind(galaxyNpcRegistry);
  galaxyNpcRegistry.set = function (id, rec) {
    syncEscortOwnerIndex(id, rec && !rec.isDestroyed ? (rec.escortOwnerId != null ? rec.escortOwnerId : null) : null);
    return _origRegistrySet(id, rec);
  };
  galaxyNpcRegistry.delete = function (id) {
    syncEscortOwnerIndex(id, null);
    return _origRegistryDelete(id);
  };
  galaxyNpcRegistry.clear = function () {
    escortIdsByOwner.clear();
    escortOwnerByEscortId.clear();
    return _origRegistryClear();
  };

  const NPC_LANDING_ANIM_DURATION = 0.75; // seconds to shrink/grow during landing/takeoff

  function cloneCargoMap(cargo) {
    const out = {};
    if (!cargo || typeof cargo !== 'object') return out;
    const keys = Object.keys(cargo);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const entry = cargo[k];
      if (entry && entry.quantity > 0) {
        out[k] = { ...entry };
      }
    }
    return out;
  }

  function getCargoMassFromMap(cargo) {
    if (!cargo || typeof cargo !== 'object') return 0;
    let total = 0;
    const keys = Object.keys(cargo);
    for (let i = 0; i < keys.length; i++) {
      const entry = cargo[keys[i]];
      if (!entry || entry.quantity <= 0) continue;
      const good = getGoodByIdLocal(entry.goodId || keys[i]);
      const unitMass = entry.unitMass != null ? entry.unitMass : (good && good.unitMass != null ? good.unitMass : 0);
      total += unitMass * entry.quantity;
    }
    return total;
  }

  // =========================================================================
  // FLEET ECONOMY: CREW WAGES, ESCORTS, CARGO POOLING, REFUEL & FUEL TRANSFER
  // =========================================================================
  const hullStockSummaryCache = new Map();

  function getHullStockSummary(hull) {
    if (!hull || !hull.name) return null;
    let cached = hullStockSummaryCache.get(hull.name);
    if (!cached) {
      const st = getHullStockStats(hull);
      if (!st) return null;
      cached = {
        stockPrice: st.stockPrice,
        cargoCapacity: st.cargoCapacity,
        hasJumpDrive: st.hasJumpDrive,
        maxJumpFuel: st.maxJumpFuel,
        crew: getHullCrew(hull),
        guns: getShipGunCount(hull),
      };
      hullStockSummaryCache.set(hull.name, cached);
    }
    return cached;
  }

  function getEscortHireCost(hull) {
    const sum = getHullStockSummary(hull);
    return sum ? Math.round(sum.stockPrice * ESCORT_HIRE_FEE_RATIO) : 0;
  }

  function getEscortDailyShipFee(shipOrRecordOrHull) {
    if (!shipOrRecordOrHull) return 0;
    const d = shipOrRecordOrHull.data ? shipOrRecordOrHull.data : shipOrRecordOrHull;
    if (d.escortDailyFee != null && Number(d.escortDailyFee) > 0) {
      return Math.round(Number(d.escortDailyFee));
    }
    if (d.escortPurchasePrice != null && Number(d.escortPurchasePrice) > 0) {
      return Math.round(Number(d.escortPurchasePrice) * ESCORT_DAILY_FEE_RATIO);
    }
    const hull = d.hull || (d.hullName ? HULLS_DATA.find((h) => h && h.name === d.hullName) : d);
    const sum = getHullStockSummary(hull);
    return sum ? Math.round(sum.stockPrice * ESCORT_DAILY_FEE_RATIO) : 0;
  }

  function getEscortDailyCrewWage(shipOrRecordOrHull) {
    return getHullCrew(shipOrRecordOrHull) * CREW_DAILY_WAGE;
  }

  function getEscortTotalDailyCost(shipOrRecordOrHull) {
    return getEscortDailyShipFee(shipOrRecordOrHull) + getEscortDailyCrewWage(shipOrRecordOrHull);
  }

  function getEntityCargoCapacity(shipOrRecord) {
    if (!shipOrRecord) return 0;
    if (shipOrRecord.data) return getShipCargoCapacity(shipOrRecord);
    if (shipOrRecord.cargoCapacity != null) return Math.max(0, Number(shipOrRecord.cargoCapacity) || 0);
    const hull = shipOrRecord.hull || (shipOrRecord.hullName ? HULLS_DATA.find((h) => h && h.name === shipOrRecord.hullName) : null);
    const sum = getHullStockSummary(hull);
    return sum ? sum.cargoCapacity : 0;
  }

  function getEntityCargoMass(shipOrRecord) {
    if (!shipOrRecord) return 0;
    if (shipOrRecord.data) return getShipCargoMass(shipOrRecord);
    return getCargoMassFromMap(shipOrRecord.cargo);
  }

  function getEntityCargoMap(shipOrRecord) {
    if (!shipOrRecord) return null;
    const target = shipOrRecord.data ? shipOrRecord.data : shipOrRecord;
    if (!target.cargo || typeof target.cargo !== 'object') {
      target.cargo = {};
    }
    return target.cargo;
  }

  function syncEntityCargoPhysics(shipOrRecord) {
    if (!shipOrRecord) return;
    if (shipOrRecord.data) {
      recalculateShipPhysics(shipOrRecord);
      // Mirror updated cargo back to registry if tracked there
      const rec = galaxyNpcRegistry.get(shipOrRecord.data.id);
      if (rec) {
        rec.cargo = cloneCargoMap(shipOrRecord.data.cargo);
        rec.cargoMass = getCargoMassFromMap(rec.cargo);
        rec.jumpFuel = shipOrRecord.data.jumpFuel;
        rec.credits = shipOrRecord.data.credits;
      }
    } else {
      shipOrRecord.cargoMass = getCargoMassFromMap(shipOrRecord.cargo);
    }
  }

  /**
   * Returns active (non-destroyed) hired escorts belonging to leaderId.
   * Deduplicates live ships in active space against persistent records in galaxyNpcRegistry.
   */
  function getFleetEscortsForLeader(leaderId, systemId = null, includeRegistryRecords = true) {
    if (leaderId == null) return [];
    const results = [];
    const seenIds = new Set();
    const liveList = activeSimCtx ? activeSimCtx.ships : ships;
    const liveSysId = getSimSystemId();

    if (systemId == null || systemId === liveSysId) {
      for (let i = 0; i < liveList.length; i++) {
        const s = liveList[i];
        if (!s || !s.data || s.data.isDestroyed) continue;
        if (s.data.escortOwnerId !== leaderId) continue;
        seenIds.add(s.data.id);
        results.push(s);
      }
    }

    if (includeRegistryRecords) {
      const indexedIds = escortIdsByOwner.get(leaderId);
      if (indexedIds && indexedIds.size > 0) {
        for (const eid of indexedIds) {
          if (seenIds.has(eid)) continue;
          const rec = galaxyNpcRegistry.get(eid);
          if (!rec || rec.isDestroyed || rec.escortOwnerId !== leaderId) continue;
          if (systemId != null && rec.systemId !== systemId) continue;
          seenIds.add(eid);
          results.push(rec);
        }
      }
    }

    if (results.length > 1) {
      results.sort((a, b) => {
        const idA = a.data ? a.data.id : a.id;
        const idB = b.data ? b.data.id : b.id;
        return idA - idB;
      });
    }
    return results;
  }

  function getFleetCargoCapacity(leader, escorts = null) {
    if (!leader) return 0;
    const leaderId = leader.data ? leader.data.id : leader.id;
    const list = Array.isArray(escorts) ? escorts : getFleetEscortsForLeader(leaderId, getSimSystemId(), true);
    let total = getEntityCargoCapacity(leader);
    for (let i = 0; i < list.length; i++) {
      total += getEntityCargoCapacity(list[i]);
    }
    return total;
  }

  function getFleetCargoMass(leader, escorts = null) {
    if (!leader) return 0;
    const leaderId = leader.data ? leader.data.id : leader.id;
    const list = Array.isArray(escorts) ? escorts : getFleetEscortsForLeader(leaderId, getSimSystemId(), true);
    let total = getEntityCargoMass(leader);
    for (let i = 0; i < list.length; i++) {
      total += getEntityCargoMass(list[i]);
    }
    return total;
  }

  function getFleetFreeCargoSpace(leader, escorts = null) {
    if (!leader) return 0;
    const leaderId = leader.data ? leader.data.id : leader.id;
    const list = Array.isArray(escorts) ? escorts : getFleetEscortsForLeader(leaderId, getSimSystemId(), true);
    let free = Math.max(0, getEntityCargoCapacity(leader) - getEntityCargoMass(leader));
    for (let i = 0; i < list.length; i++) {
      free += Math.max(0, getEntityCargoCapacity(list[i]) - getEntityCargoMass(list[i]));
    }
    return free;
  }

  function getFleetCargoEntries(leader, escorts = null) {
    if (!leader) return [];
    const leaderId = leader.data ? leader.data.id : leader.id;
    const list = Array.isArray(escorts) ? escorts : getFleetEscortsForLeader(leaderId, getSimSystemId(), true);
    const members = [leader, ...list];
    const byGood = new Map();

    for (let m = 0; m < members.length; m++) {
      const cargo = getEntityCargoMap(members[m]);
      if (!cargo) continue;
      const keys = Object.keys(cargo);
      for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        const entry = cargo[key];
        if (!entry || entry.quantity <= 0) continue;
        const goodId = entry.goodId || key;
        const good = getGoodByIdLocal(goodId);
        const unitMass = entry.unitMass != null ? entry.unitMass : (good && good.unitMass != null ? good.unitMass : 0);
        const name = entry.name || (good && good.name) || goodId;
        const prev = byGood.get(goodId);
        if (!prev) {
          byGood.set(goodId, {
            goodId,
            name,
            unitMass,
            quantity: entry.quantity,
            totalCost: (entry.avgPrice || 0) * entry.quantity,
          });
        } else {
          prev.quantity += entry.quantity;
          prev.totalCost += (entry.avgPrice || 0) * entry.quantity;
        }
      }
    }

    const out = [];
    for (const item of byGood.values()) {
      out.push({
        goodId: item.goodId,
        name: item.name,
        unitMass: item.unitMass,
        quantity: item.quantity,
        totalMass: item.unitMass * item.quantity,
        avgPrice: item.quantity > 0 ? item.totalCost / item.quantity : 0,
      });
    }
    return out;
  }

  /**
   * Loads purchased cargo onto the lead ship FIRST, then onto escorts in order.
   */
  function loadCargoIntoFleet(leader, escorts, goodId, goodName, unitMass, qty, unitPrice) {
    const members = [leader, ...(Array.isArray(escorts) ? escorts : [])];
    let remaining = Math.max(0, Math.floor(qty));
    let totalLoaded = 0;

    for (let m = 0; m < members.length && remaining > 0; m++) {
      const member = members[m];
      if (!member) continue;
      const freeMass = Math.max(0, getEntityCargoCapacity(member) - getEntityCargoMass(member));
      const canFit = unitMass > 0 ? Math.floor(freeMass / unitMass) : remaining;
      const addQty = Math.min(remaining, canFit);
      if (addQty <= 0) continue;

      const cargo = getEntityCargoMap(member);
      const prev = cargo[goodId];
      const oldQty = prev ? prev.quantity : 0;
      const oldAvg = prev ? prev.avgPrice : 0;
      const newQty = oldQty + addQty;
      const newAvg = ((oldQty * oldAvg) + (addQty * unitPrice)) / newQty;

      cargo[goodId] = {
        goodId,
        name: goodName,
        unitMass,
        quantity: newQty,
        avgPrice: newAvg,
      };
      syncEntityCargoPhysics(member);
      remaining -= addQty;
      totalLoaded += addQty;
    }

    return totalLoaded;
  }

  /**
   * Removes cargo from the fleet (unloading escorts first to keep cargo consolidated on the lead ship,
   * then unloading the lead ship) and returns total removed units and total cost basis.
   */
  function unloadCargoFromFleet(leader, escorts, goodId, qty) {
    const escortList = Array.isArray(escorts) ? escorts : [];
    const members = [...escortList.slice().reverse(), leader];
    let remaining = Math.max(0, Math.floor(qty));
    let removedQty = 0;
    let totalCostBasis = 0;

    for (let m = 0; m < members.length && remaining > 0; m++) {
      const member = members[m];
      if (!member) continue;
      const cargo = getEntityCargoMap(member);
      const entry = cargo && cargo[goodId];
      if (!entry || entry.quantity <= 0) continue;

      const take = Math.min(remaining, entry.quantity);
      totalCostBasis += (entry.avgPrice || 0) * take;
      entry.quantity -= take;
      if (entry.quantity <= 0) {
        delete cargo[goodId];
      }
      syncEntityCargoPhysics(member);
      remaining -= take;
      removedQty += take;
    }

    return { removedQty, totalCostBasis };
  }

  function getFleetDailyUpkeep(leader, escorts = null) {
    const leadCrewWage = getLeadShipCrewWage(leader);
    const leaderId = leader && (leader.data ? leader.data.id : leader.id);
    const list = Array.isArray(escorts) ? escorts : getFleetEscortsForLeader(leaderId, null, true);
    let escortTotalCost = 0;
    const escortBreakdown = [];

    for (let i = 0; i < list.length; i++) {
      const esc = list[i];
      if (!esc) continue;
      const shipFee = getEscortDailyShipFee(esc);
      const crewWage = getEscortDailyCrewWage(esc);
      const total = shipFee + crewWage;
      escortTotalCost += total;
      escortBreakdown.push({ escort: esc, shipFee, crewWage, total });
    }

    return {
      leadCrewWage,
      escortTotalCost,
      totalDailyCost: leadCrewWage + escortTotalCost,
      escortBreakdown,
    };
  }

  function abandonEscortFromFleet(escortItem) {
    if (!escortItem) return null;
    const isLive = !!escortItem.data;
    const d = isLive ? escortItem.data : escortItem;
    const escId = d.id;
    const hull = d.hull || (d.hullName ? HULLS_DATA.find((h) => h && h.name === d.hullName) : null);
    const shipName = d.shipName || (hull && hull.name) || 'Escort';

    d.escortOwnerId = null;
    d.escortPurchasePrice = 0;
    d.escortDailyFee = 0;
    d.npcRole = isMerchantHull(hull) ? 'merchant' : 'escort';
    if (isLive) {
      d.formationLeader = null;
      d.fuelTransferTarget = null;
      d.fuelRequestDonor = null;
      if (d.npcRole === 'merchant' && d.idealGunsPerCargo == null) {
        d.idealGunsPerCargo = generateIdealGunsPerCargo();
      }
    }

    const rec = galaxyNpcRegistry.get(escId);
    if (rec && rec !== d) {
      rec.escortOwnerId = null;
      rec.escortPurchasePrice = 0;
      rec.escortDailyFee = 0;
      rec.npcRole = isMerchantHull(hull) ? 'merchant' : 'escort';
    }
    syncEscortOwnerIndex(escId, null);
    return shipName;
  }

  /**
   * Deducts daily crew wages and escort upkeep when exiting a wormhole or departing a planet.
   * - Hired escorts that cannot be paid abandon the fleet (without putting the captain in debt).
   * - Lead ship crew wages are always paid and ARE allowed to push the captain into negative credits (debt).
   */
  function payDailyCrewAndFleetWages(leader, escorts = null) {
    if (!leader) {
      return { leadCrewWage: 0, paidEscortTotal: 0, totalPaid: 0, paidEscorts: [], abandonedNames: [], leadCrew: 1 };
    }
    const leaderState = leader.data ? leader.data : leader;
    const leaderId = leaderState.id;
    const leadCrew = getHullCrew(leader);
    const leadCrewWage = getLeadShipCrewWage(leader);
    const list = Array.isArray(escorts) ? escorts : getFleetEscortsForLeader(leaderId, null, true);

    let credits = Number(leaderState.credits) || 0;
    let paidEscortTotal = 0;
    const paidEscorts = [];
    const abandonedNames = [];

    // Pay escorts that can be afforded alongside the captain's own crew obligations;
    // any escort that cannot be afforded abandons the fleet.
    for (let i = 0; i < list.length; i++) {
      const esc = list[i];
      if (!esc) continue;
      const escCost = getEscortTotalDailyCost(esc);
      if (credits >= leadCrewWage + paidEscortTotal + escCost) {
        paidEscortTotal += escCost;
        paidEscorts.push(esc);
      } else {
        const abandonedName = abandonEscortFromFleet(esc);
        if (abandonedName) abandonedNames.push(abandonedName);
      }
    }

    const totalPaid = leadCrewWage + paidEscortTotal;
    leaderState.credits = Math.round(credits - totalPaid);

    // Sync leader credits to registry if NPC
    if (!leaderState.isPlayer && leaderId != null) {
      const rec = galaxyNpcRegistry.get(leaderId);
      if (rec && rec !== leaderState) {
        rec.credits = leaderState.credits;
      }
    }

    return {
      leadCrew,
      leadCrewWage,
      paidEscortTotal,
      totalPaid,
      paidEscorts,
      abandonedNames,
      creditsAfter: leaderState.credits,
    };
  }

  function formatPlayerWagePaymentNotice(payment) {
    if (!payment) return '';
    const parts = [];
    if (payment.paidEscorts && payment.paidEscorts.length > 0) {
      parts.push(`You pay your fleet and crew ${payment.totalPaid.toLocaleString()} cr.`);
    } else if (payment.leadCrew > 1 && payment.totalPaid > 0) {
      parts.push(`You pay your crew ${payment.totalPaid.toLocaleString()} cr.`);
    }
    if (payment.abandonedNames && payment.abandonedNames.length > 0) {
      const names = payment.abandonedNames.join(', ');
      parts.push(`${names} abandoned your fleet due to insufficient funds.`);
    }
    return parts.join(' ');
  }

  /**
   * Refuels escort ships on a settled planet at their fleet leader's expense.
   */
  function refuelFleetEscortsOnPlanet(leader, escorts, planetData) {
    if (!leader || !planetData || planetData.settled !== true) return { refueledUnits: 0, totalCost: 0 };
    const leaderState = leader.data ? leader.data : leader;
    const fuelPrice = planetData.fuelPrice != null ? planetData.fuelPrice : DEFAULT_FUEL_PRICE;
    const list = Array.isArray(escorts) ? escorts : getFleetEscortsForLeader(leaderState.id, getSimSystemId(), true);
    let refueledUnits = 0;
    let totalCost = 0;

    for (let i = 0; i < list.length; i++) {
      const esc = list[i];
      if (!esc) continue;
      const eState = esc.data ? esc.data : esc;
      if (!eState.hasJumpDrive) continue;
      const maxFuel = Math.max(0, Math.round(eState.maxJumpFuel != null ? eState.maxJumpFuel : 0));
      let curFuel = Math.max(0, Math.round(eState.jumpFuel != null ? eState.jumpFuel : 0));
      while (curFuel < maxFuel && (leaderState.credits || 0) >= fuelPrice && (leaderState.credits || 0) >= 0) {
        leaderState.credits -= fuelPrice;
        curFuel += 1;
        refueledUnits += 1;
        totalCost += fuelPrice;
      }
      eState.jumpFuel = curFuel;
      const rec = galaxyNpcRegistry.get(eState.id);
      if (rec && rec !== eState) {
        rec.jumpFuel = curFuel;
      }
    }

    return { refueledUnits, totalCost };
  }

  /**
   * After a fleet exits a wormhole in live space, any ship in the fleet with 0 jump fuel
   * asks another ship in the same fleet with >= 2 jump fuel to dock and transfer 1 fuel.
   */
  function dispatchFleetFuelTransfers(leaderShip, liveEscorts = null) {
    if (!leaderShip || !leaderShip.data || leaderShip.data.isDestroyed) return 0;
    const leaderId = leaderShip.data.id;
    const escorts = Array.isArray(liveEscorts)
      ? liveEscorts
      : (activeSimCtx ? activeSimCtx.ships : ships).filter((s) =>
          s && s.data && !s.data.isDestroyed && !s.data.isDisabled && s.data.escortOwnerId === leaderId
        );
    const fleetMembers = [leaderShip, ...escorts].filter((s) =>
      s && s.data && !s.data.isDestroyed && !s.data.isDisabled
    );
    if (fleetMembers.length < 2) return 0;

    // Track projected remaining donor fuel so one donor isn't over-promised below 1 fuel
    const projectedFuel = new Map();
    for (let i = 0; i < fleetMembers.length; i++) {
      projectedFuel.set(fleetMembers[i], Math.floor(Number(fleetMembers[i].data.jumpFuel) || 0));
    }

    let dispatched = 0;
    for (let i = 0; i < fleetMembers.length; i++) {
      const recipient = fleetMembers[i];
      if (!hasShipJumpDrive(recipient)) continue;
      if ((projectedFuel.get(recipient) || 0) > 0) continue;

      // Pick the fleetmate with the most fuel (at least 2)
      let bestDonor = null;
      let bestDonorFuel = 1;
      for (let j = 0; j < fleetMembers.length; j++) {
        const cand = fleetMembers[j];
        if (cand === recipient) continue;
        const candFuel = projectedFuel.get(cand) || 0;
        if (candFuel >= 2 && candFuel > bestDonorFuel) {
          // Avoid double-assigning an already-busy NPC donor
          if (cand !== playerShip && cand.data.fuelTransferTarget) continue;
          bestDonor = cand;
          bestDonorFuel = candFuel;
        }
      }
      if (!bestDonor) continue;

      projectedFuel.set(bestDonor, bestDonorFuel - 1);
      projectedFuel.set(recipient, 1);
      dispatched++;

      if (bestDonor !== playerShip) {
        bestDonor.data.fuelTransferTarget = recipient;
        if (recipient === playerShip) {
          const dName = bestDonor.data.shipName || (bestDonor.data.hull && bestDonor.data.hull.name) || 'Your escort';
          showGameNotification(`${dName} is approaching to transfer 1 jump fuel.`);
        }
      } else {
        // Player is the donor -> 0-fuel escort flies over to dock with the player and receive 1 fuel
        recipient.data.fuelRequestDonor = playerShip;
        const rName = recipient.data.shipName || (recipient.data.hull && recipient.data.hull.name) || 'Your escort';
        showGameNotification(`${rName} is out of jump fuel and approaching to transfer 1 fuel.`);
      }
    }

    return dispatched;
  }

  /**
   * Offscreen equivalent of mid-space fleet fuel transfer after exiting a wormhole.
   */
  function resolveOffscreenFleetFuelTransfer(leaderRecord, escortRecords) {
    const members = [leaderRecord, ...(Array.isArray(escortRecords) ? escortRecords : [])].filter((r) =>
      r && !r.isDestroyed && !r.isDisabled
    );
    if (members.length < 2) return 0;

    let transfers = 0;
    for (let i = 0; i < members.length; i++) {
      const rec = members[i];
      if (!rec.hasJumpDrive) continue;
      if ((Math.floor(Number(rec.jumpFuel) || 0)) > 0) continue;

      let bestDonor = null;
      let bestFuel = 1;
      for (let j = 0; j < members.length; j++) {
        const cand = members[j];
        if (cand === rec) continue;
        const cf = Math.floor(Number(cand.jumpFuel) || 0);
        if (cf >= 2 && cf > bestFuel) {
          bestDonor = cand;
          bestFuel = cf;
        }
      }
      if (bestDonor) {
        bestDonor.jumpFuel = Math.max(0, bestFuel - 1);
        const maxRecFuel = Math.max(1, Math.floor(Number(rec.maxJumpFuel) || 1));
        rec.jumpFuel = Math.min(maxRecFuel, 1);
        transfers++;
      }
    }
    return transfers;
  }

  function createHiredEscortRecord(ownerShipOrRecord, hull, systemId, planetName) {
    const ownerState = ownerShipOrRecord.data ? ownerShipOrRecord.data : ownerShipOrRecord;
    const stock = getHullStockStats(hull);
    if (!stock) return null;

    const id = nextShipId++;
    const shipName = generateShipNameLocal(hull.hullClass);
    const hps = Array.isArray(hull.hardpoints) ? hull.hardpoints : [];
    const serializedWeapons = stock.weapons.map((slot) => ({
      weaponId: getWeaponCanonicalId(slot.weapon),
      hardpointIndex: hps.indexOf(slot.hardpoint),
    }));
    const paintName = ownerState.paint
      ? ownerState.paint.name
      : (ownerState.paintName || 'Neutral');
    const planetData = getPlanetDataInSystem(systemId, planetName);
    const baseArmor = hull.armor != null ? hull.armor : 10;

    const record = {
      id,
      shipName,
      npcRole: 'escort',
      escortOwnerId: ownerState.id,
      escortPurchasePrice: stock.stockPrice,
      escortDailyFee: Math.round(stock.stockPrice * ESCORT_DAILY_FEE_RATIO),
      idealGunsPerCargo: null,
      systemId,
      hullName: hull.name,
      engineName: stock.engine ? stock.engine.name : 'thruster',
      paintName,
      weapons: serializedWeapons,
      outfits: { ...stock.outfits },
      credits: STARTING_CREDITS,
      boardingProtectedCredits: null,
      cargo: {},
      cargoCapacity: stock.cargoCapacity,
      cargoMass: 0,
      hasJumpDrive: stock.hasJumpDrive,
      jumpFuel: stock.maxJumpFuel,
      maxJumpFuel: stock.maxJumpFuel,
      hullHealth: baseArmor,
      maxHullHealth: baseArmor,
      shield: stock.maxShield,
      maxShield: stock.maxShield,
      shieldRegenRate: stock.outfitStats.shieldRegenRate,
      shieldEnergyCost: stock.outfitStats.shieldEnergyCost,
      energy: stock.maxEnergy,
      maxEnergy: stock.maxEnergy,
      energyGeneration: stock.energyGeneration,
      isDisabled: false,
      isDestroyed: false,
      combatStrategy: getRandomCombatStrategy(),
      hasFixedStrategy: true,
      hostileToPlayer: false,
      playerDamageDealt: 0,
      worldX: planetData ? (planetData.x || 0) : 0,
      worldY: planetData ? (planetData.y || 0) : 0,
      vx: 0,
      vy: 0,
      rotation: 0,
      tradeState: createInitialTradeState({
        activity: 'LANDED',
        landedPlanetName: planetName || (planetData ? planetData.name : null),
        pausedUntilDay: null,
        pendingAction: 'TAKE_OFF',
      }),
    };

    galaxyNpcRegistry.set(record.id, record);
    return record;
  }

  function getLivePlanetMarket(systemId, planetDef) {
    if (!planetDef) return [];
    const key = `${systemId}:${planetDef.name}`;
    if (!planetMarketsByKey.has(key)) {
      const cloned = Array.isArray(planetDef.market)
        ? planetDef.market.map((m) => ({
            goodId: m.goodId,
            price: m.price,
            quantity: m.quantity,
            initialQuantity: m.initialQuantity != null ? m.initialQuantity : m.quantity,
          }))
        : [];
      planetMarketsByKey.set(key, cloned);
    }
    return planetMarketsByKey.get(key);
  }

  function initializePlanetBaseMarkets() {
    if (!Array.isArray(SYSTEMS_DATA)) return;
    for (let i = 0; i < SYSTEMS_DATA.length; i++) {
      const sys = SYSTEMS_DATA[i];
      if (!sys || !Array.isArray(sys.planets)) continue;
      for (let j = 0; j < sys.planets.length; j++) {
        const p = sys.planets[j];
        if (!p) continue;
        const liveMarket = getLivePlanetMarket(sys.id, p);
        for (let k = 0; k < liveMarket.length; k++) {
          const item = liveMarket[k];
          if (item && item.initialQuantity == null) {
            item.initialQuantity = item.quantity;
          }
        }
      }
    }
  }

  const planetDemandRemainderByKey = new Map();

  function adjustPlanetItemPrice(item, good, direction) {
    if (!item || !direction) return;
    const base = (good && good.basePrice > 0) ? good.basePrice : Math.max(10, Number(item.price) || 50);
    const current = item.price != null ? Number(item.price) : base;
    const step = Math.max(1, Math.round(current * PLANET_DAILY_PRICE_STEP));
    if (direction > 0) {
      item.price = current + step; // Uncapped upper price
    } else {
      item.price = Math.max(PLANET_PRICE_MIN, current - step); // 0 cr lower bound
    }
  }

  function getOrCreateMarketEntry(liveMarket, goodId) {
    let item = liveMarket.find((m) => m && m.goodId === goodId);
    if (!item) {
      const good = getGoodByIdLocal(goodId);
      const baseP = (good && good.basePrice > 0) ? good.basePrice : 100;
      item = { goodId, price: baseP, quantity: 0, initialQuantity: 0 };
      liveMarket.push(item);
    }
    return item;
  }

  /**
   * Simulates one galactic day of planetary economics for a single planet:
   * 1. Single industry production:
   *    - Primary extraction produces raw materials (or staples) proportional to population.
   *    - Secondary manufacturing converts input goods into outputs proportional to population,
   *      shifting input & output prices based on whether supply/demand needs were met.
   * 2. Consumer goods consumption:
   *    - Population consumes core consumer goods (food, water_ice, household_goods, electronics,
   *      medical, luxury_goods) using per-person daily kg rates; met demand lowers prices slightly,
   *      unmet demand raises prices slightly.
   */
  function simulatePlanetEconomyDay(systemId, planetDef) {
    if (!planetDef) return null;
    const liveMarket = getLivePlanetMarket(systemId, planetDef);
    if (!Array.isArray(liveMarket)) return null;

    const pop = Math.max(0, Math.round(Number(planetDef.population) || (planetDef.settled === true ? 1200 : 200)));
    const ind = planetDef.industry ? getIndustryByIdLocal(planetDef.industry) : null;
    const key = `${systemId}:${planetDef.name}`;
    let rem = planetDemandRemainderByKey.get(key);
    if (!rem) {
      rem = {};
      planetDemandRemainderByKey.set(key, rem);
    }

    const summary = {
      systemId,
      planetName: planetDef.name,
      population: pop,
      industryId: ind ? ind.id : null,
      producedGoodId: ind ? ind.outputGoodId : null,
      producedUnits: 0,
      targetBatches: 0,
      actualBatches: 0,
      consumedByGood: {},
      unmetConsumerGoods: [],
    };

    // 1. Single-Industry Production / Secondary Manufacturing
    if (ind && pop > 0) {
      const targetBatches = Math.max(1, Math.round((pop * (ind.batchesPer1000Pop || 15)) / 1000));
      summary.targetBatches = targetBatches;
      const outGood = getGoodByIdLocal(ind.outputGoodId);
      const outItem = getOrCreateMarketEntry(liveMarket, ind.outputGoodId);
      const outPerBatch = Math.max(1, Number(ind.outputQuantity) || 1);
      const dailyTargetOutput = targetBatches * outPerBatch;
      const stockpileTarget = dailyTargetOutput * PLANET_PRODUCER_STOCKPILE_DAYS;
      const maxStock = Math.max(240, dailyTargetOutput * 10);
      const isNonConsumerOutput = !(outGood && outGood.isConsumerGood);

      if (ind.tier === 'primary' || !Array.isArray(ind.inputs) || ind.inputs.length === 0) {
        const produced = dailyTargetOutput;
        outItem.quantity = Math.min(maxStock, (outItem.quantity || 0) + produced);
        summary.actualBatches = targetBatches;
        summary.producedUnits = produced;
        // Non-consumer producers aim to hold a 5-day stockpile: price rises below target, falls above target
        if (isNonConsumerOutput) {
          if (outItem.quantity < stockpileTarget) {
            adjustPlanetItemPrice(outItem, outGood, +1);
          } else if (outItem.quantity > stockpileTarget) {
            adjustPlanetItemPrice(outItem, outGood, -1);
          }
        }
      } else {
        // Secondary manufacturing: compute achievable batches from available input stock
        let actualBatches = targetBatches;
        for (let i = 0; i < ind.inputs.length; i++) {
          const inp = ind.inputs[i];
          const inItem = getOrCreateMarketEntry(liveMarket, inp.goodId);
          const perBatch = Math.max(1, Number(inp.quantity) || 1);
          const possible = Math.floor((inItem.quantity || 0) / perBatch);
          if (possible < actualBatches) actualBatches = possible;
        }

        // Consume inputs and shift each input's price based on met vs unmet industrial demand
        for (let i = 0; i < ind.inputs.length; i++) {
          const inp = ind.inputs[i];
          const inGood = getGoodByIdLocal(inp.goodId);
          const inItem = getOrCreateMarketEntry(liveMarket, inp.goodId);
          const perBatch = Math.max(1, Number(inp.quantity) || 1);
          const needed = targetBatches * perBatch;
          const met = (inItem.quantity || 0) >= needed;
          inItem.quantity = Math.max(0, (inItem.quantity || 0) - actualBatches * perBatch);
          adjustPlanetItemPrice(inItem, inGood, met ? -1 : +1);
        }

        const produced = actualBatches * outPerBatch;
        outItem.quantity = Math.min(maxStock, (outItem.quantity || 0) + produced);
        summary.actualBatches = actualBatches;
        summary.producedUnits = produced;
        if (isNonConsumerOutput) {
          // Non-consumer manufacturers aim for a 5-day stockpile of their output
          if (outItem.quantity < stockpileTarget) {
            adjustPlanetItemPrice(outItem, outGood, +1);
          } else if (outItem.quantity > stockpileTarget) {
            adjustPlanetItemPrice(outItem, outGood, -1);
          }
        } else {
          // Consumer manufacturers soften output price at full capacity and raise it when input-starved
          adjustPlanetItemPrice(outItem, outGood, actualBatches >= targetBatches ? -1 : +1);
        }
      }
    }

    // 2. Daily Consumer Goods Consumption (population * dailyConsumptionKgPerPerson / unitMass)
    if (pop > 0) {
      for (let i = 0; i < CONSUMER_GOOD_IDS.length; i++) {
        const gId = CONSUMER_GOOD_IDS[i];
        const good = getGoodByIdLocal(gId);
        if (!good || !(good.dailyConsumptionKgPerPerson > 0) || !(good.unitMass > 0)) continue;
        const exactUnits = (pop * good.dailyConsumptionKgPerPerson) / good.unitMass;
        const acc = (rem[gId] || 0) + exactUnits;
        const neededUnits = Math.floor(acc);
        rem[gId] = acc - neededUnits;
        if (neededUnits <= 0) continue;

        const item = getOrCreateMarketEntry(liveMarket, gId);
        const avail = item.quantity || 0;
        if (avail >= neededUnits) {
          item.quantity = avail - neededUnits;
          summary.consumedByGood[gId] = neededUnits;
          adjustPlanetItemPrice(item, good, -1);
        } else {
          item.quantity = 0;
          summary.consumedByGood[gId] = avail;
          summary.unmetConsumerGoods.push(gId);
          adjustPlanetItemPrice(item, good, +1);
        }
      }
    }

    return summary;
  }

  function simulateDailyPlanetEconomies(days = 1) {
    const stepDays = Math.max(1, Math.trunc(days || 1));
    if (!Array.isArray(SYSTEMS_DATA)) return;
    for (let d = 0; d < stepDays; d++) {
      for (let i = 0; i < SYSTEMS_DATA.length; i++) {
        const sys = SYSTEMS_DATA[i];
        if (!sys || !Array.isArray(sys.planets)) continue;
        for (let j = 0; j < sys.planets.length; j++) {
          if (sys.planets[j]) {
            simulatePlanetEconomyDay(sys.id, sys.planets[j]);
          }
        }
      }
    }
  }

  function replenishAllPlanetMarkets(days = 1) {
    simulateDailyPlanetEconomies(days);
  }

  function getPlanetDataInSystem(systemId, planetName = null) {
    const sys = getSystemByIdLocal(systemId);
    if (!sys || !Array.isArray(sys.planets) || sys.planets.length === 0) return null;
    const def = (planetName && sys.planets.find((p) => p && p.name === planetName)) || sys.planets[0];
    if (!def) return null;
    return {
      ...def,
      market: getLivePlanetMarket(sys.id, def),
    };
  }

  function getMarketPriceOnPlanetData(planetData, goodId, systemId = null) {
    const market = (systemId && planetData && planetData.name)
      ? getLivePlanetMarket(systemId, planetData)
      : (planetData && Array.isArray(planetData.market) ? planetData.market : null);
    if (Array.isArray(market)) {
      const item = market.find((m) => m && m.goodId === goodId);
      if (item && item.price != null) return item.price;
    }
    const good = getGoodByIdLocal(goodId);
    return good && good.basePrice != null ? good.basePrice : 0;
  }

  function findReachableSystemsBFS(startSystemId, maxHops = 2) {
    const startSys = getSystemByIdLocal(startSystemId);
    if (!startSys) return [];
    const results = [{ systemId: startSys.id, system: startSys, hops: 0, firstHopSystemId: null }];
    if (maxHops <= 0) return results;

    const visited = new Set([startSys.id]);
    const queue = [{ system: startSys, hops: 0, firstHopSystemId: null }];
    while (queue.length > 0) {
      const cur = queue.shift();
      if (cur.hops >= maxHops) continue;
      const conns = Array.isArray(cur.system.connections) ? cur.system.connections : [];
      for (let i = 0; i < conns.length; i++) {
        const nextId = conns[i];
        if (visited.has(nextId)) continue;
        const nextSys = getSystemByIdLocal(nextId);
        if (!nextSys || nextSys.id !== nextId) continue;
        visited.add(nextId);
        const firstHop = cur.firstHopSystemId || nextId;
        const entry = { systemId: nextId, system: nextSys, hops: cur.hops + 1, firstHopSystemId: firstHop };
        results.push(entry);
        queue.push(entry);
      }
    }
    return results;
  }

  function getFleetGunsPerCargoRatio(leader, escorts = null) {
    if (!leader) return 0;
    const leaderId = leader.data ? leader.data.id : leader.id;
    const list = Array.isArray(escorts) ? escorts : getFleetEscortsForLeader(leaderId, null, true);
    const members = [leader, ...list];
    let totalGuns = 0;
    let totalCargo = 0;
    for (let i = 0; i < members.length; i++) {
      totalGuns += getShipGunCount(members[i]);
      totalCargo += getEntityCargoCapacity(members[i]);
    }
    return totalGuns / Math.max(0.1, totalCargo / 1000);
  }

  function tryNpcHireEscortOnPlanet(stateObj, planetData, systemId) {
    if (!stateObj || !planetData || stateObj.isPlayer || stateObj.escortOwnerId != null) return null;
    if (!planetHasShipyard(planetData)) return null;
    const credits = Number(stateObj.credits) || 0;
    if (credits <= 0) return null;

    const existingEscorts = getFleetEscortsForLeader(stateObj.id, null, true);
    if (existingEscorts.length >= MAX_NPC_FLEET_ESCORTS) return null;

    if (stateObj.idealGunsPerCargo == null) {
      stateObj.idealGunsPerCargo = generateIdealGunsPerCargo();
    }
    const targetRatio = stateObj.idealGunsPerCargo;
    const currentRatio = getFleetGunsPerCargoRatio(stateObj, existingEscorts);
    const currentUpkeep = getFleetDailyUpkeep(stateObj, existingEscorts).totalDailyCost;

    let totalGuns = getShipGunCount(stateObj);
    let totalCargo = getEntityCargoCapacity(stateObj);
    for (let i = 0; i < existingEscorts.length; i++) {
      totalGuns += getShipGunCount(existingEscorts[i]);
      totalCargo += getEntityCargoCapacity(existingEscorts[i]);
    }

    const wantCombat = currentRatio < targetRatio;
    const currentDelta = Math.abs(currentRatio - targetRatio);
    // Merchants must NOT hire ships without jump drives
    const jumpCapableHulls = (Array.isArray(HULLS_DATA) ? HULLS_DATA : []).filter((h) => {
      const sum = getHullStockSummary(h);
      return !!(sum && sum.hasJumpDrive);
    });
    const preferredPool = jumpCapableHulls.filter((h) => (wantCombat ? !isMerchantHull(h) : isMerchantHull(h)));
    const candidatePool = preferredPool.length > 0 ? preferredPool : jumpCapableHulls;

    let bestHull = null;
    let bestDelta = currentDelta;
    for (let i = 0; i < candidatePool.length; i++) {
      const hull = candidatePool[i];
      const sum = getHullStockSummary(hull);
      if (!sum || !sum.hasJumpDrive) continue;
      const hireFee = Math.round(sum.stockPrice * ESCORT_HIRE_FEE_RATIO);
      const addedDaily = Math.round(sum.stockPrice * ESCORT_DAILY_FEE_RATIO) + sum.crew * CREW_DAILY_WAGE;
      const projectedDaily = currentUpkeep + addedDaily;
      // Only expand fleet when merchant has surplus profits beyond hire fee, 15 days upkeep, and working cargo capital
      const requiredCredits = hireFee + projectedDaily * 15 + Math.round(totalCargo * 2.5) + 5000;
      if (credits < requiredCredits) continue;

      const candGuns = sum.guns;
      const candCargo = sum.cargoCapacity;
      const nextRatio = (totalGuns + candGuns) / Math.max(0.1, (totalCargo + candCargo) / 1000);
      const delta = Math.abs(nextRatio - targetRatio);
      if (delta < bestDelta) {
        bestDelta = delta;
        bestHull = hull;
      }
    }

    if (!bestHull) return null;
    const hireFee = getEscortHireCost(bestHull);
    stateObj.credits = credits - hireFee;
    const escRec = createHiredEscortRecord(stateObj, bestHull, systemId, planetData.name);
    if (escRec && escRec.tradeState && stateObj.tradeState && stateObj.tradeState.pausedUntilDay != null) {
      escRec.tradeState.pausedUntilDay = stateObj.tradeState.pausedUntilDay;
    }
    return escRec;
  }

  function findBestOutboundGoodFromPlanet(stateObj, originSystemId, originPlanetData, maxHopsOverride = null, precomputedEscorts = null) {
    if (!originPlanetData) return null;
    const originMarket = originPlanetData.name
      ? getLivePlanetMarket(originSystemId, originPlanetData)
      : (Array.isArray(originPlanetData.market) ? originPlanetData.market : []);
    if (!Array.isArray(originMarket) || originMarket.length === 0) return null;
    const credits = Number(stateObj.credits) || 0;
    if (credits <= 0) return null;

    const escorts = Array.isArray(precomputedEscorts)
      ? precomputedEscorts
      : (stateObj.id != null ? getFleetEscortsForLeader(stateObj.id, originSystemId, true) : []);
    const fleetUpkeep = getFleetDailyUpkeep(stateObj, escorts).totalDailyCost;
    const jumpEscortCount = escorts.filter((e) => (e.data ? e.data.hasJumpDrive : e.hasJumpDrive)).length;
    const fleetJumpShips = (stateObj.hasJumpDrive ? 1 : 0) + jumpEscortCount;
    const freeMass = getFleetFreeCargoSpace(stateObj, escorts);
    if (freeMass <= 0) return null;

    const jumpFuel = Math.max(0, Math.floor(Number(stateObj.jumpFuel) || 0));
    const maxHops = maxHopsOverride != null
      ? maxHopsOverride
      : (stateObj.hasJumpDrive ? Math.min(2, jumpFuel) : 0);
    const reachable = findReachableSystemsBFS(originSystemId, maxHops);

    const candidates = [];
    for (let m = 0; m < originMarket.length; m++) {
      const item = originMarket[m];
      if (!item || item.quantity <= 0 || item.price < 0) continue;
      const good = getGoodByIdLocal(item.goodId);
      const unitMass = good && good.unitMass != null ? good.unitMass : 0;

      // Exact max packable units across leader + escorts
      let maxByMass = item.quantity;
      if (unitMass > 0) {
        const members = [stateObj, ...escorts];
        let fitTotal = 0;
        for (let k = 0; k < members.length; k++) {
          const mFree = Math.max(0, getEntityCargoCapacity(members[k]) - getEntityCargoMass(members[k]));
          fitTotal += Math.floor(mFree / unitMass);
        }
        maxByMass = fitTotal;
      }
      if (maxByMass <= 0) continue;

      for (let r = 0; r < reachable.length; r++) {
        const destEntry = reachable[r];
        const destPlanets = Array.isArray(destEntry.system.planets) ? destEntry.system.planets : [];
        // Expected travel days (1 day to depart origin planet + 1 day per wormhole jump)
        const legDays = 1 + destEntry.hops;
        const wageCost = legDays * fleetUpkeep;
        const jumpFuelCost = destEntry.hops * Math.max(1, fleetJumpShips) * DEFAULT_FUEL_PRICE;
        const expectedRouteCost = Math.round(wageCost + jumpFuelCost);
        // Keep enough cash on hand to pay crew wages, escort upkeep, and fuel for the planned route
        const routeBudget = Math.max(0, credits - expectedRouteCost);
        const maxByBudget = item.price > 0 ? Math.floor(routeBudget / item.price) : item.quantity;
        const qty = Math.min(item.quantity, maxByBudget, maxByMass);
        if (qty <= 0) continue;

        for (let p = 0; p < destPlanets.length; p++) {
          const destPlanet = destPlanets[p];
          if (!destPlanet) continue;
          if (destEntry.systemId === originSystemId && destPlanet.name === originPlanetData.name) continue;
          if (!canShipLandOnPlanet(stateObj, destPlanet, destEntry.systemId).allowed) continue;
          const sellPrice = getMarketPriceOnPlanetData(destPlanet, item.goodId);
          const profitPerUnit = sellPrice - item.price;
          if (profitPerUnit <= 0) continue;
          const totalProfit = profitPerUnit * qty - expectedRouteCost;
          if (totalProfit <= 0) continue;
          candidates.push({
            goodId: item.goodId,
            goodName: good ? good.name : item.goodId,
            unitMass,
            buyPrice: item.price,
            quantity: qty,
            sellPrice,
            profitPerUnit,
            expectedRouteCost,
            totalProfit,
            destSystemId: destEntry.systemId,
            destSystemName: destEntry.system.name,
            destPlanetName: destPlanet.name,
            hops: destEntry.hops,
            firstHopSystemId: destEntry.firstHopSystemId,
          });
        }
      }
    }

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => b.totalProfit - a.totalProfit);
    // Pick among the top 2 near-best opportunities so merchants naturally diversify routes
    const topPool = candidates.slice(0, Math.min(2, candidates.length)).filter((c) => c.totalProfit >= candidates[0].totalProfit * 0.75);
    return topPool[Math.floor(Math.random() * topPool.length)] || candidates[0];
  }

  function planMerchantRoute(stateObj, systemId, excludePlanetName = null) {
    const curSys = getSystemByIdLocal(systemId);
    if (!curSys) return null;

    const escorts = stateObj.id != null ? getFleetEscortsForLeader(stateObj.id, systemId, true) : [];
    const fleetUpkeep = getFleetDailyUpkeep(stateObj, escorts).totalDailyCost;
    const jumpEscortCount = escorts.filter((e) => (e.data ? e.data.hasJumpDrive : e.hasJumpDrive)).length;
    const fleetJumpShips = (stateObj.hasJumpDrive ? 1 : 0) + jumpEscortCount;

    const fleetEntries = getFleetCargoEntries(stateObj, escorts);
    const hasJumpDrive = !!stateObj.hasJumpDrive;
    const jumpFuel = Math.max(0, Math.floor(Number(stateObj.jumpFuel) || 0));
    const maxJumpFuel = Math.max(0, Math.floor(Number(stateObj.maxJumpFuel) || 0));
    const maxHops = hasJumpDrive ? Math.min(2, jumpFuel) : 0;
    const reachable = findReachableSystemsBFS(systemId, maxHops);

    // 1. If carrying cargo (on lead ship or any escort), find the best reachable planet to sell for a profit
    if (fleetEntries.length > 0) {
      let bestSell = null;
      let primaryEntry = fleetEntries[0];
      for (let i = 1; i < fleetEntries.length; i++) {
        if (fleetEntries[i].quantity > primaryEntry.quantity) {
          primaryEntry = fleetEntries[i];
        }
      }
      for (let r = 0; r < reachable.length; r++) {
        const destEntry = reachable[r];
        const destPlanets = Array.isArray(destEntry.system.planets) ? destEntry.system.planets : [];
        const legDays = 1 + destEntry.hops;
        const routeCost = legDays * fleetUpkeep + destEntry.hops * Math.max(1, fleetJumpShips) * DEFAULT_FUEL_PRICE;
        for (let p = 0; p < destPlanets.length; p++) {
          const destPlanet = destPlanets[p];
          if (!destPlanet) continue;
          if (excludePlanetName && destEntry.systemId === systemId && destPlanet.name === excludePlanetName) continue;
          if (!canShipLandOnPlanet(stateObj, destPlanet, destEntry.systemId).allowed) continue;
          let expectedProfit = 0;
          let expectedRevenue = 0;
          for (let c = 0; c < fleetEntries.length; c++) {
            const entry = fleetEntries[c];
            const sellPrice = getMarketPriceOnPlanetData(destPlanet, entry.goodId);
            expectedRevenue += sellPrice * entry.quantity;
            expectedProfit += (sellPrice - (entry.avgPrice || 0)) * entry.quantity;
          }
          const score = expectedProfit - routeCost;
          if (!bestSell || score > bestSell.score) {
            bestSell = {
              action: 'SELL',
              targetSystemId: destEntry.systemId,
              destSystemName: destEntry.system.name,
              targetPlanetName: destPlanet.name,
              nextHopSystemId: destEntry.firstHopSystemId,
              goodId: primaryEntry.goodId,
              goodName: primaryEntry.name,
              expectedSellPrice: getMarketPriceOnPlanetData(destPlanet, primaryEntry.goodId),
              expectedRouteCost: Math.round(routeCost),
              expectedProfit: Math.round(expectedProfit - routeCost),
              expectedRevenue: Math.round(expectedRevenue),
              score,
            };
          }
        }
      }
      if (bestSell) return bestSell;
    }

    // 2. If low on jump fuel (leader or any jump-capable escort), head to a settled planet to refuel
    const anyEscortLowFuel = escorts.some((e) => {
      const es = e.data ? e.data : e;
      return es.hasJumpDrive && (Math.floor(Number(es.maxJumpFuel) || 0) > 1) && (Math.floor(Number(es.jumpFuel) || 0) <= 1);
    });
    if ((hasJumpDrive && maxJumpFuel > 1 && jumpFuel <= 1) || anyEscortLowFuel) {
      const refuelRange = findReachableSystemsBFS(systemId, Math.min(1, jumpFuel));
      for (let r = 0; r < refuelRange.length; r++) {
        const destEntry = refuelRange[r];
        const destPlanets = Array.isArray(destEntry.system.planets) ? destEntry.system.planets : [];
        for (let p = 0; p < destPlanets.length; p++) {
          const destPlanet = destPlanets[p];
          if (!destPlanet || !destPlanet.settled) continue;
          if (excludePlanetName && destEntry.systemId === systemId && destPlanet.name === excludePlanetName) continue;
          if (!canShipLandOnPlanet(stateObj, destPlanet, destEntry.systemId).allowed) continue;
          return {
            action: 'REFUEL',
            targetSystemId: destEntry.systemId,
            destSystemName: destEntry.system.name,
            targetPlanetName: destPlanet.name,
            nextHopSystemId: destEntry.firstHopSystemId,
            goodId: null,
            goodName: null,
            expectedProfit: 0,
          };
        }
      }
    }

    // 3. Empty hold: find the best reachable planet selling cheap goods with a profitable outbound leg
    const buyRange = findReachableSystemsBFS(systemId, Math.min(1, maxHops));
    let bestBuyPlan = null;
    for (let r = 0; r < buyRange.length; r++) {
      const buyEntry = buyRange[r];
      const buyPlanets = Array.isArray(buyEntry.system.planets) ? buyEntry.system.planets : [];
      const approachCost = buyEntry.hops * (fleetUpkeep + Math.max(1, fleetJumpShips) * DEFAULT_FUEL_PRICE);
      for (let p = 0; p < buyPlanets.length; p++) {
        const buyPlanet = buyPlanets[p];
        if (!buyPlanet) continue;
        if (excludePlanetName && buyEntry.systemId === systemId && buyPlanet.name === excludePlanetName) continue;
        if (!canShipLandOnPlanet(stateObj, buyPlanet, buyEntry.systemId).allowed) continue;
        // Estimate jump capacity once landed on buyPlanet (settled planets can refuel!)
        const projectedFuel = (hasJumpDrive && buyPlanet.settled) ? maxJumpFuel : Math.max(0, jumpFuel - buyEntry.hops);
        const outbound = findBestOutboundGoodFromPlanet(
          stateObj,
          buyEntry.systemId,
          buyPlanet,
          hasJumpDrive ? Math.min(2, projectedFuel) : 0,
          escorts
        );
        if (!outbound) continue;
        const score = outbound.totalProfit - approachCost;
        if (score <= 0) continue;
        if (!bestBuyPlan || score > bestBuyPlan.score) {
          bestBuyPlan = {
            action: 'BUY',
            targetSystemId: buyEntry.systemId,
            destSystemName: buyEntry.system.name,
            targetPlanetName: buyPlanet.name,
            nextHopSystemId: buyEntry.firstHopSystemId,
            goodId: outbound.goodId,
            goodName: outbound.goodName,
            buyPrice: outbound.buyPrice,
            plannedSellSystemId: outbound.destSystemId,
            plannedSellSystemName: outbound.destSystemName,
            plannedSellPlanetName: outbound.destPlanetName,
            expectedSellPrice: outbound.sellPrice,
            expectedRouteCost: outbound.expectedRouteCost,
            expectedProfit: Math.round(score),
            score,
          };
        }
      }
    }
    if (bestBuyPlan) return bestBuyPlan;

    // 4. Fallback: pick another permitted planet in reachable systems to visit
    for (let r = 0; r < reachable.length; r++) {
      const entry = reachable[r];
      const pList = Array.isArray(entry.system.planets) ? entry.system.planets : [];
      for (let p = 0; p < pList.length; p++) {
        const pl = pList[p];
        if (!pl) continue;
        if (excludePlanetName && entry.systemId === systemId && pl.name === excludePlanetName) continue;
        if (!canShipLandOnPlanet(stateObj, pl, entry.systemId).allowed) continue;
        return {
          action: 'ROAM',
          targetSystemId: entry.systemId,
          destSystemName: entry.system.name,
          targetPlanetName: pl.name,
          nextHopSystemId: entry.firstHopSystemId,
          goodId: null,
          goodName: null,
          expectedProfit: 0,
        };
      }
    }

    // 4b. If surrounded by systems that refuse landing, search wider for a friendly/neutral port to jump toward
    if (hasJumpDrive && jumpFuel >= WORMHOLE_FUEL_COST) {
      const wider = findReachableSystemsBFS(systemId, Math.max(maxHops, SYSTEMS_DATA.length));
      for (let r = 0; r < wider.length; r++) {
        const entry = wider[r];
        if (!entry.firstHopSystemId) continue;
        const pList = Array.isArray(entry.system.planets) ? entry.system.planets : [];
        for (let p = 0; p < pList.length; p++) {
          const pl = pList[p];
          if (!pl) continue;
          if (!canShipLandOnPlanet(stateObj, pl, entry.systemId).allowed) continue;
          return {
            action: 'ROAM',
            targetSystemId: entry.systemId,
            destSystemName: entry.system.name,
            targetPlanetName: pl.name,
            nextHopSystemId: entry.firstHopSystemId,
            goodId: null,
            goodName: null,
            expectedProfit: 0,
          };
        }
      }
    }

    // Last resort: local primary planet (only if landing permission is granted)
    const fallbackPlanet = curSys.planets && curSys.planets[0];
    if (fallbackPlanet && canShipLandOnPlanet(stateObj, fallbackPlanet, curSys.id).allowed) {
      return {
        action: 'ROAM',
        targetSystemId: curSys.id,
        destSystemName: curSys.name,
        targetPlanetName: fallbackPlanet.name,
        nextHopSystemId: null,
        goodId: null,
        goodName: null,
        expectedProfit: 0,
      };
    }
    return null;
  }

  function executeNpcPlanetTrade(stateObj, planetData, systemId, liveShip = null) {
    if (!stateObj || !planetData) return { soldTotal: 0, boughtTotal: 0, refueledUnits: 0, plan: null };
    if (!canShipLandOnPlanet(liveShip || stateObj, planetData, systemId).allowed) {
      const nextPlan = planMerchantRoute(stateObj, systemId, planetData.name);
      if (stateObj.tradeState) {
        stateObj.tradeState.plan = nextPlan;
      }
      return { soldTotal: 0, boughtTotal: 0, refueledUnits: 0, plan: nextPlan, denied: true };
    }
    if (!stateObj.cargo || typeof stateObj.cargo !== 'object') stateObj.cargo = {};
    if (stateObj.credits == null) stateObj.credits = STARTING_CREDITS;
    const liveMarket = planetData.name
      ? getLivePlanetMarket(systemId, planetData)
      : (Array.isArray(planetData.market) ? planetData.market : []);

    let refueledUnits = 0;
    let soldTotal = 0;
    let boughtTotal = 0;
    let hiredEscort = null;

    let escorts = stateObj.id != null ? getFleetEscortsForLeader(stateObj.id, systemId, true) : [];

    // 1. Refuel leader & hired escorts on settled planets (at the fleet leader's expense)
    if (planetData.settled === true) {
      if (stateObj.hasJumpDrive && stateObj.credits >= 0) {
        const maxFuel = Math.max(0, Math.round(stateObj.maxJumpFuel != null ? stateObj.maxJumpFuel : 0));
        let curFuel = Math.max(0, Math.round(stateObj.jumpFuel != null ? stateObj.jumpFuel : 0));
        const fuelPrice = planetData.fuelPrice != null ? planetData.fuelPrice : DEFAULT_FUEL_PRICE;
        while (curFuel < maxFuel && stateObj.credits >= fuelPrice) {
          stateObj.credits -= fuelPrice;
          curFuel += 1;
          refueledUnits += 1;
        }
        stateObj.jumpFuel = curFuel;
      }
      if (escorts.length > 0 && stateObj.credits >= 0) {
        const escRefuel = refuelFleetEscortsOnPlanet(liveShip || stateObj, escorts, planetData);
        refueledUnits += escRefuel.refueledUnits;
      }
    }

    // 2. Sell carried cargo across the pooled fleet if profitable here (or if this was the planned sell destination)
    const curPlan = stateObj.tradeState ? stateObj.tradeState.plan : null;
    const isPlannedSellPort = !!(
      curPlan &&
      curPlan.action === 'SELL' &&
      curPlan.targetSystemId === systemId &&
      curPlan.targetPlanetName === planetData.name
    );
    const fleetCargoEntries = getFleetCargoEntries(liveShip || stateObj, escorts);
    for (let i = 0; i < fleetCargoEntries.length; i++) {
      const entry = fleetCargoEntries[i];
      if (!entry || entry.quantity <= 0) continue;
      const sellPrice = getMarketPriceOnPlanetData(planetData, entry.goodId, systemId);
      if (sellPrice > (entry.avgPrice || 0) || isPlannedSellPort) {
        const { removedQty } = unloadCargoFromFleet(liveShip || stateObj, escorts, entry.goodId, entry.quantity);
        if (removedQty > 0) {
          const revenue = sellPrice * removedQty;
          stateObj.credits += revenue;
          soldTotal += removedQty;

          const marketItem = liveMarket.find((m) => m && m.goodId === entry.goodId);
          if (marketItem) {
            marketItem.quantity += removedQty;
          } else {
            liveMarket.push({ goodId: entry.goodId, price: sellPrice, quantity: removedQty, initialQuantity: removedQty });
          }
        }
      }
    }

    // 2b. Consider hiring an escort to move fleet guns/cargo ratio closer to idealGunsPerCargo
    if (stateObj.npcRole === 'merchant' && stateObj.escortOwnerId == null && stateObj.credits > 0) {
      hiredEscort = tryNpcHireEscortOnPlanet(stateObj, planetData, systemId);
      if (hiredEscort) {
        escorts = getFleetEscortsForLeader(stateObj.id, systemId, true);
      }
    }

    // 3. Buy cheap cargo with a profitable destination (respecting pooled cargo & cash reserve for route costs)
    const outbound = stateObj.credits > 0 ? findBestOutboundGoodFromPlanet(stateObj, systemId, planetData) : null;
    let nextPlan = null;
    if (outbound && outbound.quantity > 0 && stateObj.credits > 0) {
      const marketItem = liveMarket.find((m) => m && m.goodId === outbound.goodId);
      if (marketItem && marketItem.quantity > 0) {
        const reserve = outbound.expectedRouteCost || 0;
        const maxAffordableWithReserve = marketItem.price > 0
          ? Math.floor(Math.max(0, stateObj.credits - reserve) / marketItem.price)
          : outbound.quantity;
        const targetBuyQty = Math.min(outbound.quantity, marketItem.quantity, maxAffordableWithReserve);
        if (targetBuyQty > 0) {
          const loadedQty = loadCargoIntoFleet(
            liveShip || stateObj,
            escorts,
            outbound.goodId,
            outbound.goodName,
            outbound.unitMass,
            targetBuyQty,
            marketItem.price
          );
          if (loadedQty > 0) {
            const totalCost = loadedQty * marketItem.price;
            stateObj.credits -= totalCost;
            marketItem.quantity -= loadedQty;
            boughtTotal += loadedQty;

            nextPlan = {
              action: 'SELL',
              targetSystemId: outbound.destSystemId,
              destSystemName: outbound.destSystemName,
              targetPlanetName: outbound.destPlanetName,
              nextHopSystemId: outbound.firstHopSystemId,
              goodId: outbound.goodId,
              goodName: outbound.goodName,
              expectedSellPrice: outbound.sellPrice,
              expectedRouteCost: reserve,
              expectedProfit: Math.round((outbound.sellPrice - marketItem.price) * loadedQty - reserve),
            };
          }
        }
      }
    }

    stateObj.cargoMass = getCargoMassFromMap(stateObj.cargo);
    if (liveShip) {
      recalculateShipPhysics(liveShip);
    }

    if (!nextPlan) {
      nextPlan = planMerchantRoute(stateObj, systemId, planetData.name);
    }
    if (!stateObj.tradeState) stateObj.tradeState = createInitialTradeState();
    stateObj.tradeState.plan = nextPlan;

    // Refresh player planet trade UI if player is currently docked on this same planet
    if (isLanded && currentLandedPlanet && currentLandedPlanet.data === planetData) {
      renderPlanetModal();
    }

    return { soldTotal, boughtTotal, refueledUnits, hiredEscort, plan: nextPlan };
  }

  function serializeLiveNpcToRecord(ship, systemId = currentSystemId) {
    const d = ship.data;
    const hull = d.hull;
    const hardpoints = hull && Array.isArray(hull.hardpoints) ? hull.hardpoints : [];
    const serializedWeapons = Array.isArray(d.weapons)
      ? d.weapons.map((slot) => {
          const wId = slot && slot.weapon ? getWeaponCanonicalId(slot.weapon) : 'light_blaster';
          let hpIndex = -1;
          if (slot && slot.hardpoint) {
            hpIndex = hardpoints.indexOf(slot.hardpoint);
            if (hpIndex === -1 && slot.hardpoint.location) {
              hpIndex = hardpoints.findIndex((hp) =>
                hp && hp.location &&
                hp.location.x === slot.hardpoint.location.x &&
                hp.location.y === slot.hardpoint.location.y
              );
            }
          }
          return { weaponId: wId, hardpointIndex: hpIndex };
        })
      : [];

    const sysCenter = activeSimCtx ? activeSimCtx.systemCenter : systemCenter;
    const worldX = ship.sprite ? (ship.sprite.x - sysCenter.x) : 0;
    const worldY = ship.sprite ? (ship.sprite.y - sysCenter.y) : 0;

    return {
      id: d.id,
      shipName: d.shipName || generateShipNameLocal(hull && hull.hullClass),
      npcRole: d.npcRole || (isMerchantHull(hull) ? 'merchant' : 'escort'),
      systemId,
      hullName: hull ? hull.name : 'Anvil',
      engineName: d.engine ? d.engine.name : 'thruster',
      paintName: d.paint ? d.paint.name : 'Blue',
      weapons: serializedWeapons,
      outfits: d.outfits ? { ...d.outfits } : {},
      credits: d.credits != null ? d.credits : STARTING_CREDITS,
      boardingProtectedCredits: d.boardingProtectedCredits != null ? d.boardingProtectedCredits : null,
      escortOwnerId: d.escortOwnerId != null ? d.escortOwnerId : null,
      escortPurchasePrice: d.escortPurchasePrice != null ? d.escortPurchasePrice : 0,
      escortDailyFee: d.escortDailyFee != null ? d.escortDailyFee : 0,
      idealGunsPerCargo: d.idealGunsPerCargo != null ? d.idealGunsPerCargo : null,
      cargo: cloneCargoMap(d.cargo),
      cargoCapacity: getShipCargoCapacity(ship),
      cargoMass: getCargoMassFromMap(d.cargo),
      hasJumpDrive: !!d.hasJumpDrive,
      jumpFuel: d.jumpFuel != null ? d.jumpFuel : 0,
      maxJumpFuel: d.maxJumpFuel != null ? d.maxJumpFuel : 0,
      hullHealth: d.hullHealth,
      maxHullHealth: d.maxHullHealth,
      shield: d.shield,
      maxShield: d.maxShield,
      shieldRegenRate: d.shieldRegenRate,
      shieldEnergyCost: d.shieldEnergyCost,
      energy: d.energy,
      maxEnergy: d.maxEnergy,
      energyGeneration: d.energyGeneration,
      isDisabled: !!d.isDisabled,
      disabledSinceDay: d.isDisabled ? (d.disabledSinceDay != null ? d.disabledSinceDay : getSimDayCount()) : null,
      isDestroyed: !!d.isDestroyed,
      isRetreating: !!d.isRetreating,
      combatStrategy: d.combatStrategy || null,
      hasFixedStrategy: !!d.hasFixedStrategy,
      hostileToPlayer: !!d.hostileToPlayer,
      playerDamageDealt: d.playerDamageDealt || 0,
      worldX,
      worldY,
      vx: d.vx || 0,
      vy: d.vy || 0,
      rotation: ship.sprite ? (ship.sprite.rotation || 0) : 0,
      tradeState: createInitialTradeState(d.tradeState ? {
        ...d.tradeState,
        plan: d.tradeState.plan ? { ...d.tradeState.plan } : null,
      } : null),
    };
  }

  function registerLiveNpc(ship, systemId = currentSystemId) {
    if (!ship || !ship.data || ship.data.isPlayer || ship.data.isDestroyed) return null;
    const rec = serializeLiveNpcToRecord(ship, systemId);
    galaxyNpcRegistry.set(rec.id, rec);
    return rec;
  }

  function keepOverlayLayersOnTop() {
    if (!app || !app.stage) return;
    if (projectileContainerOver) app.stage.addChild(projectileContainerOver);
    if (shieldGraphics) app.stage.addChild(shieldGraphics);
    if (shieldParticleContainer) app.stage.addChild(shieldParticleContainer);
    if (targetBracketGraphics) app.stage.addChild(targetBracketGraphics);
    if (hitboxGraphics) app.stage.addChild(hitboxGraphics);
    if (pivotGraphics) app.stage.addChild(pivotGraphics);
  }

  function removeShipFromActiveSpace(shipToRemove) {
    if (!shipToRemove) return;
    if (shipToRemove.sprite) {
      if (shipToRemove.sprite.parent && typeof shipToRemove.sprite.parent.removeChild === 'function') {
        shipToRemove.sprite.parent.removeChild(shipToRemove.sprite);
      }
      if (typeof shipToRemove.sprite.destroy === 'function') {
        shipToRemove.sprite.destroy({ children: true });
      }
      shipToRemove.sprite = null;
    }
    if (shipToRemove.data) {
      shipToRemove.data.inActiveSpace = false;
      if (shipToRemove.data.id != null) {
        activeShipsById.delete(shipToRemove.data.id);
      }
    }
    const idx = ships.indexOf(shipToRemove);
    if (idx !== -1) {
      ships.splice(idx, 1);
    }
    if (shipToRemove.data && currentTargetId === shipToRemove.data.id) {
      currentTargetId = null;
      hasClearedTarget = true;
    }
    if (currentHailedShip === shipToRemove) {
      closeHailModal();
    }
  }

  function materializeRecordToLiveShip(record) {
    if (!record || record.isDestroyed) return null;
    // Avoid duplicate live instance for the same persistent ID
    if (ships.some((s) => s && s.data && s.data.id === record.id)) return null;

    const hull = HULLS_DATA.find((h) => h.name === record.hullName) || HULLS_DATA[0];
    const engine = ENGINES_DATA.find((e) => e.name === record.engineName) || ENGINES_DATA[0];
    const paint = FACTION_PAINTS.find((p) => p.name === record.paintName)
      || (record.paintName === 'Neutral' ? NEUTRAL_PAINT : FACTION_PAINTS[0]);

    let weaponsChoice = null;
    if (Array.isArray(record.weapons)) {
      const hps = Array.isArray(hull.hardpoints) ? hull.hardpoints : [];
      weaponsChoice = [];
      for (let i = 0; i < record.weapons.length; i++) {
        const wRec = record.weapons[i];
        const wSpec = WEAPONS_DATA[wRec.weaponId] || WEAPONS_DATA.light_blaster;
        const hp = (wRec.hardpointIndex >= 0 && hps[wRec.hardpointIndex]) ? hps[wRec.hardpointIndex] : hps[i];
        if (wSpec && hp && canMountWeaponOnHardpointLocal(wSpec, hp)) {
          weaponsChoice.push({
            weapon: wSpec,
            hardpoint: hp,
            lastFired: -Infinity,
            turretLocalRotation: 0,
            turretWorldRotation: 0,
            turretInRange: false,
            turretSprite: null,
          });
        }
      }
    }

    const outfitsChoice = record.outfits ? { ...record.outfits } : null;
    const npc = buildShip(hull, engine, paint, weaponsChoice, outfitsChoice);

    // Restore persistent identity, economy, vitals, and trade state
    npc.data.id = record.id;
    if (nextShipId <= record.id) nextShipId = record.id + 1;
    npc.data.shipName = record.shipName;
    if (record.shipName) usedShipNames.add(record.shipName);
    npc.data.npcRole = record.npcRole || (isMerchantHull(hull) ? 'merchant' : 'escort');
    npc.data.credits = record.credits;
    npc.data.boardingProtectedCredits = record.boardingProtectedCredits != null ? record.boardingProtectedCredits : null;
    npc.data.escortOwnerId = record.escortOwnerId != null ? record.escortOwnerId : null;
    npc.data.escortPurchasePrice = record.escortPurchasePrice != null ? record.escortPurchasePrice : 0;
    npc.data.escortDailyFee = record.escortDailyFee != null ? record.escortDailyFee : 0;
    npc.data.idealGunsPerCargo = record.idealGunsPerCargo != null
      ? record.idealGunsPerCargo
      : (npc.data.escortOwnerId == null && isMerchantHull(hull) ? generateIdealGunsPerCargo() : null);
    npc.data.cargo = cloneCargoMap(record.cargo);
    npc.data.jumpFuel = record.jumpFuel;
    npc.data.hullHealth = record.hullHealth != null ? record.hullHealth : npc.data.hullHealth;
    npc.data.armor = npc.data.hullHealth;
    npc.data.maxHullHealth = record.maxHullHealth != null ? record.maxHullHealth : npc.data.maxHullHealth;
    npc.data.maxArmor = npc.data.maxHullHealth;
    npc.data.shield = record.shield != null ? record.shield : npc.data.shield;
    npc.data.energy = record.energy != null ? record.energy : npc.data.energy;
    npc.data.isDisabled = !!record.isDisabled;
    npc.data.disabledSinceDay = record.isDisabled
      ? (record.disabledSinceDay != null ? record.disabledSinceDay : galacticDayCount)
      : null;
    npc.data.isRetreating = !!record.isRetreating;
    npc.data.combatStrategy = record.combatStrategy || null;
    npc.data.hasFixedStrategy = !!record.hasFixedStrategy;
    npc.data.hostileToPlayer = !!record.hostileToPlayer;
    npc.data.playerDamageDealt = record.playerDamageDealt || 0;
    npc.data.tradeState = createInitialTradeState(record.tradeState ? {
      ...record.tradeState,
      plan: record.tradeState.plan ? { ...record.tradeState.plan } : null,
    } : null);

    recalculateShipPhysics(npc);

    const ts = npc.data.tradeState;
    if (ts.activity === 'TAKING_OFF') {
      // Independent NPC or fleet leader pays daily crew & fleet wages upon departing a planet
      if (npc.data.escortOwnerId == null && !npc.data.isPlayer) {
        payDailyCrewAndFleetWages(npc);
      }
      const pl = planets.find((p) => p && p.data && p.data.name === ts.landedPlanetName) || planets[0];
      const px = pl ? (pl.sprite && pl.sprite.x != null ? pl.sprite.x : (pl.particle ? pl.particle.x : systemCenter.x)) : systemCenter.x;
      const py = pl ? (pl.sprite && pl.sprite.y != null ? pl.sprite.y : (pl.particle ? pl.particle.y : systemCenter.y)) : systemCenter.y;
      npc.sprite.position.set(px, py);
      if (npc.sprite.scale && typeof npc.sprite.scale.set === 'function') {
        npc.sprite.scale.set(0, 0);
      }
      npc.data.vx = 0;
      npc.data.vy = 0;
      npc.data.aiState = 'TAKING_OFF';
    } else if (ts.pendingAction === 'EMERGE_FROM_WORMHOLE') {
      // Independent NPC or fleet leader pays daily crew & fleet wages upon exiting a wormhole
      if (npc.data.escortOwnerId == null && !npc.data.isPlayer) {
        payDailyCrewAndFleetWages(npc);
      }
      const returnWh = wormholes.find((w) => w && w.data && w.data.targetSystemId === ts.pendingJumpFromSystemId) || wormholes[0];
      const baseWx = returnWh && returnWh.sprite ? returnWh.sprite.x : (systemCenter.x + (record.worldX || 0));
      const baseWy = returnWh && returnWh.sprite ? returnWh.sprite.y : (systemCenter.y + (record.worldY || 0));
      // Slight radial scatter inside the wormhole aperture so ships emerging with the player don't stack on one pixel
      const emergeAngle = Math.random() * Math.PI * 2;
      const emergeDist = 18 + Math.random() * 24;
      const wx = baseWx + Math.cos(emergeAngle) * emergeDist;
      const wy = baseWy + Math.sin(emergeAngle) * emergeDist;
      npc.sprite.position.set(wx, wy);
      orientShipForWormholeExit(npc, systemCenter.x - baseWx, systemCenter.y - baseWy);
      ts.activity = 'IN_FLIGHT';
      ts.pausedUntilDay = null;
      ts.pendingAction = null;
      ts.pendingJumpFromSystemId = null;
      if (npc.sprite.scale && typeof npc.sprite.scale.set === 'function') {
        npc.sprite.scale.set(1, 1);
      }
      npc.data.aiState = 'APPROACH';
    } else {
      const sx = systemCenter.x + (record.worldX || 0);
      const sy = systemCenter.y + (record.worldY || 0);
      npc.sprite.position.set(sx, sy);
      npc.sprite.rotation = record.rotation || 0;
      npc.data.vx = record.vx || 0;
      npc.data.vy = record.vy || 0;
      if (playerShip && playerShip.sprite) {
        wrapPositionAroundOrigin(npc.sprite, playerShip.sprite.x, playerShip.sprite.y);
      }
      npc.data.aiState = ts.activity === 'LANDING' ? 'LANDING' : 'APPROACH';
    }

    if (isMerchantShip(npc) && !npc.data.tradeState.plan) {
      npc.data.tradeState.plan = planMerchantRoute(npc.data, currentSystemId);
    }

    ships.push(npc);
    if (app && app.stage) {
      app.stage.addChild(npc.sprite);
    }
    return npc;
  }

  function saveCurrentSystemNpcs() {
    const liveIds = new Set();
    for (let i = 0; i < ships.length; i++) {
      const s = ships[i];
      if (!s || !s.data || s.data.isDestroyed || s.data.isPlayer) continue;
      liveIds.add(s.data.id);
      const rec = serializeLiveNpcToRecord(s, currentSystemId);
      galaxyNpcRegistry.set(rec.id, rec);
    }
    // Remove stale in-space records for currentSystemId that were removed/cleared,
    // while keeping LANDED, JUMPING, and REPAIRING ships persisted!
    for (const [id, rec] of galaxyNpcRegistry.entries()) {
      if (rec.systemId === currentSystemId && !liveIds.has(id)) {
        const act = rec.tradeState ? rec.tradeState.activity : 'IN_FLIGHT';
        if (act !== 'LANDED' && act !== 'JUMPING' && act !== 'REPAIRING') {
          galaxyNpcRegistry.delete(id);
        }
      }
    }
  }

  function materializeSystemNpcs(targetSystemId) {
    let addedAny = false;
    for (const rec of galaxyNpcRegistry.values()) {
      if (!rec || rec.isDestroyed || rec.systemId !== targetSystemId) continue;
      const ts = rec.tradeState || createInitialTradeState();
      if (ts.activity === 'LANDED' || ts.activity === 'REPAIRING') {
        if (ts.pausedUntilDay != null && galacticDayCount < ts.pausedUntilDay) {
          continue; // Still waiting for the next galactic day to take off or finish repair
        }
        ts.activity = 'TAKING_OFF';
        ts.landAnimProgress = 0;
        ts.pausedUntilDay = null;
        ts.pendingAction = null;
      } else if (ts.activity === 'JUMPING') {
        if (ts.pausedUntilDay != null && galacticDayCount < ts.pausedUntilDay) {
          continue; // Still waiting for the next galactic day to exit wormhole
        }
        ts.pendingAction = 'EMERGE_FROM_WORMHOLE';
      }
      rec.tradeState = ts;
      if (materializeRecordToLiveShip(rec)) {
        addedAny = true;
      }
    }
    if (addedAny) {
      keepOverlayLayersOnTop();
      organizeFleets([playerShip, ...ships]);
      for (let i = 0; i < ships.length; i++) {
        const s = ships[i];
        if (s && s.data && !s.data.isDestroyed && !s.data.isDisabled && s.data.escortOwnerId == null) {
          dispatchFleetFuelTransfers(s);
        }
      }
    }
    updateShipCount();
  }

  const OFFSCREEN_BATTLE_MAX_SECONDS = 300; // 5 minutes of simulated 60 Hz combat per day
  const OFFSCREEN_BATTLE_MAX_TICKS = OFFSCREEN_BATTLE_MAX_SECONDS * 60; // 18,000 ticks at 60 Hz
  const DISABLED_RECOVERY_TIMEOUT_DAYS = 3; // Disabled ships wait up to 3 days for friendly rescue before recovery
  const lastOffscreenBattleReports = [];

  function getRecordFactionName(rec) {
    if (!rec || !rec.paintName) return null;
    const cached = factionNameByPaintName.get(rec.paintName);
    if (cached !== undefined) return cached;
    const lower = String(rec.paintName).toLowerCase();
    const cachedLower = factionNameByPaintName.get(lower);
    return cachedLower !== undefined ? cachedLower : null;
  }

  function areFactionsAtWar(factionA, factionB) {
    if (!factionA || !factionB || factionA === factionB) return false;
    const rel = getLiveFactionRelation(factionA, factionB);
    return !!(rel && rel.status === 'war');
  }

  function areFactionsSameOrAllied(factionA, factionB) {
    if (!factionA || !factionB) return false;
    if (factionA === factionB) return true;
    const rel = getLiveFactionRelation(factionA, factionB);
    return !!(rel && rel.status === 'allies');
  }

  function getRecordMaxSpeed(rec) {
    if (!rec) return 0;
    const hull = HULLS_DATA.find((h) => h.name === rec.hullName) || HULLS_DATA[0];
    const engine = ENGINES_DATA.find((e) => e.name === rec.engineName) || ENGINES_DATA[0];
    if (!hull || !engine) return 0;
    const mounts = getEngineMounts(hull);
    const engineCount = mounts.length || 1;
    const totalEngineMass = engine.mass * engineCount;
    const outfitStats = computeOutfitsStatsLocal(rec.outfits);
    let weaponsMass = 0;
    if (Array.isArray(rec.weapons)) {
      for (let i = 0; i < rec.weapons.length; i++) {
        const wRec = rec.weapons[i];
        const wSpec = wRec && WEAPONS_DATA[wRec.weaponId];
        if (wSpec && wSpec.mass != null) {
          weaponsMass += Number(wSpec.mass) || 0;
        }
      }
    }
    const cargoMass = getCargoMassFromMap(rec.cargo);
    const totalMass = Math.max(1, hull.mass + totalEngineMass + outfitStats.mass + weaponsMass + cargoMass);
    const totalThrust = engine.thrust * engineCount;
    const accel = (totalThrust * 1000) / totalMass;
    return accel * ACCEL_LIMIT;
  }

  function isRecordActiveInSpaceForDay(rec, stepDay) {
    if (!rec || rec.isDestroyed) return false;
    const ts = rec.tradeState;
    if (!ts) return true;
    if (ts.activity === 'REPAIRING' || ts.activity === 'LANDED' || ts.activity === 'JUMPING') {
      return ts.pausedUntilDay == null || stepDay >= ts.pausedUntilDay;
    }
    return true;
  }

  function canRecordPlunderTarget(pirateRec, disabledRec) {
    if (!pirateRec || !disabledRec || !disabledRec.isDisabled || disabledRec.isDestroyed) return false;
    const credits = Math.max(0, Math.floor(Number(disabledRec.credits) || 0));
    const protectedFloor = disabledRec.boardingProtectedCredits != null
      ? disabledRec.boardingProtectedCredits
      : Math.round(credits * (1 - BOARDING_CREDIT_SEIZE_FRACTION));
    if (Math.max(0, credits - protectedFloor) > 0) return true;

    const freeFuel = Math.max(0, Math.floor(Number(pirateRec.maxJumpFuel) || 0) - Math.floor(Number(pirateRec.jumpFuel) || 0));
    const availFuel = Math.max(0, Math.floor(Number(disabledRec.jumpFuel) || 0));
    if (Math.min(freeFuel, availFuel) > 0) return true;

    const freeMass = Math.max(0, (pirateRec.cargoCapacity || 0) - getCargoMassFromMap(pirateRec.cargo));
    if (freeMass > 0 && disabledRec.cargo) {
      for (const goodId of Object.keys(disabledRec.cargo)) {
        const entry = disabledRec.cargo[goodId];
        if (!entry || entry.quantity <= 0) continue;
        const unitMass = entry.unitMass != null ? entry.unitMass : ((getGoodByIdLocal(goodId) || {}).mass || 1);
        if (unitMass <= freeMass) return true;
      }
    }
    return false;
  }

  function hasHostileConflictInSystemRecords(activeRecords) {
    if (!Array.isArray(activeRecords) || activeRecords.length < 2) return false;
    for (let i = 0; i < activeRecords.length; i++) {
      const a = activeRecords[i];
      if (!a || a.isDestroyed) continue;
      const fA = getRecordFactionName(a);
      if (!fA) continue;
      for (let j = i + 1; j < activeRecords.length; j++) {
        const b = activeRecords[j];
        if (!b || b.isDestroyed) continue;
        const fB = getRecordFactionName(b);
        if (!fB || !areFactionsAtWar(fA, fB)) continue;
        if (!a.isDisabled && !b.isDisabled) return true;
        if (!a.isDisabled && b.isDisabled && (!PIRATE_FACTIONS.has(fA) || canRecordPlunderTarget(a, b))) {
          return true;
        }
        if (!b.isDisabled && a.isDisabled && (!PIRATE_FACTIONS.has(fB) || canRecordPlunderTarget(b, a))) {
          return true;
        }
      }
    }
    return false;
  }

  function buildHeadlessSystemCelestials(systemId) {
    const sys = getSystemByIdLocal(systemId);
    const simPlanets = [];
    const simWormholes = [];
    if (!sys) return { simPlanets, simWormholes };

    if (Array.isArray(sys.planets)) {
      for (let i = 0; i < sys.planets.length; i++) {
        const pDef = sys.planets[i];
        simPlanets.push({
          data: pDef,
          sprite: { x: pDef.x || 0, y: pDef.y || 0 },
        });
      }
    }

    if (Array.isArray(sys.connections)) {
      for (let i = 0; i < sys.connections.length; i++) {
        const targetId = sys.connections[i];
        const targetSys = getSystemByIdLocal(targetId);
        if (!targetSys) continue;
        const pos = computeWormholePositionLocal(sys, targetSys);
        simWormholes.push({
          data: {
            targetSystemId: targetId,
            targetSystemName: targetSys.name,
            radius: WORMHOLE_RADIUS,
            isWormhole: true,
          },
          sprite: { x: pos.x, y: pos.y },
        });
      }
    }

    return { simPlanets, simWormholes };
  }

  function createHeadlessShipFromRecord(record, simPlanets, simWormholes, systemId, stepDay) {
    if (!record || record.isDestroyed) return null;
    const hull = HULLS_DATA.find((h) => h.name === record.hullName) || HULLS_DATA[0];
    const engine = ENGINES_DATA.find((e) => e.name === record.engineName) || ENGINES_DATA[0];
    const paint = FACTION_PAINTS.find((p) => p.name === record.paintName)
      || (record.paintName === 'Neutral' ? NEUTRAL_PAINT : FACTION_PAINTS[0]);

    const hps = Array.isArray(hull.hardpoints) ? hull.hardpoints : [];
    const weapons = [];
    if (Array.isArray(record.weapons)) {
      for (let i = 0; i < record.weapons.length; i++) {
        const wRec = record.weapons[i];
        const wSpec = WEAPONS_DATA[wRec.weaponId] || WEAPONS_DATA.light_blaster;
        const hp = (wRec.hardpointIndex >= 0 && hps[wRec.hardpointIndex]) ? hps[wRec.hardpointIndex] : hps[i];
        if (wSpec && hp && canMountWeaponOnHardpointLocal(wSpec, hp)) {
          weapons.push({
            weapon: wSpec,
            hardpoint: hp,
            lastFired: -Infinity,
            turretLocalRotation: 0,
            turretWorldRotation: 0,
            turretInRange: false,
            turretSprite: null,
          });
        }
      }
    }

    const outfits = record.outfits ? { ...record.outfits } : getDefaultOutfitsForHull(hull);
    const outfitStats = computeOutfitsStatsLocal(outfits);
    const baseArmor = record.maxHullHealth != null ? record.maxHullHealth : ((hull && hull.armor != null) ? hull.armor : 10);

    const sprite = {
      x: 0,
      y: 0,
      rotation: record.rotation || 0,
      pivot: { x: hull && hull.pivot ? hull.pivot.x : 0, y: hull && hull.pivot ? hull.pivot.y : 0 },
      scale: {
        x: 1,
        y: 1,
        set(sx, sy) {
          this.x = sx;
          this.y = sy != null ? sy : sx;
        },
      },
      position: {
        set(px, py) {
          sprite.x = px;
          sprite.y = py;
        },
      },
      visible: true,
      destroyed: false,
    };

      const weaponsMassForRec = weapons.reduce((sum, s) => sum + ((s && s.weapon && s.weapon.mass != null) ? Number(s.weapon.mass) : 0), 0);
      const engCountForRec = hull ? Math.max(1, getEngineMounts(hull).length) : 1;
      const engMassForRec = engine && engine.mass != null ? Number(engine.mass) * engCountForRec : 0;
      const dryMassForRec = (hull ? Number(hull.mass) || 0 : 0) + engMassForRec + outfitStats.mass + weaponsMassForRec;
      const computedRecCargoCap = (hull && hull.massLimit != null)
        ? Math.max(0, Number(hull.massLimit) - dryMassForRec)
        : (record.cargoCapacity != null ? Number(record.cargoCapacity) : 0);

      const ship = {
      sprite,
      data: {
        id: record.id,
        shipName: record.shipName,
        isPlayer: false,
        npcRole: record.npcRole || (isMerchantHull(hull) ? 'merchant' : 'escort'),
        hull,
        engine,
        paint,
        weapons,
        outfits,
        credits: record.credits != null ? record.credits : STARTING_CREDITS,
        boardingProtectedCredits: record.boardingProtectedCredits != null ? record.boardingProtectedCredits : null,
        escortOwnerId: record.escortOwnerId != null ? record.escortOwnerId : null,
        escortPurchasePrice: record.escortPurchasePrice != null ? record.escortPurchasePrice : 0,
        escortDailyFee: record.escortDailyFee != null ? record.escortDailyFee : 0,
        idealGunsPerCargo: record.idealGunsPerCargo != null ? record.idealGunsPerCargo : null,
        cargo: cloneCargoMap(record.cargo),
        massLimit: (hull && hull.massLimit != null) ? Number(hull.massLimit) : (dryMassForRec + computedRecCargoCap),
        cargoCapacity: computedRecCargoCap,
        cargoMass: getCargoMassFromMap(record.cargo),
        hasJumpDrive: outfitStats.hasJumpDrive,
        jumpFuel: record.jumpFuel != null ? record.jumpFuel : outfitStats.maxJumpFuel,
        maxJumpFuel: outfitStats.maxJumpFuel,
        hullHealth: record.hullHealth != null ? record.hullHealth : baseArmor,
        armor: record.hullHealth != null ? record.hullHealth : baseArmor,
        maxHullHealth: baseArmor,
        maxArmor: baseArmor,
        shield: record.shield != null ? record.shield : outfitStats.maxShield,
        maxShield: outfitStats.maxShield,
        shieldRegenRate: outfitStats.shieldRegenRate,
        shieldEnergyCost: outfitStats.shieldEnergyCost,
        shieldDownDelay: 0,
        shieldHitTimer: 0,
        energy: record.energy != null ? record.energy : outfitStats.maxEnergy,
        maxEnergy: outfitStats.maxEnergy,
        energyGeneration: outfitStats.energyGeneration,
        vx: record.vx || 0,
        vy: record.vy || 0,
        isDisabled: !!record.isDisabled,
        disabledSinceDay: record.isDisabled
          ? (record.disabledSinceDay != null ? record.disabledSinceDay : stepDay)
          : null,
        isDestroyed: false,
        isRetreating: !!record.isRetreating,
        isShieldRetreating: false,
        isEnergyRetreating: false,
        retreatShieldsRecovered: false,
        justRendezvoused: false,
        combatStrategy: record.combatStrategy || null,
        hasFixedStrategy: !!record.hasFixedStrategy,
        combatTarget: null,
        plunderTarget: null,
        repairTarget: null,
        fuelTransferTarget: null,
        fuelRequestDonor: null,
        lastAttacker: null,
        hostileToPlayer: !!record.hostileToPlayer,
        playerDamageDealt: record.playerDamageDealt || 0,
        aiState: 'APPROACH',
        strategySubState: null,
        formationLeader: null,
        formationLeaderId: null,
        formationOffset: null,
        engineLitSprite: null,
        engineReverseSprite: null,
        engineLitSprites: null,
        engineReverseSprites: null,
        tradeState: createInitialTradeState(record.tradeState ? {
          ...record.tradeState,
          plan: record.tradeState.plan ? { ...record.tradeState.plan } : null,
        } : null),
      },
    };

    recalculateShipPhysics(ship);

    const ts = ship.data.tradeState;
    let spentDayOnTransitOrLaunch = false;

    if (ts.activity === 'REPAIRING') {
      spentDayOnTransitOrLaunch = true;
      const pl = simPlanets.find((p) => p && p.data && p.data.name === ts.landedPlanetName) || simPlanets[0];
      if (isMerchantShip(ship) && pl && pl.data) {
        executeNpcPlanetTrade(ship.data, pl.data, systemId, ship);
      }
      ts.activity = 'TAKING_OFF';
      ts.landAnimProgress = 0;
      ts.pausedUntilDay = null;
      ts.pendingAction = null;
      sprite.position.set(pl ? pl.sprite.x : 0, pl ? pl.sprite.y : 0);
      ship.data.vx = 0;
      ship.data.vy = 0;
      ship.data.aiState = 'TAKING_OFF';
    } else if (ts.activity === 'LANDED') {
      spentDayOnTransitOrLaunch = true;
      if (ship.data.escortOwnerId == null) {
        payDailyCrewAndFleetWages(ship);
      }
      const pl = simPlanets.find((p) => p && p.data && p.data.name === ts.landedPlanetName) || simPlanets[0];
      ts.activity = 'TAKING_OFF';
      ts.landAnimProgress = 0;
      ts.pausedUntilDay = null;
      ts.pendingAction = null;
      sprite.position.set(pl ? pl.sprite.x : 0, pl ? pl.sprite.y : 0);
      ship.data.vx = 0;
      ship.data.vy = 0;
      ship.data.aiState = 'TAKING_OFF';
    } else if (ts.activity === 'JUMPING') {
      spentDayOnTransitOrLaunch = true;
      if (ship.data.escortOwnerId == null) {
        payDailyCrewAndFleetWages(ship);
      }
      const returnWh = simWormholes.find((w) => w && w.data && w.data.targetSystemId === ts.pendingJumpFromSystemId) || simWormholes[0];
      const baseWx = returnWh && returnWh.sprite ? returnWh.sprite.x : (record.worldX || 0);
      const baseWy = returnWh && returnWh.sprite ? returnWh.sprite.y : (record.worldY || 0);
      const emergeAngle = Math.random() * Math.PI * 2;
      const emergeDist = 18 + Math.random() * 24;
      sprite.position.set(baseWx + Math.cos(emergeAngle) * emergeDist, baseWy + Math.sin(emergeAngle) * emergeDist);
      orientShipForWormholeExit(ship, -baseWx, -baseWy);
      ts.activity = 'IN_FLIGHT';
      ts.pausedUntilDay = null;
      ts.pendingAction = null;
      ts.pendingJumpFromSystemId = null;
      ship.data.aiState = 'APPROACH';
    } else {
      sprite.position.set(record.worldX || 0, record.worldY || 0);
      sprite.rotation = record.rotation || 0;
      ship.data.vx = record.vx || 0;
      ship.data.vy = record.vy || 0;
      wrapPositionAroundOrigin(sprite, 0, 0);
      ship.data.aiState = ship.data.isDisabled ? 'DISABLED' : 'APPROACH';
    }

    ship.data._spentDayOnTransitOrLaunch = spentDayOnTransitOrLaunch;

    if (isMerchantShip(ship) && !ts.plan) {
      ts.plan = planMerchantRoute(ship.data, systemId, ts.landedPlanetName);
    }

    return ship;
  }

  function scheduleNpcRecordRecovery(rec, recoveryDay, explicitRepairDays = null) {
    if (!rec || rec.isDestroyed) return null;
    const { simPlanets, simWormholes } = buildHeadlessSystemCelestials(rec.systemId);
    const tempShip = createHeadlessShipFromRecord(rec, simPlanets, simWormholes, rec.systemId, recoveryDay);
    if (!tempShip) return null;

    const prevCtx = activeSimCtx;
    activeSimCtx = {
      headless: true,
      systemId: rec.systemId,
      dayCount: recoveryDay,
      simTimeMs: 0,
      cameraVx: 0,
      cameraVy: 0,
      wrapOriginX: 0,
      wrapOriginY: 0,
      systemCenter: { x: 0, y: 0 },
      ships: [tempShip],
      projectiles: [],
      planets: simPlanets,
      wormholes: simWormholes,
      activeShipsById: new Map(),
      activeShipsByFaction: new Map(),
      factionHostileIndex: new Map(),
      collisionGrid: new Map(),
      collisionSeamShips: [],
    };
    try {
      const nearest = findNearestShipyardPlanet(tempShip, rec.systemId);
      return scheduleNpcRecovery(tempShip, nearest, explicitRepairDays, recoveryDay);
    } finally {
      activeSimCtx = prevCtx;
    }
  }

  function resolveDisabledShipsInSystem(systemRecords, stepDay, allowFriendlyRescue = true) {
    let rescuedCount = 0;
    let recoveredCount = 0;
    if (!Array.isArray(systemRecords) || systemRecords.length === 0) {
      return { rescuedCount, recoveredCount };
    }

    const activeFriendlyHelpers = allowFriendlyRescue
      ? systemRecords.filter((r) => r && !r.isDestroyed && !r.isDisabled && isRecordActiveInSpaceForDay(r, stepDay))
      : [];

    for (let i = 0; i < systemRecords.length; i++) {
      const rec = systemRecords[i];
      if (!rec || rec.isDestroyed || !rec.isDisabled) continue;
      if (rec.disabledSinceDay == null) {
        rec.disabledSinceDay = stepDay;
      }

      if (allowFriendlyRescue && activeFriendlyHelpers.length > 0) {
        const disabledFaction = getRecordFactionName(rec);
        const helper = activeFriendlyHelpers.find((h) => {
          if (h.id === rec.id) return false;
          const hFaction = getRecordFactionName(h);
          return areFactionsSameOrAllied(hFaction, disabledFaction);
        });
        if (helper) {
          const maxA = rec.maxHullHealth || 10;
          const minOperational = Math.max(1, Math.floor(maxA * DISABLED_ARMOR_THRESHOLD) + 1);
          rec.hullHealth = Math.max(rec.hullHealth || 0, minOperational);
          rec.isDisabled = false;
          rec.disabledSinceDay = null;
          if (rec.tradeState && rec.tradeState.activity === 'DISABLED') {
            rec.tradeState.activity = 'IN_FLIGHT';
          }
          rescuedCount++;
          continue;
        }
      }

      // If disabled for 3 or more days without friendly rescue, trigger ship recovery as if destroyed
      if (stepDay - rec.disabledSinceDay >= DISABLED_RECOVERY_TIMEOUT_DAYS) {
        scheduleNpcRecordRecovery(rec, stepDay);
        recoveredCount++;
      }
    }

    return { rescuedCount, recoveredCount };
  }

  function simulateOffscreenSystemBattle(systemId, activeRecords, stepDay, isFinalDay = false, options = {}) {
    const maxTicks = options && options.maxTicks != null ? Math.max(1, Math.floor(options.maxTicks)) : OFFSCREEN_BATTLE_MAX_TICKS;
    const { simPlanets, simWormholes } = buildHeadlessSystemCelestials(systemId);

    const simShips = [];
    for (let i = 0; i < activeRecords.length; i++) {
      const s = createHeadlessShipFromRecord(activeRecords[i], simPlanets, simWormholes, systemId, stepDay);
      if (s) simShips.push(s);
    }

    const ctx = {
      headless: true,
      systemId,
      dayCount: stepDay,
      simTimeMs: 0,
      cameraVx: 0,
      cameraVy: 0,
      wrapOriginX: 0,
      wrapOriginY: 0,
      systemCenter: { x: 0, y: 0 },
      ships: simShips,
      projectiles: [],
      planets: simPlanets,
      wormholes: simWormholes,
      activeShipsById: new Map(),
      activeShipsByFaction: new Map(),
      factionHostileIndex: new Map(),
      collisionGrid: new Map(),
      collisionSeamShips: [],
      destroyedCount: 0,
      escapedCount: 0,
      plunderCount: 0,
    };

    const initialShipCount = simShips.length;
    let ticksElapsed = 0;
    let timedOut = true;

    const prevSimCtx = activeSimCtx;
    activeSimCtx = ctx;

    try {
      organizeFleets(ctx.ships);
      const delta = 1;
      const dtSec = delta / 60;
      const dtMove = delta * (60 / 1000);
      const tickMs = (delta * 1000) / 60;

      for (let tick = 0; tick < maxTicks; tick++) {
        ticksElapsed = tick + 1;
        ctx.simTimeMs += tickMs;

        // 1. Regenerate shields and reactor capacitors
        regenerateShields(dtSec, ctx.ships);

        // 2. Step projectiles and check spatial-hash collisions
        const now = ctx.simTimeMs;
        const gridInfo = ctx.projectiles.length > 0 ? buildShipCollisionGrid(ctx.ships, 0, 0) : null;
        const hasSeamShips = ctx.collisionSeamShips.length > 0;

        for (let i = ctx.projectiles.length - 1; i >= 0; i--) {
          const proj = ctx.projectiles[i];
          if (!proj) continue;
          if ((now - proj.originTime) / 1000 >= proj.lifetime) {
            ctx.projectiles.splice(i, 1);
            continue;
          }

          const pObj = proj.particle || proj.sprite;
          pObj.x += proj.vx * dtMove;
          pObj.y += proj.vy * dtMove;
          wrapPositionAroundOrigin(pObj, 0, 0);
          pObj.rotation += (proj.rotation || proj.rotationSpeed || 0) * delta;

          if (proj.baseDamage == null) {
            proj.baseDamage = proj.damage != null ? proj.damage : 1;
          }
          const fadeFactor = getProjectileFadeFactor(proj, now);
          const effectiveDamage = Math.max(0, proj.baseDamage * fadeFactor - (proj.absorbedDamage || 0));
          proj.fadeFactor = fadeFactor;
          proj.damage = effectiveDamage;
          pObj.alpha = fadeFactor;

          const px = pObj.x;
          const py = pObj.y;
          const baseCx = Math.floor(px * gridInfo.invCellSize);
          const baseCy = Math.floor(py * gridInfo.invCellSize);
          const projShipId = proj.shipId;

          let hitOutcome = 0;
          for (let ox = -1; ox <= 1 && hitOutcome === 0; ox++) {
            const colBase = (baseCx + ox + COLLISION_CELL_OFFSET) * COLLISION_CELL_STRIDE;
            for (let oy = -1; oy <= 1 && hitOutcome === 0; oy++) {
              const bucket = ctx.collisionGrid.get(colBase + (baseCy + oy + COLLISION_CELL_OFFSET));
              if (!bucket) continue;
              for (let bIdx = 0; bIdx < bucket.length; bIdx++) {
                const targetShip = bucket[bIdx];
                if (targetShip.data.isDestroyed || targetShip.data.id === projShipId) continue;
                const dx = targetShip.sprite.x - px;
                const dy = targetShip.sprite.y - py;
                const distSq = dx * dx + dy * dy;
                hitOutcome = resolveProjectileAgainstShip(proj, targetShip, distSq, ctx.ships);
                if (hitOutcome !== 0) break;
              }
            }
          }

          if (hitOutcome === 0 && hasSeamShips) {
            if (px * px + py * py >= gridInfo.seamThresholdSq) {
              for (let sIdx = 0; sIdx < ctx.collisionSeamShips.length; sIdx++) {
                const targetShip = ctx.collisionSeamShips[sIdx];
                if (targetShip.data.isDestroyed || targetShip.data.id === projShipId) continue;
                const distSq = getShortestWrappedDistSq(px, py, targetShip.sprite.x, targetShip.sprite.y, 0, 0);
                hitOutcome = resolveProjectileAgainstShip(proj, targetShip, distSq, ctx.ships);
                if (hitOutcome !== 0) break;
              }
            }
          }

          if (hitOutcome === 2) {
            if (ctx.projectiles[i] === proj) {
              ctx.projectiles.splice(i, 1);
            }
          }
        }

        // 3. Rebuild O(1) ID lookup & per-faction hostile buckets (same logic as gameLoop, without player)
        ctx.activeShipsById.clear();
        for (const arr of ctx.activeShipsByFaction.values()) {
          arr.length = 0;
          factionBucketPool.push(arr);
        }
        ctx.activeShipsByFaction.clear();
        ctx.factionHostileIndex.clear();

        for (let i = 0; i < ctx.ships.length; i++) {
          const s = ctx.ships[i];
          if (!s || !s.data || s.data.isDestroyed) continue;
          ctx.activeShipsById.set(s.data.id, s);
          if (!isShipDockingTransition(s)) {
            const fname = getShipFactionName(s);
            if (fname) {
              let arr = ctx.activeShipsByFaction.get(fname);
              if (!arr) {
                arr = factionBucketPool.length > 0 ? factionBucketPool.pop() : [];
                ctx.activeShipsByFaction.set(fname, arr);
              }
              arr.push(s);
            }
          }
        }

        const presentFactions = Array.from(ctx.activeShipsByFaction.keys());
        for (let fi = 0; fi < presentFactions.length; fi++) {
          const factionA = presentFactions[fi];
          const hostileNpcArrays = [];
          for (let fj = 0; fj < presentFactions.length; fj++) {
            if (fi === fj) continue;
            const factionB = presentFactions[fj];
            const rel = getLiveFactionRelation(factionA, factionB);
            if (rel && rel.status === 'war') {
              hostileNpcArrays.push(ctx.activeShipsByFaction.get(factionB));
            }
          }
          ctx.factionHostileIndex.set(factionA, {
            hostileNpcArrays,
            factionHostileToPlayer: false,
            hasAnyFactionHostile: hostileNpcArrays.length > 0,
          });
        }

        // 4. Step each ship (exact same priority order as onscreen gameLoop)
        const pendingSpaceRemovals = [];
        let hasActiveDocking = false;
        let hasActiveConflictOrPlunder = false;

        for (let i = ctx.ships.length - 1; i >= 0; i--) {
          const ship = ctx.ships[i];
          if (!ship || !ship.sprite || !ship.data || ship.data.isDestroyed) continue;
          const shipSprite = ship.sprite;
          const shipData = ship.data;

          if (isShipDockingTransition(ship)) {
            hasActiveDocking = true;
            updateMerchantDockingTransition(ship, delta, pendingSpaceRemovals);
            continue;
          }

          const maxA = shipData.maxHullHealth || shipData.maxArmor || 10;
          if (shipData.hullHealth <= maxA * DISABLED_ARMOR_THRESHOLD) {
            markShipDisabled(ship, stepDay);
          }

          if (shipData.isDisabled) {
            updateShipTurrets(ship, null);
            const damping = Math.pow(0.95, delta);
            shipData.vx *= damping;
            shipData.vy *= damping;
            if (shipData.vx * shipData.vx + shipData.vy * shipData.vy < 0.01) {
              shipData.vx = 0;
              shipData.vy = 0;
            }
            shipSprite.x += shipData.vx * dtMove;
            shipSprite.y += shipData.vy * dtMove;
            wrapPositionAroundOrigin(shipSprite, 0, 0);
            continue;
          }

          const shipFaction = getShipFactionName(ship);
          const factionEntry = shipFaction ? (ctx.factionHostileIndex.get(shipFaction) || null) : null;
          const isPirate = isPirateShip(ship);
          let activeTarget = shipData.combatTarget;
          if (
            activeTarget &&
            (
              !activeTarget.sprite ||
              activeTarget.sprite.destroyed ||
              !activeTarget.data ||
              activeTarget.data.isDestroyed ||
              !areShipsHostile(ship, activeTarget) ||
              (isPirate && activeTarget.data.isDisabled)
            )
          ) {
            activeTarget = null;
            shipData.combatTarget = null;
          }
          if (!activeTarget && !shipData.isRetreating && shipHasPotentialHostiles(ship, factionEntry)) {
            activeTarget = findNearestHostile(ship, ctx.ships, !isPirate, factionEntry);
            if (activeTarget) {
              shipData.combatTarget = activeTarget;
            }
          }

          if (shipData.isRetreating || activeTarget) {
            // Check whether any hostile actually remains for retreating ships; if all hostiles are gone, exit retreat
            if (shipData.isRetreating && !activeTarget) {
              const anyHostileLeft = shipHasPotentialHostiles(ship, factionEntry)
                ? findNearestHostile(ship, ctx.ships, !isPirate, factionEntry)
                : null;
              if (!anyHostileLeft) {
                shipData.isRetreating = false;
                shipData.isShieldRetreating = false;
                shipData.isEnergyRetreating = false;
                shipData.retreatShieldsRecovered = false;
              }
            }
            if (shipData.isRetreating || activeTarget) {
              hasActiveConflictOrPlunder = true;
              shipData.aiState = shipData.isRetreating ? 'RETREAT' : 'COMBAT';
              shipData.plunderTarget = null;
              if (!shipData.combatStrategy) {
                shipData.combatStrategy = getRandomCombatStrategy();
              }
              updateNpcCombat(ship, delta, dtMove, ctx.ships, ctx.activeShipsById, factionEntry, pendingSpaceRemovals);
              continue;
            }
          }

          // No active combat targets: handle pirate plundering, merchant trade flight, or coasting
          if (shipData.aiState === 'COMBAT') {
            shipData.aiState = 'APPROACH';
            shipData.strategySubState = null;
          }
          updateShipTurrets(ship, null);

          if (isPirate && shipHasPotentialHostiles(ship, factionEntry)) {
            let pTarget = shipData.plunderTarget;
            if (
              pTarget &&
              (
                !pTarget.sprite ||
                pTarget.sprite.destroyed ||
                !pTarget.data ||
                pTarget.data.isDestroyed ||
                !pTarget.data.isDisabled ||
                !areShipsHostile(ship, pTarget) ||
                !canShipPlunderTarget(ship, pTarget)
              )
            ) {
              pTarget = null;
              shipData.plunderTarget = null;
            }
            if (!pTarget) {
              pTarget = findNearestPlunderableHostile(ship, ctx.ships, factionEntry);
              if (pTarget) shipData.plunderTarget = pTarget;
            }
            if (pTarget) {
              hasActiveConflictOrPlunder = true;
              const myR = (shipData.hull && shipData.hull.hullRadius) || 7;
              const targetR = (pTarget.data.hull && pTarget.data.hull.hullRadius) || 7;
              const overlapR = myR + targetR;
              const preVec = getShortestWrappedVector(shipSprite.x, shipSprite.y, pTarget.sprite.x, pTarget.sprite.y, 0, 0);
              const preRelSpeed = Math.hypot((shipData.vx || 0) - (pTarget.data.vx || 0), (shipData.vy || 0) - (pTarget.data.vy || 0));
              if (preVec.distSq <= overlapR * overlapR && preRelSpeed < LANDING_SPEED_LIMIT) {
                executeNpcPiratePlunder(ship, pTarget);
                ctx.plunderCount++;
                shipData.aiState = 'APPROACH';
              } else {
                const nav = steerNpcTowardPoint(ship, pTarget.sprite.x, pTarget.sprite.y, true, overlapR, delta, dtMove, 0, 0);
                shipData.aiState = 'PLUNDER';
                const postRelSpeed = Math.hypot((shipData.vx || 0) - (pTarget.data.vx || 0), (shipData.vy || 0) - (pTarget.data.vy || 0));
                if (nav.dist <= overlapR && postRelSpeed < LANDING_SPEED_LIMIT) {
                  executeNpcPiratePlunder(ship, pTarget);
                  ctx.plunderCount++;
                  shipData.aiState = 'APPROACH';
                }
              }
              continue;
            }
          }

          if (isMerchantShip(ship)) {
            updateMerchantNpc(ship, delta, dtMove, 0, 0, pendingSpaceRemovals);
            continue;
          }

          // Surviving non-merchant combat ship after fight: coast safely
          const speedCheck = checkSpeed(shipData.vx, shipData.vy, shipData.maxSpeed);
          shipData.vx = speedCheck.vx;
          shipData.vy = speedCheck.vy;
          shipSprite.x += shipData.vx * dtMove;
          shipSprite.y += shipData.vy * dtMove;
          wrapPositionAroundOrigin(shipSprite, 0, 0);
        }

        if (pendingSpaceRemovals.length > 0) {
          for (let r = 0; r < pendingSpaceRemovals.length; r++) {
            const rem = pendingSpaceRemovals[r];
            if (rem && rem.sprite) rem.sprite.destroyed = true;
            if (rem && rem.data) {
              rem.data.inActiveSpace = false;
              if (rem.data.id != null) ctx.activeShipsById.delete(rem.data.id);
            }
            const idx = ctx.ships.indexOf(rem);
            if (idx !== -1) {
              ctx.ships.splice(idx, 1);
              ctx.escapedCount++;
            }
          }
        }

        // Early-exit when all projectiles have expired, no docking animation is active, and no active combat or pirate plundering remains
        if (ctx.projectiles.length === 0 && !hasActiveDocking && !hasActiveConflictOrPlunder) {
          timedOut = false;
          break;
        }
      }

      // Serialize all surviving ships remaining in space back into galaxyNpcRegistry
      const survivingRecords = [];
      const survivingMerchantMeta = [];
      for (let i = 0; i < ctx.ships.length; i++) {
        const s = ctx.ships[i];
        if (!s || !s.data || s.data.isDestroyed) continue;
        const rec = serializeLiveNpcToRecord(s, systemId);
        rec.worldX = s.sprite ? s.sprite.x : 0;
        rec.worldY = s.sprite ? s.sprite.y : 0;
        rec.vx = s.data.vx || 0;
        rec.vy = s.data.vy || 0;
        rec.rotation = s.sprite ? (s.sprite.rotation || 0) : 0;
        rec.tradeState.activity = 'IN_FLIGHT';
        rec.tradeState.pausedUntilDay = null;
        rec.tradeState.pendingAction = null;
        rec.tradeState.pendingJumpFromSystemId = null;
        if (!timedOut) {
          rec.isRetreating = false;
        }
        galaxyNpcRegistry.set(rec.id, rec);
        survivingRecords.push(rec);
        if (!rec.isDisabled && rec.npcRole === 'merchant') {
          survivingMerchantMeta.push({ rec, spentDay: !!s.data._spentDayOnTransitOrLaunch });
        }
      }

      // Clean up temporary context before running post-battle rescue / peaceful trade completion
      activeSimCtx = prevSimCtx;

      // Resolve disabled ships: if combat ended cleanly, friendly survivors repair disabled friendlies;
      // otherwise (if battle timed out at 5 minutes), ships keep fighting tomorrow, though 3-day timeout still ticks.
      const disabledOutcome = resolveDisabledShipsInSystem(survivingRecords, stepDay, !timedOut);

      // If the battle finished cleanly, allow surviving non-disabled merchants still in space to finish their day's trade in speed order
      if (!timedOut) {
        // Include any freshly rescued merchants as well
        const peacefulMerchants = [];
        const seenIds = new Set();
        for (let i = 0; i < survivingMerchantMeta.length; i++) {
          peacefulMerchants.push(survivingMerchantMeta[i]);
          seenIds.add(survivingMerchantMeta[i].rec.id);
        }
        for (let i = 0; i < survivingRecords.length; i++) {
          const r = survivingRecords[i];
          if (!r.isDestroyed && !r.isDisabled && r.npcRole === 'merchant' && !seenIds.has(r.id)) {
            peacefulMerchants.push({ rec: r, spentDay: true });
            seenIds.add(r.id);
          }
        }
        peacefulMerchants.sort((a, b) => getRecordMaxSpeed(b.rec) - getRecordMaxSpeed(a.rec));
        for (let i = 0; i < peacefulMerchants.length; i++) {
          simulateOffscreenMerchantDay(peacefulMerchants[i].rec, stepDay, isFinalDay, peacefulMerchants[i].spentDay);
        }
      }

      const disabledCount = survivingRecords.filter((r) => r && !r.isDestroyed && r.isDisabled).length;
      return {
        systemId,
        day: stepDay,
        ticksElapsed,
        simSeconds: ticksElapsed / 60,
        timedOut,
        initialShipCount,
        survivorCount: survivingRecords.length,
        destroyedCount: ctx.destroyedCount,
        disabledCount,
        escapedCount: ctx.escapedCount,
        plunderCount: ctx.plunderCount,
        rescuedCount: disabledOutcome.rescuedCount,
        disabledRecoveredCount: disabledOutcome.recoveredCount,
      };
    } finally {
      activeSimCtx = prevSimCtx;
    }
  }

  function simulateOffscreenMerchantDay(record, currentDay, isFinalDay = false, alreadySpentDay = false) {
    if (!record || record.isDestroyed || record.isDisabled || record.npcRole !== 'merchant') return;
    if (!record.tradeState) record.tradeState = createInitialTradeState();
    const ts = record.tradeState;
    if (ts.pausedUntilDay != null && currentDay < ts.pausedUntilDay) return;

    // Ensure the merchant has an active trade plan
    if (!ts.plan) {
      ts.plan = planMerchantRoute(record, record.systemId, ts.landedPlanetName);
    }
    const plan = ts.plan;

    // Helper: jump to next hop if valid (exitDay defaults to currentDay + 1 when the ship already spent
    // this day taking off/emerging, or currentDay when the ship was already IN_FLIGHT heading to the wormhole)
    const performOffscreenWormholeJump = (destSysId, exitDay = currentDay + 1) => {
      if (!destSysId || !record.hasJumpDrive) return false;
      const curFuel = Math.max(0, Math.floor(Number(record.jumpFuel) || 0));
      if (curFuel < WORMHOLE_FUEL_COST) return false;
      const curSys = getSystemByIdLocal(record.systemId);
      if (!curSys || !Array.isArray(curSys.connections) || !curSys.connections.includes(destSysId)) return false;

      const fromSysId = record.systemId;
      record.jumpFuel = curFuel - WORMHOLE_FUEL_COST;
      record.systemId = destSysId;
      ts.activity = 'JUMPING';
      ts.landedPlanetName = null;
      ts.pausedUntilDay = exitDay;
      ts.pendingAction = 'EMERGE_FROM_WORMHOLE';
      ts.pendingJumpFromSystemId = fromSysId;
      record.worldX = 0;
      record.worldY = 0;

      // Move jump-capable hired escorts with enough fuel through the wormhole alongside their leader
      const fleetEscorts = getFleetEscortsForLeader(record.id, fromSysId, true);
      for (let e = 0; e < fleetEscorts.length; e++) {
        const esc = fleetEscorts[e];
        const es = esc.data ? esc.data : esc;
        const eFuel = Math.max(0, Math.floor(Number(es.jumpFuel) || 0));
        if (!es.hasJumpDrive || eFuel < WORMHOLE_FUEL_COST) continue;
        es.jumpFuel = eFuel - WORMHOLE_FUEL_COST;
        es.systemId = destSysId;
        es.worldX = 0;
        es.worldY = 0;
        es.tradeState = createInitialTradeState({
          activity: 'JUMPING',
          landedPlanetName: null,
          pausedUntilDay: exitDay,
          pendingAction: 'EMERGE_FROM_WORMHOLE',
          pendingJumpFromSystemId: fromSysId,
        });
      }
      return true;
    };

    // Helper: land and trade on a planet in record.systemId (only if governing faction permits landing)
    const performOffscreenLandingAndTrade = (planetName) => {
      const planetData = getPlanetDataInSystem(record.systemId, planetName);
      if (!planetData) return false;
      if (!canShipLandOnPlanet(record, planetData, record.systemId).allowed) {
        ts.activity = 'IN_FLIGHT';
        ts.landedPlanetName = null;
        ts.pausedUntilDay = null;
        ts.pendingAction = null;
        ts.plan = planMerchantRoute(record, record.systemId, planetData.name);
        return false;
      }
      executeNpcPlanetTrade(record, planetData, record.systemId, null);
      ts.activity = 'LANDED';
      ts.landedPlanetName = planetData.name;
      ts.pausedUntilDay = currentDay + 1;
      ts.pendingAction = 'TAKE_OFF';
      ts.pendingJumpFromSystemId = null;
      record.worldX = planetData.x || 0;
      record.worldY = planetData.y || 0;
      record.vx = 0;
      record.vy = 0;

      // Dock hired escorts in the same system onto this planet with their leader
      const fleetEscorts = getFleetEscortsForLeader(record.id, record.systemId, true);
      for (let e = 0; e < fleetEscorts.length; e++) {
        const esc = fleetEscorts[e];
        const es = esc.data ? esc.data : esc;
        es.worldX = planetData.x || 0;
        es.worldY = planetData.y || 0;
        es.vx = 0;
        es.vy = 0;
        es.tradeState = createInitialTradeState({
          activity: 'LANDED',
          landedPlanetName: planetData.name,
          pausedUntilDay: currentDay + 1,
          pendingAction: 'TAKE_OFF',
        });
      }
      return true;
    };

    if (ts.activity === 'REPAIRING') {
      // Repair finished on this galactic day -> launch fully repaired from shipyard
      ts.pausedUntilDay = null;
      ts.pendingAction = null;
      ts.activity = 'IN_FLIGHT';
      const repairedPlanet = getPlanetDataInSystem(record.systemId, ts.landedPlanetName);
      if (repairedPlanet) {
        record.worldX = repairedPlanet.x || 0;
        record.worldY = repairedPlanet.y || 0;
      }
      ts.landedPlanetName = null;
      if (record.npcRole === 'merchant') {
        if (repairedPlanet && canShipLandOnPlanet(record, repairedPlanet, record.systemId).allowed) {
          executeNpcPlanetTrade(record, repairedPlanet, record.systemId, null);
        } else {
          ts.plan = planMerchantRoute(record, record.systemId);
        }
      }
      return;
    }

    if (ts.activity === 'LANDED') {
      // Taking off consumes this galactic day; deduct crew wages & hired fleet upkeep upon departure
      payDailyCrewAndFleetWages(record);
      const departedPlanetName = ts.landedPlanetName;
      ts.activity = 'IN_FLIGHT';
      ts.landedPlanetName = null;
      ts.pausedUntilDay = null;
      ts.pendingAction = null;
      const departingEscorts = getFleetEscortsForLeader(record.id, record.systemId, true);
      for (let e = 0; e < departingEscorts.length; e++) {
        const es = departingEscorts[e].data ? departingEscorts[e].data : departingEscorts[e];
        if (es.tradeState) {
          es.tradeState.activity = 'IN_FLIGHT';
          es.tradeState.landedPlanetName = null;
          es.tradeState.pausedUntilDay = null;
          es.tradeState.pendingAction = null;
        }
      }
      if (plan && plan.targetSystemId && plan.targetSystemId !== record.systemId && plan.nextHopSystemId) {
        if (!performOffscreenWormholeJump(plan.nextHopSystemId)) {
          // Out of fuel or no jump drive: stay in-system and replan
          ts.plan = planMerchantRoute(record, record.systemId, departedPlanetName);
          if (ts.plan && ts.plan.targetSystemId === record.systemId) {
            performOffscreenLandingAndTrade(ts.plan.targetPlanetName);
          }
        }
      } else {
        performOffscreenLandingAndTrade(plan ? plan.targetPlanetName : null);
      }
      return;
    }

    if (ts.activity === 'JUMPING') {
      // Emerging from wormhole consumes this galactic day; pay daily wages & resolve mid-space fleet fuel transfer
      payDailyCrewAndFleetWages(record);
      ts.activity = 'IN_FLIGHT';
      ts.pausedUntilDay = null;
      ts.pendingAction = null;
      ts.pendingJumpFromSystemId = null;
      const emergedEscorts = getFleetEscortsForLeader(record.id, record.systemId, true);
      for (let e = 0; e < emergedEscorts.length; e++) {
        const es = emergedEscorts[e].data ? emergedEscorts[e].data : emergedEscorts[e];
        if (es.tradeState) {
          es.tradeState.activity = 'IN_FLIGHT';
          es.tradeState.pausedUntilDay = null;
          es.tradeState.pendingAction = null;
          es.tradeState.pendingJumpFromSystemId = null;
        }
      }
      resolveOffscreenFleetFuelTransfer(record, emergedEscorts);
      if (plan && plan.targetSystemId === record.systemId && performOffscreenLandingAndTrade(plan.targetPlanetName)) {
        return;
      }
      // Recompute next hop from this new system (or if target planet refused landing)
      const nextPlan = planMerchantRoute(record, record.systemId);
      ts.plan = nextPlan;
      if (nextPlan && nextPlan.targetSystemId === record.systemId) {
        performOffscreenLandingAndTrade(nextPlan.targetPlanetName);
      } else if (nextPlan && nextPlan.nextHopSystemId) {
        performOffscreenWormholeJump(nextPlan.nextHopSystemId);
      } else {
        performOffscreenLandingAndTrade(null);
      }
      return;
    }

    // Default: IN_FLIGHT off-screen -> arrive at target planet or jump through wormhole.
    // Reaching & entering a wormhole while already IN_FLIGHT takes 0 days; exiting in the destination system takes THIS day (currentDay)
    // unless alreadySpentDay is true (e.g. merchant took off/emerged earlier today in a contested system).
    if (plan && plan.targetSystemId && plan.targetSystemId !== record.systemId && plan.nextHopSystemId) {
      const destSysId = plan.nextHopSystemId;
      const jumpExitDay = alreadySpentDay ? (currentDay + 1) : currentDay;
      if (performOffscreenWormholeJump(destSysId, jumpExitDay)) {
        if (alreadySpentDay) {
          return;
        }
        // If emerging into the player's current system on the final day, leave as JUMPING (pausedUntilDay === currentDay)
        // so onGalacticDayAdvanced immediately materializes it emerging from the return wormhole alongside the player!
        if (isFinalDay && destSysId === currentSystemId) {
          return;
        }
        // Otherwise complete its arrival in the remote destination system on currentDay
        payDailyCrewAndFleetWages(record);
        ts.activity = 'IN_FLIGHT';
        ts.pausedUntilDay = null;
        ts.pendingAction = null;
        ts.pendingJumpFromSystemId = null;
        const arrivedEscorts = getFleetEscortsForLeader(record.id, destSysId, true);
        for (let e = 0; e < arrivedEscorts.length; e++) {
          const es = arrivedEscorts[e].data ? arrivedEscorts[e].data : arrivedEscorts[e];
          if (es.tradeState) {
            es.tradeState.activity = 'IN_FLIGHT';
            es.tradeState.pausedUntilDay = null;
            es.tradeState.pendingAction = null;
            es.tradeState.pendingJumpFromSystemId = null;
          }
        }
        resolveOffscreenFleetFuelTransfer(record, arrivedEscorts);
        if (plan.targetSystemId === destSysId) {
          performOffscreenLandingAndTrade(plan.targetPlanetName);
        } else {
          const nextPlan = planMerchantRoute(record, destSysId);
          ts.plan = nextPlan;
          if (nextPlan && nextPlan.targetSystemId === destSysId) {
            performOffscreenLandingAndTrade(nextPlan.targetPlanetName);
          } else if (nextPlan && nextPlan.nextHopSystemId) {
            performOffscreenWormholeJump(nextPlan.nextHopSystemId, currentDay + 1);
          } else {
            performOffscreenLandingAndTrade(null);
          }
        }
      } else {
        performOffscreenLandingAndTrade(null);
      }
    } else {
      performOffscreenLandingAndTrade(plan ? plan.targetPlanetName : null);
    }
  }

  function completeInSystemMerchantForDay(ship, completionDay) {
    if (!ship || !ship.data || ship.data.isDestroyed || ship.data.isDisabled || ship.data.isPlayer) return false;
    if (!isMerchantShip(ship)) return false;
    // Do not interrupt merchants currently engaged in active combat or combat retreat
    if (ship.data.isRetreating) return false;
    if (ship.data.combatTarget && ship.data.combatTarget.data && !ship.data.combatTarget.data.isDestroyed) return false;

    if (!ship.data.tradeState) ship.data.tradeState = createInitialTradeState();
    const ts = ship.data.tradeState;

    const finishLandingAtPlanet = (planetName) => {
      const planetData = getPlanetDataInSystem(currentSystemId, planetName);
      if (!planetData) return false;
      if (!canShipLandOnPlanet(ship, planetData, currentSystemId).allowed) {
        ts.activity = 'IN_FLIGHT';
        ts.landAnimProgress = 0;
        ts.landedPlanetName = null;
        ts.plan = planMerchantRoute(ship.data, currentSystemId, planetData.name);
        return false;
      }
      executeNpcPlanetTrade(ship.data, planetData, currentSystemId, ship);
      ts.activity = 'LANDED';
      ts.landAnimProgress = 1;
      ts.landedPlanetName = planetData.name;
      ts.pausedUntilDay = completionDay + 1;
      ts.pendingAction = 'TAKE_OFF';
      ts.pendingJumpFromSystemId = null;

      const rec = serializeLiveNpcToRecord(ship, currentSystemId);
      rec.systemId = currentSystemId;
      rec.worldX = planetData.x || 0;
      rec.worldY = planetData.y || 0;
      rec.vx = 0;
      rec.vy = 0;
      galaxyNpcRegistry.set(rec.id, rec);

      // Dock in-system hired escorts onto the same planet with their merchant leader
      const liveEscorts = ships.filter((s) =>
        s && s.data && !s.data.isDestroyed && !s.data.isDisabled && s.data.escortOwnerId === ship.data.id
      );
      for (let e = 0; e < liveEscorts.length; e++) {
        const esc = liveEscorts[e];
        const eRec = serializeLiveNpcToRecord(esc, currentSystemId);
        eRec.systemId = currentSystemId;
        eRec.worldX = planetData.x || 0;
        eRec.worldY = planetData.y || 0;
        eRec.vx = 0;
        eRec.vy = 0;
        eRec.tradeState = createInitialTradeState({
          activity: 'LANDED',
          landedPlanetName: planetData.name,
          pausedUntilDay: completionDay + 1,
          pendingAction: 'TAKE_OFF',
        });
        galaxyNpcRegistry.set(eRec.id, eRec);
        removeShipFromActiveSpace(esc);
      }

      removeShipFromActiveSpace(ship);
      return true;
    };

    if (ts.activity === 'LANDING') {
      return finishLandingAtPlanet(ts.landedPlanetName);
    }

    if (!ts.plan) {
      ts.plan = planMerchantRoute(ship.data, currentSystemId);
    }
    const plan = ts.plan;

    // Heading to a wormhole: let the merchant reach the edge and jump through
    if (plan && plan.targetSystemId && plan.targetSystemId !== currentSystemId && plan.nextHopSystemId) {
      const curSys = getSystemByIdLocal(currentSystemId);
      const validConn = !!(curSys && Array.isArray(curSys.connections) && curSys.connections.includes(plan.nextHopSystemId));
      const canJump = hasShipJumpDrive(ship) && ((ship.data.jumpFuel || 0) >= WORMHOLE_FUEL_COST);
      if (validConn && canJump) {
        const destSysId = plan.nextHopSystemId;
        ship.data.jumpFuel = Math.max(0, (ship.data.jumpFuel || 0) - WORMHOLE_FUEL_COST);
        ts.activity = 'JUMPING';
        ts.landAnimProgress = 0;
        ts.landedPlanetName = null;
        // Entering the wormhole completes on the departing day; emerging in destSysId takes completionDay (1 day total, same as player)
        ts.pausedUntilDay = completionDay;
        ts.pendingAction = 'EMERGE_FROM_WORMHOLE';
        ts.pendingJumpFromSystemId = currentSystemId;

        const rec = serializeLiveNpcToRecord(ship, destSysId);
        rec.systemId = destSysId;
        rec.worldX = 0;
        rec.worldY = 0;
        rec.vx = 0;
        rec.vy = 0;
        galaxyNpcRegistry.set(rec.id, rec);

        // Jump jump-capable hired escorts with enough fuel through the wormhole with their leader
        const liveEscorts = ships.filter((s) =>
          s && s.data && !s.data.isDestroyed && !s.data.isDisabled &&
          s.data.escortOwnerId === ship.data.id &&
          hasShipJumpDrive(s) &&
          (Number(s.data.jumpFuel) || 0) >= WORMHOLE_FUEL_COST
        );
        for (let e = 0; e < liveEscorts.length; e++) {
          const esc = liveEscorts[e];
          esc.data.jumpFuel = Math.max(0, (Number(esc.data.jumpFuel) || 0) - WORMHOLE_FUEL_COST);
          const eRec = serializeLiveNpcToRecord(esc, destSysId);
          eRec.systemId = destSysId;
          eRec.worldX = 0;
          eRec.worldY = 0;
          eRec.vx = 0;
          eRec.vy = 0;
          eRec.tradeState = createInitialTradeState({
            activity: 'JUMPING',
            landedPlanetName: null,
            pausedUntilDay: completionDay,
            pendingAction: 'EMERGE_FROM_WORMHOLE',
            pendingJumpFromSystemId: currentSystemId,
          });
          galaxyNpcRegistry.set(eRec.id, eRec);
          removeShipFromActiveSpace(esc);
        }

        removeShipFromActiveSpace(ship);
        return true;
      }
      // Out of fuel or invalid connection: replan locally and land
      ts.plan = planMerchantRoute(ship.data, currentSystemId);
    }

    // Heading to a local planet: let the merchant complete its approach, land, and trade
    const targetName = ts.plan && ts.plan.targetSystemId === currentSystemId ? ts.plan.targetPlanetName : null;
    return finishLandingAtPlanet(targetName);
  }

  function simulateOffscreenSystemsForDay(stepDay, isFinalDay, includeCurrentSystem = false) {
    // Snapshot and group all persistent NPC records by their current star system
    const systemsMap = new Map();
    for (const rec of galaxyNpcRegistry.values()) {
      if (!rec || rec.isDestroyed) continue;
      if (!includeCurrentSystem && rec.systemId === currentSystemId) continue;
      let list = systemsMap.get(rec.systemId);
      if (!list) {
        list = [];
        systemsMap.set(rec.systemId, list);
      }
      list.push(rec);
    }

    for (const [sysId, sysRecords] of systemsMap.entries()) {
      const activeRecords = [];
      for (let i = 0; i < sysRecords.length; i++) {
        if (isRecordActiveInSpaceForDay(sysRecords[i], stepDay)) {
          activeRecords.push(sysRecords[i]);
        }
      }
      if (activeRecords.length === 0) continue;

      if (hasHostileConflictInSystemRecords(activeRecords)) {
        // Contested system: run full-fidelity 60 Hz headless battle simulation (up to 5 min)
        const report = simulateOffscreenSystemBattle(sysId, activeRecords, stepDay, isFinalDay);
        lastOffscreenBattleReports.push(report);
      } else {
        // Peaceful system: wake finished repairs, handle disabled-ship friendly rescue / 3-day timeout,
        // and resolve merchants in descending order of ship speed without simulating exact flight paths.
        for (let i = 0; i < activeRecords.length; i++) {
          const rec = activeRecords[i];
          if (
            rec.npcRole !== 'merchant' &&
            rec.tradeState &&
            rec.tradeState.activity === 'REPAIRING' &&
            (rec.tradeState.pausedUntilDay == null || stepDay >= rec.tradeState.pausedUntilDay)
          ) {
            rec.tradeState.activity = 'IN_FLIGHT';
            rec.tradeState.pausedUntilDay = null;
            rec.tradeState.pendingAction = null;
            rec.tradeState.landedPlanetName = null;
          }
        }

        resolveDisabledShipsInSystem(activeRecords, stepDay, true);

        const peacefulMerchants = activeRecords.filter((rec) => rec && !rec.isDestroyed && !rec.isDisabled && rec.npcRole === 'merchant');
        peacefulMerchants.sort((a, b) => getRecordMaxSpeed(b) - getRecordMaxSpeed(a));
        for (let i = 0; i < peacefulMerchants.length; i++) {
          simulateOffscreenMerchantDay(peacefulMerchants[i], stepDay, isFinalDay);
        }
      }
    }
  }

  function onGalacticDayAdvanced(deltaDays, newDayCount) {
    // 1. Replenish shared live planet market stock across the galaxy & clear daily player reputation log
    replenishAllPlanetMarkets(deltaDays);
    lastOffscreenBattleReports.length = 0;
    dailyPlayerRepActions.clear();
    dailyPlayerRepLog.length = 0;

    const steps = Math.max(1, Math.trunc(deltaDays || 1));
    const firstStepDay = newDayCount - (steps - 1);

    // 2. Allow active in-system merchant ships to finish what they were doing
    // (reaching their target wormhole or landing/trading at their target planet)
    // so they never get stuck when the player rapidly cycles days.
    let completedInSystem = false;
    for (let i = ships.length - 1; i >= 0; i--) {
      const ship = ships[i];
      if (completeInSystemMerchantForDay(ship, firstStepDay)) {
        completedInSystem = true;
      }
    }
    if (completedInSystem) {
      collisionGridBuiltFrame = -1;
      updateShipCount();
    }

    // 2b. Check disabled live NPCs in the player's current system for the 3-day recovery timeout
    let recoveredLiveDisabled = false;
    for (let i = ships.length - 1; i >= 0; i--) {
      const ship = ships[i];
      if (!ship || !ship.data || ship.data.isDestroyed || ship.data.isPlayer || !ship.data.isDisabled) continue;
      if (ship.data.disabledSinceDay == null) {
        ship.data.disabledSinceDay = firstStepDay - 1;
      }
      if (newDayCount - ship.data.disabledSinceDay >= DISABLED_RECOVERY_TIMEOUT_DAYS) {
        const nearest = findNearestShipyardPlanet(ship, currentSystemId);
        scheduleNpcRecovery(ship, nearest, null, newDayCount);
        removeShipFromActiveSpace(ship);
        recoveredLiveDisabled = true;
      }
    }
    if (recoveredLiveDisabled) {
      collisionGridBuiltFrame = -1;
      updateShipCount();
    }

    // 3. Advance galaxy day-by-day across all persistent NPCs (both off-screen and in-system)
    let wokeAny = false;
    for (let step = 0; step < steps; step++) {
      const stepDay = newDayCount - (steps - 1 - step);
      const isFinalDay = (step === steps - 1);

      if (!isFinalDay) {
        // Intermediate day of a multi-day skip: advance every system offscreen (peaceful fast-path or 60 Hz headless battle)
        simulateOffscreenSystemsForDay(stepDay, false, true);
      } else {
        // Final day — Pass A: advance all off-screen systems first so any IN_FLIGHT merchant jumping INTO currentSystemId
        // arrives with activity='JUMPING' and pausedUntilDay===newDayCount, ready to emerge alongside the player in Pass B!
        simulateOffscreenSystemsForDay(stepDay, true, false);

        // Final day — Pass B: materialize paused/arriving NPCs in the player's current system whose day wait elapsed
        for (const rec of galaxyNpcRegistry.values()) {
          if (!rec || rec.isDestroyed) continue;
          if (rec.systemId !== currentSystemId) continue;
          if (rec.isDisabled) {
            if (rec.disabledSinceDay != null && newDayCount - rec.disabledSinceDay >= DISABLED_RECOVERY_TIMEOUT_DAYS) {
              scheduleNpcRecordRecovery(rec, newDayCount);
            }
            continue;
          }
          const ts = rec.tradeState;
          if (!ts) continue;
          if ((ts.activity === 'LANDED' || ts.activity === 'REPAIRING') && (ts.pausedUntilDay == null || newDayCount >= ts.pausedUntilDay)) {
            ts.activity = 'TAKING_OFF';
            ts.landAnimProgress = 0;
            ts.pausedUntilDay = null;
            ts.pendingAction = null;
            if (materializeRecordToLiveShip(rec)) {
              wokeAny = true;
            }
          } else if (ts.activity === 'JUMPING' && (ts.pausedUntilDay == null || newDayCount >= ts.pausedUntilDay)) {
            ts.pendingAction = 'EMERGE_FROM_WORMHOLE';
            if (materializeRecordToLiveShip(rec)) {
              wokeAny = true;
            }
          }
        }
      }
    }

    if (wokeAny) {
      keepOverlayLayersOnTop();
      organizeFleets([playerShip, ...ships]);
      // Dispatch mid-space fuel transfers for any newly emerged NPC fleet leaders with 0-fuel members
      for (let i = 0; i < ships.length; i++) {
        const s = ships[i];
        if (s && s.data && !s.data.isDestroyed && !s.data.isDisabled && s.data.escortOwnerId == null) {
          dispatchFleetFuelTransfers(s);
        }
      }
      updateShipCount();
    }

    // Refresh trade UI if player happens to be viewing a planet market
    if (isLanded && currentLandedPlanet) {
      renderPlanetModal();
    }
  }

  onGalacticDayAdvancedHook = onGalacticDayAdvanced;

  function steerNpcTowardPoint(ship, destX, destY, shouldBrakeToStop, stopRadius, delta, dt, wrapOriginX, wrapOriginY) {
    const shipSprite = ship.sprite;
    const shipData = ship.data;
    const vec = getShortestWrappedVector(shipSprite.x, shipSprite.y, destX, destY, wrapOriginX, wrapOriginY);
    const dx = vec.dx;
    const dy = vec.dy;
    const distSq = vec.distSq;
    const dist = Math.sqrt(distSq);
    const vx = shipData.vx || 0;
    const vy = shipData.vy || 0;
    const speedSq = vx * vx + vy * vy;
    const speed = Math.sqrt(speedSq);
    const dvMax = shipData.accel * dt;
    const matchTolerance = Math.max(1.2, dvMax * 0.8);

    shipData._prevRotation = shipSprite.rotation;

    // Braking check when approaching a planet to land (need speed < LANDING_SPEED_LIMIT inside stopRadius)
    let braking = false;
    if (shouldBrakeToStop && speed > 1.5) {
      const retroAngle = Math.PI / 2 + Math.atan2(-vy, -vx);
      const revHeading = normalizeAngle(retroAngle + Math.PI);
      const diffForward = Math.abs(normalizeAngle(retroAngle - shipSprite.rotation));
      const diffReverse = Math.abs(normalizeAngle(revHeading - shipSprite.rotation));
      const useReverse = shipData.engine && shipData.engine.reversible && (diffReverse < diffForward - 0.2);
      const diffAngle = useReverse ? diffReverse : diffForward;
      const turnDist = (diffAngle / TURN_RATE) * dt * speed;
      const stopDist = (speed * speed) / (2 * Math.max(1, shipData.accel));
      const brakeThreshold = turnDist + stopDist + 20;

      if (dist <= Math.max(stopRadius * 0.75, brakeThreshold) && speed >= (LANDING_SPEED_LIMIT * 0.8)) {
        braking = true;
        shipData.aiState = 'BRAKE';
        const targetAngle = useReverse ? revHeading : retroAngle;
        const angleDiff = normalizeAngle(targetAngle - shipSprite.rotation);
        shipSprite.rotation = normalizeAngle(shipSprite.rotation + Math.max(Math.min(angleDiff, TURN_RATE), -TURN_RATE));

        if (Math.abs(angleDiff) < 0.35) {
          const heading = shipSprite.rotation;
          const forwardX = Math.sin(heading);
          const forwardY = -Math.cos(heading);
          if (useReverse) {
            const dvNeeded = vx * forwardX + vy * forwardY;
            if (dvNeeded > 0) {
              const step = Math.min(dvMax, dvNeeded);
              const clamped = checkSpeed(vx - step * forwardX, vy - step * forwardY, shipData.maxSpeed);
              shipData.vx = clamped.vx;
              shipData.vy = clamped.vy;
              if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = true;
              if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
            } else {
              if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
              if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
            }
          } else {
            const dvNeeded = -vx * forwardX - vy * forwardY;
            if (dvNeeded > 0) {
              const step = Math.min(dvMax, dvNeeded);
              const clamped = checkSpeed(vx + step * forwardX, vy + step * forwardY, shipData.maxSpeed);
              shipData.vx = clamped.vx;
              shipData.vy = clamped.vy;
              if (shipData.engineLitSprite) shipData.engineLitSprite.visible = true;
              if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
            } else {
              if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
              if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
            }
          }
        } else {
          if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
          if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
        }
      }
    }

    if (!braking) {
      shipData.aiState = 'APPROACH';
      let desiredSpeed = shipData.maxSpeed;
      if (shouldBrakeToStop) {
        const turnLimitedSpeed = Math.max(15, dist * (TURN_RATE / Math.max(0.01, dt)) * 0.45);
        const safeApproach = Math.sqrt(2 * Math.max(1, shipData.accel) * Math.max(0, dist - stopRadius * 0.25));
        desiredSpeed = Math.min(shipData.maxSpeed, safeApproach, turnLimitedSpeed);
        if (dist > stopRadius) {
          desiredSpeed = Math.max(14, desiredSpeed);
        } else {
          desiredSpeed = Math.min(LANDING_SPEED_LIMIT * 0.5, desiredSpeed);
        }
      }
      const desiredVx = dist > 0 ? (dx / dist) * desiredSpeed : 0;
      const desiredVy = dist > 0 ? (dy / dist) * desiredSpeed : 0;
      const dvX = desiredVx - vx;
      const dvY = desiredVy - vy;
      const dvMag = Math.sqrt(dvX * dvX + dvY * dvY);

      if (dvMag > matchTolerance * 0.5) {
        const targetAngle = Math.PI / 2 + Math.atan2(dvY, dvX);
        const angleDiff = normalizeAngle(targetAngle - shipSprite.rotation);
        shipSprite.rotation = normalizeAngle(shipSprite.rotation + Math.max(Math.min(angleDiff, TURN_RATE), -TURN_RATE));

        if (Math.abs(angleDiff) < 0.35) {
          const forwardX = Math.sin(shipSprite.rotation);
          const forwardY = -Math.cos(shipSprite.rotation);
          const currentInDir = vx * forwardX + vy * forwardY;
          const targetInDir = desiredVx * forwardX + desiredVy * forwardY;
          if (currentInDir < targetInDir) {
            const step = Math.min(dvMax, targetInDir - currentInDir);
            const clamped = checkSpeed(vx + step * forwardX, vy + step * forwardY, shipData.maxSpeed);
            shipData.vx = clamped.vx;
            shipData.vy = clamped.vy;
            if (shipData.engineLitSprite) shipData.engineLitSprite.visible = true;
            if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
          } else {
            if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
            if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
          }
        } else {
          if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
          if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
        }
      } else {
        if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
        if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
      }
    }

    const speedCheck = checkSpeed(shipData.vx, shipData.vy, shipData.maxSpeed);
    shipData.vx = speedCheck.vx;
    shipData.vy = speedCheck.vy;

    const camVx = getSimCameraVx();
    const camVy = getSimCameraVy();
    shipSprite.x -= (camVx - shipData.vx) * dt || 0;
    shipSprite.y -= (camVy - shipData.vy) * dt || 0;
    wrapPositionAroundOrigin(shipSprite, wrapOriginX, wrapOriginY);
    updateShipEngineVisuals(ship);

    return { dist, speed: Math.hypot(shipData.vx || 0, shipData.vy || 0) };
  }

  function getPlanetScreenPos(planetObj) {
    const sysCenter = activeSimCtx ? activeSimCtx.systemCenter : systemCenter;
    if (!planetObj) return { x: sysCenter.x, y: sysCenter.y };
    const x = planetObj.sprite && planetObj.sprite.x != null
      ? planetObj.sprite.x
      : (planetObj.particle ? planetObj.particle.x : sysCenter.x);
    const y = planetObj.sprite && planetObj.sprite.y != null
      ? planetObj.sprite.y
      : (planetObj.particle ? planetObj.particle.y : sysCenter.y);
    return { x, y };
  }

  function updateMerchantDockingTransition(ship, delta, pendingSpaceRemovals) {
    const shipData = ship.data;
    const shipSprite = ship.sprite;
    const ts = shipData.tradeState;
    if (!ts) return false;

    if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
    if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
    updateShipTurrets(ship, null);
    shipData.vx = 0;
    shipData.vy = 0;

    const simPlanets = getSimPlanets();
    const simSystemId = getSimSystemId();
    const simDayCount = getSimDayCount();
    const planetObj = simPlanets.find((p) => p && p.data && p.data.name === ts.landedPlanetName) || simPlanets[0];
    const pPos = getPlanetScreenPos(planetObj);
    const realDtSec = (delta || 1) / 60;

    if (ts.activity === 'LANDING') {
      if (planetObj && !canShipLandOnPlanet(ship, planetObj, simSystemId).allowed) {
        // Abort landing if governing faction refuses landing (e.g. at war or hostile opinion)
        if (shipSprite.scale && typeof shipSprite.scale.set === 'function') {
          shipSprite.scale.set(1, 1);
        }
        ts.activity = 'IN_FLIGHT';
        ts.landAnimProgress = 0;
        ts.landedPlanetName = null;
        shipData.aiState = 'APPROACH';
        if (isMerchantShip(ship)) {
          ts.plan = planMerchantRoute(shipData, simSystemId, planetObj.data && planetObj.data.name);
        }
        return false;
      }
      shipData.aiState = 'LANDING';
      ts.landAnimProgress = Math.min(1, (ts.landAnimProgress || 0) + realDtSec / NPC_LANDING_ANIM_DURATION);
      const remaining = Math.max(0, 1 - ts.landAnimProgress);
      shipSprite.x = pPos.x + (ts.landOffsetX || 0) * remaining;
      shipSprite.y = pPos.y + (ts.landOffsetY || 0) * remaining;
      if (shipSprite.scale && typeof shipSprite.scale.set === 'function') {
        shipSprite.scale.set(remaining, remaining);
      }

      if (ts.landAnimProgress >= 1) {
        // Complete landing: trade & refuel on planet, then dock until next galactic day
        if (planetObj && planetObj.data) {
          executeNpcPlanetTrade(shipData, planetObj.data, simSystemId, ship);
        }
        shipData.isRetreating = false;
        shipData.isShieldRetreating = false;
        shipData.isEnergyRetreating = false;
        shipData.retreatShieldsRecovered = false;
        shipData.combatTarget = null;
        ts.activity = 'LANDED';
        ts.landAnimProgress = 1;
        ts.pausedUntilDay = simDayCount + 1;
        ts.pendingAction = 'TAKE_OFF';
        ts.pendingJumpFromSystemId = null;

        const rec = serializeLiveNpcToRecord(ship, simSystemId);
        rec.worldX = planetObj && planetObj.data ? (planetObj.data.x || 0) : 0;
        rec.worldY = planetObj && planetObj.data ? (planetObj.data.y || 0) : 0;
        rec.vx = 0;
        rec.vy = 0;
        galaxyNpcRegistry.set(rec.id, rec);

        // Dock live hired escorts in this system onto the same planet with their leader
        const simList = activeSimCtx ? activeSimCtx.ships : ships;
        for (let e = 0; e < simList.length; e++) {
          const esc = simList[e];
          if (!esc || !esc.data || esc.data.isDestroyed || esc.data.isDisabled) continue;
          if (esc.data.escortOwnerId !== shipData.id) continue;
          const eRec = serializeLiveNpcToRecord(esc, simSystemId);
          eRec.worldX = rec.worldX;
          eRec.worldY = rec.worldY;
          eRec.vx = 0;
          eRec.vy = 0;
          eRec.tradeState = createInitialTradeState({
            activity: 'LANDED',
            landedPlanetName: planetObj && planetObj.data ? planetObj.data.name : ts.landedPlanetName,
            pausedUntilDay: simDayCount + 1,
            pendingAction: 'TAKE_OFF',
          });
          galaxyNpcRegistry.set(eRec.id, eRec);
          pendingSpaceRemovals.push(esc);
        }

        pendingSpaceRemovals.push(ship);
      }
      return true;
    }

    if (ts.activity === 'TAKING_OFF') {
      shipData.aiState = 'TAKING_OFF';
      ts.landAnimProgress = Math.min(1, (ts.landAnimProgress || 0) + realDtSec / NPC_LANDING_ANIM_DURATION);
      const scaleVal = Math.min(1, ts.landAnimProgress);
      shipSprite.x = pPos.x;
      shipSprite.y = pPos.y;
      if (shipSprite.scale && typeof shipSprite.scale.set === 'function') {
        shipSprite.scale.set(scaleVal, scaleVal);
      }

      if (ts.landAnimProgress >= 1) {
        if (shipSprite.scale && typeof shipSprite.scale.set === 'function') {
          shipSprite.scale.set(1, 1);
        }
        ts.activity = 'IN_FLIGHT';
        ts.landAnimProgress = 0;
        ts.landedPlanetName = null;
        if (isMerchantShip(ship) && !ts.plan) {
          ts.plan = planMerchantRoute(shipData, simSystemId);
        }
        shipData.aiState = 'APPROACH';
      }
      return true;
    }

    return false;
  }

  function updateMerchantNpc(ship, delta, dt, wrapOriginX, wrapOriginY, pendingSpaceRemovals) {
    const shipData = ship.data;
    const shipSprite = ship.sprite;
    if (!shipData.tradeState) shipData.tradeState = createInitialTradeState();
    const ts = shipData.tradeState;
    const simSystemId = getSimSystemId();
    const simDayCount = getSimDayCount();
    const simPlanets = getSimPlanets();
    const simWormholes = getSimWormholes();

    if (ts.activity === 'LANDING' || ts.activity === 'TAKING_OFF') {
      updateMerchantDockingTransition(ship, delta, pendingSpaceRemovals);
      return;
    }

    if (!ts.plan) {
      ts.plan = planMerchantRoute(shipData, simSystemId);
    }
    const plan = ts.plan;
    if (!plan) {
      // Drift harmlessly if no planets/wormholes exist
      if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
      if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
      shipSprite.x -= (getSimCameraVx() - shipData.vx) * dt || 0;
      shipSprite.y -= (getSimCameraVy() - shipData.vy) * dt || 0;
      wrapPositionAroundOrigin(shipSprite, wrapOriginX, wrapOriginY);
      return;
    }

    // Destination is in another system -> fly to the wormhole for plan.nextHopSystemId
    if (plan.targetSystemId && plan.targetSystemId !== simSystemId) {
      const wh = simWormholes.find((w) => w && w.data && w.data.targetSystemId === plan.nextHopSystemId);
      const canJump = hasShipJumpDrive(ship) && ((shipData.jumpFuel || 0) >= WORMHOLE_FUEL_COST);
      if (wh && wh.sprite && canJump) {
        const whRadius = (wh.data && wh.data.radius) || WORMHOLE_RADIUS;
        const nav = steerNpcTowardPoint(ship, wh.sprite.x, wh.sprite.y, false, whRadius, delta, dt, wrapOriginX, wrapOriginY);
        if (nav.dist <= whRadius) {
          // Enter wormhole: consume fuel, move persistent record to target system, pause until next galactic day
          const destSysId = wh.data.targetSystemId;
          shipData.jumpFuel = Math.max(0, (shipData.jumpFuel || 0) - WORMHOLE_FUEL_COST);
          shipData.isRetreating = false;
          shipData.isShieldRetreating = false;
          shipData.isEnergyRetreating = false;
          shipData.retreatShieldsRecovered = false;
          shipData.combatTarget = null;
          ts.activity = 'JUMPING';
          ts.landedPlanetName = null;
          ts.pausedUntilDay = simDayCount + 1;
          ts.pendingAction = 'EMERGE_FROM_WORMHOLE';
          ts.pendingJumpFromSystemId = simSystemId;

          const rec = serializeLiveNpcToRecord(ship, destSysId);
          rec.systemId = destSysId;
          rec.worldX = 0;
          rec.worldY = 0;
          galaxyNpcRegistry.set(rec.id, rec);

          // Jump jump-capable hired escorts with enough fuel through the wormhole with their leader
          const simList = activeSimCtx ? activeSimCtx.ships : ships;
          for (let e = 0; e < simList.length; e++) {
            const esc = simList[e];
            if (!esc || !esc.data || esc.data.isDestroyed || esc.data.isDisabled) continue;
            if (esc.data.escortOwnerId !== shipData.id) continue;
            if (!hasShipJumpDrive(esc) || (Number(esc.data.jumpFuel) || 0) < WORMHOLE_FUEL_COST) continue;
            esc.data.jumpFuel = Math.max(0, (Number(esc.data.jumpFuel) || 0) - WORMHOLE_FUEL_COST);
            const eRec = serializeLiveNpcToRecord(esc, destSysId);
            eRec.systemId = destSysId;
            eRec.worldX = 0;
            eRec.worldY = 0;
            eRec.tradeState = createInitialTradeState({
              activity: 'JUMPING',
              landedPlanetName: null,
              pausedUntilDay: simDayCount + 1,
              pendingAction: 'EMERGE_FROM_WORMHOLE',
              pendingJumpFromSystemId: simSystemId,
            });
            galaxyNpcRegistry.set(eRec.id, eRec);
            pendingSpaceRemovals.push(esc);
          }

          pendingSpaceRemovals.push(ship);
        }
        return;
      }
      // Cannot jump (out of fuel or missing wormhole): replan in-system
      ts.plan = planMerchantRoute(shipData, simSystemId);
      return;
    }

    // Destination is a planet in the current system -> check landing permission, fly to planet, slow below LANDING_SPEED_LIMIT inside radius, and land
    const targetPlanet = simPlanets.find((p) => p && p.data && p.data.name === plan.targetPlanetName) || simPlanets[0];
    if (!targetPlanet) return;
    if (!canShipLandOnPlanet(ship, targetPlanet, simSystemId).allowed) {
      // Governing faction refuses permission to land: replan toward a permitted destination
      ts.plan = planMerchantRoute(shipData, simSystemId, targetPlanet.data && targetPlanet.data.name);
      if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
      if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
      shipSprite.x -= (getSimCameraVx() - shipData.vx) * dt || 0;
      shipSprite.y -= (getSimCameraVy() - shipData.vy) * dt || 0;
      wrapPositionAroundOrigin(shipSprite, wrapOriginX, wrapOriginY);
      return;
    }
    const pPos = getPlanetScreenPos(targetPlanet);
    const planetRadius = (targetPlanet.data && targetPlanet.data.radius) || 100;

    // Check landing conditions BEFORE steering (same exact rules as player attemptLanding: dist <= radius && speed < LANDING_SPEED_LIMIT)
    const preVec = getShortestWrappedVector(shipSprite.x, shipSprite.y, pPos.x, pPos.y, wrapOriginX, wrapOriginY);
    const preSpeed = Math.hypot(shipData.vx || 0, shipData.vy || 0);
    if (preVec.distSq <= planetRadius * planetRadius && preSpeed < LANDING_SPEED_LIMIT) {
      ts.activity = 'LANDING';
      ts.landAnimProgress = 0;
      ts.landedPlanetName = targetPlanet.data.name;
      ts.landOffsetX = shipSprite.x - pPos.x;
      ts.landOffsetY = shipSprite.y - pPos.y;
      shipData.vx = 0;
      shipData.vy = 0;
      shipData.aiState = 'LANDING';
      if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
      if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
      return;
    }

    const nav = steerNpcTowardPoint(ship, pPos.x, pPos.y, true, planetRadius, delta, dt, wrapOriginX, wrapOriginY);
    if (nav.dist <= planetRadius && nav.speed < LANDING_SPEED_LIMIT) {
      ts.activity = 'LANDING';
      ts.landAnimProgress = 0;
      ts.landedPlanetName = targetPlanet.data.name;
      ts.landOffsetX = shipSprite.x - pPos.x;
      ts.landOffsetY = shipSprite.y - pPos.y;
      shipData.vx = 0;
      shipData.vy = 0;
      shipData.aiState = 'LANDING';
      if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
      if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
    }
  }

  function seedGalaxyMerchants() {
    if (!Array.isArray(SYSTEMS_DATA) || SYSTEMS_DATA.length === 0) return;
    const merchantHulls = HULLS_DATA.filter((h) => isMerchantHull(h));
    if (merchantHulls.length === 0) return;
    const defaultEngine = getStockEngineForHull();

    // Deterministic-friendly helper for seeding a persistent merchant record in any system
    const createSeededMerchantRecord = (sys, hull, paint, startState = 'IN_FLIGHT') => {
      const id = nextShipId++;
      const shipName = generateShipNameLocal(hull.hullClass);
      const outfits = getDefaultOutfitsForHull(hull);
      const outfitStats = computeOutfitsStatsLocal(outfits);
      const stockWeapons = getStockWeaponsForHull(hull);
      const hps = Array.isArray(hull.hardpoints) ? hull.hardpoints : [];
      const serializedWeapons = stockWeapons.map((slot) => ({
        weaponId: getWeaponCanonicalId(slot.weapon),
        hardpointIndex: hps.indexOf(slot.hardpoint),
      }));
      const stockStats = getHullStockStats(hull);
      const cargoCap = stockStats ? stockStats.cargoCapacity : 0;
      const credits = Math.max(STARTING_CREDITS, Math.round(cargoCap * 3 + 2500));

      const angle = Math.random() * Math.PI * 2;
      const distFromCenter = 220 + Math.random() * 520;
      const baseArmor = hull.armor != null ? hull.armor : 10;

      const record = {
        id,
        shipName,
        npcRole: 'merchant',
        escortOwnerId: null,
        escortPurchasePrice: 0,
        escortDailyFee: 0,
        idealGunsPerCargo: generateIdealGunsPerCargo(),
        systemId: sys.id,
        hullName: hull.name,
        engineName: defaultEngine ? defaultEngine.name : 'thruster',
        paintName: paint ? paint.name : 'Blue',
        weapons: serializedWeapons,
        outfits,
        credits,
        cargo: {},
        cargoCapacity: cargoCap,
        cargoMass: 0,
        hasJumpDrive: outfitStats.hasJumpDrive,
        jumpFuel: outfitStats.maxJumpFuel,
        maxJumpFuel: outfitStats.maxJumpFuel,
        hullHealth: baseArmor,
        maxHullHealth: baseArmor,
        shield: outfitStats.maxShield,
        maxShield: outfitStats.maxShield,
        shieldRegenRate: outfitStats.shieldRegenRate,
        shieldEnergyCost: outfitStats.shieldEnergyCost,
        energy: outfitStats.maxEnergy,
        maxEnergy: outfitStats.maxEnergy,
        energyGeneration: outfitStats.energyGeneration,
        isDisabled: false,
        isDestroyed: false,
        combatStrategy: null,
        hasFixedStrategy: false,
        hostileToPlayer: false,
        playerDamageDealt: 0,
        worldX: Math.cos(angle) * distFromCenter,
        worldY: Math.sin(angle) * distFromCenter,
        vx: 0,
        vy: 0,
        rotation: angle + Math.PI / 2,
        tradeState: createInitialTradeState({ activity: startState }),
      };

      // Give some seeded merchants an initial cargo haul bought at a local planet so "Talk Shop" is immediately lively
      const originPlanet = sys.planets && sys.planets[0];
      const canUseOriginPlanet = !!(originPlanet && canShipLandOnPlanet(record, originPlanet, sys.id).allowed);
      if (canUseOriginPlanet && Math.random() < 0.65) {
        const outbound = findBestOutboundGoodFromPlanet(record, sys.id, originPlanet);
        if (outbound && outbound.quantity > 0) {
          const buyQty = Math.max(1, Math.min(outbound.quantity, Math.ceil(outbound.quantity * 0.5)));
          const cost = buyQty * outbound.buyPrice;
          if (record.credits >= cost) {
            record.credits -= cost;
            record.cargo[outbound.goodId] = {
              goodId: outbound.goodId,
              name: outbound.goodName,
              unitMass: outbound.unitMass,
              quantity: buyQty,
              avgPrice: outbound.buyPrice,
            };
            record.cargoMass = getCargoMassFromMap(record.cargo);
            record.tradeState.plan = {
              action: 'SELL',
              targetSystemId: outbound.destSystemId,
              destSystemName: outbound.destSystemName,
              targetPlanetName: outbound.destPlanetName,
              nextHopSystemId: outbound.firstHopSystemId,
              goodId: outbound.goodId,
              goodName: outbound.goodName,
              expectedSellPrice: outbound.sellPrice,
              expectedProfit: Math.round((outbound.sellPrice - outbound.buyPrice) * buyQty),
            };
          }
        }
      }

      if (!record.tradeState.plan) {
        record.tradeState.plan = planMerchantRoute(record, sys.id);
      }

      if (startState === 'LANDED' && canUseOriginPlanet) {
        record.tradeState.landedPlanetName = originPlanet.name;
        record.tradeState.pausedUntilDay = galacticDayCount + 1;
        record.tradeState.pendingAction = 'TAKE_OFF';
        record.worldX = originPlanet.x || 0;
        record.worldY = originPlanet.y || 0;
      } else if (startState === 'LANDED') {
        record.tradeState.activity = 'IN_FLIGHT';
      }

      galaxyNpcRegistry.set(record.id, record);
      return record;
    };

    const spicePeacefulPaints = ['Blue', 'Green', 'Gold']
      .map((n) => FACTION_PAINTS.find((p) => p.name === n))
      .filter(Boolean);

    for (let i = 0; i < SYSTEMS_DATA.length; i++) {
      const sys = SYSTEMS_DATA[i];
      if (!sys || !Array.isArray(sys.planets) || sys.planets.length === 0) continue;

      if (sys.id === currentSystemId) {
        // Seed 3 active peaceful merchants in the starting system so trading is immediately visible
        const startHulls = ['Avocado', 'Crab', 'Shuttle']
          .map((n) => HULLS_DATA.find((h) => h.name === n))
          .filter(Boolean);
        for (let m = 0; m < startHulls.length; m++) {
          const paint = spicePeacefulPaints[m % spicePeacefulPaints.length] || FACTION_PAINTS[0];
          createSeededMerchantRecord(sys, startHulls[m], paint, 'IN_FLIGHT');
        }
      } else {
        // Seed 1-2 merchants per remote system painted in the system's controlling faction
        const sysPaint = FACTION_PAINTS.find((p) => p.name.toLowerCase() === String(sys.faction || '').toLowerCase())
          || FACTION_PAINTS[i % FACTION_PAINTS.length];
        const count = (i % 3 === 0) ? 2 : 1;
        for (let m = 0; m < count; m++) {
          const hull = merchantHulls[(i + m) % merchantHulls.length];
          const startState = (m === 1) ? 'LANDED' : 'IN_FLIGHT';
          createSeededMerchantRecord(sys, hull, sysPaint, startState);
        }
      }
    }
  }

  // =========================================================================
  // SHIP RECOVERY SYSTEM (PLAYER & NPCS)
  // =========================================================================
  const RECOVERY_MIN_DAYS = 2;
  const RECOVERY_MAX_DAYS = 12;
  const RECOVERY_MIN_CREDITS = 1000;

  function planetHasShipyard(planetDef) {
    if (!planetDef) return false;
    if (planetDef.hasShipyard === false) return false;
    if (Array.isArray(planetDef.availableShips) && planetDef.availableShips.length === 0) return false;
    return true;
  }

  function findNearestShipyardPlanet(ship, systemId = currentSystemId) {
    const sys = getSystemByIdLocal(systemId);
    const useActiveSim = !!(activeSimCtx && activeSimCtx.systemId === systemId && Array.isArray(activeSimCtx.planets) && activeSimCtx.planets.length > 0);
    const livePlanets = useActiveSim ? activeSimCtx.planets : (systemId === currentSystemId ? planets : null);
    const wrapOriginX = useActiveSim
      ? activeSimCtx.wrapOriginX
      : (playerShip && playerShip.sprite && !playerShip.sprite.destroyed ? playerShip.sprite.x : GAME_WIDTH / 2);
    const wrapOriginY = useActiveSim
      ? activeSimCtx.wrapOriginY
      : (playerShip && playerShip.sprite && !playerShip.sprite.destroyed ? playerShip.sprite.y : GAME_HEIGHT / 2);

    // 1. Check live planets in the target system first (closest permitted shipyard by wrapped distance)
    let bestAnyLocal = null;
    let bestAnyLocalDistSq = Infinity;
    if (Array.isArray(livePlanets) && livePlanets.length > 0) {
      const sx = ship && ship.sprite && !ship.sprite.destroyed ? ship.sprite.x : wrapOriginX;
      const sy = ship && ship.sprite && !ship.sprite.destroyed ? ship.sprite.y : wrapOriginY;
      let bestPermitted = null;
      let bestPermittedDistSq = Infinity;
      for (let i = 0; i < livePlanets.length; i++) {
        const p = livePlanets[i];
        if (!p || !p.data || !planetHasShipyard(p.data)) continue;
        const pPos = getPlanetScreenPos(p);
        const distSq = getShortestWrappedDistSq(sx, sy, pPos.x, pPos.y, wrapOriginX, wrapOriginY);
        if (distSq < bestAnyLocalDistSq) {
          bestAnyLocalDistSq = distSq;
          bestAnyLocal = p;
        }
        if (canShipLandOnPlanet(ship, p, systemId).allowed && distSq < bestPermittedDistSq) {
          bestPermittedDistSq = distSq;
          bestPermitted = p;
        }
      }
      if (bestPermitted) {
        const planetDef = getPlanetDataInSystem(systemId, bestPermitted.data.name) || bestPermitted.data;
        return {
          systemId,
          systemName: sys ? sys.name : systemId,
          planetName: bestPermitted.data.name,
          planetData: planetDef,
          planetObj: bestPermitted,
          hops: 0,
        };
      }
    }

    // 2. BFS across connected systems for the nearest planet with a shipyard that permits landing
    const reachable = findReachableSystemsBFS(systemId, SYSTEMS_DATA.length);
    let fallbackAnyRemote = null;
    for (let i = 0; i < reachable.length; i++) {
      const entry = reachable[i];
      const pList = Array.isArray(entry.system.planets) ? entry.system.planets : [];
      for (let j = 0; j < pList.length; j++) {
        const pDef = pList[j];
        if (!planetHasShipyard(pDef)) continue;
        if (canShipLandOnPlanet(ship, pDef, entry.systemId).allowed) {
          return {
            systemId: entry.systemId,
            systemName: entry.system.name,
            planetName: pDef.name,
            planetData: getPlanetDataInSystem(entry.systemId, pDef.name) || pDef,
            planetObj: null,
            hops: entry.hops,
          };
        }
        if (!fallbackAnyRemote) {
          fallbackAnyRemote = {
            systemId: entry.systemId,
            systemName: entry.system.name,
            planetName: pDef.name,
            planetData: getPlanetDataInSystem(entry.systemId, pDef.name) || pDef,
            planetObj: null,
            hops: entry.hops,
          };
        }
      }
    }

    // 3. Last-resort fallback (only if every shipyard in the galaxy refuses landing)
    if (bestAnyLocal) {
      const planetDef = getPlanetDataInSystem(systemId, bestAnyLocal.data.name) || bestAnyLocal.data;
      return {
        systemId,
        systemName: sys ? sys.name : systemId,
        planetName: bestAnyLocal.data.name,
        planetData: planetDef,
        planetObj: bestAnyLocal,
        hops: 0,
      };
    }
    if (fallbackAnyRemote) {
      return fallbackAnyRemote;
    }

    // Last-resort fallback to current system's first planet
    const fallbackDef = sys && Array.isArray(sys.planets) && sys.planets[0] ? sys.planets[0] : null;
    return {
      systemId: sys ? sys.id : currentSystemId,
      systemName: sys ? sys.name : currentSystemId,
      planetName: fallbackDef ? fallbackDef.name : 'Nearest Port',
      planetData: fallbackDef,
      planetObj: planets && planets[0] ? planets[0] : null,
      hops: 0,
    };
  }

  function computeShipRecoveryOutcome(ship, explicitRepairDays = null) {
    const lostCargoEntries = getShipCargoEntries(ship);
    const lostCargoMass = getShipCargoMass(ship);
    const creditsBefore = Math.max(0, Math.round(ship && ship.data && ship.data.credits != null ? ship.data.credits : 0));
    const creditsLostInDestruction = Math.floor(creditsBefore / 2);
    const creditsAfterDestruction = creditsBefore - creditsLostInDestruction;
    const shipCost = getShipTotalValue(ship);
    const repairCost = Math.round(shipCost * 0.5);
    const creditsAfterRepair = creditsAfterDestruction - repairCost;
    const workedOddJobs = creditsAfterRepair < RECOVERY_MIN_CREDITS;
    const oddJobsEarned = workedOddJobs ? (RECOVERY_MIN_CREDITS - creditsAfterRepair) : 0;
    const finalCredits = workedOddJobs ? RECOVERY_MIN_CREDITS : creditsAfterRepair;

    const repairDays = (explicitRepairDays != null && Number.isFinite(explicitRepairDays))
      ? Math.max(RECOVERY_MIN_DAYS, Math.min(RECOVERY_MAX_DAYS, Math.round(explicitRepairDays)))
      : (RECOVERY_MIN_DAYS + Math.floor(Math.random() * (RECOVERY_MAX_DAYS - RECOVERY_MIN_DAYS + 1)));

    return {
      lostCargoEntries,
      lostCargoMass,
      creditsBefore,
      creditsLostInDestruction,
      creditsAfterDestruction,
      shipCost,
      repairCost,
      creditsAfterRepair,
      workedOddJobs,
      oddJobsEarned,
      finalCredits,
      repairDays,
    };
  }

  function repositionPlayerOverPlanet(planetName) {
    if (!playerShip || !playerShip.sprite || !Array.isArray(planets) || planets.length === 0) return;
    const targetPlanet = planets.find((p) => p && p.data && p.data.name === planetName) || planets[0];
    if (!targetPlanet) return;
    const pPos = getPlanetScreenPos(targetPlanet);
    const shiftX = playerShip.sprite.x - pPos.x;
    const shiftY = playerShip.sprite.y - pPos.y;

    systemCenter.x += shiftX;
    systemCenter.y += shiftY;

    for (let i = 0; i < planets.length; i++) {
      const p = planets[i];
      if (!p) continue;
      if (p.sprite) {
        p.sprite.x += shiftX;
        p.sprite.y += shiftY;
      } else if (p.particle) {
        p.particle.x += shiftX;
        p.particle.y += shiftY;
      }
    }
    for (let i = 0; i < wormholes.length; i++) {
      const w = wormholes[i];
      if (w && w.sprite) {
        w.sprite.x += shiftX;
        w.sprite.y += shiftY;
      }
    }
    for (let i = 0; i < ships.length; i++) {
      const s = ships[i];
      if (s && s.sprite && !s.sprite.destroyed) {
        s.sprite.x += shiftX;
        s.sprite.y += shiftY;
        wrapPositionAroundOrigin(s.sprite, playerShip.sprite.x, playerShip.sprite.y);
      }
    }
  }

  function openRecoveryModal(report) {
    if (!report) return false;
    isRecovering = true;
    lastRecoveryReport = report;

    for (const k in keyState) {
      keyState[k] = false;
    }
    if (isHailing) closeHailModal();
    if (isLanded) {
      isLanded = false;
      currentLandedPlanet = null;
      const pModal = document.getElementById('planet-modal');
      if (pModal) pModal.classList.add('hidden');
    }

    const daysBadge = document.getElementById('recovery-days-badge');
    const msgEl = document.getElementById('recovery-message');
    const gridEl = document.getElementById('recovery-summary-grid');

    if (daysBadge) {
      daysBadge.textContent = `+${report.repairDays} Days • ${report.newDate}`;
    }

    if (msgEl) {
      const cargoSentence = report.lostCargoEntries.length > 0
        ? `Your cargo (${formatCargoListForDialogue(report.lostCargoEntries)}) was lost in the wreckage`
        : 'Your cargo hold was empty';
      const oddJobsSentence = report.workedOddJobs
        ? ` With your balance below ${RECOVERY_MIN_CREDITS.toLocaleString()} cr after recovery, you worked odd jobs around the port to save back up to ${report.finalCredits.toLocaleString()} cr.`
        : '';
      msgEl.textContent =
        `Your ship (${report.shipName}) was destroyed and recovered to the shipyard at ${report.planetName} in the ${report.systemName} system. ` +
        `${cargoSentence}, along with half of your onboard credits (${report.creditsLostInDestruction.toLocaleString()} cr). ` +
        `Recovery and full repairs cost ${report.repairCost.toLocaleString()} cr (half of your ship's ${report.shipCost.toLocaleString()} cr value) and took ${report.repairDays} days.${oddJobsSentence} ` +
        `It is now ${report.newDate}, and your ship is fully repaired and ready to launch from ${report.planetName}.`;
    }

    if (gridEl && typeof document !== 'undefined' && typeof document.createElement === 'function') {
      gridEl.innerHTML = '';
      const addCell = (label, val, cls = '') => {
        const cell = document.createElement('div');
        cell.className = 'recovery-summary-cell';
        const l = document.createElement('span');
        l.className = 'recovery-summary-label';
        l.textContent = label;
        const v = document.createElement('span');
        v.className = cls ? `recovery-summary-val ${cls}` : 'recovery-summary-val';
        v.textContent = val;
        cell.appendChild(l);
        cell.appendChild(v);
        gridEl.appendChild(cell);
      };

      addCell('Shipyard', `${report.planetName} (${report.systemName})`);
      addCell('Repair Time', `${report.repairDays} days (${report.newDate})`);
      addCell('Credits Lost (50%)', `-${report.creditsLostInDestruction.toLocaleString()} cr`, report.creditsLostInDestruction > 0 ? 'loss' : '');
      addCell('Recovery & Repair', `-${report.repairCost.toLocaleString()} cr`, 'loss');
      addCell('Cargo Lost', report.lostCargoMass > 0 ? `${Math.round(report.lostCargoMass).toLocaleString()} kg` : 'None', report.lostCargoMass > 0 ? 'loss' : '');
      addCell(
        report.workedOddJobs ? 'Balance (Odd Jobs)' : 'Remaining Credits',
        `${report.finalCredits.toLocaleString()} cr`,
        report.workedOddJobs ? 'gain' : ''
      );
    }

    const modal = document.getElementById('recovery-modal');
    if (modal) {
      modal.classList.remove('hidden');
    }
    focusDefaultModalButton('recovery-continue-btn');
    return true;
  }

  function recoverPlayerShip(explicitRepairDays = null) {
    if (!playerShip || !playerShip.data) return null;

    const nearest = findNearestShipyardPlanet(playerShip, currentSystemId);
    const outcome = computeShipRecoveryOutcome(playerShip, explicitRepairDays);

    // Apply financial losses & clear cargo
    playerShip.data.cargo = {};
    playerShip.data.credits = outcome.finalCredits;
    playerShip.data.boardingProtectedCredits = null;

    // Fully repair ship
    const maxArmor = playerShip.data.maxHullHealth || playerShip.data.maxArmor || (playerShip.data.hull && playerShip.data.hull.armor) || 10;
    const outfitStats = computeOutfitsStatsLocal(playerShip.data.outfits);
    playerShip.data.isDestroyed = false;
    playerShip.data.isDisabled = false;
    playerShip.data.hullHealth = maxArmor;
    playerShip.data.armor = maxArmor;
    playerShip.data.maxHullHealth = maxArmor;
    playerShip.data.maxArmor = maxArmor;
    playerShip.data.shield = outfitStats.maxShield;
    playerShip.data.maxShield = outfitStats.maxShield;
    playerShip.data.shieldHitTimer = 0;
    playerShip.data.shieldDownDelay = 0;
    playerShip.data.energy = outfitStats.maxEnergy;
    playerShip.data.maxEnergy = outfitStats.maxEnergy;
    playerShip.data.jumpFuel = outfitStats.maxJumpFuel;
    playerShip.data.maxJumpFuel = outfitStats.maxJumpFuel;
    playerShip.data.vx = 0;
    playerShip.data.vy = 0;
    playerShip.data.aiState = 'APPROACH';
    if (playerShip.data.engineLitSprite) playerShip.data.engineLitSprite.visible = false;
    if (playerShip.data.engineReverseSprite) playerShip.data.engineReverseSprite.visible = false;
    recalculateShipPhysics(playerShip);

    // Clear active projectiles and system-local provocation from before the multi-day recovery
    for (let i = projectiles.length - 1; i >= 0; i--) {
      removeProjectile(projectiles[i]);
    }
    projectiles.length = 0;
    systemHostileFactions.clear();
    for (let i = 0; i < ships.length; i++) {
      const s = ships[i];
      if (s && s.data) {
        s.data.hostileToPlayer = false;
        s.data.playerDamageDealt = 0;
        if (s.data.combatTarget === playerShip) {
          s.data.combatTarget = null;
        }
      }
    }

    // Relocate to nearest shipyard system if different
    if (nearest.systemId && nearest.systemId !== currentSystemId) {
      loadSystem(nearest.systemId);
    }

    // Simulate the galaxy ahead for the duration of the player's ship repairs
    const newDate = advanceGalacticDate(outcome.repairDays);

    // Position the player right over the nearest shipyard planet for relaunch
    repositionPlayerOverPlanet(nearest.planetName);
    collisionGridBuiltFrame = -1;
    updatePlayerStatusUI();
    updateShipCount();

    const report = {
      ...outcome,
      shipName: playerShip.data.shipName || DEFAULT_PLAYER_SHIP_NAME,
      planetName: nearest.planetName,
      systemId: nearest.systemId,
      systemName: nearest.systemName,
      newDate,
      relaunchDay: galacticDayCount,
    };

    openRecoveryModal(report);
    return report;
  }

  function scheduleNpcRecovery(npc, nearestShipyard, explicitRepairDays = null, recoveryDayOverride = null) {
    if (!npc || !npc.data || npc.data.isPlayer) return null;
    // Destroyed hired escorts terminate their escort contract and retire from the galaxy registry
    // so leaders do not keep paying for destroyed ships and shipyards do not fill with stranded escorts.
    if (npc.data.escortOwnerId != null) {
      const escId = npc.data.id;
      npc.data.escortOwnerId = null;
      npc.data.escortPurchasePrice = 0;
      npc.data.escortDailyFee = 0;
      if (escId != null) {
        galaxyNpcRegistry.delete(escId);
      }
      return null;
    }

    const sourceSystemId = getSimSystemId();
    const recDay = recoveryDayOverride != null ? recoveryDayOverride : getSimDayCount();
    const nearest = nearestShipyard || findNearestShipyardPlanet(npc, sourceSystemId);
    const outcome = computeShipRecoveryOutcome(npc, explicitRepairDays);

    const rec = serializeLiveNpcToRecord(npc, nearest.systemId);
    const maxArmor = rec.maxHullHealth || (npc.data.hull && npc.data.hull.armor) || 10;
    const outfitStats = computeOutfitsStatsLocal(rec.outfits);

    rec.isDestroyed = false;
    rec.isDisabled = false;
    rec.disabledSinceDay = null;
    rec.isRetreating = false;
    rec.hullHealth = maxArmor;
    rec.maxHullHealth = maxArmor;
    rec.shield = outfitStats.maxShield;
    rec.maxShield = outfitStats.maxShield;
    rec.energy = outfitStats.maxEnergy;
    rec.maxEnergy = outfitStats.maxEnergy;
    rec.jumpFuel = outfitStats.maxJumpFuel;
    rec.maxJumpFuel = outfitStats.maxJumpFuel;
    rec.credits = outcome.finalCredits;
    rec.boardingProtectedCredits = null;
    rec.cargo = {};
    rec.cargoMass = 0;
    rec.hostileToPlayer = false;
    rec.playerDamageDealt = 0;
    rec.combatStrategy = null;
    rec.systemId = nearest.systemId;
    rec.worldX = nearest.planetData ? (nearest.planetData.x || 0) : 0;
    rec.worldY = nearest.planetData ? (nearest.planetData.y || 0) : 0;
    rec.vx = 0;
    rec.vy = 0;
    rec.tradeState = createInitialTradeState({
      activity: 'REPAIRING',
      landedPlanetName: nearest.planetName,
      pausedUntilDay: recDay + outcome.repairDays,
      pendingAction: 'RELAUNCH_AFTER_REPAIR',
      repairDays: outcome.repairDays,
      plan: null,
    });

    galaxyNpcRegistry.set(rec.id, rec);
    return { record: rec, outcome, nearest };
  }

  function destroyShip(shipToDestroy) {
    if (!shipToDestroy || !shipToDestroy.data || shipToDestroy.data.isDestroyed) return;

    // Player ship destruction triggers the Ship Recovery sequence (simulating days ahead & showing recovery modal)
    if (!activeSimCtx && (shipToDestroy === playerShip || shipToDestroy.data.isPlayer)) {
      recoverPlayerShip();
      return;
    }

    if (activeSimCtx) {
      // Headless offscreen battle destruction: schedule NPC recovery at nearest shipyard and remove from sim
      const nearestShipyard = findNearestShipyardPlanet(shipToDestroy, activeSimCtx.systemId);
      scheduleNpcRecovery(shipToDestroy, nearestShipyard, null, activeSimCtx.dayCount);
      shipToDestroy.data.isDestroyed = true;
      shipToDestroy.data.isDisabled = true;
      if (shipToDestroy.sprite) {
        shipToDestroy.sprite.destroyed = true;
      }
      if (shipToDestroy.data.id != null) {
        activeSimCtx.activeShipsById.delete(shipToDestroy.data.id);
      }
      const simIdx = activeSimCtx.ships.indexOf(shipToDestroy);
      if (simIdx !== -1) {
        activeSimCtx.ships.splice(simIdx, 1);
      }
      activeSimCtx.destroyedCount = (activeSimCtx.destroyedCount || 0) + 1;
      return;
    }

    // Locate nearest shipyard and schedule persistent NPC recovery BEFORE destroying the live sprite
    const nearestShipyard = findNearestShipyardPlanet(shipToDestroy, currentSystemId);
    scheduleNpcRecovery(shipToDestroy, nearestShipyard);

    shipToDestroy.data.isDestroyed = true;
    shipToDestroy.data.isDisabled = true;

    if (shipToDestroy.sprite) {
      if (shipToDestroy.sprite.parent) {
        shipToDestroy.sprite.parent.removeChild(shipToDestroy.sprite);
      }
      if (typeof shipToDestroy.sprite.destroy === 'function') {
        shipToDestroy.sprite.destroy({ children: true });
      }
    }
    if (shipToDestroy.data && shipToDestroy.data.id != null) {
      activeShipsById.delete(shipToDestroy.data.id);
    }

    const idx = ships.indexOf(shipToDestroy);
    if (idx !== -1) {
      ships.splice(idx, 1);
    }

    // If current target was destroyed, automatically switch to nearest hostile ship,
    // or clear target to null if no hostile ships remain.
    if (currentTargetId === shipToDestroy.data.id) {
      const nearestHostile = selectNearestHostile();
      if (!nearestHostile) {
        currentTargetId = null;
        hasClearedTarget = true;
      }
    }

    updateShipCount();
  }

  function updateShipCount() {
    const totalNpc = ships.length;
    const formatted = totalNpc.toLocaleString();
    if (shipCountDisplay) {
      shipCountDisplay.textContent = formatted;
    }
    if (pauseDebugShipCountDisplay) {
      pauseDebugShipCountDisplay.textContent = formatted;
    }
  }

  function updateFpsDisplays() {
    if (!(app && app.ticker)) return;
    const fps = Math.round(app.ticker.FPS);
    const cls = fps >= 50 ? 'fps-good' : (fps >= 30 ? 'fps-mid' : 'fps-low');
    if (fpsDisplay) {
      fpsDisplay.textContent = fps;
      fpsDisplay.className = cls;
    }
    if (pauseDebugFpsDisplay) {
      pauseDebugFpsDisplay.textContent = fps;
      pauseDebugFpsDisplay.className = cls;
    }
  }

  function syncGodModeButtons() {
    const label = isGodMode ? 'God Mode: ON' : 'God Mode: OFF';
    for (const btn of [godModeBtn, pauseDebugGodModeBtn]) {
      if (!btn) continue;
      btn.textContent = label;
      if (btn.classList) {
        if (isGodMode) btn.classList.add('active');
        else btn.classList.remove('active');
      }
    }
  }

  function syncHitboxButtons() {
    const label = showHitboxes ? 'Hitboxes: ON' : 'Hitboxes: OFF';
    for (const btn of [hitboxBtn, pauseDebugHitboxBtn]) {
      if (!btn) continue;
      btn.textContent = label;
      if (btn.classList) {
        if (showHitboxes) btn.classList.add('active');
        else btn.classList.remove('active');
      }
    }
  }

  function syncPivotButtons() {
    const label = showPivots ? 'Pivots: ON' : 'Pivots: OFF';
    for (const btn of [pivotBtn, pauseDebugPivotBtn]) {
      if (!btn) continue;
      btn.textContent = label;
      if (btn.classList) {
        if (showPivots) btn.classList.add('active');
        else btn.classList.remove('active');
      }
    }
  }

  function syncDebugControlsUI() {
    if (playerShip && playerShip.data) {
      const hullName = playerShip.data.hull ? playerShip.data.hull.name : '';
      const engineName = playerShip.data.engine ? playerShip.data.engine.name : '';
      const paintName = playerShip.data.paint ? playerShip.data.paint.name : '';
      const strategyVal = playerShip.data.combatStrategy || 'random';
      if (bodySelect && hullName) bodySelect.value = hullName;
      if (pauseDebugBodySelect && hullName) pauseDebugBodySelect.value = hullName;
      if (engineSelect && engineName) engineSelect.value = engineName;
      if (pauseDebugEngineSelect && engineName) pauseDebugEngineSelect.value = engineName;
      if (paintSelect && paintName) paintSelect.value = paintName;
      if (pauseDebugPaintSelect && paintName) pauseDebugPaintSelect.value = paintName;
      if (strategySelect) strategySelect.value = strategyVal;
      if (pauseDebugStrategySelect) pauseDebugStrategySelect.value = strategyVal;
    }
    syncGodModeButtons();
    syncHitboxButtons();
    syncPivotButtons();
    updateShipCount();
    updateFpsDisplays();
  }

  function getRandomCombatStrategy() {
    const rand = Math.random();
    if (rand < 0.333) return 'turn_fight';
    if (rand < 0.666) return 'joust';
    return 'standoff';
  }

  function spawnNpcShips(count, templateConfig = null) {
    for (let i = 0; i < count; i++) {
      const hullChoice = templateConfig && templateConfig.hull ? templateConfig.hull : null;
      const engineChoice = templateConfig && templateConfig.engine ? templateConfig.engine : null;
      const paintChoice = templateConfig && templateConfig.paint ? templateConfig.paint : null;
      const weaponsChoice = templateConfig && templateConfig.weapons
        ? templateConfig.weapons.map((w) => ({
            weapon: w.weapon,
            hardpoint: w.hardpoint,
            lastFired: -Infinity,
          }))
        : null;

      const outfitsChoice = templateConfig && templateConfig.outfits
        ? { ...templateConfig.outfits }
        : null;

      const npc = buildShip(hullChoice, engineChoice, paintChoice, weaponsChoice, outfitsChoice);
      if (templateConfig) {
        if (templateConfig.combatStrategy) {
          npc.data.combatStrategy = templateConfig.combatStrategy;
          npc.data.hasFixedStrategy = true;
        }
        if (templateConfig.maxShield != null) {
          npc.data.maxShield = templateConfig.maxShield;
          npc.data.shield = templateConfig.maxShield;
        }
        if (templateConfig.shieldRegenRate != null) {
          npc.data.shieldRegenRate = templateConfig.shieldRegenRate;
        }
        if (templateConfig.shieldEnergyCost != null) {
          npc.data.shieldEnergyCost = templateConfig.shieldEnergyCost;
        }
        if (templateConfig.maxHullHealth != null) {
          npc.data.maxHullHealth = templateConfig.maxHullHealth;
          npc.data.hullHealth = templateConfig.maxHullHealth;
          npc.data.maxArmor = templateConfig.maxHullHealth;
          npc.data.armor = templateConfig.maxHullHealth;
        }
        if (templateConfig.maxEnergy != null) {
          npc.data.maxEnergy = templateConfig.maxEnergy;
          npc.data.energy = templateConfig.maxEnergy;
        }
        if (templateConfig.energyGeneration != null) {
          npc.data.energyGeneration = templateConfig.energyGeneration;
        }
        if (templateConfig.hasJumpDrive != null) {
          npc.data.hasJumpDrive = !!templateConfig.hasJumpDrive;
        }
        if (templateConfig.maxJumpFuel != null) {
          npc.data.maxJumpFuel = templateConfig.maxJumpFuel;
          npc.data.jumpFuel = templateConfig.maxJumpFuel;
        }
      }
      npc.sprite.position.set(GAME_WIDTH * Math.random(), GAME_HEIGHT * Math.random());
      if (isMerchantShip(npc) && !npc.data.tradeState.plan) {
        npc.data.tradeState.plan = planMerchantRoute(npc.data, currentSystemId);
      }
      ships.push(npc);
      app.stage.addChild(npc.sprite);
      registerLiveNpc(npc, currentSystemId);
    }
    // Keep over-ship projectile layer, shield bubbles, and targeting bracket HUD overlay on top of all ships
    if (projectileContainerOver) {
      app.stage.addChild(projectileContainerOver);
    }
    app.stage.addChild(shieldGraphics);
    if (shieldParticleContainer) {
      app.stage.addChild(shieldParticleContainer);
    }
    app.stage.addChild(targetBracketGraphics);
    if (hitboxGraphics) {
      app.stage.addChild(hitboxGraphics);
    }
    if (pivotGraphics) {
      app.stage.addChild(pivotGraphics);
    }
    // Assign hex fleet formations for peaceful flight; hostile ships auto-engage in gameLoop
    organizeFleets([playerShip, ...ships]);
    const allCombatants = [playerShip, ...ships].filter((s) => s && s.data && !s.data.isDestroyed);
    for (let i = Math.max(0, ships.length - count); i < ships.length; i++) {
      const npc = ships[i];
      if (!npc || !npc.data || npc.data.isDestroyed || npc.data.isDisabled) continue;
      const hostile = findNearestHostile(npc, allCombatants);
      if (hostile) {
        if (!npc.data.combatStrategy) {
          npc.data.combatStrategy = getRandomCombatStrategy();
        }
        npc.data.aiState = 'COMBAT';
        npc.data.combatTarget = hostile;
      }
    }
    updateShipCount();
  }

  function clonePlayerShip() {
    if (!playerShip || !playerShip.data) return null;
    const pData = playerShip.data;
    const prevCount = ships.length;
    spawnNpcShips(1, {
      hull: pData.hull,
      engine: pData.engine,
      paint: pData.paint,
      weapons: pData.weapons,
      outfits: pData.outfits ? { ...pData.outfits } : null,
      combatStrategy: pData.combatStrategy,
      maxShield: pData.maxShield,
      shieldRegenRate: pData.shieldRegenRate,
      shieldEnergyCost: pData.shieldEnergyCost,
      maxHullHealth: pData.maxHullHealth,
      maxEnergy: pData.maxEnergy,
      energyGeneration: pData.energyGeneration,
      hasJumpDrive: pData.hasJumpDrive,
      maxJumpFuel: pData.maxJumpFuel,
    });
    return ships.length > prevCount ? ships[ships.length - 1] : null;
  }

  // Initialize baseline planet market stock, seed persistent galaxy merchant fleet,
  // and materialize persistent NPCs in the starting system.
  initializePlanetBaseMarkets();
  seedGalaxyMerchants();
  materializeSystemNpcs(currentSystemId);

  function handleSpawnTenClick(event) {
    if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
    spawnNpcShips(10);
    if (event && event.target && typeof event.target.blur === 'function') event.target.blur();
  }

  function handleSpawnThousandClick(event) {
    if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
    spawnNpcShips(1000);
    if (event && event.target && typeof event.target.blur === 'function') event.target.blur();
  }

  function handleCloneClick(event) {
    if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
    clonePlayerShip();
    if (event && event.target && typeof event.target.blur === 'function') event.target.blur();
  }

  function handleGodModeClick(event) {
    if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
    isGodMode = !isGodMode;
    if (typeof window !== 'undefined') window.isGodMode = isGodMode;
    if (isGodMode) {
      playerShip.data.shield = playerShip.data.maxShield || DEFAULT_MAX_SHIELD;
      playerShip.data.hullHealth = playerShip.data.maxHullHealth || (playerShip.data.hull && playerShip.data.hull.armor) || 10;
      playerShip.data.armor = playerShip.data.maxArmor || (playerShip.data.hull && playerShip.data.hull.armor) || 10;
      playerShip.data.isDisabled = false;
      playerShip.data.isDestroyed = false;

      // Drop player as combat target for all NPCs if god mode is enabled
      const allCombatants = [playerShip, ...ships].filter((s) => s && s.data && !s.data.isDestroyed);
      for (const s of ships) {
        if (s && s.data && s.data.combatTarget === playerShip) {
          s.data.combatTarget = findNearestHostile(s, allCombatants);
        }
      }
    }
    syncGodModeButtons();
    updatePlayerStatusUI();
    if (event && event.target && typeof event.target.blur === 'function') event.target.blur();
  }

  function handleHitboxClick(event) {
    if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
    showHitboxes = !showHitboxes;
    if (typeof window !== 'undefined') window.showHitboxes = showHitboxes;
    syncHitboxButtons();
    updateHitboxGraphics();
    if (event && event.target && typeof event.target.blur === 'function') event.target.blur();
  }

  function handlePivotClick(event) {
    if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
    showPivots = !showPivots;
    if (typeof window !== 'undefined') window.showPivots = showPivots;
    syncPivotButtons();
    updatePivotGraphics();
    if (event && event.target && typeof event.target.blur === 'function') event.target.blur();
  }

  for (const btn of [spawnTenBtn, pauseDebugSpawnTenBtn]) {
    if (btn) btn.addEventListener('click', handleSpawnTenClick);
  }

  for (const btn of [spawnBtn, pauseDebugSpawnBtn]) {
    if (btn) btn.addEventListener('click', handleSpawnThousandClick);
  }

  for (const btn of [cloneBtn, pauseDebugCloneBtn]) {
    if (btn) btn.addEventListener('click', handleCloneClick);
  }

  for (const btn of [godModeBtn, pauseDebugGodModeBtn]) {
    if (btn) btn.addEventListener('click', handleGodModeClick);
  }

  for (const btn of [hitboxBtn, pauseDebugHitboxBtn]) {
    if (btn) btn.addEventListener('click', handleHitboxClick);
  }

  for (const btn of [pivotBtn, pauseDebugPivotBtn]) {
    if (btn) btn.addEventListener('click', handlePivotClick);
  }

  function getCombatRetargetProbability(delta) {
    if (!(delta > 0) || !(COMBAT_RETARGET_AVG_INTERVAL_SEC > 0)) return 0;
    const dtSec = delta / 60;
    const ratePerSec = 1 / COMBAT_RETARGET_AVG_INTERVAL_SEC;
    return 1 - Math.exp(-ratePerSec * dtSec);
  }

  function areShipsInSameHiredFleet(shipA, shipB) {
    if (!shipA || !shipB || !shipA.data || !shipB.data) return false;
    const ownerA = shipA.data.escortOwnerId;
    const ownerB = shipB.data.escortOwnerId;
    if (ownerA != null && ownerA === shipB.data.id) return true;
    if (ownerB != null && ownerB === shipA.data.id) return true;
    if (ownerA != null && ownerB != null && ownerA === ownerB) return true;
    return false;
  }

  function resolveLiveEscortOwner(ship) {
    if (!ship || !ship.data || ship.data.escortOwnerId == null) return null;
    const ownerId = ship.data.escortOwnerId;
    if (!activeSimCtx && playerShip && playerShip.data && playerShip.data.id === ownerId) {
      return playerShip;
    }
    const idMap = activeSimCtx ? activeSimCtx.activeShipsById : activeShipsById;
    const byMap = idMap ? idMap.get(ownerId) : null;
    if (byMap && byMap.data && !byMap.data.isDestroyed) return byMap;
    const list = activeSimCtx ? activeSimCtx.ships : ships;
    for (let i = 0; i < list.length; i++) {
      const cand = list[i];
      if (cand && cand.data && cand.data.id === ownerId && !cand.data.isDestroyed) return cand;
    }
    return null;
  }

  function areShipsHostile(shipA, shipB, _depth = 0) {
    if (perfProfilingEnabled) perfState.counters.hostilityChecks++;
    if (!shipA || !shipB || shipA === shipB || !shipA.data || !shipB.data) return false;
    if (shipA.data.isDestroyed || shipB.data.isDestroyed) return false;
    if (shipB === playerShip && isGodMode) return false;

    // Ships in the same hired fleet (leader + escorts) are never hostile to each other
    if (areShipsInSameHiredFleet(shipA, shipB)) return false;

    // Hired escorts defend their fleet leader and sibling escorts against attackers & enemies
    if (_depth === 0) {
      if (shipA.data.escortOwnerId != null) {
        const ownerA = resolveLiveEscortOwner(shipA);
        if (ownerA && ownerA !== shipB && !ownerA.data.isDestroyed) {
          if (shipB.data.combatTarget === ownerA || shipB.data.lastAttacker === ownerA || ownerA.data.lastAttacker === shipB) {
            return true;
          }
          if (shipB.data.combatTarget && shipB.data.combatTarget.data && shipB.data.combatTarget.data.escortOwnerId === ownerA.data.id) {
            return true;
          }
          if (ownerA === playerShip && shipB.data.hostileToPlayer) {
            return true;
          }
          if (areShipsHostile(ownerA, shipB, 1) || areShipsHostile(shipB, ownerA, 1)) {
            return true;
          }
        }
      }
      if (shipB.data.escortOwnerId != null) {
        const ownerB = resolveLiveEscortOwner(shipB);
        if (ownerB && ownerB !== shipA && !ownerB.data.isDestroyed) {
          if (shipA.data.combatTarget === ownerB || shipA.data.lastAttacker === ownerB || ownerB.data.lastAttacker === shipA) {
            return true;
          }
          if (ownerB === playerShip && shipA.data.hostileToPlayer) {
            return true;
          }
          if (areShipsHostile(shipA, ownerB, 1) || areShipsHostile(ownerB, shipA, 1)) {
            return true;
          }
        }
      }
    }

    const isAPlayer = shipA === playerShip;
    const isBPlayer = shipB === playerShip;
    const factionA = getShipFactionName(shipA);
    const factionB = getShipFactionName(shipB);

    if (isAPlayer || isBPlayer) {
      const npc = isAPlayer ? shipB : shipA;
      const npcFaction = isAPlayer ? factionB : factionA;
      const playerFaction = isAPlayer ? factionA : factionB;

      // Direct provocation of this ship or its faction in the current system
      if (npc.data.hostileToPlayer) return true;
      if (npcFaction && systemHostileFactions.has(npcFaction)) return true;

      // Hostile diplomacy standing with Player (Wanted or Hunted)
      if (npcFaction) {
        const playerRel = getLiveFactionRelation('Player', npcFaction);
        if (playerRel && (playerRel.status === 'wanted' || playerRel.status === 'hunted')) {
          return true;
        }
      }

      // Player has joined a faction that is at war with this NPC's faction
      if (playerFaction && npcFaction && playerFaction !== npcFaction) {
        const warRel = getLiveFactionRelation(npcFaction, playerFaction);
        if (warRel && warRel.status === 'war') {
          return true;
        }
      }
      return false;
    }

    // NPC vs NPC: factions at war attack each other by default; also retaliate against direct attackers
    if (shipA.data.lastAttacker === shipB) return true;
    if (!factionA || !factionB || factionA === factionB) return false;
    const rel = getLiveFactionRelation(factionA, factionB);
    return !!(rel && rel.status === 'war');
  }

  function doesShipConsiderHostile(shipA, shipB) {
    if (!shipA || !shipB || shipA === shipB || !shipA.data || !shipB.data) return false;
    if (shipA.data.isDestroyed || shipB.data.isDestroyed) return false;
    if (areShipsHostile(shipA, shipB)) return true;
    if (shipA.data.lastAttacker === shipB) return true;
    if (shipA.data.combatTarget === shipB) return true;

    // Even when God Mode prevents attacking the player, a ship that considers the player hostile
    // must never treat the player as its fleet leader.
    if (shipB === playerShip) {
      const npcFaction = getShipFactionName(shipA);
      const playerFaction = getShipFactionName(playerShip);
      if (shipA.data.hostileToPlayer) return true;
      if (npcFaction && systemHostileFactions.has(npcFaction)) return true;
      if (npcFaction) {
        const playerRel = getLiveFactionRelation('Player', npcFaction);
        if (playerRel && (playerRel.status === 'wanted' || playerRel.status === 'hunted')) {
          return true;
        }
      }
      if (playerFaction && npcFaction && playerFaction !== npcFaction) {
        const warRel = getLiveFactionRelation(npcFaction, playerFaction);
        if (warRel && warRel.status === 'war') return true;
      }
    }
    return false;
  }

  _doesShipConsiderHostileFn = doesShipConsiderHostile;

  _getShipSelectedTargetFn = (ship) => {
    if (!ship || !ship.data) return null;
    let t = null;
    if (ship === playerShip) {
      t = getCurrentTarget();
    } else {
      t = ship.data.combatTarget || null;
    }
    if (!t || !t.data || t.data.isDestroyed || t.data.isPlanet || t.data.isWormhole) {
      return null;
    }
    return t;
  };

  function areShipsSameOrAlliedFaction(shipA, shipB) {
    if (!shipA || !shipB || shipA === shipB || !shipA.data || !shipB.data) return false;
    if (areShipsInSameHiredFleet(shipA, shipB)) return true;
    const factionA = getShipFactionName(shipA);
    const factionB = getShipFactionName(shipB);

    if (factionA && factionB) {
      if (factionA === factionB) return true;
      const rel = getLiveFactionRelation(factionA, factionB);
      return !!(rel && rel.status === 'allies');
    }

    // If one ship is a Neutral-painted player with Member/Hero standing in the other ship's faction
    if (shipA === playerShip || shipB === playerShip) {
      const npcFaction = shipA === playerShip ? factionB : factionA;
      if (npcFaction) {
        const playerRel = getLiveFactionRelation('Player', npcFaction);
        if (playerRel && (playerRel.status === 'member' || playerRel.status === 'hero')) {
          return true;
        }
      }
    }

    return false;
  }

  function canProjectileHitShip(proj, targetShip, allShips) {
    if (perfProfilingEnabled) perfState.counters.canHitChecks++;
    if (!proj || !targetShip || !targetShip.data || targetShip.data.isDestroyed) return false;
    if (targetShip.data.id === proj.shipId) return false; // Never hit firing ship

    const parentShip = proj.parentShip || proj.ship || proj.parent
      || (Array.isArray(allShips) ? allShips.find((s) => s && s.data && s.data.id === proj.shipId) : null);

    if (!parentShip || !parentShip.data) return true;
    if (parentShip === targetShip) return false;

    // 1. Targeted by the firing ship at the time of firing
    if (
      proj.target === targetShip ||
      proj.targetShip === targetShip ||
      (proj.targetShipId != null && targetShip.data.id === proj.targetShipId)
    ) {
      return true;
    }

    // 2. Explicitly hostile or part of a hostile faction
    if (
      areShipsHostile(parentShip, targetShip) ||
      doesShipConsiderHostile(parentShip, targetShip) ||
      doesShipConsiderHostile(targetShip, parentShip)
    ) {
      return true;
    }

    // Friendly fire protection: pass over all non-hostile, untargeted ships
    // (same faction, allied factions, peaceful/neutral factions).
    return false;
  }

  function provokeFactionAndAllies(targetShip, allShipsList) {
    if (!targetShip || !targetShip.data) return;
    targetShip.data.hostileToPlayer = true;

    const targetFaction = getShipFactionName(targetShip);
    const hostileFactions = new Set();
    let newlyProvoked = false;

    if (targetFaction) {
      hostileFactions.add(targetFaction);
      const allies = getAlliedFactionsFn(diplomacyState, targetFaction);
      for (let i = 0; i < allies.length; i++) {
        hostileFactions.add(allies[i]);
      }
      for (const fname of hostileFactions) {
        if (!systemHostileFactions.has(fname)) {
          newlyProvoked = true;
        }
        systemHostileFactions.add(fname);
      }
    }

    const pool = new Set();
    if (Array.isArray(allShipsList)) {
      for (let i = 0; i < allShipsList.length; i++) pool.add(allShipsList[i]);
    }
    for (let i = 0; i < ships.length; i++) pool.add(ships[i]);

    for (const s of pool) {
      if (!s || s === playerShip || !s.data || s.data.isDestroyed) continue;
      const sf = getShipFactionName(s);
      if (s === targetShip || (sf && hostileFactions.has(sf))) {
        s.data.hostileToPlayer = true;
        if (s.data.formationLeader === playerShip) {
          s.data.formationLeader = null;
        }
        if (!s.data.isDisabled && !s.data.isRetreating && !s.data.combatTarget && !isGodMode) {
          s.data.combatTarget = playerShip;
          s.data.aiState = 'COMBAT';
          if (!s.data.combatStrategy) {
            s.data.combatStrategy = getRandomCombatStrategy();
          }
        }
      }
    }

    // Re-organize fleets so newly hostile ships never keep the player as their leader
    organizeFleets(Array.from(pool).concat(playerShip ? [playerShip] : []));

    if (newlyProvoked && targetFaction) {
      const paintObj = FACTION_PAINTS.find((p) => p.name === targetFaction);
      const label = paintObj ? paintObj.label : targetFaction;
      const allies = getAlliedFactionsFn(diplomacyState, targetFaction);
      const suffix = allies.length > 0 ? ' and allies are' : ' is';
      showGameNotification(`${label}${suffix} now hostile!`);
    }
  }

  function findNearestHostile(ship, allCombatants, includeDisabled = true, factionEntry = null) {
    if (!ship || !ship.data || !ship.sprite) return null;
    if (perfProfilingEnabled) {
      perfState.counters.nearestHostileCalls++;
    }
    const originX = getSimOriginX();
    const originY = getSimOriginY();
    const sx = ship.sprite.x;
    const sy = ship.sprite.y;
    let nearestActive = null;
    let nearestActiveDistSq = Infinity;
    let nearestDisabled = null;
    let nearestDisabledDistSq = Infinity;

    const considerCandidate = (cand) => {
      const distSq = getShortestWrappedDistSq(sx, sy, cand.sprite.x, cand.sprite.y, originX, originY);
      if (cand.data.isDisabled) {
        if (includeDisabled && distSq < nearestDisabledDistSq) {
          nearestDisabledDistSq = distSq;
          nearestDisabled = cand;
        }
      } else if (distSq < nearestActiveDistSq) {
        nearestActiveDistSq = distSq;
        nearestActive = cand;
      }
    };

    // Fast path: use per-frame hostile-faction buckets when provided for an NPC ship
    // (player-owned escorts bypass buckets so they detect non-faction attackers targeting a Neutral player)
    const isPlayerEscort = !activeSimCtx && playerShip && playerShip.data && ship.data.escortOwnerId === playerShip.data.id;
    if (factionEntry && ship !== playerShip && !isPlayerEscort) {
      let scanned = 0;
      const hostileArrays = factionEntry.hostileNpcArrays;
      for (let a = 0; a < hostileArrays.length; a++) {
        const arr = hostileArrays[a];
        scanned += arr.length;
        for (let i = 0; i < arr.length; i++) {
          const cand = arr[i];
          if (!cand || cand === ship || !cand.data || !cand.sprite || cand.data.isDestroyed) continue;
          if (!includeDisabled && cand.data.isDisabled) continue;
          considerCandidate(cand);
        }
      }

      if (!activeSimCtx && (factionEntry.factionHostileToPlayer || ship.data.hostileToPlayer) && playerShip && playerShip.sprite && playerShip.data && !playerShip.data.isDestroyed) {
        scanned++;
        if ((includeDisabled || !playerShip.data.isDisabled) && areShipsHostile(ship, playerShip)) {
          considerCandidate(playerShip);
        }
      }

      const lastAtk = ship.data.lastAttacker;
      if (lastAtk && lastAtk !== ship && lastAtk !== playerShip && lastAtk.sprite && lastAtk.data && !lastAtk.data.isDestroyed) {
        scanned++;
        if ((includeDisabled || !lastAtk.data.isDisabled) && areShipsHostile(ship, lastAtk)) {
          considerCandidate(lastAtk);
        }
      }

      if (perfProfilingEnabled) {
        perfState.counters.nearestHostileScans += scanned;
      }
      return nearestActive || (includeDisabled ? nearestDisabled : null);
    }

    // General single-pass fallback (e.g., player X-key targeting or standalone calls)
    if (!allCombatants) return null;
    if (perfProfilingEnabled) {
      perfState.counters.nearestHostileScans += allCombatants.length;
    }
    for (let i = 0; i < allCombatants.length; i++) {
      const cand = allCombatants[i];
      if (!cand || cand === ship || !cand.data || !cand.sprite || cand.data.isDestroyed) continue;
      if (!includeDisabled && cand.data.isDisabled) continue;
      if (!areShipsHostile(ship, cand)) continue;
      considerCandidate(cand);
    }

    return nearestActive || (includeDisabled ? nearestDisabled : null);
  }

  function getStrategyDisplayName(strategy, subState) {
    if (!strategy) return '';
    const s = String(strategy).toLowerCase().replace(/[^a-z]/g, '');
    let base = String(strategy).toUpperCase();
    if (s.includes('turn')) base = 'TURN FIGHT';
    else if (s.includes('joust')) base = 'JOUSTING';
    else if (s.includes('standoff')) base = 'STANDOFF';
    if (subState) {
      return `${base}: ${subState.toUpperCase()}`;
    }
    return base;
  }

  function getLeadSolution(shooter, target, rangeMultiplier = null, weaponOverride = null) {
    const weapon = weaponOverride
      || ((shooter.data.weapons && shooter.data.weapons[0] && shooter.data.weapons[0].weapon)
        ? shooter.data.weapons[0].weapon
        : WEAPONS_DATA.light_blaster);
    const speed = weapon.projectile.speed;
    const lifetime = weapon.projectile.lifetime;
    const mult = (rangeMultiplier != null)
      ? rangeMultiplier
      : (shooter.data && shooter.data.combatStrategy === 'standoff' ? STANDOFF_RANGE_MULT : 1.0);

    const originX = getSimOriginX();
    const originY = getSimOriginY();
    const wrappedVec = getShortestWrappedVector(shooter.sprite.x, shooter.sprite.y, target.sprite.x, target.sprite.y, originX, originY);
    const dx = wrappedVec.dx;
    const dy = wrappedVec.dy;
    const dist = wrappedVec.dist;
    const losX = dist > 0 ? dx / dist : 0;
    const losY = dist > 0 ? dy / dist : 0;

    // Galilean-invariant relative velocity (target velocity minus shooter velocity)
    const relVx = (target.data.vx || 0) - (shooter.data.vx || 0);
    const relVy = (target.data.vy || 0) - (shooter.data.vy || 0);

    // True relative closing speed along line-of-sight (positive when closing, negative when target pulls away)
    const losClosingSpeed = -(relVx * losX + relVy * losY);
    const effectiveClosingSpeed = Math.max(0, speed + losClosingSpeed);

    // Target's hitbox radius (projectile only needs to hit the near edge of the hitbox)
    const targetHitboxRadius = (target && target.data)
      ? (target.data.hull && target.data.hull.hullRadius != null
          ? target.data.hull.hullRadius
          : (target.data.hullRadius != null
              ? target.data.hullRadius
              : (target.data.hitboxRadius != null ? target.data.hitboxRadius : 0)))
      : 0;

    // True physical reach along LOS accounting for SIM_TIME_PER_REAL_SEC (3.6 px/real-sec per velocity unit)
    const maxRange = effectiveClosingSpeed * lifetime * SIM_TIME_PER_REAL_SEC * mult + targetHitboxRadius;

    // Quadratic intercept in simulation-time units (where 1 real second = SIM_TIME_PER_REAL_SEC sim units)
    const a = (relVx * relVx + relVy * relVy) - speed * speed;
    const b = 2 * (dx * relVx + dy * relVy);
    const c = dx * dx + dy * dy;

    let t = -1;
    const disc = b * b - 4 * a * c;

    if (Math.abs(a) < 1e-6) {
      if (Math.abs(b) > 1e-6) {
        const root = -c / b;
        if (root > 0) t = root;
      }
    } else if (disc >= 0) {
      const sqrtDisc = Math.sqrt(disc);
      const t1 = (-b - sqrtDisc) / (2 * a);
      const t2 = (-b + sqrtDisc) / (2 * a);

      if (t1 > 0 && t2 > 0) t = Math.min(t1, t2);
      else if (t1 > 0) t = t1;
      else if (t2 > 0) t = t2;
    }

    let aimX = dx;
    let aimY = dy;
    let inRange = false;

    // Max ballistic intercept time in simulation-time units matching real wall-clock projectile lifetime
    const maxSimFlightTime = lifetime * SIM_TIME_PER_REAL_SEC * mult + (speed > 0 ? targetHitboxRadius / speed : 0);

    if (t > 0) {
      aimX = dx + relVx * t;
      aimY = dy + relVy * t;
      inRange = t <= maxSimFlightTime;
    } else {
      const distSq = dx * dx + dy * dy;
      // If no valid intercept solution exists (e.g. crossing faster than muzzle speed),
      // only consider in-range at point-blank range (<= 15px + hitbox radius) where collision is immediate.
      inRange = distSq <= Math.pow(15 + targetHitboxRadius, 2);
    }

    const aimAngle = Math.atan2(aimX, -aimY);
    return { aimAngle, inRange, interceptTime: t, maxRange };
  }

  function aimAndShoot(ship, target, rangeMultiplier = 1.0) {
    const mult = (rangeMultiplier !== 1.0)
      ? rangeMultiplier
      : (ship.data && ship.data.combatStrategy === 'standoff' ? STANDOFF_RANGE_MULT : 1.0);
    const { aimAngle, inRange, interceptTime, maxRange } = getLeadSolution(ship, target, mult);
    const angleDiff = normalizeAngle(aimAngle - ship.sprite.rotation);
    const turnAmount = Math.max(-TURN_RATE, Math.min(TURN_RATE, angleDiff));

    ship.sprite.rotation = normalizeAngle(ship.sprite.rotation + turnAmount);
    if (ship && ship.data) {
      if (turnAmount < -0.0001) ship.data.turnDirection = 'left';
      else if (turnAmount > 0.0001) ship.data.turnDirection = 'right';
      else ship.data.turnDirection = null;
    }

    // Recompute angle difference after turning this frame
    const remainingDiff = Math.abs(normalizeAngle(aimAngle - ship.sprite.rotation));

    // Bias toward firing even if not perfectly aligned (within ~49 degrees / 0.85 rad) to increase hits
    // Only fire fixed weapons here if there is a valid ballistic intercept solution (or target is point-blank);
    // turreted weapons track target intercept and fire whenever in range regardless of hull alignment.
    if (inRange && (interceptTime > 0 || !interceptTime) && (remainingDiff < 0.85 || Math.abs(angleDiff) < 0.85)) {
      fireShipWeapons(ship, { fixedOnly: true, target });
    }
    updateShipTurrets(ship, target, mult);
    fireShipWeapons(ship, { turretsOnly: true, requireTurretInRange: true, target });
    return { aimAngle, angleDiff, inRange, interceptTime, maxRange };
  }

  function updateShipTurrets(ship, target, rangeMultiplier = null) {
    if (!ship || !ship.data || !ship.sprite || !Array.isArray(ship.data.weapons)) return;
    const hullRot = ship.sprite.rotation || 0;
    const validTarget = (
      target &&
      target !== ship &&
      target.sprite &&
      target.data &&
      !target.data.isDestroyed &&
      !target.data.isPlanet &&
      !target.data.isWormhole
    ) ? target : null;

    for (let i = 0; i < ship.data.weapons.length; i++) {
      const slot = ship.data.weapons[i];
      if (!slot || !slot.weapon || !isTurretWeapon(slot.weapon)) continue;

      if (validTarget) {
        const sol = getLeadSolution(ship, validTarget, rangeMultiplier, slot.weapon);
        const worldAim = sol.aimAngle;
        const localAim = normalizeAngle(worldAim - hullRot);
        slot.turretWorldRotation = worldAim;
        slot.turretLocalRotation = localAim;
        slot.turretInRange = !!(sol.inRange && (sol.interceptTime > 0 || !sol.interceptTime));
        if (slot.turretSprite) {
          slot.turretSprite.rotation = localAim;
        }
      } else {
        slot.turretLocalRotation = 0;
        slot.turretWorldRotation = hullRot;
        slot.turretInRange = false;
        if (slot.turretSprite) {
          slot.turretSprite.rotation = 0;
        }
      }
    }
  }

  function updateNpcCombat(ship, delta, dt, allCombatants, shipByIdMap = null, factionEntry = null, pendingSpaceRemovals = null) {
    if (!ship || !ship.data || !ship.sprite || ship.data.isDestroyed) return;
    const shipData = ship.data;
    const shipSprite = ship.sprite;
    const originX = getSimOriginX();
    const originY = getSimOriginY();
    const camVx = getSimCameraVx();
    const camVy = getSimCameraVy();

    shipData._prevRotation = shipSprite.rotation;
    shipData.turnDirection = null;

    const maxA = shipData.maxHullHealth || shipData.maxArmor || 10;
    if (shipData.hullHealth <= maxA * DISABLED_ARMOR_THRESHOLD) {
      markShipDisabled(ship);
    }

    if (shipData.isDisabled) {
      if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
      if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
      updateShipTurrets(ship, null);

      const damping = Math.pow(0.95, delta);
      shipData.vx *= damping;
      shipData.vy *= damping;
      if (shipData.vx * shipData.vx + shipData.vy * shipData.vy < 0.01) {
        shipData.vx = 0;
        shipData.vy = 0;
      }
      shipSprite.x -= (camVx - shipData.vx) * dt || 0;
      shipSprite.y -= (camVy - shipData.vy) * dt || 0;
      wrapPositionAroundOrigin(shipSprite, originX, originY);
      return;
    }

    const maxSpeed = shipData.maxSpeed;
    const accel = shipData.accel;
    const dvMax = accel * dt;

    // Retreat conditions: shields fall below 25%, or out of energy to fire a single weapon shot
    const maxShield = shipData.maxShield || DEFAULT_MAX_SHIELD;
    if (shipData.shield >= maxShield * 0.25) {
      shipData.justRendezvoused = false;
    }
    if (!shipData.isRetreating && !shipData.justRendezvoused && shipData.shield < maxShield * 0.25) {
      shipData.isRetreating = true;
      shipData.isShieldRetreating = true;
      shipData.retreatShieldsRecovered = false;
    }
    if (isShipOutOfWeaponEnergy(ship)) {
      shipData.isRetreating = true;
      shipData.isEnergyRetreating = true;
    }

    if (shipData.isRetreating && shipData.shield >= maxShield - 0.01) {
      shipData.retreatShieldsRecovered = true;
    }

    // Retreating state: merchants with an active trade plan flee toward their initial destination
    // (planet or wormhole); other ships retreat to their fleet leader or away from hostiles.
    if (shipData.isRetreating) {
      if (isMerchantShip(ship) && shipData.tradeState && shipData.tradeState.plan) {
        const removals = pendingSpaceRemovals || [];
        updateShipTurrets(ship, null);
        updateMerchantNpc(ship, delta, dt, originX, originY, removals);
        const tsAct = shipData.tradeState.activity;
        if (tsAct !== 'LANDING' && tsAct !== 'LANDED' && tsAct !== 'JUMPING') {
          shipData.aiState = 'RETREAT';
          shipData.strategySubState = 'FLEEING TO DEST';
        }
        if (!pendingSpaceRemovals && removals.length > 0) {
          for (let r = 0; r < removals.length; r++) {
            if (activeSimCtx) {
              const rem = removals[r];
              if (rem && rem.sprite) rem.sprite.destroyed = true;
              if (rem && rem.data) {
                rem.data.inActiveSpace = false;
                if (rem.data.id != null) activeSimCtx.activeShipsById.delete(rem.data.id);
              }
              const sIdx = activeSimCtx.ships.indexOf(rem);
              if (sIdx !== -1) {
                activeSimCtx.ships.splice(sIdx, 1);
                activeSimCtx.escapedCount = (activeSimCtx.escapedCount || 0) + 1;
              }
            } else {
              removeShipFromActiveSpace(removals[r]);
            }
          }
        }
        return;
      }

      const leader = resolveStoredFleetLeader(ship, allCombatants, shipByIdMap);
      const hasSeparateLeader = !!(leader && leader !== ship);
      const energyRecovered = !shipData.isEnergyRetreating || hasShipRecoveredEnergy(ship);
      const needsShieldRecovery = !!shipData.isShieldRetreating || !shipData.isEnergyRetreating;
      const shieldsRecovered = !needsShieldRecovery || (shipData.shield >= maxShield - 0.01);

      if (hasSeparateLeader) {
        const leaderVec = getShortestWrappedVector(shipSprite.x, shipSprite.y, leader.sprite.x, leader.sprite.y, originX, originY);
        const ldx = leaderVec.dx;
        const ldy = leaderVec.dy;
        const distToLeader = leaderVec.dist;
        const maxRange = getShipMaxWeaponRange(ship);
        const rendezvousThreshold = 2 * maxRange;

        // Once they have travelled to rendezvous with their leader (within 2x max weapon range)
        // AND have > 75% energy (if retreating due to energy depletion), re-engage nearest enemy.
        if (distToLeader <= rendezvousThreshold && energyRecovered) {
          shipData.isRetreating = false;
          shipData.isShieldRetreating = false;
          shipData.isEnergyRetreating = false;
          shipData.retreatShieldsRecovered = false;
          shipData.justRendezvoused = true;
          shipData.aiState = 'COMBAT';
          shipData.combatTarget = findNearestHostile(ship, allCombatants, true, factionEntry);
          if (!shipData.combatStrategy) {
            shipData.combatStrategy = getRandomCombatStrategy();
          }
        } else if (distToLeader > rendezvousThreshold || distToLeader > FORMATION_DISTANCE) {
          shipData.aiState = 'RETREAT';
          shipData.strategySubState = 'TO LEADER';
          const targetAngle = Math.PI / 2 + Math.atan2(ldy, ldx);
          const angleDiff = normalizeAngle(targetAngle - shipSprite.rotation);
          shipSprite.rotation = normalizeAngle(shipSprite.rotation + Math.max(-TURN_RATE, Math.min(TURN_RATE, angleDiff)));

          if (Math.abs(angleDiff) < 0.5) {
            const step = Math.min(dvMax, accel * dt);
            const fwdX = Math.sin(shipSprite.rotation);
            const fwdY = -Math.cos(shipSprite.rotation);
            const clamped = checkSpeed(shipData.vx + step * fwdX, shipData.vy + step * fwdY, maxSpeed);
            shipData.vx = clamped.vx;
            shipData.vy = clamped.vy;
            if (shipData.engineLitSprite) shipData.engineLitSprite.visible = true;
            if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
          } else {
            if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
            if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
          }

          shipSprite.x -= (camVx - shipData.vx) * dt || 0;
          shipSprite.y -= (camVy - shipData.vy) * dt || 0;
          wrapPositionAroundOrigin(shipSprite, originX, originY);
          updateShipEngineVisuals(ship);
          updateShipTurrets(ship, null);
          return;
        } else {
          // Close to leader while still waiting for energy to recharge above 75%:
          // match leader velocity using real Newtonian turning and forward/reverse thrusters (no magic forces).
          shipData.aiState = 'RETREAT';
          shipData.strategySubState = 'RECHARGING';
          const dvx = (leader.data.vx || 0) - shipData.vx;
          const dvy = (leader.data.vy || 0) - shipData.vy;
          const dvMag = Math.hypot(dvx, dvy);
          if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
          if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;

          if (dvMag > 1) {
            const thrustAngle = Math.PI / 2 + Math.atan2(dvy, dvx);
            const fwdDiff = normalizeAngle(thrustAngle - shipSprite.rotation);
            const canReverse = !!(shipData.engine && shipData.engine.reversible);
            const revAngle = normalizeAngle(thrustAngle + Math.PI);
            const revDiff = normalizeAngle(revAngle - shipSprite.rotation);
            const useReverse = canReverse && Math.abs(revDiff) < Math.abs(fwdDiff);

            const desiredAngle = useReverse ? revAngle : thrustAngle;
            const angleDiff = normalizeAngle(desiredAngle - shipSprite.rotation);
            shipSprite.rotation = normalizeAngle(shipSprite.rotation + Math.max(-TURN_RATE, Math.min(TURN_RATE, angleDiff)));

            if (Math.abs(angleDiff) < 0.35) {
              const fwdX = Math.sin(shipSprite.rotation);
              const fwdY = -Math.cos(shipSprite.rotation);
              if (useReverse) {
                const proj = -(dvx * fwdX + dvy * fwdY);
                if (proj > 0) {
                  const step = Math.min(dvMax, proj);
                  const clamped = checkSpeed(shipData.vx - step * fwdX, shipData.vy - step * fwdY, maxSpeed);
                  shipData.vx = clamped.vx;
                  shipData.vy = clamped.vy;
                  if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = true;
                }
              } else {
                const proj = dvx * fwdX + dvy * fwdY;
                if (proj > 0) {
                  const step = Math.min(dvMax, proj);
                  const clamped = checkSpeed(shipData.vx + step * fwdX, shipData.vy + step * fwdY, maxSpeed);
                  shipData.vx = clamped.vx;
                  shipData.vy = clamped.vy;
                  if (shipData.engineLitSprite) shipData.engineLitSprite.visible = true;
                }
              }
            }
          }

          shipSprite.x -= (camVx - shipData.vx) * dt || 0;
          shipSprite.y -= (camVy - shipData.vy) * dt || 0;
          wrapPositionAroundOrigin(shipSprite, originX, originY);
          updateShipEngineVisuals(ship);
          updateShipTurrets(ship, null);
          return;
        }
      } else {
        // Leader or lone ship: flee away from all hostile ships until shields (if low) and energy (> 75%) have recovered
        if (energyRecovered && shieldsRecovered) {
          shipData.isRetreating = false;
          shipData.isShieldRetreating = false;
          shipData.isEnergyRetreating = false;
          shipData.retreatShieldsRecovered = false;
          shipData.aiState = 'COMBAT';
          shipData.combatTarget = findNearestHostile(ship, allCombatants, true, factionEntry);
        } else {
          shipData.aiState = 'RETREAT';
          shipData.strategySubState = 'FLEEING';
          const myColor = shipData.paint ? shipData.paint.name : null;
          let fleeX = 0;
          let fleeY = 0;
          let hostileCount = 0;

          for (let j = 0; j < allCombatants.length; j++) {
            const other = allCombatants[j];
            if (!other || other === ship || !other.data || !other.sprite || other.data.isDestroyed) continue;
            if (!areShipsHostile(ship, other)) continue;

            const toThreat = getShortestWrappedVector(shipSprite.x, shipSprite.y, other.sprite.x, other.sprite.y, originX, originY);
            const distSq = toThreat.distSq;
            if (distSq > 0 && distSq < 1500 * 1500) {
              const dist = toThreat.dist;
              const weight = 1 / Math.max(10, dist);
              fleeX += (-toThreat.dx / dist) * weight;
              fleeY += (-toThreat.dy / dist) * weight;
              hostileCount++;
            }
          }

          if (hostileCount > 0 && (fleeX !== 0 || fleeY !== 0)) {
            const fleeAngle = Math.atan2(fleeX, -fleeY);
            const angleDiff = normalizeAngle(fleeAngle - shipSprite.rotation);
            shipSprite.rotation = normalizeAngle(shipSprite.rotation + Math.max(-TURN_RATE, Math.min(TURN_RATE, angleDiff)));

            if (Math.abs(angleDiff) < 0.5) {
              const step = Math.min(dvMax, accel * dt);
              const fwdX = Math.sin(shipSprite.rotation);
              const fwdY = -Math.cos(shipSprite.rotation);
              const clamped = checkSpeed(shipData.vx + step * fwdX, shipData.vy + step * fwdY, maxSpeed);
              shipData.vx = clamped.vx;
              shipData.vy = clamped.vy;
              if (shipData.engineLitSprite) shipData.engineLitSprite.visible = true;
              if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
            } else {
              if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
            }
          } else {
            if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
          }

          shipSprite.x -= (camVx - shipData.vx) * dt || 0;
          shipSprite.y -= (camVy - shipData.vy) * dt || 0;
          wrapPositionAroundOrigin(shipSprite, originX, originY);
          updateShipTurrets(ship, null);
          return;
        }
      }
    }

    // Acquire or re-validate hostile target
    let target = shipData.combatTarget;
    if (!target || !target.sprite || !target.data || target.data.isDestroyed || !areShipsHostile(ship, target)) {
      target = findNearestHostile(ship, allCombatants, true, factionEntry);
      shipData.combatTarget = target;
    } else {
      // Independent memoryless Poisson check (expected average ~1/minute per ship):
      // randomly re-evaluate and switch to the nearest non-disabled hostile ship.
      const retargetProb = getCombatRetargetProbability(delta);
      if (retargetProb > 0 && Math.random() < retargetProb) {
        const nearestActive = findNearestHostile(ship, allCombatants, false, factionEntry);
        if (nearestActive) {
          target = nearestActive;
          shipData.combatTarget = target;
        }
      }
    }

    if (!target || !target.sprite) {
      if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
      if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
      updateShipTurrets(ship, null);
      shipSprite.x -= (camVx - shipData.vx) * dt || 0;
      shipSprite.y -= (camVy - shipData.vy) * dt || 0;
      wrapPositionAroundOrigin(shipSprite, originX, originY);
      return;
    }

    if (!shipData.combatStrategy) {
      shipData.combatStrategy = getRandomCombatStrategy();
    }

    const targetVec = getShortestWrappedVector(shipSprite.x, shipSprite.y, target.sprite.x, target.sprite.y, originX, originY);
    const dx = targetVec.dx;
    const dy = targetVec.dy;
    const dist = targetVec.dist;

    const targetHitboxRadius = (target && target.data)
      ? (target.data.hull && target.data.hull.hullRadius != null
          ? target.data.hull.hullRadius
          : (target.data.hullRadius != null
              ? target.data.hullRadius
              : (target.data.hitboxRadius != null ? target.data.hitboxRadius : 0)))
      : 0;

    const weapon = (shipData.weapons && shipData.weapons[0] && shipData.weapons[0].weapon)
      ? shipData.weapons[0].weapon
      : WEAPONS_DATA.light_blaster;
    const weaponSpeed = weapon.projectile.speed;
    const weaponLifetime = weapon.projectile.lifetime;
    const weaponRange = weaponSpeed * weaponLifetime * SIM_TIME_PER_REAL_SEC + targetHitboxRadius;
    let maxWeaponRange = weaponRange;
    if (shipData.weapons && shipData.weapons.length > 0) {
      for (const slot of shipData.weapons) {
        if (slot.weapon && slot.weapon.projectile) {
          const r = slot.weapon.projectile.speed * slot.weapon.projectile.lifetime * SIM_TIME_PER_REAL_SEC + targetHitboxRadius;
          if (r > maxWeaponRange) maxWeaponRange = r;
        }
      }
    }

    if (shipData.combatStrategy === 'turn_fight') {
      // === TURN FIGHT STRATEGY ===
      // Reach position behind target at controlled approach speed.
      // Once anywhere behind the target ship, maintain position and shoot at target.
      // If drifting into the front aspect or out of range, turn and thrust to course back behind the target,
      // resuming shooting as soon as back on course.
      const targetRot = target.sprite.rotation;
      const rearX = -Math.sin(targetRot);
      const rearY = Math.cos(targetRot);
      const rearAngle = normalizeAngle(targetRot + Math.PI);

      const isBeyondThreeRanges = dist > 3 * maxWeaponRange;
      const standoff = 45;
      const wpX = isBeyondThreeRanges ? target.sprite.x : target.sprite.x + rearX * standoff;
      const wpY = isBeyondThreeRanges ? target.sprite.y : target.sprite.y + rearY * standoff;
      const wpVec = isBeyondThreeRanges
        ? targetVec
        : getShortestWrappedVector(shipSprite.x, shipSprite.y, wpX, wpY, originX, originY);
      const wpDx = wpVec.dx;
      const wpDy = wpVec.dy;
      const wpDist = wpVec.dist;

      const fromTargetX = -dx;
      const fromTargetY = -dy;
      const bearingFromTarget = Math.atan2(fromTargetX, -fromTargetY);
      const coneAngleDiff = Math.abs(normalizeAngle(bearingFromTarget - rearAngle));

      // Expand "in the pocket" angular zone to anywhere behind the target ship (180-degree rear hemisphere, +/- 90 deg)
      const inCone = coneAngleDiff <= Math.PI / 2;
      const inRange = dist <= weaponRange * 1.05 && dist >= 20;
      const inRearPosition = inCone && inRange;

      let desiredVx, desiredVy;
      if (isBeyondThreeRanges) {
        // More than three times maximum weapon range: fly directly toward the target at full speed
        desiredVx = (dx / Math.max(1, dist)) * maxSpeed;
        desiredVy = (dy / Math.max(1, dist)) * maxSpeed;
      } else {
        // Within three times maximum weapon range: maneuver to the rear of the target at controlled approach speed
        const MAX_TURN_FIGHT_APPROACH_SPEED = 25; // px/s relative to target
        const approachSpeed = Math.min(MAX_TURN_FIGHT_APPROACH_SPEED, Math.max(0, wpDist * 0.8));
        desiredVx = target.data.vx + (wpDist > 0 ? (wpDx / wpDist) * approachSpeed : 0);
        desiredVy = target.data.vy + (wpDist > 0 ? (wpDy / wpDist) * approachSpeed : 0);
      }

      const dvX = desiredVx - shipData.vx;
      const dvY = desiredVy - shipData.vy;
      const dvMag = Math.hypot(dvX, dvY);

      if (inRearPosition) {
        // In position behind target: maintain position and shoot
        shipData.strategySubState = 'IN POCKET';
        aimAndShoot(ship, target);

        const fwdX = Math.sin(shipSprite.rotation);
        const fwdY = -Math.cos(shipSprite.rotation);
        const fwdDv = dvX * fwdX + dvY * fwdY;

        if (fwdDv > 0.5) {
          const step = Math.min(dvMax, fwdDv);
          const clamped = checkSpeed(shipData.vx + step * fwdX, shipData.vy + step * fwdY, maxSpeed);
          shipData.vx = clamped.vx;
          shipData.vy = clamped.vy;
          if (shipData.engineLitSprite) shipData.engineLitSprite.visible = true;
          if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
        } else if (fwdDv < -0.5 && shipData.engine.reversible) {
          const step = Math.min(dvMax, -fwdDv);
          const clamped = checkSpeed(shipData.vx - step * fwdX, shipData.vy - step * fwdY, maxSpeed);
          shipData.vx = clamped.vx;
          shipData.vy = clamped.vy;
          if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = true;
          if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
        } else {
          if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
          if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
        }
      } else {
        // Outside rear cone or drifted too far:
        // If already on course (velocity error is small), resume shooting while coasting on course
        const onCourse = dvMag <= 8;
        if (onCourse && dist <= weaponRange) {
          shipData.strategySubState = 'COASTING ON COURSE';
          aimAndShoot(ship, target);
          if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
          if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
        } else {
          // Turn and thrust to put itself on course: directly toward target or to the rear
          shipData.strategySubState = isBeyondThreeRanges ? 'MANEUVERING TO TARGET' : 'MANEUVERING TO REAR';
          const courseAngle = Math.atan2(dvX, -dvY);
          const angleDiff = normalizeAngle(courseAngle - shipSprite.rotation);
          shipSprite.rotation = normalizeAngle(shipSprite.rotation + Math.max(-TURN_RATE, Math.min(TURN_RATE, angleDiff)));

          if (Math.abs(angleDiff) < 0.4) {
            const fwdX = Math.sin(shipSprite.rotation);
            const fwdY = -Math.cos(shipSprite.rotation);
            const dvNeeded = dvX * fwdX + dvY * fwdY;
            if (dvNeeded > 0.5) {
              const step = Math.min(dvMax, dvNeeded);
              const clamped = checkSpeed(shipData.vx + step * fwdX, shipData.vy + step * fwdY, maxSpeed);
              shipData.vx = clamped.vx;
              shipData.vy = clamped.vy;
              if (shipData.engineLitSprite) shipData.engineLitSprite.visible = true;
            } else {
              if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
            }
          } else {
            if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
          }
          if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;

          // Opportunistic fixed-weapon shot if serendipitously aligned while in range
          if (dist <= weaponRange) {
            const { aimAngle, inRange: leadInRange, interceptTime } = getLeadSolution(ship, target);
            const aimDiff = Math.abs(normalizeAngle(aimAngle - shipSprite.rotation));
            if (leadInRange && (interceptTime > 0 || !interceptTime) && aimDiff < 0.75) {
              fireShipWeapons(ship, { fixedOnly: true, target });
            }
          }
        }
      }
    } else if (shipData.combatStrategy === 'standoff') {
      // === STANDOFF STRATEGY ===
      // Manage range within true physical weapon reach while pouring fire on the target.
      // Uses exact Galilean ballistic intercept (accounting for SIM_TIME_PER_REAL_SEC = 3.6) so
      // ships immediately recognize when targets reversing/approaching are in firing range.
      const fwdX = Math.sin(shipSprite.rotation);
      const fwdY = -Math.cos(shipSprite.rotation);
      const losX = dx / Math.max(1, dist);
      const losY = dy / Math.max(1, dist);
      const dotFwdLOS = fwdX * losX + fwdY * losY;

      const relVx = shipData.vx - target.data.vx;
      const relVy = shipData.vy - target.data.vy;
      const closingSpeed = losX * relVx + losY * relVy;

      // True physical stationary weapon range (315px for Light Blaster)
      const baseWeaponRange = weaponSpeed * weaponLifetime * SIM_TIME_PER_REAL_SEC;
      const effectiveClosingSpeed = Math.max(0, weaponSpeed + closingSpeed);
      const effectiveWeaponRange = effectiveClosingSpeed * weaponLifetime * SIM_TIME_PER_REAL_SEC;

      // Aim and fire using true ballistic intercept with slight predictive lead margin
      const { inRange: leadInRange, maxRange: leadMaxRange } = aimAndShoot(ship, target, STANDOFF_RANGE_MULT);

      const maxWeaponFiringRange = Math.max(
        leadMaxRange || 0,
        effectiveWeaponRange * STANDOFF_RANGE_MULT + targetHitboxRadius
      );
      // Sweet spot: stay above full-damage threshold (1 - fadeStart = 50% of base range = 157.5px)
      // and comfortably inside effective firing range (~85% of effective range) so bolts deal strong damage
      const fadeStart = (weapon.fadeStart != null && Number.isFinite(weapon.fadeStart) && weapon.fadeStart > 0) ? weapon.fadeStart : 0.28;
      const targetMinRange = baseWeaponRange * Math.max(0.45, Math.min(0.72, 1 - fadeStart));
      const targetMaxRange = Math.max(
        targetMinRange + 30,
        effectiveWeaponRange * 0.85 + targetHitboxRadius
      );
      // True ballistic in-range check: never stay stuck in CLOSING when shots can reach target
      const inFiringRange = leadInRange;

      if (!inFiringRange) {
        // Outside true ballistic firing range: close distance aggressively (up to full maxSpeed)
        shipData.strategySubState = 'CLOSING';
        const excessDist = Math.max(0, dist - maxWeaponFiringRange);
        const desiredClosingSpeed = Math.min(maxSpeed, Math.max(20, excessDist * 0.6));

        if (closingSpeed < desiredClosingSpeed && dotFwdLOS > 0.4) {
          const neededDv = (desiredClosingSpeed - closingSpeed) / Math.max(0.1, dotFwdLOS);
          if (neededDv > 0.5) {
            const step = Math.min(dvMax, neededDv);
            const clamped = checkSpeed(shipData.vx + step * fwdX, shipData.vy + step * fwdY, maxSpeed);
            shipData.vx = clamped.vx;
            shipData.vy = clamped.vy;
            if (shipData.engineLitSprite) shipData.engineLitSprite.visible = true;
            if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
          } else {
            if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
            if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
          }
        } else {
          if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
          if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
        }
      } else if (dist > targetMaxRange) {
        // Within firing range (actively shooting), but near outer fading edge:
        // Hold range and maintain closing speed into strong-damage envelope
        shipData.strategySubState = 'HOLDING RANGE';
        const excessDist = dist - targetMaxRange;
        const desiredClosingSpeed = Math.min(maxSpeed, Math.max(15, excessDist * 0.6));

        if (closingSpeed < desiredClosingSpeed && dotFwdLOS > 0.4) {
          const neededDv = (desiredClosingSpeed - closingSpeed) / Math.max(0.1, dotFwdLOS);
          if (neededDv > 0.5) {
            const step = Math.min(dvMax, neededDv);
            const clamped = checkSpeed(shipData.vx + step * fwdX, shipData.vy + step * fwdY, maxSpeed);
            shipData.vx = clamped.vx;
            shipData.vy = clamped.vy;
            if (shipData.engineLitSprite) shipData.engineLitSprite.visible = true;
            if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
          } else {
            if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
            if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
          }
        } else {
          if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
          if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
        }
      } else if (shipData.engine && shipData.engine.reversible) {
        if (dist < targetMinRange) {
          // Inside min range: back off with reverse thrust
          shipData.strategySubState = 'BACKING OFF';
          const underDist = targetMinRange - dist;
          const desiredBackoffSpeed = Math.min(maxSpeed * 0.5, Math.max(10, underDist * 0.6));
          if (closingSpeed > -desiredBackoffSpeed && dotFwdLOS > 0.4) {
            const neededReverseDv = (closingSpeed - (-desiredBackoffSpeed)) / Math.max(0.1, dotFwdLOS);
            if (neededReverseDv > 0.5) {
              const step = Math.min(dvMax, neededReverseDv);
              const clamped = checkSpeed(shipData.vx - step * fwdX, shipData.vy - step * fwdY, maxSpeed);
              shipData.vx = clamped.vx;
              shipData.vy = clamped.vy;
              if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = true;
              if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
            } else {
              if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
              if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
            }
          } else {
            if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
            if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
          }
        } else if (dist < targetMinRange + 25 && closingSpeed > 15 && dotFwdLOS > 0.4) {
          // Only arrest closing speed if close to targetMinRange and closing fast
          shipData.strategySubState = 'BRAKING';
          const neededReverseDv = (closingSpeed - 0) / Math.max(0.1, dotFwdLOS);
          if (neededReverseDv > 0.5) {
            const step = Math.min(dvMax, neededReverseDv);
            const clamped = checkSpeed(shipData.vx - step * fwdX, shipData.vy - step * fwdY, maxSpeed);
            shipData.vx = clamped.vx;
            shipData.vy = clamped.vy;
            if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = true;
            if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
          } else {
            if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
            if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
          }
        } else {
          shipData.strategySubState = 'HOLDING RANGE';
          if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
          if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
        }
      } else {
        // Non-reversible ship in or under standoff range:
        // Do not forward thrust; allow lateral drift to maintain range and continue shooting
        shipData.strategySubState = 'HOLDING RANGE';
        if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
        if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
      }
    } else {
      // === JOUSTING STRATEGY ===
      // Keep speed up, thrust toward opponent to pass as close as possible at max speed,
      // turn and shoot while approaching and in range using shot leading, extend and reset once past opponent.
      const relVx = target.data.vx - shipData.vx;
      const relVy = target.data.vy - shipData.vy;
      const radialSpeed = (dx * relVx + dy * relVy) / Math.max(1, dist);
      const isSeparating = radialSpeed > 5 && dist > weaponRange * 0.7;

      if (!isSeparating) {
        // Inbound attack run / passing run: point and shoot with shot leading
        shipData.strategySubState = 'ATTACK RUN';
        aimAndShoot(ship, target, JOUST_ATTACK_RANGE_MULT);

        // Keep speed up towards opponent
        const fwdX = Math.sin(shipSprite.rotation);
        const fwdY = -Math.cos(shipSprite.rotation);
        const forwardSpeed = shipData.vx * fwdX + shipData.vy * fwdY;
        if (forwardSpeed < maxSpeed * 0.9) {
          const step = Math.min(dvMax, accel * dt);
          const clamped = checkSpeed(shipData.vx + step * fwdX, shipData.vy + step * fwdY, maxSpeed);
          shipData.vx = clamped.vx;
          shipData.vy = clamped.vy;
          if (shipData.engineLitSprite) shipData.engineLitSprite.visible = true;
        } else {
          if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
        }
        if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
      } else {
        // Outbound extending: turn and thrust toward opponent for next high speed pass
        shipData.strategySubState = 'EXTENDING';
        const desiredVx = (dx / Math.max(1, dist)) * maxSpeed;
        const desiredVy = (dy / Math.max(1, dist)) * maxSpeed;

        const dvX = desiredVx - shipData.vx;
        const dvY = desiredVy - shipData.vy;

        const courseAngle = Math.atan2(dvX, -dvY);
        const angleDiff = normalizeAngle(courseAngle - shipSprite.rotation);
        shipSprite.rotation = normalizeAngle(shipSprite.rotation + Math.max(-TURN_RATE, Math.min(TURN_RATE, angleDiff)));

        if (Math.abs(angleDiff) < 0.4) {
          const step = Math.min(dvMax, accel * dt);
          const fwdX = Math.sin(shipSprite.rotation);
          const fwdY = -Math.cos(shipSprite.rotation);
          const clamped = checkSpeed(shipData.vx + step * fwdX, shipData.vy + step * fwdY, maxSpeed);
          shipData.vx = clamped.vx;
          shipData.vy = clamped.vy;
          if (shipData.engineLitSprite) shipData.engineLitSprite.visible = true;
          if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
        } else {
          if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
          if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
        }

        // Opportunistic fixed-weapon shot if serendipitously aligned while extending
        const { aimAngle, inRange: leadInRange, interceptTime } = getLeadSolution(ship, target, JOUST_ATTACK_RANGE_MULT);
        const aimDiff = Math.abs(normalizeAngle(aimAngle - shipSprite.rotation));
        if (leadInRange && (interceptTime > 0 || !interceptTime) && aimDiff < 0.75) {
          fireShipWeapons(ship, { fixedOnly: true, target });
        }
      }
    }

    // Track target intercept continuously with any mounted turrets and fire only once in range
    updateShipTurrets(ship, target);
    fireShipWeapons(ship, { turretsOnly: true, requireTurretInRange: true, target });

    const clampedSpeed = checkSpeed(shipData.vx, shipData.vy, maxSpeed);
    shipData.vx = clampedSpeed.vx;
    shipData.vy = clampedSpeed.vy;

    shipSprite.x -= (camVx - shipData.vx) * dt || 0;
    shipSprite.y -= (camVy - shipData.vy) * dt || 0;
    wrapPositionAroundOrigin(shipSprite, originX, originY);

    updateShipEngineVisuals(ship);
  }

  function rebuildPlayerShipVisuals() {
    const currentHull = playerShip.data.hull;
    const currentEngine = playerShip.data.engine;
    const currentPaint = playerShip.data.paint;

    const currentEngineMounts = getEngineMounts(currentHull);

    // Recalculate acceleration, maxSpeed, stopping distance, and velocity clamp including cargo mass
    recalculateShipPhysics(playerShip);

    // Update ship container pivot for new hull center
    playerShip.sprite.pivot.set(currentHull.pivot.x, currentHull.pivot.y);

    // Update baked static components (body + engine + paint + weapons)
    const baked = getBakedShipTexture(currentHull, currentEngine, currentPaint, playerShip.data.weapons);
    playerShip.data.staticSprite.texture = baked.texture;
    playerShip.data.staticSprite.position.set(-baked.offsetX, -baked.offsetY);
    playerShip.data.bakedCanvas = baked.canvas;
    playerShip.data.bakedOffsetX = baked.offsetX;
    playerShip.data.bakedOffsetY = baked.offsetY;

    // Clean up old engine and turret sprites from player container
    if (playerShip.data.engineLitSprites) {
      for (const s of playerShip.data.engineLitSprites) {
        playerShip.sprite.removeChild(s);
      }
    }
    if (playerShip.data.engineReverseSprites) {
      for (const s of playerShip.data.engineReverseSprites) {
        playerShip.sprite.removeChild(s);
      }
    }
    if (playerShip.data.turretSprites) {
      for (const s of playerShip.data.turretSprites) {
        playerShip.sprite.removeChild(s);
      }
    }

    // Re-create engine lit sprites
    const litTexture = PIXI.Assets.get(currentEngine.imgLit);
    const newLitSprites = currentEngineMounts.map((mount) => {
      const s = new PIXI.Sprite(litTexture);
      s.pivot.set(currentEngine.pivot.x, currentEngine.pivot.y);
      s.position.set(mount.x, mount.y);
      s.visible = false;
      playerShip.sprite.addChild(s);
      return s;
    });
    playerShip.data.engineLitSprites = newLitSprites;
    playerShip.data.engineLitSprite = createEngineLitProxy(playerShip, newLitSprites);

    // Re-create reverse thruster flame sprites if reversible
    let newRevSprites = [];
    if (currentEngine.reversible) {
      const reverseTexture = PIXI.Assets.get(currentEngine.imgReverse);
      newRevSprites = currentEngineMounts.map((mount) => {
        const s = new PIXI.Sprite(reverseTexture);
        s.pivot.set(currentEngine.pivot.x, currentEngine.pivot.y);
        s.position.set(mount.x, mount.y);
        s.visible = false;
        playerShip.sprite.addChild(s);
        return s;
      });
      playerShip.data.engineReverseSprite = createEngineReverseProxy(playerShip, newRevSprites);
    } else {
      playerShip.data.engineReverseSprite = null;
    }
    playerShip.data.engineReverseSprites = newRevSprites;

    // Re-attach dynamic turret sprites for any turreted weapons
    playerShip.data.turretSprites = attachTurretSprites(
      playerShip.sprite,
      playerShip.data.staticSprite,
      playerShip.data.weapons
    );

    updatePlayerStatusUI();
    if (activePauseTab === 'ship') {
      renderPauseShipInfo();
    }
  }

  function updatePlayerShipConfig({ hull, engine, paint, combatStrategy }) {
    if (combatStrategy !== undefined) {
      playerShip.data.combatStrategy = combatStrategy;
      if (!hull && !engine && !paint) return;
    }
    if (hull) {
      playerShip.data.hull = hull;
      // Re-assign default weapons to all compatible hardpoints of the new hull
      playerShip.data.weapons = getDefaultWeaponsForHull(hull);
      const newMaxArmor = hull.armor != null ? hull.armor : 10;
      const prevMaxArmor = playerShip.data.maxHullHealth || playerShip.data.maxArmor || 10;
      const prevHealth = playerShip.data.hullHealth != null ? playerShip.data.hullHealth : prevMaxArmor;
      if (prevHealth >= prevMaxArmor) {
        playerShip.data.hullHealth = newMaxArmor;
        playerShip.data.armor = newMaxArmor;
      } else {
        const ratio = prevMaxArmor > 0 ? (prevHealth / prevMaxArmor) : 1;
        playerShip.data.hullHealth = Math.min(newMaxArmor, Math.max(0, ratio * newMaxArmor));
        playerShip.data.armor = playerShip.data.hullHealth;
      }
      playerShip.data.maxHullHealth = newMaxArmor;
      playerShip.data.maxArmor = newMaxArmor;

      // Apply the new hull's default outfits, fuel capacity, reactor capacity, and shield capacity
      const prevMaxShield = playerShip.data.maxShield != null ? playerShip.data.maxShield : DEFAULT_MAX_SHIELD;
      const prevShield = playerShip.data.shield != null ? playerShip.data.shield : prevMaxShield;
      playerShip.data.outfits = getDefaultOutfitsForHull(hull);
      const newOutfitStats = computeOutfitsStatsLocal(playerShip.data.outfits);
      if (prevShield >= prevMaxShield) {
        playerShip.data.shield = newOutfitStats.maxShield;
      } else {
        const shieldRatio = prevMaxShield > 0 ? (prevShield / prevMaxShield) : 1;
        playerShip.data.shield = Math.min(newOutfitStats.maxShield, Math.max(0, shieldRatio * newOutfitStats.maxShield));
      }
      playerShip.data.jumpFuel = newOutfitStats.maxJumpFuel;
      playerShip.data.energy = newOutfitStats.maxEnergy;
    }
    if (engine) playerShip.data.engine = engine;
    if (paint) {
      playerShip.data.paint = paint;
    }

    rebuildPlayerShipVisuals();
  }

  // Synchronize dropdown controls (bottom controls panel & pause Debug tab) with player's loadout
  function handleBodySelectChange(event) {
    const selectedName = event.target.value;
    const newHull = HULLS_DATA.find((h) => h.name === selectedName);
    if (newHull) {
      updatePlayerShipConfig({ hull: newHull });
      syncDebugControlsUI();
    }
    if (event && event.target && typeof event.target.blur === 'function') event.target.blur();
  }

  for (const sel of [bodySelect, pauseDebugBodySelect]) {
    if (sel) {
      sel.value = playerShip.data.hull.name;
      sel.addEventListener('change', handleBodySelectChange);
    }
  }

  function handleEngineSelectChange(event) {
    const selectedName = event.target.value;
    const newEngine = ENGINES_DATA.find((e) => e.name === selectedName);
    if (newEngine) {
      updatePlayerShipConfig({ engine: newEngine });
      syncDebugControlsUI();
    }
    if (event && event.target && typeof event.target.blur === 'function') event.target.blur();
  }

  for (const sel of [engineSelect, pauseDebugEngineSelect]) {
    if (sel) {
      sel.value = playerShip.data.engine.name;
      sel.addEventListener('change', handleEngineSelectChange);
    }
  }

  function setPlayerFactionByPaint(newPaint) {
    if (!newPaint) return;
    const prevFaction = getShipFactionName(playerShip);
    updatePlayerShipConfig({ paint: newPaint });
    const nextFaction = getShipFactionName(playerShip);

    // Leaving previous faction clears Member standing back to score-derived standing
    if (prevFaction && prevFaction !== nextFaction) {
      const prevRel = getLiveFactionRelation('Player', prevFaction);
      if (prevRel && (prevRel.isMember || prevRel.status === 'member')) {
        setLiveFactionRelation('Player', prevFaction, prevRel.score, getPlayerStandingForScoreFn(prevRel.score, false));
      }
    }

    // Selecting a faction color joins that faction (Member standing) and updates
    // all of the player's diplomatic relationships to match the joined faction's relations.
    if (nextFaction) {
      systemHostileFactions.delete(nextFaction);
      syncPlayerDiplomacyWithFactionFn(diplomacyState, nextFaction);
      for (let i = 0; i < ships.length; i++) {
        const s = ships[i];
        if (s && s.data && getShipFactionName(s) === nextFaction) {
          s.data.hostileToPlayer = false;
          s.data.playerDamageDealt = 0;
          if (s.data.combatTarget === playerShip) {
            s.data.combatTarget = null;
          }
        }
      }
    }

    if (paintSelect) {
      paintSelect.value = newPaint.name;
    }
    if (pauseDebugPaintSelect) {
      pauseDebugPaintSelect.value = newPaint.name;
    }

    // Keep player's hired escorts visually & diplomatically aligned with player's faction paint
    const playerEscorts = getFleetEscortsForLeader(playerShip.data.id, null, true);
    for (let i = 0; i < playerEscorts.length; i++) {
      const esc = playerEscorts[i];
      if (!esc) continue;
      if (esc.data) {
        esc.data.paint = newPaint;
        esc.data.hostileToPlayer = false;
      } else {
        esc.paintName = newPaint.name;
      }
      const rec = galaxyNpcRegistry.get(esc.data ? esc.data.id : esc.id);
      if (rec) rec.paintName = newPaint.name;
    }

    organizeFleets([playerShip, ...ships]);
    if (typeof renderDiplomacyTable === 'function') {
      renderDiplomacyTable();
    }
  }

  function handlePaintSelectChange(event) {
    const selectedName = event.target.value;
    const newPaint = getPaintByName(selectedName);
    if (newPaint) {
      setPlayerFactionByPaint(newPaint);
    }
    if (event && event.target && typeof event.target.blur === 'function') event.target.blur();
  }

  for (const sel of [paintSelect, pauseDebugPaintSelect]) {
    if (sel) {
      sel.value = playerShip.data.paint.name;
      sel.addEventListener('change', handlePaintSelectChange);
    }
  }

  function handleStrategySelectChange(event) {
    const selectedStrategy = event.target.value;
    updatePlayerShipConfig({
      combatStrategy: selectedStrategy === 'random' ? null : selectedStrategy,
    });
    syncDebugControlsUI();
    if (event && event.target && typeof event.target.blur === 'function') event.target.blur();
  }

  for (const sel of [strategySelect, pauseDebugStrategySelect]) {
    if (sel) {
      sel.value = playerShip.data.combatStrategy || 'random';
      sel.addEventListener('change', handleStrategySelectChange);
    }
  }

  playerShip.data.vx = 0;
  playerShip.data.vy = 0;

  function getTargetableShips() {
    const list = [];
    for (let i = 0; i < ships.length; i++) {
      if (ships[i] && !ships[i].data.isDestroyed) list.push(ships[i]);
    }
    list.sort((a, b) => a.data.id - b.data.id);
    return list;
  }

  function getStellarObjects() {
    const list = [];
    if (typeof planets !== 'undefined' && planets) {
      for (let i = 0; i < planets.length; i++) {
        if (planets[i] && !planets[i].data.isDestroyed) {
          list.push(planets[i]);
        }
      }
    }
    if (typeof wormholes !== 'undefined' && wormholes) {
      for (let i = 0; i < wormholes.length; i++) {
        if (wormholes[i] && !wormholes[i].data.isDestroyed) {
          list.push(wormholes[i]);
        }
      }
    }
    return list;
  }

  function selectStellarObjectByIndex(index) {
    const stellar = getStellarObjects();
    if (index < 0 || index >= stellar.length) return null;
    const target = stellar[index];
    if (target && target.data) {
      currentTargetId = target.data.id;
      hasClearedTarget = false;
      return target;
    }
    return null;
  }
  onSelectStellarByIndex = selectStellarObjectByIndex;

  function getAllTargets() {
    return [...getTargetableShips(), ...getStellarObjects()];
  }

  let currentTargetId = null;
  let hasClearedTarget = false;

  function getCurrentTarget() {
    if (hasClearedTarget && currentTargetId === null) {
      return null;
    }
    const all = getAllTargets();
    if (all.length === 0) return null;
    const found = all.find((s) => s.data.id === currentTargetId);
    if (found) return found;
    const destroyedTarget = currentTargetId !== null
      ? ships.find((s) => s && s.data && s.data.id === currentTargetId && s.data.isDestroyed)
      : null;
    if (destroyedTarget) {
      const nearestHostile = selectNearestHostile();
      if (nearestHostile) return nearestHostile;
      currentTargetId = null;
      hasClearedTarget = true;
      return null;
    }
    const shipList = getTargetableShips();
    if (shipList.length > 0) {
      currentTargetId = shipList[0].data.id;
      hasClearedTarget = false;
      return shipList[0];
    }
    currentTargetId = all[0].data.id;
    hasClearedTarget = false;
    return all[0];
  }

  function cycleTarget(reverse = false) {
    const list = getAllTargets();
    if (list.length === 0) return;
    const currentIndex = list.findIndex((s) => s.data.id === currentTargetId);
    let nextIndex;
    if (currentIndex === -1) {
      nextIndex = 0;
    } else {
      const step = reverse ? -1 : 1;
      nextIndex = (currentIndex + step + list.length) % list.length;
    }
    currentTargetId = list[nextIndex].data.id;
    hasClearedTarget = false;
  }

  onTabPressed = cycleTarget;

  // The X key selects the nearest hostile ship relative to player,
  // or clears targeting to no target if no hostile ships exist.
  function selectNearestHostile() {
    if (!playerShip) return null;
    const allCombatants = [playerShip, ...ships];
    const nearest = findNearestHostile(playerShip, allCombatants);
    if (nearest && nearest.data) {
      currentTargetId = nearest.data.id;
      hasClearedTarget = false;
      return nearest;
    }
    currentTargetId = null;
    hasClearedTarget = true;
    return null;
  }
  onSelectNearestHostile = selectNearestHostile;

  // When a ship is hit by a projectile, switch its target to the projectile's parent as the most immediate threat
  // (does not apply to player targeting; player attacks ignore accidental fire below 10% max shield damage,
  // and at >= 10% turn the target ship, its faction, and allied factions in the system hostile).
  function handleShipHit(targetShip, proj, allShips, damageApplied) {
    if (!targetShip || !targetShip.data || targetShip.data.isDestroyed) return;
    // Retaliatory targeting does not apply to the player
    if (targetShip === playerShip) return;

    const parentShip = proj.parentShip || proj.ship || proj.parent || (allShips && allShips.find((s) => s && s.data && s.data.id === proj.shipId));
    if (!parentShip || parentShip === targetShip || !parentShip.data || parentShip.data.isDestroyed) return;

    // NPC ships ignore the player ship for targeting if it has god mode on
    if (parentShip === playerShip && isGodMode) {
      return;
    }

    if (parentShip === playerShip) {
      const hitDamage = damageApplied != null
        ? Math.max(0, Number(damageApplied) || 0)
        : Math.max(0, Number(proj.damage) || 0);
      const alreadyHostile = areShipsHostile(targetShip, playerShip);
      if (!alreadyHostile) {
        targetShip.data.playerDamageDealt = (targetShip.data.playerDamageDealt || 0) + hitDamage;
        const maxShield = targetShip.data.maxShield || DEFAULT_MAX_SHIELD;
        const provocationThreshold = maxShield * PLAYER_PROVOCATION_SHIELD_FRACTION;
        if (targetShip.data.playerDamageDealt + 1e-9 < provocationThreshold) {
          // Ignore minor accidental fire below 10% shield damage threshold
          return;
        }
        provokeFactionAndAllies(targetShip, allShips);
        applyPlayerShipReputationAction(targetShip, 'attack', REPUTATION_DELTAS_LOCAL.ATTACK_PROVOKE);
      }
    } else {
      // NPC-vs-NPC friendly fire check: ignore hits from same faction
      const targetFaction = getShipFactionName(targetShip);
      const parentFaction = getShipFactionName(parentShip);
      if (targetFaction && parentFaction && targetFaction === parentFaction) {
        return;
      }
    }

    if (!targetShip.data.isDisabled) {
      const maxShield = targetShip.data.maxShield || DEFAULT_MAX_SHIELD;
      const shieldsFullyRecovered = targetShip.data.retreatShieldsRecovered || (targetShip.data.shield >= maxShield - 0.01);

      if (targetShip.data.isRetreating) {
        if (isMerchantShip(targetShip) && targetShip.data.tradeState && targetShip.data.tradeState.plan) {
          // Retreating merchants stay committed to fleeing toward their destination
          return;
        }
        const energyReady = !targetShip.data.isEnergyRetreating || hasShipRecoveredEnergy(targetShip);
        const needsShields = !!targetShip.data.isShieldRetreating || !targetShip.data.isEnergyRetreating;
        const shieldsReady = !needsShields || shieldsFullyRecovered;
        if (energyReady && shieldsReady) {
          // Once shields (and >75% energy if energy-retreating) have recovered, if the ship is hit on the way to its leader
          // it will switch to fight whoever hit it instead of continuing to retreat.
          targetShip.data.isRetreating = false;
          targetShip.data.isShieldRetreating = false;
          targetShip.data.isEnergyRetreating = false;
          targetShip.data.retreatShieldsRecovered = false;
          targetShip.data.justRendezvoused = true;
          targetShip.data.aiState = 'COMBAT';
          targetShip.data.combatTarget = parentShip;
          targetShip.data.lastAttacker = parentShip;
          if (!targetShip.data.combatStrategy) {
            targetShip.data.combatStrategy = getRandomCombatStrategy();
          }
        } else {
          // If a ship is hit before its shields have recovered while retreating it will continue retreating.
          return;
        }
      } else {
        targetShip.data.combatTarget = parentShip;
        targetShip.data.lastAttacker = parentShip;
        if (!targetShip.data.combatStrategy) {
          targetShip.data.combatStrategy = getRandomCombatStrategy();
        }
        if (targetShip.data.aiState !== 'RETREAT') {
          targetShip.data.aiState = 'COMBAT';
        }
      }
    }
  }

  // Main screen click targeting: selects closest targetable ship or destination to clicked stage coordinates
  function selectClosestShipToStagePoint(clickX, clickY) {
    const candidateTargets = getAllTargets();
    if (candidateTargets.length === 0) return null;

    let closestShip = null;
    let closestDistSq = Infinity;

    for (let i = 0; i < candidateTargets.length; i++) {
      const s = candidateTargets[i];
      if (!s || !s.sprite || !s.data || s.data.isDestroyed) continue;
      const dx = s.sprite.x - clickX;
      const dy = s.sprite.y - clickY;
      const distSq = dx * dx + dy * dy;

      if (distSq < closestDistSq) {
        closestDistSq = distSq;
        closestShip = s;
      }
    }

    if (closestShip && closestShip.data) {
      currentTargetId = closestShip.data.id;
      hasClearedTarget = false;
    }
    return closestShip;
  }

  function onMainScreenClick(event) {
    if (isGamePaused || isLanded) return;
    if (!app || !app.canvas) return;
    const canvas = app.canvas;
    const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: canvas.width || viewportWidth, height: canvas.height || viewportHeight };
    const rectW = rect.width > 0 ? rect.width : (canvas.width || viewportWidth);
    const rectH = rect.height > 0 ? rect.height : (canvas.height || viewportHeight);
    const scaleX = (canvas.width || viewportWidth) / rectW;
    const scaleY = (canvas.height || viewportHeight) / rectH;

    let clickX, clickY;
    if (event.clientX != null && rect.left != null) {
      clickX = (event.clientX - rect.left) * scaleX;
      clickY = (event.clientY - rect.top) * scaleY;
    } else if (event.offsetX != null) {
      clickX = event.offsetX * scaleX;
      clickY = event.offsetY * scaleY;
    } else if (event.x != null) {
      clickX = event.x;
      clickY = event.y;
    } else {
      clickX = 0;
      clickY = 0;
    }

    const cam = getCameraOffset();
    return selectClosestShipToStagePoint(clickX - cam.x, clickY - cam.y);
  }

  // Radar screen click targeting: selects ship or destination whose dot is closest to clicked radar coordinates
  function selectClosestShipToRadarPoint(clickX, clickY) {
    const candidateTargets = getAllTargets();
    if (candidateTargets.length === 0 || !playerShip) return null;

    let closestShip = null;
    let closestDistSq = Infinity;

    for (let i = 0; i < candidateTargets.length; i++) {
      const s = candidateTargets[i];
      if (!s || !s.sprite || !s.data || s.data.isDestroyed) continue;
      const pos = getRadarDotPosition(s, playerShip);
      if (!pos) continue;

      const dx = pos.rx - clickX;
      const dy = pos.ry - clickY;
      const distSq = dx * dx + dy * dy;

      if (distSq < closestDistSq) {
        closestDistSq = distSq;
        closestShip = s;
      }
    }

    if (closestShip && closestShip.data) {
      currentTargetId = closestShip.data.id;
      hasClearedTarget = false;
    }
    return closestShip;
  }

  function onRadarScreenClick(event) {
    if (isGamePaused || isLanded) return;
    if (!radarCanvas || !playerShip) return;
    const width = radarCanvas.width || RADAR_CANVAS_SIZE;
    const height = radarCanvas.height || RADAR_CANVAS_SIZE;
    const rect = radarCanvas.getBoundingClientRect ? radarCanvas.getBoundingClientRect() : { left: 0, top: 0, width, height };
    const rectW = rect.width > 0 ? rect.width : width;
    const rectH = rect.height > 0 ? rect.height : height;
    const scaleX = width / rectW;
    const scaleY = height / rectH;

    let clickX, clickY;
    if (event.clientX != null && rect.left != null) {
      clickX = (event.clientX - rect.left) * scaleX;
      clickY = (event.clientY - rect.top) * scaleY;
    } else if (event.offsetX != null) {
      clickX = event.offsetX * scaleX;
      clickY = event.offsetY * scaleY;
    } else if (event.x != null) {
      clickX = event.x;
      clickY = event.y;
    } else {
      clickX = 0;
      clickY = 0;
    }

    // Only intercept clicks inside the circular radar scope (radius + 2px bezel);
    // clicks in transparent corners outside the circle fall through to space.
    const cx = width / 2;
    const cy = height / 2;
    const hitRadius = RADAR_RADIUS + 2;
    const dxCenter = clickX - cx;
    const dyCenter = clickY - cy;
    if (dxCenter * dxCenter + dyCenter * dyCenter > hitRadius * hitRadius) {
      return null;
    }

    if (event && typeof event.stopPropagation === 'function') {
      event.stopPropagation();
    }

    return selectClosestShipToRadarPoint(clickX, clickY);
  }

  let activePlanetTab = 'overview';

  function getPlanetMarketPrice(planet, goodId) {
    if (planet && planet.data && Array.isArray(planet.data.market)) {
      const item = planet.data.market.find((m) => m.goodId === goodId);
      if (item && item.price != null) return item.price;
    }
    const good = getGoodByIdLocal(goodId);
    return good && good.basePrice != null ? good.basePrice : 0;
  }

  function formatAvgPrice(val) {
    if (!Number.isFinite(val)) return '0';
    return Math.abs(val - Math.round(val)) < 0.05 ? String(Math.round(val)) : val.toFixed(1);
  }

  const OUTFIT_SELL_RATIO = 0.75;
  const SHIP_TRADE_IN_RATIO = 0.75;
  let selectedShipyardHullName = null;

  function getEngineDisplayName(engine) {
    if (!engine) return 'Engine';
    if (engine.displayName) return engine.displayName;
    return engine.name === 'turbo_thruster' ? 'Turbo Thruster' : 'Standard Thruster';
  }

  function getWeaponByIdLocal(weaponId) {
    if (!weaponId) return null;
    if (WEAPONS_DATA && WEAPONS_DATA[weaponId]) {
      return { id: weaponId, ...WEAPONS_DATA[weaponId], _ref: WEAPONS_DATA[weaponId] };
    }
    const keys = WEAPONS_DATA ? Object.keys(WEAPONS_DATA) : [];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const w = WEAPONS_DATA[k];
      if (w && (w.id === weaponId || w.name === weaponId)) {
        return { id: k, ...w, _ref: w };
      }
    }
    return null;
  }

  function getWeaponCanonicalId(weapon) {
    if (!weapon) return null;
    if (weapon.id && WEAPONS_DATA && WEAPONS_DATA[weapon.id]) return weapon.id;
    const keys = WEAPONS_DATA ? Object.keys(WEAPONS_DATA) : [];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const w = WEAPONS_DATA[k];
      if (w === weapon || (w && w.name === weapon.name)) return k;
    }
    return weapon.id || weapon.name || null;
  }

  function getEngineByNameLocal(engineName) {
    if (!engineName || !Array.isArray(ENGINES_DATA)) return null;
    return ENGINES_DATA.find((e) => e && (e.name === engineName || e.displayName === engineName)) || null;
  }

  function getStockEngineForHull() {
    return (Array.isArray(ENGINES_DATA) && ENGINES_DATA[0]) ? ENGINES_DATA[0] : null;
  }

  /**
   * Availability hook for planet Outfitters.
   * Currently returns all outfits, weapons, and engines everywhere;
   * designed to later enforce planet/faction/tech availability rules.
   */
  function getPlanetAvailableOutfits(planet) {
    const allOutfits = [];
    for (let i = 0; i < OUTFIT_DISPLAY_ORDER.length; i++) {
      const spec = getOutfitByIdLocal(OUTFIT_DISPLAY_ORDER[i]);
      if (spec) allOutfits.push(spec);
    }
    const extraOutfitKeys = OUTFITS_DATA ? Object.keys(OUTFITS_DATA) : [];
    for (let i = 0; i < extraOutfitKeys.length; i++) {
      const k = extraOutfitKeys[i];
      if (!OUTFIT_DISPLAY_ORDER.includes(k) && OUTFITS_DATA[k]) {
        allOutfits.push(OUTFITS_DATA[k]);
      }
    }

    const allWeapons = [];
    const weaponKeys = WEAPONS_DATA ? Object.keys(WEAPONS_DATA) : [];
    for (let i = 0; i < weaponKeys.length; i++) {
      const id = weaponKeys[i];
      const w = WEAPONS_DATA[id];
      if (w) allWeapons.push({ id, ...w, _ref: w });
    }

    const allEngines = Array.isArray(ENGINES_DATA) ? ENGINES_DATA.slice() : [];

    // Future-ready per-planet filter hooks (unused when undefined -> everything available)
    const pData = planet && planet.data ? planet.data : null;
    const outfitFilter = pData && Array.isArray(pData.availableOutfits) ? new Set(pData.availableOutfits) : null;
    const weaponFilter = pData && Array.isArray(pData.availableWeapons) ? new Set(pData.availableWeapons) : null;
    const engineFilter = pData && Array.isArray(pData.availableEngines) ? new Set(pData.availableEngines) : null;

    return {
      outfits: outfitFilter ? allOutfits.filter((o) => outfitFilter.has(o.id)) : allOutfits,
      weapons: weaponFilter ? allWeapons.filter((w) => weaponFilter.has(w.id)) : allWeapons,
      engines: engineFilter ? allEngines.filter((e) => engineFilter.has(e.name)) : allEngines,
    };
  }

  /**
   * Availability hook for planet Shipyards.
   * Currently returns all hulls everywhere sorted by stock purchase price ascending;
   * designed to later enforce planet/faction/tech availability rules.
   */
  function getPlanetAvailableShips(planet) {
    const pData = planet && planet.data ? planet.data : null;
    const shipFilter = pData && Array.isArray(pData.availableShips) ? new Set(pData.availableShips) : null;
    const list = (Array.isArray(HULLS_DATA) ? HULLS_DATA : []).filter((h) => !shipFilter || shipFilter.has(h.name));
    return list.slice().sort((a, b) => {
      const pa = getHullStockPrice(a);
      const pb = getHullStockPrice(b);
      if (pa !== pb) return pa - pb;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
  }

  function getOutfitSellPrice(outfitOrId) {
    const spec = typeof outfitOrId === 'string' ? getOutfitByIdLocal(outfitOrId) : outfitOrId;
    const price = spec && spec.price != null ? Number(spec.price) : 0;
    return Math.round(price * OUTFIT_SELL_RATIO);
  }

  function getWeaponSellPrice(weaponOrId) {
    const w = typeof weaponOrId === 'string' ? getWeaponByIdLocal(weaponOrId) : weaponOrId;
    const price = w && w.price != null ? Number(w.price) : 0;
    return Math.round(price * OUTFIT_SELL_RATIO);
  }

  function getEngineSwapCost(newEngine, ship = playerShip) {
    const hull = ship && ship.data ? ship.data.hull : null;
    const currentEngine = ship && ship.data ? ship.data.engine : null;
    const engineCount = hull ? (getEngineMounts(hull).length || 1) : 1;
    const buyPrice = Math.round(((newEngine && newEngine.price) || 0) * engineCount);
    const tradeIn = Math.round(((currentEngine && currentEngine.price) || 0) * engineCount * OUTFIT_SELL_RATIO);
    return {
      engineCount,
      buyPrice,
      tradeIn,
      netCost: buyPrice - tradeIn,
    };
  }

  function getShipTotalValue(ship = playerShip) {
    if (!ship || !ship.data) return 0;
    const data = ship.data;
    let total = 0;

    if (data.hull && data.hull.price != null) {
      total += Number(data.hull.price) || 0;
    }
    if (data.engine && data.engine.price != null) {
      const mounts = data.hull ? getEngineMounts(data.hull) : [null];
      const engineCount = Math.max(1, mounts.length);
      total += (Number(data.engine.price) || 0) * engineCount;
    }
    if (Array.isArray(data.weapons)) {
      for (let i = 0; i < data.weapons.length; i++) {
        const slot = data.weapons[i];
        if (slot && slot.weapon && slot.weapon.price != null) {
          total += Number(slot.weapon.price) || 0;
        }
      }
    }
    if (data.outfits && typeof data.outfits === 'object') {
      const keys = Object.keys(data.outfits);
      for (let i = 0; i < keys.length; i++) {
        const id = keys[i];
        const qty = Number(data.outfits[id]) || 0;
        if (qty <= 0) continue;
        const spec = getOutfitByIdLocal(id);
        if (spec && spec.price != null) {
          total += (Number(spec.price) || 0) * qty;
        }
      }
    }
    return Math.round(total);
  }

  function getShipTradeInValue(ship = playerShip) {
    return Math.round(getShipTotalValue(ship) * SHIP_TRADE_IN_RATIO);
  }

  function getHullStockStats(hull) {
    if (!hull) return null;
    const engine = getStockEngineForHull(hull);
    const engineMounts = getEngineMounts(hull);
    const engineCount = Math.max(1, engineMounts.length);
    const outfits = getDefaultOutfitsForHull(hull);
    const outfitStats = computeOutfitsStatsLocal(outfits);
    const weapons = getStockWeaponsForHull(hull);

    let weaponsMass = 0;
    let weaponsPrice = 0;
    for (let i = 0; i < weapons.length; i++) {
      const w = weapons[i] && weapons[i].weapon;
      if (w) {
        weaponsMass += Number(w.mass) || 0;
        weaponsPrice += Number(w.price) || 0;
      }
    }

    let outfitsPrice = 0;
    const outfitKeys = Object.keys(outfits);
    for (let i = 0; i < outfitKeys.length; i++) {
      const id = outfitKeys[i];
      const qty = Number(outfits[id]) || 0;
      const spec = getOutfitByIdLocal(id);
      if (spec && qty > 0 && spec.price != null) {
        outfitsPrice += (Number(spec.price) || 0) * qty;
      }
    }

    const enginesMass = engine ? (Number(engine.mass) || 0) * engineCount : 0;
    const enginesPrice = engine ? (Number(engine.price) || 0) * engineCount : 0;
    const totalThrust = engine ? (Number(engine.thrust) || 0) * engineCount : 0;
    const totalMass = (Number(hull.mass) || 0) + enginesMass + outfitStats.mass + weaponsMass;
    const massLimit = hull.massLimit != null
      ? Number(hull.massLimit)
      : (totalMass + (hull.cargoCapacity != null ? Number(hull.cargoCapacity) : 0));
    const cargoCapacity = Math.max(0, massLimit - totalMass);
    const accel = totalMass > 0 ? (totalThrust * 1000) / totalMass : 0;
    const maxSpeed = accel * ACCEL_LIMIT;
    const stockPrice = Math.round((Number(hull.price) || 0) + enginesPrice + outfitsPrice + weaponsPrice);

    return {
      hull,
      engine,
      engineCount,
      outfits,
      weapons,
      outfitStats,
      totalThrust,
      totalMass,
      massLimit,
      cargoCapacity,
      accel,
      maxSpeed,
      maxShield: outfitStats.maxShield,
      maxEnergy: outfitStats.maxEnergy,
      energyGeneration: outfitStats.energyGeneration,
      maxJumpFuel: outfitStats.maxJumpFuel,
      hasJumpDrive: outfitStats.hasJumpDrive,
      stockPrice,
    };
  }

  function getHullStockPrice(hull) {
    const stats = getHullStockStats(hull);
    return stats ? stats.stockPrice : 0;
  }

  function findOpenHardpointForWeapon(ship, weapon) {
    if (!ship || !ship.data || !ship.data.hull || !Array.isArray(ship.data.hull.hardpoints)) {
      return null;
    }
    const hardpoints = ship.data.hull.hardpoints;
    const installed = Array.isArray(ship.data.weapons) ? ship.data.weapons : [];

    for (let i = 0; i < hardpoints.length; i++) {
      const hp = hardpoints[i];
      const occupied = installed.some((slot) => {
        if (!slot || !slot.hardpoint) return false;
        if (slot.hardpoint === hp) return true;
        if (slot.hardpoint.location && hp.location) {
          return slot.hardpoint.location.x === hp.location.x && slot.hardpoint.location.y === hp.location.y;
        }
        return false;
      });
      if (!occupied && canMountWeaponOnHardpointLocal(weapon, hp)) {
        return hp;
      }
    }
    return null;
  }

  function hullHasCompatibleHardpoint(hull, weapon) {
    if (!hull || !Array.isArray(hull.hardpoints)) return false;
    for (let i = 0; i < hull.hardpoints.length; i++) {
      if (canMountWeaponOnHardpointLocal(weapon, hull.hardpoints[i])) return true;
    }
    return false;
  }

  function formatOutfitSpecsShort(spec) {
    if (!spec) return '';
    const parts = [];
    if (spec.enablesJump) parts.push('Wormhole jumps');
    if (spec.fuelCapacity) parts.push(`+${spec.fuelCapacity} fuel cap`);
    if (spec.energyGeneration) parts.push(`+${spec.energyGeneration} W`);
    if (spec.energyCapacity) {
      const kJ = spec.energyCapacity / 1000;
      parts.push(`+${kJ % 1 === 0 ? kJ : kJ.toFixed(1)} kJ cap`);
    }
    if (spec.shieldCapacity) parts.push(`+${spec.shieldCapacity} kJ shield`);
    if (spec.shieldRegenRate) parts.push(`+${spec.shieldRegenRate} kJ/s`);
    if (spec.mass != null) parts.push(`${spec.mass.toLocaleString()} kg`);
    return parts.join(' • ');
  }

  function buyOutfit(planet, outfitId, quantity = 1) {
    const targetPlanet = planet || currentLandedPlanet;
    if (!targetPlanet || !targetPlanet.data || !playerShip || !playerShip.data) {
      return { ok: false, reason: 'invalid' };
    }
    const qty = Math.floor(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return { ok: false, reason: 'quantity' };
    }
    const avail = getPlanetAvailableOutfits(targetPlanet);
    const spec = avail.outfits.find((o) => o && o.id === outfitId);
    if (!spec) {
      return { ok: false, reason: 'unavailable' };
    }

    if (!playerShip.data.outfits || typeof playerShip.data.outfits !== 'object') {
      playerShip.data.outfits = {};
    }
    const currentQty = Number(playerShip.data.outfits[outfitId]) || 0;
    if (spec.maxPerShip != null && currentQty + qty > spec.maxPerShip) {
      showGameNotification(`Maximum ${spec.maxPerShip} ${spec.name} allowed per ship.`);
      return { ok: false, reason: 'max_installed' };
    }

    const unitPrice = Number(spec.price) || 0;
    const totalCost = unitPrice * qty;
    const credits = playerShip.data.credits != null ? playerShip.data.credits : 0;
    if (credits < 0) {
      showGameNotification('You cannot purchase outfits while in debt.');
      return { ok: false, reason: 'debt' };
    }
    if (credits < totalCost) {
      showGameNotification(`Not enough credits to purchase ${spec.name}.`);
      return { ok: false, reason: 'credits' };
    }

    const addedMass = (Number(spec.mass) || 0) * qty;
    const availableMass = getShipAvailableMass(playerShip);
    if (addedMass > availableMass) {
      showGameNotification(`Not enough mass capacity for ${spec.name} (needs ${Math.round(addedMass).toLocaleString()} kg, ${Math.round(availableMass).toLocaleString()} kg free).`);
      return { ok: false, reason: 'mass_limit', requiredMass: addedMass, availableMass };
    }

    playerShip.data.credits = credits - totalCost;
    playerShip.data.outfits[outfitId] = currentQty + qty;
    recalculateShipPhysics(playerShip);
    updatePlayerStatusUI();
    if (activePauseTab === 'ship') {
      renderPauseShipInfo();
    }
    if (currentLandedPlanet === targetPlanet) {
      renderPlanetModal();
    }
    return { ok: true, outfitId, quantity: qty, totalCost, credits: playerShip.data.credits };
  }

  function sellOutfit(planet, outfitId, quantity = 1) {
    const targetPlanet = planet || currentLandedPlanet;
    if (!targetPlanet || !targetPlanet.data || !playerShip || !playerShip.data || !playerShip.data.outfits) {
      return { ok: false, reason: 'invalid' };
    }
    const qty = Math.floor(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return { ok: false, reason: 'quantity' };
    }
    const currentQty = Number(playerShip.data.outfits[outfitId]) || 0;
    if (currentQty < qty) {
      return { ok: false, reason: 'not_installed' };
    }
    const spec = getOutfitByIdLocal(outfitId);
    if (!spec) {
      return { ok: false, reason: 'invalid' };
    }

    const unitRevenue = getOutfitSellPrice(spec);
    const totalRevenue = unitRevenue * qty;
    playerShip.data.credits = (playerShip.data.credits != null ? playerShip.data.credits : 0) + totalRevenue;
    const remaining = currentQty - qty;
    if (remaining <= 0) {
      delete playerShip.data.outfits[outfitId];
    } else {
      playerShip.data.outfits[outfitId] = remaining;
    }

    recalculateShipPhysics(playerShip);
    updatePlayerStatusUI();
    if (activePauseTab === 'ship') {
      renderPauseShipInfo();
    }
    if (currentLandedPlanet === targetPlanet) {
      renderPlanetModal();
    }
    return { ok: true, outfitId, quantity: qty, totalRevenue, credits: playerShip.data.credits };
  }

  function buyWeapon(planet, weaponId) {
    const targetPlanet = planet || currentLandedPlanet;
    if (!targetPlanet || !targetPlanet.data || !playerShip || !playerShip.data) {
      return { ok: false, reason: 'invalid' };
    }
    const avail = getPlanetAvailableOutfits(targetPlanet);
    const entry = avail.weapons.find((w) => w && w.id === weaponId);
    if (!entry) {
      return { ok: false, reason: 'unavailable' };
    }
    const weaponRef = entry._ref || WEAPONS_DATA[weaponId] || entry;
    const openHp = findOpenHardpointForWeapon(playerShip, weaponRef);
    if (!openHp) {
      const compatible = hullHasCompatibleHardpoint(playerShip.data.hull, weaponRef);
      if (!compatible) {
        showGameNotification(`${entry.name} requires a compatible hardpoint.`);
        return { ok: false, reason: 'incompatible_hardpoint' };
      }
      showGameNotification('No open compatible hardpoint available. Sell a weapon first.');
      return { ok: false, reason: 'no_hardpoint' };
    }

    const totalCost = Number(entry.price) || 0;
    const credits = playerShip.data.credits != null ? playerShip.data.credits : 0;
    if (credits < 0) {
      showGameNotification('You cannot purchase weapons while in debt.');
      return { ok: false, reason: 'debt' };
    }
    if (credits < totalCost) {
      showGameNotification(`Not enough credits to purchase ${entry.name}.`);
      return { ok: false, reason: 'credits' };
    }

    const addedMass = Number(weaponRef.mass) || 0;
    const availableMass = getShipAvailableMass(playerShip);
    if (addedMass > availableMass) {
      showGameNotification(`Not enough mass capacity for ${entry.name} (needs ${Math.round(addedMass).toLocaleString()} kg, ${Math.round(availableMass).toLocaleString()} kg free).`);
      return { ok: false, reason: 'mass_limit', requiredMass: addedMass, availableMass };
    }

    playerShip.data.credits = credits - totalCost;
    if (!Array.isArray(playerShip.data.weapons)) {
      playerShip.data.weapons = [];
    }
    playerShip.data.weapons.push({
      weapon: weaponRef,
      hardpoint: openHp,
      lastFired: -Infinity,
      turretLocalRotation: 0,
      turretWorldRotation: 0,
      turretInRange: false,
      turretSprite: null,
    });

    rebuildPlayerShipVisuals();
    if (currentLandedPlanet === targetPlanet) {
      renderPlanetModal();
    }
    return { ok: true, weaponId, totalCost, credits: playerShip.data.credits };
  }

  function sellWeapon(planet, weaponId) {
    const targetPlanet = planet || currentLandedPlanet;
    if (!targetPlanet || !targetPlanet.data || !playerShip || !playerShip.data || !Array.isArray(playerShip.data.weapons)) {
      return { ok: false, reason: 'invalid' };
    }
    const targetWeapon = getWeaponByIdLocal(weaponId);
    if (!targetWeapon) {
      return { ok: false, reason: 'invalid' };
    }
    let idx = -1;
    for (let i = playerShip.data.weapons.length - 1; i >= 0; i--) {
      const slot = playerShip.data.weapons[i];
      if (!slot || !slot.weapon) continue;
      if (getWeaponCanonicalId(slot.weapon) === targetWeapon.id) {
        idx = i;
        break;
      }
    }
    if (idx === -1) {
      return { ok: false, reason: 'not_installed' };
    }

    const totalRevenue = getWeaponSellPrice(targetWeapon);
    playerShip.data.weapons.splice(idx, 1);
    playerShip.data.credits = (playerShip.data.credits != null ? playerShip.data.credits : 0) + totalRevenue;

    rebuildPlayerShipVisuals();
    if (currentLandedPlanet === targetPlanet) {
      renderPlanetModal();
    }
    return { ok: true, weaponId: targetWeapon.id, totalRevenue, credits: playerShip.data.credits };
  }

  function buyEngine(planet, engineName) {
    const targetPlanet = planet || currentLandedPlanet;
    if (!targetPlanet || !targetPlanet.data || !playerShip || !playerShip.data) {
      return { ok: false, reason: 'invalid' };
    }
    const avail = getPlanetAvailableOutfits(targetPlanet);
    const newEngine = avail.engines.find((e) => e && e.name === engineName);
    if (!newEngine) {
      return { ok: false, reason: 'unavailable' };
    }
    if (playerShip.data.engine && playerShip.data.engine.name === newEngine.name) {
      return { ok: false, reason: 'already_installed' };
    }

    const swap = getEngineSwapCost(newEngine, playerShip);
    const credits = playerShip.data.credits != null ? playerShip.data.credits : 0;
    if (credits < 0) {
      showGameNotification('You cannot purchase engines while in debt.');
      return { ok: false, reason: 'debt' };
    }
    if (credits < swap.netCost) {
      showGameNotification(`Not enough credits to install ${getEngineDisplayName(newEngine)}.`);
      return { ok: false, reason: 'credits', netCost: swap.netCost };
    }

    const currentEngineMass = (playerShip.data.engine && playerShip.data.engine.mass != null) ? Number(playerShip.data.engine.mass) : 0;
    const newEngineMass = newEngine.mass != null ? Number(newEngine.mass) : 0;
    const massDelta = (newEngineMass - currentEngineMass) * swap.engineCount;
    const availableMass = getShipAvailableMass(playerShip);
    if (massDelta > 0 && massDelta > availableMass) {
      showGameNotification(`Not enough mass capacity to install ${getEngineDisplayName(newEngine)} (needs +${Math.round(massDelta).toLocaleString()} kg, ${Math.round(availableMass).toLocaleString()} kg free).`);
      return { ok: false, reason: 'mass_limit', requiredMass: massDelta, availableMass };
    }

    playerShip.data.credits = credits - swap.netCost;
    playerShip.data.engine = newEngine;
    if (engineSelect) {
      engineSelect.value = newEngine.name;
    }
    if (pauseDebugEngineSelect) {
      pauseDebugEngineSelect.value = newEngine.name;
    }

    rebuildPlayerShipVisuals();
    if (currentLandedPlanet === targetPlanet) {
      renderPlanetModal();
    }
    return { ok: true, engineName: newEngine.name, ...swap, credits: playerShip.data.credits };
  }

  function buyShip(planet, hullName) {
    const targetPlanet = planet || currentLandedPlanet;
    if (!targetPlanet || !targetPlanet.data || !playerShip || !playerShip.data) {
      return { ok: false, reason: 'invalid' };
    }
    const availShips = getPlanetAvailableShips(targetPlanet);
    const hull = availShips.find((h) => h && h.name === hullName);
    if (!hull) {
      return { ok: false, reason: 'unavailable' };
    }

    const stock = getHullStockStats(hull);
    const currentCargoMass = getShipCargoMass(playerShip);
    const newCargoCap = stock ? stock.cargoCapacity : 0;
    if (currentCargoMass > newCargoCap) {
      showGameNotification(`Sell excess cargo first (${Math.round(currentCargoMass)} kg exceeds ${hull.name}'s ${newCargoCap} kg hold).`);
      return { ok: false, reason: 'cargo_overflow', currentCargoMass, cargoCapacity: newCargoCap };
    }

    const shipPrice = stock.stockPrice;
    const tradeIn = getShipTradeInValue(playerShip);
    const netCost = shipPrice - tradeIn;
    const credits = playerShip.data.credits != null ? playerShip.data.credits : 0;
    if (credits < 0) {
      showGameNotification('You cannot purchase ships while in debt.');
      return { ok: false, reason: 'debt' };
    }
    if (credits < netCost) {
      showGameNotification(`Not enough credits to purchase the ${hull.name}.`);
      return { ok: false, reason: 'credits', shipPrice, tradeIn, netCost, credits };
    }

    playerShip.data.credits = credits - netCost;
    playerShip.data.hull = hull;
    playerShip.data.engine = stock.engine;
    playerShip.data.weapons = stock.weapons;
    playerShip.data.outfits = { ...stock.outfits };

    const newMaxArmor = hull.armor != null ? hull.armor : 10;
    playerShip.data.hullHealth = newMaxArmor;
    playerShip.data.maxHullHealth = newMaxArmor;
    playerShip.data.armor = newMaxArmor;
    playerShip.data.maxArmor = newMaxArmor;
    playerShip.data.isDisabled = false;
    playerShip.data.shieldHitTimer = 0;
    playerShip.data.shieldDownDelay = 0;
    playerShip.data.shield = stock.maxShield;
    playerShip.data.energy = stock.maxEnergy;
    playerShip.data.jumpFuel = stock.maxJumpFuel;

    if (bodySelect) {
      bodySelect.value = hull.name;
    }
    if (pauseDebugBodySelect) {
      pauseDebugBodySelect.value = hull.name;
    }
    if (engineSelect && stock.engine) {
      engineSelect.value = stock.engine.name;
    }
    if (pauseDebugEngineSelect && stock.engine) {
      pauseDebugEngineSelect.value = stock.engine.name;
    }

    rebuildPlayerShipVisuals();
    showGameNotification(`Purchased ${hull.name} (${hull.hullClass || 'Ship'})!`);
    if (currentLandedPlanet === targetPlanet) {
      renderPlanetModal();
    }
    return { ok: true, hullName: hull.name, shipPrice, tradeIn, netCost, credits: playerShip.data.credits };
  }

  function hireEscort(planet, hullName) {
    const targetPlanet = planet || currentLandedPlanet;
    if (!targetPlanet || !targetPlanet.data || !playerShip || !playerShip.data) {
      return { ok: false, reason: 'invalid' };
    }
    const availShips = getPlanetAvailableShips(targetPlanet);
    const hull = availShips.find((h) => h && h.name === hullName);
    if (!hull) {
      return { ok: false, reason: 'unavailable' };
    }

    const stock = getHullStockStats(hull);
    const hireFee = getEscortHireCost(hull);
    const dailyShipFee = Math.round(stock.stockPrice * ESCORT_DAILY_FEE_RATIO);
    const dailyCrewWage = getHullCrew(hull) * CREW_DAILY_WAGE;
    const credits = playerShip.data.credits != null ? playerShip.data.credits : 0;
    if (credits < 0) {
      showGameNotification('You cannot hire escorts while in debt.');
      return { ok: false, reason: 'debt', hireFee };
    }
    if (credits < hireFee) {
      showGameNotification(`Not enough credits to hire a ${hull.name} escort (need ${hireFee.toLocaleString()} cr).`);
      return { ok: false, reason: 'credits', hireFee, credits };
    }

    playerShip.data.credits = credits - hireFee;
    const rec = createHiredEscortRecord(playerShip, hull, currentSystemId, targetPlanet.data.name);
    if (!rec) {
      playerShip.data.credits = credits;
      return { ok: false, reason: 'invalid' };
    }

    updatePlayerStatusUI();
    showGameNotification(`Hired ${rec.shipName} (${hull.name}) for ${hireFee.toLocaleString()} cr (${(dailyShipFee + dailyCrewWage).toLocaleString()} cr/day).`);
    if (currentLandedPlanet === targetPlanet) {
      renderPlanetModal();
    }
    return {
      ok: true,
      escortId: rec.id,
      escortRecord: rec,
      hireFee,
      dailyShipFee,
      dailyCrewWage,
      totalDailyCost: dailyShipFee + dailyCrewWage,
      credits: playerShip.data.credits,
    };
  }

  function dismissEscort(escortId, planet = null) {
    const targetPlanet = planet || currentLandedPlanet;
    if (escortId == null || !playerShip || !playerShip.data) {
      return { ok: false, reason: 'invalid' };
    }
    const escorts = getFleetEscortsForLeader(playerShip.data.id, null, true);
    const target = escorts.find((e) => (e.data ? e.data.id : e.id) === escortId);
    if (!target) {
      return { ok: false, reason: 'not_found' };
    }
    // Transfer any cargo onboard the dismissed escort into remaining fleet space if possible
    const remainingEscorts = escorts.filter((e) => e !== target);
    const cargoMap = getEntityCargoMap(target);
    if (cargoMap) {
      const keys = Object.keys(cargoMap);
      for (let i = 0; i < keys.length; i++) {
        const entry = cargoMap[keys[i]];
        if (!entry || entry.quantity <= 0) continue;
        const unitMass = entry.unitMass != null ? entry.unitMass : 0;
        const moved = loadCargoIntoFleet(
          playerShip,
          remainingEscorts,
          entry.goodId || keys[i],
          entry.name || keys[i],
          unitMass,
          entry.quantity,
          entry.avgPrice || 0
        );
        entry.quantity -= moved;
        if (entry.quantity <= 0) delete cargoMap[keys[i]];
      }
      syncEntityCargoPhysics(target);
    }

    const name = abandonEscortFromFleet(target);
    organizeFleets([playerShip, ...ships]);
    updatePlayerStatusUI();
    showGameNotification(`Dismissed ${name} from your fleet.`);
    if (currentLandedPlanet && (!targetPlanet || currentLandedPlanet === targetPlanet)) {
      renderPlanetModal();
    }
    return { ok: true, escortId, shipName: name };
  }

  function setPlanetTab(tabName) {
    const validTabs = ['overview', 'trade', 'outfitter', 'shipyard', 'escorts', 'bar'];
    const normalized = validTabs.includes(tabName) ? tabName : 'overview';
    activePlanetTab = normalized;

    const tabIds = {
      overview: ['planet-tab-overview', 'planet-panel-overview'],
      trade: ['planet-tab-trade', 'planet-panel-trade'],
      outfitter: ['planet-tab-outfitter', 'planet-panel-outfitter'],
      shipyard: ['planet-tab-shipyard', 'planet-panel-shipyard'],
      escorts: ['planet-tab-escorts', 'planet-panel-escorts'],
      bar: ['planet-tab-bar', 'planet-panel-bar'],
    };

    for (let i = 0; i < validTabs.length; i++) {
      const t = validTabs[i];
      const [btnId, panelId] = tabIds[t];
      const btn = document.getElementById(btnId);
      const panel = document.getElementById(panelId);
      const isActive = (normalized === t);
      if (btn && btn.classList) {
        if (isActive) btn.classList.add('active');
        else btn.classList.remove('active');
      }
      if (panel && panel.classList) {
        if (isActive) panel.classList.remove('hidden');
        else panel.classList.add('hidden');
      }
    }

    if (currentLandedPlanet) {
      renderPlanetModal();
    }
  }

  function buyCargo(planet, goodId, quantity = 1) {
    const targetPlanet = planet || currentLandedPlanet;
    if (!targetPlanet || !targetPlanet.data || !playerShip || !playerShip.data) {
      return { ok: false, reason: 'invalid' };
    }
    const qty = Math.floor(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return { ok: false, reason: 'quantity' };
    }
    const market = Array.isArray(targetPlanet.data.market) ? targetPlanet.data.market : [];
    const marketItem = market.find((m) => m.goodId === goodId);
    if (!marketItem || marketItem.quantity < qty) {
      return { ok: false, reason: 'stock' };
    }
    const good = getGoodByIdLocal(goodId);
    const unitMass = good && good.unitMass != null ? good.unitMass : 0;
    const goodName = good && good.name ? good.name : goodId;
    const unitPrice = marketItem.price;
    const totalCost = unitPrice * qty;

    const credits = playerShip.data.credits != null ? playerShip.data.credits : 0;
    if (credits < 0) {
      showGameNotification('You cannot purchase cargo while in debt.');
      return { ok: false, reason: 'debt' };
    }
    if (credits < totalCost) {
      showGameNotification('Not enough credits to purchase this cargo.');
      return { ok: false, reason: 'credits' };
    }

    const fleetEscorts = getFleetEscortsForLeader(playerShip.data.id, currentSystemId, true);
    const freeSpace = getFleetFreeCargoSpace(playerShip, fleetEscorts);
    if (unitMass * qty > freeSpace) {
      showGameNotification('Not enough cargo space available.');
      return { ok: false, reason: 'capacity' };
    }

    const loaded = loadCargoIntoFleet(playerShip, fleetEscorts, goodId, goodName, unitMass, qty, unitPrice);
    if (loaded < qty) {
      // Roll back if per-ship packing couldn't fit all units cleanly
      if (loaded > 0) unloadCargoFromFleet(playerShip, fleetEscorts, goodId, loaded);
      showGameNotification('Not enough cargo space available.');
      return { ok: false, reason: 'capacity' };
    }

    playerShip.data.credits = credits - totalCost;
    marketItem.quantity -= qty;

    const pooledEntry = getFleetCargoEntries(playerShip, fleetEscorts).find((e) => e.goodId === goodId);
    const newAvg = pooledEntry ? pooledEntry.avgPrice : unitPrice;

    recalculateShipPhysics(playerShip);
    updatePlayerStatusUI();
    if (currentLandedPlanet === targetPlanet) {
      renderPlanetModal();
    }
    return { ok: true, goodId, quantity: qty, unitPrice, totalCost, avgPrice: newAvg };
  }

  function sellCargo(planet, goodId, quantity = 1) {
    const targetPlanet = planet || currentLandedPlanet;
    if (!targetPlanet || !targetPlanet.data || !playerShip || !playerShip.data) {
      return { ok: false, reason: 'invalid' };
    }
    const qty = Math.floor(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return { ok: false, reason: 'quantity' };
    }
    const fleetEscorts = getFleetEscortsForLeader(playerShip.data.id, currentSystemId, true);
    const pooledEntry = getFleetCargoEntries(playerShip, fleetEscorts).find((e) => e.goodId === goodId);
    if (!pooledEntry || pooledEntry.quantity < qty) {
      return { ok: false, reason: 'inventory' };
    }

    const unitPrice = getPlanetMarketPrice(targetPlanet, goodId);
    const totalRevenue = unitPrice * qty;
    const { removedQty, totalCostBasis } = unloadCargoFromFleet(playerShip, fleetEscorts, goodId, qty);
    if (removedQty <= 0) {
      return { ok: false, reason: 'inventory' };
    }
    const actualRevenue = unitPrice * removedQty;
    const profit = actualRevenue - totalCostBasis;

    playerShip.data.credits = (playerShip.data.credits != null ? playerShip.data.credits : 0) + actualRevenue;

    if (!Array.isArray(targetPlanet.data.market)) {
      targetPlanet.data.market = [];
    }
    let marketItem = targetPlanet.data.market.find((m) => m.goodId === goodId);
    if (marketItem) {
      marketItem.quantity += removedQty;
    } else {
      targetPlanet.data.market.push({ goodId, price: unitPrice, quantity: removedQty });
    }

    recalculateShipPhysics(playerShip);
    updatePlayerStatusUI();
    if (currentLandedPlanet === targetPlanet) {
      renderPlanetModal();
    }
    return { ok: true, goodId, quantity: removedQty, unitPrice, totalRevenue: actualRevenue, profit };
  }

  function refuelShip(planet) {
    const targetPlanet = planet || currentLandedPlanet;
    if (!targetPlanet || !targetPlanet.data || !playerShip || !playerShip.data) {
      return { ok: false, reason: 'invalid' };
    }
    if (targetPlanet.data.settled !== true) {
      showGameNotification('Refueling is only available on settled planets.');
      return { ok: false, reason: 'unsettled' };
    }

    const credits = playerShip.data.credits != null ? playerShip.data.credits : 0;
    if (credits < 0) {
      showGameNotification('You cannot purchase jump fuel while in debt.');
      return { ok: false, reason: 'debt' };
    }

    const fuelPrice = targetPlanet.data.fuelPrice != null ? targetPlanet.data.fuelPrice : DEFAULT_FUEL_PRICE;
    const currentFuel = Math.round(playerShip.data.jumpFuel != null ? playerShip.data.jumpFuel : 0);
    const maxFuel = Math.max(0, Math.round(playerShip.data.maxJumpFuel != null ? playerShip.data.maxJumpFuel : 0));

    let refueledPlayer = false;
    if (maxFuel > 0 && currentFuel < maxFuel) {
      if (credits < fuelPrice) {
        showGameNotification('Not enough credits to purchase jump fuel.');
        return { ok: false, reason: 'credits' };
      }
      playerShip.data.credits = credits - fuelPrice;
      playerShip.data.jumpFuel = Math.min(maxFuel, currentFuel + 1);
      refueledPlayer = true;
    }

    // Also top up any escorts needing fuel at the fleet leader's expense
    const fleetEscorts = getFleetEscortsForLeader(playerShip.data.id, currentSystemId, true);
    const escortRefuel = refuelFleetEscortsOnPlanet(playerShip, fleetEscorts, targetPlanet.data);

    if (!refueledPlayer && escortRefuel.refueledUnits === 0) {
      if (maxFuel <= 0) {
        showGameNotification('Your ship has no Jump Fuel Cells installed.');
        return { ok: false, reason: 'no_capacity' };
      }
      return { ok: false, reason: 'full' };
    }

    updatePlayerStatusUI();
    if (currentLandedPlanet === targetPlanet) {
      renderPlanetModal();
    }
    return {
      ok: true,
      fuelPrice,
      jumpFuel: playerShip.data.jumpFuel,
      escortFuelRefueled: escortRefuel.refueledUnits,
      credits: playerShip.data.credits,
    };
  }

  function renderPlanetModal() {
    const planet = currentLandedPlanet;
    if (!planet || !planet.data || !playerShip || !playerShip.data) return;

    const credits = Math.round(playerShip.data.credits != null ? playerShip.data.credits : 0);
    const inDebt = credits < 0;
    const fleetEscorts = getFleetEscortsForLeader(playerShip.data.id, currentSystemId, true);
    const cargoMass = getFleetCargoMass(playerShip, fleetEscorts);
    const cargoCapacity = getFleetCargoCapacity(playerShip, fleetEscorts);
    const remainingMass = getFleetFreeCargoSpace(playerShip, fleetEscorts);
    const currentFuel = Math.round(playerShip.data.jumpFuel != null ? playerShip.data.jumpFuel : 0);
    const maxFuel = Math.max(0, Math.round(playerShip.data.maxJumpFuel != null ? playerShip.data.maxJumpFuel : 0));

    const settledBadge = document.getElementById('planet-settled-badge');
    const creditsEl = document.getElementById('trade-player-credits');
    const cargoUsageEl = document.getElementById('trade-cargo-usage');
    const fuelStatusEl = document.getElementById('planet-fuel-status');
    const refuelBtn = document.getElementById('planet-refuel-btn');

    if (settledBadge) {
      if (planet.data.settled) {
        settledBadge.textContent = 'SETTLED PORT';
        settledBadge.className = 'planet-settled-badge settled';
      } else {
        settledBadge.textContent = 'UNSETTLED WORLD';
        settledBadge.className = 'planet-settled-badge unsettled';
      }
    }
    if (creditsEl) {
      creditsEl.textContent = `${credits.toLocaleString()} cr`;
      if (creditsEl.style) creditsEl.style.color = inDebt ? '#f87171' : '#fbbf24';
    }
    if (cargoUsageEl) {
      const fleetSuffix = fleetEscorts.length > 0 ? ' (Fleet)' : '';
      cargoUsageEl.textContent = `${Math.round(cargoMass).toLocaleString()} / ${Math.round(cargoCapacity).toLocaleString()} kg${fleetSuffix}`;
    }
    if (fuelStatusEl) fuelStatusEl.textContent = `${currentFuel} / ${maxFuel}`;

    if (refuelBtn) {
      if (planet.data.settled) {
        const fuelPrice = planet.data.fuelPrice != null ? planet.data.fuelPrice : DEFAULT_FUEL_PRICE;
        const escortsNeedFuel = fleetEscorts.some((e) => {
          const es = e.data ? e.data : e;
          return es.hasJumpDrive && (Math.round(es.jumpFuel || 0) < Math.round(es.maxJumpFuel || 0));
        });
        refuelBtn.classList.remove('hidden');
        if (maxFuel <= 0 && !escortsNeedFuel) {
          refuelBtn.textContent = 'Refuel (No Fuel Cells)';
          refuelBtn.disabled = true;
        } else if (currentFuel >= maxFuel && !escortsNeedFuel) {
          refuelBtn.textContent = `Refuel (Full — ${fuelPrice} cr)`;
          refuelBtn.disabled = true;
        } else {
          refuelBtn.textContent = currentFuel < maxFuel
            ? `Refuel (+1 Fuel — ${fuelPrice} cr)`
            : `Refuel Fleet (${fuelPrice} cr/unit)`;
          refuelBtn.disabled = inDebt || credits < fuelPrice;
        }
      } else {
        refuelBtn.classList.add('hidden');
        refuelBtn.disabled = true;
      }
    }

    // Render left column: Planet Market
    const planetListEl = document.getElementById('trade-planet-list');
    if (planetListEl) {
      planetListEl.innerHTML = '';
      const market = Array.isArray(planet.data.market) ? planet.data.market : [];
      if (market.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'trade-empty-msg';
        empty.textContent = 'No goods available at this location.';
        planetListEl.appendChild(empty);
      } else {
        for (const item of market) {
          const good = getGoodByIdLocal(item.goodId);
          const name = good ? good.name : item.goodId;
          const unitMass = good && good.unitMass != null ? good.unitMass : 0;
          const maxAffordable = inDebt ? 0 : (item.price > 0 ? Math.floor(credits / item.price) : item.quantity);
          // Compute exact max units packable across lead ship + escorts
          let maxByMass = item.quantity;
          if (unitMass > 0) {
            const members = [playerShip, ...fleetEscorts];
            let fitTotal = 0;
            for (let m = 0; m < members.length; m++) {
              const mFree = Math.max(0, getEntityCargoCapacity(members[m]) - getEntityCargoMass(members[m]));
              fitTotal += Math.floor(mFree / unitMass);
            }
            maxByMass = fitTotal;
          }
          const maxBuy = Math.max(0, Math.min(item.quantity, maxAffordable, maxByMass));

          const row = document.createElement('div');
          row.className = 'trade-row';

          const info = document.createElement('div');
          info.className = 'trade-row-info';

          const titleEl = document.createElement('div');
          titleEl.className = 'trade-good-name';
          titleEl.textContent = `${name} (${unitMass} kg)`;

          const meta = document.createElement('div');
          meta.className = 'trade-good-meta';

          const priceSpan = document.createElement('span');
          priceSpan.className = 'trade-price-tag';
          priceSpan.textContent = `${item.price.toLocaleString()} cr`;

          const rating = getGalacticPriceRatingLocal(good || item.goodId, item.price);
          const ratingBadge = document.createElement('span');
          ratingBadge.className = `price-rating-badge price-rating-${rating.tier}`;
          ratingBadge.textContent = rating.label;
          if (good && good.basePrice != null) {
            ratingBadge.title = `Galactic standard: ~${good.basePrice.toLocaleString()} cr`;
          }

          const qtySpan = document.createElement('span');
          qtySpan.textContent = `Avail: ${item.quantity}`;

          meta.appendChild(priceSpan);
          meta.appendChild(ratingBadge);
          meta.appendChild(qtySpan);
          info.appendChild(titleEl);
          info.appendChild(meta);

          const actions = document.createElement('div');
          actions.className = 'trade-row-actions';

          const buyOneBtn = document.createElement('button');
          buyOneBtn.type = 'button';
          buyOneBtn.className = 'trade-btn';
          buyOneBtn.textContent = 'Buy 1';
          buyOneBtn.disabled = maxBuy < 1;
          buyOneBtn.addEventListener('click', (event) => {
            if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
            buyCargo(planet, item.goodId, 1);
          });

          const buyMaxBtn = document.createElement('button');
          buyMaxBtn.type = 'button';
          buyMaxBtn.className = 'trade-btn';
          buyMaxBtn.textContent = 'Max';
          buyMaxBtn.disabled = maxBuy < 1;
          buyMaxBtn.addEventListener('click', (event) => {
            if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
            if (maxBuy > 0) buyCargo(planet, item.goodId, maxBuy);
          });

          actions.appendChild(buyOneBtn);
          actions.appendChild(buyMaxBtn);
          row.appendChild(info);
          row.appendChild(actions);
          planetListEl.appendChild(row);
        }
      }
    }

    // Render right column: Player / Fleet Pooled Inventory with average paid price & profit/loss indicator
    const playerListEl = document.getElementById('trade-player-list');
    if (playerListEl) {
      playerListEl.innerHTML = '';
      const entries = getFleetCargoEntries(playerShip, fleetEscorts);
      if (entries.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'trade-empty-msg';
        empty.textContent = 'Your cargo hold is empty.';
        playerListEl.appendChild(empty);
      } else {
        for (const entry of entries) {
          const sellPrice = getPlanetMarketPrice(planet, entry.goodId);
          const diff = sellPrice - entry.avgPrice;
          const diffRounded = Math.round(diff * 10) / 10;

          const row = document.createElement('div');
          row.className = 'trade-row';

          const info = document.createElement('div');
          info.className = 'trade-row-info';

          const titleEl = document.createElement('div');
          titleEl.className = 'trade-good-name';
          titleEl.textContent = `${entry.name} x${entry.quantity} (${entry.totalMass.toLocaleString()} kg)`;

          const meta = document.createElement('div');
          meta.className = 'trade-good-meta';

          const avgSpan = document.createElement('span');
          avgSpan.textContent = `Avg Paid: ${formatAvgPrice(entry.avgPrice)} cr`;

          const sellSpan = document.createElement('span');
          sellSpan.className = 'trade-price-tag';
          sellSpan.textContent = `Sell: ${sellPrice.toLocaleString()} cr`;

          const pnlSpan = document.createElement('span');
          if (diffRounded > 0) {
            pnlSpan.className = 'profit-pos';
            pnlSpan.textContent = `+${formatAvgPrice(diffRounded)} cr`;
          } else if (diffRounded < 0) {
            pnlSpan.className = 'profit-neg';
            pnlSpan.textContent = `${formatAvgPrice(diffRounded)} cr`;
          } else {
            pnlSpan.className = 'profit-flat';
            pnlSpan.textContent = '0 cr';
          }

          meta.appendChild(avgSpan);
          meta.appendChild(sellSpan);
          meta.appendChild(pnlSpan);
          info.appendChild(titleEl);
          info.appendChild(meta);

          const actions = document.createElement('div');
          actions.className = 'trade-row-actions';

          const sellOneBtn = document.createElement('button');
          sellOneBtn.type = 'button';
          sellOneBtn.className = 'trade-btn';
          sellOneBtn.textContent = 'Sell 1';
          sellOneBtn.addEventListener('click', (event) => {
            if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
            sellCargo(planet, entry.goodId, 1);
          });

          const sellAllBtn = document.createElement('button');
          sellAllBtn.type = 'button';
          sellAllBtn.className = 'trade-btn';
          sellAllBtn.textContent = 'All';
          sellAllBtn.addEventListener('click', (event) => {
            if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
            sellCargo(planet, entry.goodId, entry.quantity);
          });

          actions.appendChild(sellOneBtn);
          actions.appendChild(sellAllBtn);
          row.appendChild(info);
          row.appendChild(actions);
          playerListEl.appendChild(row);
        }
      }
    }

    renderOutfitterTab(planet);
    renderShipyardTab(planet);
    renderEscortsTab(planet);
    renderBarTab(planet);
  }

  function getSpaceportBarInfo(planet, sys = currentSystem) {
    const pData = planet && planet.data ? planet.data : planet;
    const pName = (pData && pData.name) ? pData.name : 'this port';
    const isSettled = !!(pData && pData.settled);
    const industryId = pData && pData.industry ? pData.industry : null;
    const factionPaint = sys ? getSystemFactionPaint(sys) : null;
    const factionName = factionPaint ? (factionPaint.label || factionPaint.name) : null;

    if (!isSettled) {
      return {
        title: `${pName} Pad Cantina`,
        description: `A cramped pressurized prefab tucked beside the landing beacons on ${pName}. Wildcatters, prospectors, and tramp freighter crews gather here over warm synth-caf to trade spare parts and catch the latest subspace bulletins.`,
      };
    }

    const BAR_BY_INDUSTRY = {
      ice_harvesting: {
        title: 'The Frostline Lounge',
        desc: `Condensation beads on the reinforced viewports overlooking ${pName}'s glacier docks. Ice-hauler crews thaw out over spiced cider while holoscreens flicker with market tickers from across the lanes.`,
      },
      farming: {
        title: 'The Greenleaf Tavern',
        desc: `Warm timber paneling and the scent of real roasted grain greet captains fresh off ${pName}'s cargo pads, while freighter brokers argue loudly over harvest futures at the bar.`,
      },
      mining: {
        title: 'The Orehouse Taproom',
        desc: `Heavy boots clatter across grated steel floors as ore-barge pilots and dockhands swap salvage yarns on ${pName} beneath a haze of welder smoke and clinking mugs.`,
      },
      bio_harvesting: {
        title: 'The Conservatory Bar',
        desc: `Hanging moss lanterns cast an emerald glow over ${pName}'s spaceport lounge, where biotech couriers and botanical haulers unwind between long-range jumps.`,
      },
      silicate_mining: {
        title: 'The Quartz & Tumbler',
        desc: `Dusty survey pilots and bulk-cargo skippers crowd the slate bar counter on ${pName}, comparing hyperlane hazards while waiting for silicate hoppers to clear customs.`,
      },
      crystal_mining: {
        title: 'The Prism Den',
        desc: `Dim amber sconces catch rough crystal shards set into the bar top on ${pName}. Frontier runners, smugglers, and escort pilots speak in low voices near the back booths.`,
      },
      smelting: {
        title: 'The Foundry Canteen',
        desc: `Low rumbles from ${pName}'s orbital smelters vibrate through the floorboards as alloy haulers and mechanics trade gossip over cold brews and sizzling ration plates.`,
      },
      chemical_refining: {
        title: 'The Alembic Lounge',
        desc: `Steel-and-glass booths line the bustling concourse bar on ${pName}, where tanker captains and refinery engineers watch commodity prices tick across overhead displays.`,
      },
      semiconductors: {
        title: 'The Relay Room',
        desc: `Clean neon light reflects off polished counters on ${pName} as fast couriers and cleanroom logistics officers compare route timings over glowing glass tumblers.`,
      },
      heavy_manufacturing: {
        title: 'The Gantry Pub',
        desc: `Beneath huge windows framing ${pName}'s assembly yards, shipwrights and heavy-freight captains swap stories of escort runs and stalled supply convoys.`,
      },
      consumer_manufacturing: {
        title: 'The Exchange Atrium',
        desc: `Merchant skippers, dock clerks, and independent brokers pack the lively mezzanine bar on ${pName}, chasing rumors of booming demand across neighboring systems.`,
      },
      electronics_manufacturing: {
        title: 'The Signal Lounge',
        desc: `Live star-chart feeds and subspace news reels wrap around the upper walls of ${pName}'s starport bar, drawing couriers and data-runners from across the sector.`,
      },
      pharmaceuticals: {
        title: 'The Apothecary Club',
        desc: `Quiet brass booths and immaculate glassware make ${pName}'s spaceport lounge a favorite stop for medical couriers and guild representatives checking regional dispatches.`,
      },
      luxury_manufacturing: {
        title: 'The Gilded Starlight',
        desc: `Velvet booths and panoramic orbital windows overlook ${pName}'s prestige berths, where wealthy trade captains and fleet contractors mingle over vintage spirits.`,
      },
    };

    const chosen = (industryId && BAR_BY_INDUSTRY[industryId]) || {
      title: `${pName} Spaceport Bar`,
      desc: `A lively concourse lounge beside ${pName}'s main landing bays, filled with merchant crews, escort pilots, and off-duty dockhands catching up on galactic news.`,
    };
    const factionClause = factionName ? ` Banners of the ${factionName} hang above the main subspace newsboard.` : '';
    return {
      title: chosen.title,
      description: `${chosen.desc}${factionClause}`,
    };
  }

  function renderBarTab(planet) {
    if (!planet || !planet.data) return;
    const titleEl = document.getElementById('bar-title');
    const descEl = document.getElementById('bar-description');
    const newsBtn = document.getElementById('bar-galactic-news-btn');
    const info = getSpaceportBarInfo(planet, currentSystem);
    if (titleEl) titleEl.textContent = info.title;
    if (descEl) descEl.textContent = info.description;
    if (newsBtn) newsBtn.disabled = false;
  }

  function getGalaxyCommodityExtremes() {
    const extremesByGood = new Map();
    if (!Array.isArray(GOODS_DATA) || !Array.isArray(SYSTEMS_DATA)) return extremesByGood;

    for (let gIdx = 0; gIdx < GOODS_DATA.length; gIdx++) {
      const good = GOODS_DATA[gIdx];
      if (!good || !good.id) continue;

      let highest = null;
      let lowestInStock = null;
      let lowestAny = null;
      let priceSum = 0;
      let marketCount = 0;

      for (let sIdx = 0; sIdx < SYSTEMS_DATA.length; sIdx++) {
        const sys = SYSTEMS_DATA[sIdx];
        if (!sys || !Array.isArray(sys.planets) || sys.planets.length === 0) continue;
        const factionPaint = getSystemFactionPaint(sys);
        const factionLabel = factionPaint ? (factionPaint.label || factionPaint.name) : (sys.faction || 'Independent');

        for (let pIdx = 0; pIdx < sys.planets.length; pIdx++) {
          const pl = sys.planets[pIdx];
          if (!pl || !pl.name) continue;
          const liveMarket = getLivePlanetMarket(sys.id, pl);
          if (!Array.isArray(liveMarket)) continue;
          const item = liveMarket.find((m) => m && m.goodId === good.id);
          if (!item || typeof item.price !== 'number' || !Number.isFinite(item.price)) continue;

          const entry = {
            goodId: good.id,
            goodName: good.name,
            basePrice: good.basePrice != null ? good.basePrice : item.price,
            price: Math.round(item.price),
            quantity: Math.max(0, Math.round(item.quantity || 0)),
            planetName: pl.name,
            systemId: sys.id,
            systemName: sys.name,
            faction: sys.faction || null,
            factionLabel,
            settled: !!pl.settled,
          };

          priceSum += entry.price;
          marketCount++;

          if (!highest || entry.price > highest.price) {
            highest = entry;
          }
          if (!lowestAny || entry.price < lowestAny.price) {
            lowestAny = entry;
          }
          if (entry.quantity > 0 && (!lowestInStock || entry.price < lowestInStock.price)) {
            lowestInStock = entry;
          }
        }
      }

      if (highest || lowestInStock || lowestAny) {
        extremesByGood.set(good.id, {
          good,
          highest,
          lowest: lowestInStock || lowestAny,
          avgPrice: marketCount > 0 ? Math.round(priceSum / marketCount) : (good.basePrice || 0),
          marketCount,
        });
      }
    }

    return extremesByGood;
  }

  function buildGalacticNewsStories() {
    const extremesByGood = getGalaxyCommodityExtremes();
    const stories = [];
    let templateIdx = 0;

    for (const data of extremesByGood.values()) {
      const { good, highest, lowest, avgPrice } = data;
      if (highest) {
        const hiPrice = highest.price.toLocaleString();
        const avgStr = avgPrice.toLocaleString();
        const loc = `${highest.planetName} (${highest.systemName} system)`;
        const stockNote = highest.quantity === 0
          ? 'Local warehouses are completely tapped out, leaving merchants desperate for fresh deliveries.'
          : `Only ${highest.quantity.toLocaleString()} units remain on local docks as buyers compete for every crate.`;
        const hiTemplates = [
          {
            headline: `${good.name} Prices Hit Galactic Peak on ${highest.planetName}`,
            body: `Subspace exchange monitors report that ${good.name} is commanding a galaxy-high ${hiPrice} cr per unit on ${loc} in ${highest.factionLabel} space—well above the galactic average of ${avgStr} cr. ${stockNote}`,
          },
          {
            headline: `Bidding Frenzy Sends ${good.name} Soaring in ${highest.systemName}`,
            body: `Freighter brokers across the lanes are buzzing after ${good.name} surged to ${hiPrice} cr on ${loc}, the highest rate recorded anywhere in charted space. ${stockNote}`,
          },
          {
            headline: `Top Payout for ${good.name} Reported at ${highest.planetName}`,
            body: `Captains hauling ${good.name} may want to plot a course for the ${highest.systemName} system, where buyers on ${highest.planetName} are paying a galaxy-leading ${hiPrice} cr per unit compared to the ${avgStr} cr galactic average. ${stockNote}`,
          },
        ];
        const tpl = hiTemplates[templateIdx % hiTemplates.length];
        stories.push({
          id: `high:${good.id}`,
          type: 'high',
          categoryLabel: 'Galactic Price High',
          goodId: good.id,
          goodName: good.name,
          price: highest.price,
          avgPrice,
          quantity: highest.quantity,
          planetName: highest.planetName,
          systemId: highest.systemId,
          systemName: highest.systemName,
          factionLabel: highest.factionLabel,
          headline: tpl.headline,
          body: tpl.body,
        });
      }

      if (lowest) {
        const loPrice = lowest.price.toLocaleString();
        const avgStr = avgPrice.toLocaleString();
        const loc = `${lowest.planetName} (${lowest.systemName} system)`;
        const stockNote = lowest.quantity > 0
          ? `Dockside depots currently list ${lowest.quantity.toLocaleString()} units ready for immediate loading.`
          : 'Bargain hunters have already begun clearing out local stalls.';
        const loTemplates = [
          {
            headline: `${good.name} Glut Drives Prices to Galactic Low on ${lowest.planetName}`,
            body: `Market analysts note that ${good.name} can currently be picked up for just ${loPrice} cr per unit on ${loc} in ${lowest.factionLabel} space—the lowest price in the galaxy, far below the ${avgStr} cr average. ${stockNote}`,
          },
          {
            headline: `Bargain ${good.name} Flooding Docks in ${lowest.systemName}`,
            body: `Surplus output has pushed ${good.name} down to a galaxy-low ${loPrice} cr on ${loc}. ${stockNote} Independent haulers are already eyeing profitable outbound runs.`,
          },
          {
            headline: `Cheapest ${good.name} in Charted Space Found at ${lowest.planetName}`,
            body: `Trade syndicates report rock-bottom rates for ${good.name} in the ${lowest.systemName} system, where ${lowest.planetName} exchanges are quoting ${loPrice} cr per unit against a galactic average of ${avgStr} cr. ${stockNote}`,
          },
        ];
        const tpl = loTemplates[templateIdx % loTemplates.length];
        stories.push({
          id: `low:${good.id}`,
          type: 'low',
          categoryLabel: 'Galactic Price Low',
          goodId: good.id,
          goodName: good.name,
          price: lowest.price,
          avgPrice,
          quantity: lowest.quantity,
          planetName: lowest.planetName,
          systemId: lowest.systemId,
          systemName: lowest.systemName,
          factionLabel: lowest.factionLabel,
          headline: tpl.headline,
          body: tpl.body,
        });
      }

      templateIdx++;
    }

    return stories;
  }

  function renderGalacticNewsStory(story) {
    if (!story) return;
    currentNewsStory = story;

    const dateEl = document.getElementById('news-date-badge');
    const catEl = document.getElementById('news-category-badge');
    const headlineEl = document.getElementById('news-headline');
    const bodyEl = document.getElementById('news-body');
    const metaEl = document.getElementById('news-meta-strip');

    if (dateEl) dateEl.textContent = formatGalacticDate(galacticDayCount);
    if (catEl) {
      catEl.textContent = story.categoryLabel || 'Market Bulletin';
      catEl.className = `news-category-badge ${story.type === 'high' ? 'news-high' : 'news-low'}`;
    }
    if (headlineEl) headlineEl.textContent = story.headline;
    if (bodyEl) bodyEl.textContent = story.body;
    if (metaEl) {
      metaEl.innerHTML = '';
      if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
        const items = [
          ['COMMODITY', story.goodName],
          ['LOCATION', `${story.planetName} (${story.systemName})`],
          ['PRICE', `${story.price.toLocaleString()} cr`],
        ];
        for (let i = 0; i < items.length; i++) {
          const span = document.createElement('span');
          span.textContent = `${items[i][0]}: `;
          const strong = document.createElement('strong');
          strong.textContent = items[i][1];
          span.appendChild(strong);
          metaEl.appendChild(span);
        }
      } else {
        metaEl.textContent = `COMMODITY: ${story.goodName} • LOCATION: ${story.planetName} (${story.systemName}) • PRICE: ${story.price.toLocaleString()} cr`;
      }
    }
  }

  function openGalacticNewsModal(excludeStoryId = null) {
    const stories = buildGalacticNewsStories();
    if (stories.length === 0) {
      showGameNotification('No galactic news bulletins are available right now.');
      return null;
    }
    const pool = (excludeStoryId && stories.length > 1)
      ? stories.filter((s) => s.id !== excludeStoryId)
      : stories;
    const chosen = pool[Math.floor(Math.random() * pool.length)] || stories[0];

    renderGalacticNewsStory(chosen);
    isReadingNews = true;
    for (const k in keyState) {
      keyState[k] = false;
    }

    const modal = document.getElementById('news-modal');
    if (modal && modal.classList) {
      modal.classList.remove('hidden');
    }
    focusDefaultModalButton('news-close-btn');
    return chosen;
  }

  function renderEscortsTab(planet) {
    if (!planet || !planet.data || !playerShip || !playerShip.data) return;
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return;

    const credits = Math.round(playerShip.data.credits != null ? playerShip.data.credits : 0);
    const inDebt = credits < 0;
    const availShips = getPlanetAvailableShips(planet);
    const fleetEscorts = getFleetEscortsForLeader(playerShip.data.id, null, true);
    const upkeep = getFleetDailyUpkeep(playerShip, fleetEscorts);
    const fleetCargoMass = getFleetCargoMass(playerShip, fleetEscorts);
    const fleetCargoCap = getFleetCargoCapacity(playerShip, fleetEscorts);

    const dailyHeaderEl = document.getElementById('escorts-daily-header');
    if (dailyHeaderEl) {
      dailyHeaderEl.textContent = `${upkeep.totalDailyCost.toLocaleString()} cr/day`;
    }

    const summaryEl = document.getElementById('escorts-fleet-summary');
    if (summaryEl) {
      summaryEl.innerHTML = '';
      const addPart = (label, val, cls = '') => {
        const sp = document.createElement('span');
        sp.textContent = `${label}: `;
        const st = document.createElement('strong');
        if (cls) st.className = cls;
        st.textContent = val;
        sp.appendChild(st);
        summaryEl.appendChild(sp);
      };
      addPart('Escorts', String(fleetEscorts.length));
      addPart('Lead Crew', `${getHullCrew(playerShip)} (${upkeep.leadCrewWage.toLocaleString()} cr/day)`);
      addPart('Total Upkeep', `${upkeep.totalDailyCost.toLocaleString()} cr/day`, 'escort-cost-val');
      addPart('Fleet Hold', `${Math.round(fleetCargoMass).toLocaleString()} / ${Math.round(fleetCargoCap).toLocaleString()} kg`);
    }

    // Left column: Available Escorts to hire
    const hireListEl = document.getElementById('escorts-hire-list');
    if (hireListEl) {
      hireListEl.innerHTML = '';
      if (availShips.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'trade-empty-msg';
        empty.textContent = 'No escort vessels available for hire at this port.';
        hireListEl.appendChild(empty);
      } else {
        for (let i = 0; i < availShips.length; i++) {
          const hull = availShips[i];
          const stock = getHullStockStats(hull);
          if (!stock) continue;
          const hireFee = getEscortHireCost(hull);
          const dailyShipFee = Math.round(stock.stockPrice * ESCORT_DAILY_FEE_RATIO);
          const crewCount = getHullCrew(hull);
          const dailyCrew = crewCount * CREW_DAILY_WAGE;
          const totalDaily = dailyShipFee + dailyCrew;
          const canAfford = !inDebt && credits >= hireFee;

          const row = document.createElement('div');
          row.className = 'trade-row';

          const left = document.createElement('div');
          left.className = 'escort-row-left';

          const thumb = document.createElement('img');
          thumb.className = 'shipyard-thumb';
          thumb.src = hull.img || '';
          thumb.alt = hull.name;

          const info = document.createElement('div');
          info.className = 'trade-row-info';

          const titleEl = document.createElement('div');
          titleEl.className = 'trade-good-name';
          titleEl.textContent = `${hull.name} (${hull.hullClass || 'Ship'})`;

          const meta = document.createElement('div');
          meta.className = 'trade-good-meta';

          const feeSpan = document.createElement('span');
          feeSpan.className = 'trade-price-tag';
          feeSpan.textContent = `Hire: ${hireFee.toLocaleString()} cr`;
          meta.appendChild(feeSpan);

          const dailySpan = document.createElement('span');
          dailySpan.textContent = `${totalDaily.toLocaleString()} cr/day (Crew ${crewCount})`;
          meta.appendChild(dailySpan);

          const holdSpan = document.createElement('span');
          holdSpan.textContent = `${stock.cargoCapacity.toLocaleString()} kg`;
          meta.appendChild(holdSpan);

          if (!stock.hasJumpDrive) {
            const noJump = document.createElement('span');
            noJump.className = 'escort-warn-tag';
            noJump.textContent = 'No Jump Drive';
            meta.appendChild(noJump);
          }

          info.appendChild(titleEl);
          info.appendChild(meta);
          left.appendChild(thumb);
          left.appendChild(info);

          const actions = document.createElement('div');
          actions.className = 'trade-row-actions';

          const hireBtn = document.createElement('button');
          hireBtn.type = 'button';
          hireBtn.className = 'btn-hire-escort';
          hireBtn.textContent = 'Hire';
          hireBtn.disabled = !canAfford;
          if (typeof hireBtn.setAttribute === 'function') {
            hireBtn.setAttribute('data-hire-hull', hull.name);
          }
          hireBtn.addEventListener('click', (event) => {
            if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
            hireEscort(planet, hull.name);
          });

          actions.appendChild(hireBtn);
          row.appendChild(left);
          row.appendChild(actions);
          hireListEl.appendChild(row);
        }
      }
    }

    // Right column: Currently Hired Fleet Escorts
    const fleetListEl = document.getElementById('escorts-fleet-list');
    if (fleetListEl) {
      fleetListEl.innerHTML = '';
      if (fleetEscorts.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'trade-empty-msg';
        empty.textContent = 'No escorts hired. Hire combat or cargo ships to expand your fleet.';
        fleetListEl.appendChild(empty);
      } else {
        for (let i = 0; i < fleetEscorts.length; i++) {
          const esc = fleetEscorts[i];
          const es = esc.data ? esc.data : esc;
          const escId = es.id;
          const hullName = es.hull ? es.hull.name : (es.hullName || 'Ship');
          const hullObj = es.hull || HULLS_DATA.find((h) => h && h.name === hullName);
          const dailyCost = getEscortTotalDailyCost(esc);
          const escCargoMass = Math.round(getEntityCargoMass(esc));
          const escCargoCap = Math.round(getEntityCargoCapacity(esc));
          const curFuel = Math.round(es.jumpFuel != null ? es.jumpFuel : 0);
          const maxFuel = Math.round(es.maxJumpFuel != null ? es.maxJumpFuel : 0);
          const escSysId = esc.data ? currentSystemId : (es.systemId || currentSystemId);

          const row = document.createElement('div');
          row.className = 'trade-row';

          const info = document.createElement('div');
          info.className = 'trade-row-info';

          const titleEl = document.createElement('div');
          titleEl.className = 'trade-good-name';
          titleEl.textContent = `${es.shipName || hullName} (${hullName})`;

          const meta = document.createElement('div');
          meta.className = 'trade-good-meta';

          const costSpan = document.createElement('span');
          costSpan.className = 'trade-price-tag';
          costSpan.textContent = `${dailyCost.toLocaleString()} cr/day`;
          meta.appendChild(costSpan);

          const cargoSpan = document.createElement('span');
          cargoSpan.textContent = `Hold: ${escCargoMass}/${escCargoCap} kg`;
          meta.appendChild(cargoSpan);

          const fuelSpan = document.createElement('span');
          fuelSpan.textContent = es.hasJumpDrive ? `Fuel: ${curFuel}/${maxFuel}` : 'No Jump Drive';
          meta.appendChild(fuelSpan);

          if (escSysId !== currentSystemId) {
            const locSys = getSystemByIdLocal(escSysId);
            const locSpan = document.createElement('span');
            locSpan.className = 'escort-warn-tag';
            locSpan.textContent = `In ${locSys ? locSys.name : escSysId}`;
            meta.appendChild(locSpan);
          }

          info.appendChild(titleEl);
          info.appendChild(meta);

          const actions = document.createElement('div');
          actions.className = 'trade-row-actions';

          const dismissBtn = document.createElement('button');
          dismissBtn.type = 'button';
          dismissBtn.className = 'btn-dismiss-escort';
          dismissBtn.textContent = 'Dismiss';
          if (typeof dismissBtn.setAttribute === 'function') {
            dismissBtn.setAttribute('data-dismiss-escort-id', String(escId));
          }
          dismissBtn.addEventListener('click', (event) => {
            if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
            dismissEscort(escId, planet);
          });

          actions.appendChild(dismissBtn);
          row.appendChild(info);
          row.appendChild(actions);
          fleetListEl.appendChild(row);
        }
      }
    }
  }

  function renderOutfitterTab(planet) {
    if (!planet || !planet.data || !playerShip || !playerShip.data) return;
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return;

    const credits = Math.round(playerShip.data.credits != null ? playerShip.data.credits : 0);
    const hull = playerShip.data.hull;
    const hardpointsCount = hull && Array.isArray(hull.hardpoints) ? hull.hardpoints.length : 0;
    const mountedWeaponsCount = Array.isArray(playerShip.data.weapons) ? playerShip.data.weapons.length : 0;
    const avail = getPlanetAvailableOutfits(planet);

    const summaryEl = document.getElementById('outfitter-ship-summary');
    if (summaryEl) {
      const totalMass = Math.round(getShipTotalMass(playerShip));
      summaryEl.textContent = `HP: ${mountedWeaponsCount}/${hardpointsCount} • ${totalMass.toLocaleString()} kg`;
    }

    // Left column: Available Outfits, Weapons, and Engines
    const shopListEl = document.getElementById('outfitter-shop-list');
    if (shopListEl) {
      shopListEl.innerHTML = '';
      const hasAny = avail.outfits.length > 0 || avail.weapons.length > 0 || avail.engines.length > 0;
      if (!hasAny) {
        const empty = document.createElement('div');
        empty.className = 'trade-empty-msg';
        empty.textContent = 'No outfits available at this location.';
        shopListEl.appendChild(empty);
      } else {
        const addSectionLabel = (text) => {
          const lbl = document.createElement('div');
          lbl.className = 'outfit-section-label';
          lbl.textContent = text;
          shopListEl.appendChild(lbl);
        };

        // 1. Ship Systems (Outfits)
        if (avail.outfits.length > 0) {
          addSectionLabel('Ship Systems');
          for (let i = 0; i < avail.outfits.length; i++) {
            const spec = avail.outfits[i];
            const ownedQty = Number((playerShip.data.outfits && playerShip.data.outfits[spec.id]) || 0);
            const atMax = spec.maxPerShip != null && ownedQty >= spec.maxPerShip;
            const price = Number(spec.price) || 0;

            const row = document.createElement('div');
            row.className = 'trade-row';
            if (typeof row.setAttribute === 'function') row.setAttribute('data-outfit-id', spec.id);

            const info = document.createElement('div');
            info.className = 'trade-row-info';

            const nameEl = document.createElement('div');
            nameEl.className = 'trade-good-name';
            nameEl.textContent = spec.name;

            const meta = document.createElement('div');
            meta.className = 'trade-good-meta';

            const catBadge = document.createElement('span');
            catBadge.className = 'outfit-cat-badge';
            catBadge.textContent = spec.category || 'System';

            const priceSpan = document.createElement('span');
            priceSpan.className = 'trade-price-tag';
            priceSpan.textContent = `${price.toLocaleString()} cr`;

            const specsSpan = document.createElement('span');
            specsSpan.textContent = formatOutfitSpecsShort(spec);

            meta.appendChild(catBadge);
            meta.appendChild(priceSpan);
            meta.appendChild(specsSpan);
            info.appendChild(nameEl);
            info.appendChild(meta);

            const actions = document.createElement('div');
            actions.className = 'trade-row-actions';

            const addedMass = Number(spec.mass) || 0;
            const overMass = !atMax && addedMass > getShipAvailableMass(playerShip);
            const buyBtn = document.createElement('button');
            buyBtn.type = 'button';
            buyBtn.className = 'trade-btn';
            buyBtn.textContent = atMax ? 'Installed' : (overMass ? 'Over Mass' : 'Buy');
            buyBtn.disabled = atMax || overMass || credits < 0 || credits < price;
            buyBtn.addEventListener('click', (event) => {
              if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
              buyOutfit(planet, spec.id, 1);
            });

            actions.appendChild(buyBtn);
            row.appendChild(info);
            row.appendChild(actions);
            shopListEl.appendChild(row);
          }
        }

        // 2. Weapons
        if (avail.weapons.length > 0) {
          addSectionLabel('Weapons');
          for (let i = 0; i < avail.weapons.length; i++) {
            const w = avail.weapons[i];
            const wRef = w._ref || WEAPONS_DATA[w.id] || w;
            const price = Number(w.price) || 0;
            const openHp = findOpenHardpointForWeapon(playerShip, wRef);
            const compatible = hullHasCompatibleHardpoint(hull, wRef);

            const row = document.createElement('div');
            row.className = 'trade-row';
            if (typeof row.setAttribute === 'function') row.setAttribute('data-weapon-id', w.id);

            const info = document.createElement('div');
            info.className = 'trade-row-info';

            const nameEl = document.createElement('div');
            nameEl.className = 'trade-good-name';
            nameEl.textContent = w.name;

            const meta = document.createElement('div');
            meta.className = 'trade-good-meta';

            const catBadge = document.createElement('span');
            catBadge.className = 'outfit-cat-badge weapon';
            catBadge.textContent = w.isTurret ? 'Light Turret' : 'Light Fixed';

            const priceSpan = document.createElement('span');
            priceSpan.className = 'trade-price-tag';
            priceSpan.textContent = `${price.toLocaleString()} cr`;

            const specsSpan = document.createElement('span');
            const dmg = w.damage != null ? w.damage : 0;
            const rate = w.fireRate != null ? w.fireRate : 1;
            const mass = w.mass != null ? w.mass : 0;
            specsSpan.textContent = `${dmg} dmg • ${rate}/s • ${mass} kg`;

            meta.appendChild(catBadge);
            meta.appendChild(priceSpan);
            meta.appendChild(specsSpan);
            info.appendChild(nameEl);
            info.appendChild(meta);

            const actions = document.createElement('div');
            actions.className = 'trade-row-actions';

            const addedMass = Number(wRef.mass) || 0;
            const overMass = addedMass > getShipAvailableMass(playerShip);
            const buyBtn = document.createElement('button');
            buyBtn.type = 'button';
            buyBtn.className = 'trade-btn';
            if (!compatible) {
              buyBtn.textContent = 'Need Turret';
              buyBtn.disabled = true;
            } else if (!openHp) {
              buyBtn.textContent = 'No Slot';
              buyBtn.disabled = true;
            } else if (overMass) {
              buyBtn.textContent = 'Over Mass';
              buyBtn.disabled = true;
            } else {
              buyBtn.textContent = 'Buy';
              buyBtn.disabled = credits < 0 || credits < price;
            }
            buyBtn.addEventListener('click', (event) => {
              if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
              buyWeapon(planet, w.id);
            });

            actions.appendChild(buyBtn);
            row.appendChild(info);
            row.appendChild(actions);
            shopListEl.appendChild(row);
          }
        }

        // 3. Engines (Propulsion)
        if (avail.engines.length > 0) {
          addSectionLabel('Propulsion');
          for (let i = 0; i < avail.engines.length; i++) {
            const eng = avail.engines[i];
            const isCurrent = !!(playerShip.data.engine && playerShip.data.engine.name === eng.name);
            const swap = getEngineSwapCost(eng, playerShip);
            const totalThrust = (eng.thrust || 0) * swap.engineCount;
            const totalMass = (eng.mass || 0) * swap.engineCount;

            const row = document.createElement('div');
            row.className = 'trade-row';
            if (typeof row.setAttribute === 'function') row.setAttribute('data-engine-name', eng.name);

            const info = document.createElement('div');
            info.className = 'trade-row-info';

            const nameEl = document.createElement('div');
            nameEl.className = 'trade-good-name';
            nameEl.textContent = swap.engineCount > 1
              ? `${getEngineDisplayName(eng)} (×${swap.engineCount})`
              : getEngineDisplayName(eng);

            const meta = document.createElement('div');
            meta.className = 'trade-good-meta';

            const catBadge = document.createElement('span');
            catBadge.className = 'outfit-cat-badge propulsion';
            catBadge.textContent = eng.reversible ? 'Reversible' : 'Forward Only';

            const priceSpan = document.createElement('span');
            priceSpan.className = 'trade-price-tag';
            if (isCurrent) {
              priceSpan.textContent = `${swap.buyPrice.toLocaleString()} cr`;
            } else if (swap.netCost >= 0) {
              priceSpan.textContent = `Swap: ${swap.netCost.toLocaleString()} cr`;
            } else {
              priceSpan.textContent = `Refund: +${Math.abs(swap.netCost).toLocaleString()} cr`;
            }

            const specsSpan = document.createElement('span');
            specsSpan.textContent = `${totalThrust} kN • ${totalMass.toLocaleString()} kg`;

            meta.appendChild(catBadge);
            meta.appendChild(priceSpan);
            meta.appendChild(specsSpan);
            info.appendChild(nameEl);
            info.appendChild(meta);

            const actions = document.createElement('div');
            actions.className = 'trade-row-actions';

            const curEngMass = (playerShip.data.engine && playerShip.data.engine.mass != null) ? Number(playerShip.data.engine.mass) : 0;
            const engMassDelta = ((Number(eng.mass) || 0) - curEngMass) * swap.engineCount;
            const overMass = !isCurrent && engMassDelta > 0 && engMassDelta > getShipAvailableMass(playerShip);
            const buyBtn = document.createElement('button');
            buyBtn.type = 'button';
            buyBtn.className = 'trade-btn';
            buyBtn.textContent = isCurrent ? 'Installed' : (overMass ? 'Over Mass' : 'Install');
            buyBtn.disabled = isCurrent || overMass || credits < 0 || credits < swap.netCost;
            buyBtn.addEventListener('click', (event) => {
              if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
              buyEngine(planet, eng.name);
            });

            actions.appendChild(buyBtn);
            row.appendChild(info);
            row.appendChild(actions);
            shopListEl.appendChild(row);
          }
        }
      }
    }

    // Right column: Currently Installed Equipment on Player Ship
    const installedListEl = document.getElementById('outfitter-installed-list');
    if (installedListEl) {
      installedListEl.innerHTML = '';
      let renderedCount = 0;

      // Installed Engine
      if (playerShip.data.engine) {
        const eng = playerShip.data.engine;
        const engCount = hull ? (getEngineMounts(hull).length || 1) : 1;
        const row = document.createElement('div');
        row.className = 'trade-row';

        const info = document.createElement('div');
        info.className = 'trade-row-info';

        const nameEl = document.createElement('div');
        nameEl.className = 'trade-good-name';
        nameEl.textContent = `${getEngineDisplayName(eng)} ×${engCount}`;

        const meta = document.createElement('div');
        meta.className = 'trade-good-meta';
        meta.textContent = `${(eng.thrust || 0) * engCount} kN • ${((eng.mass || 0) * engCount).toLocaleString()} kg • Swap in shop`;

        info.appendChild(nameEl);
        info.appendChild(meta);

        const actions = document.createElement('div');
        actions.className = 'trade-row-actions';
        const badge = document.createElement('span');
        badge.className = 'outfit-cat-badge propulsion';
        badge.textContent = 'Equipped';
        actions.appendChild(badge);

        row.appendChild(info);
        row.appendChild(actions);
        installedListEl.appendChild(row);
        renderedCount++;
      }

      // Installed Weapons (grouped by canonical id)
      const weaponCounts = new Map();
      const installedWeapons = Array.isArray(playerShip.data.weapons) ? playerShip.data.weapons : [];
      for (let i = 0; i < installedWeapons.length; i++) {
        const slot = installedWeapons[i];
        if (!slot || !slot.weapon) continue;
        const wId = getWeaponCanonicalId(slot.weapon);
        if (!weaponCounts.has(wId)) {
          weaponCounts.set(wId, { id: wId, weapon: slot.weapon, count: 0 });
        }
        weaponCounts.get(wId).count += 1;
      }
      for (const entry of weaponCounts.values()) {
        const sellVal = getWeaponSellPrice(entry.weapon);
        const totalMass = Math.round((Number(entry.weapon.mass) || 0) * entry.count);

        const row = document.createElement('div');
        row.className = 'trade-row';
        if (typeof row.setAttribute === 'function') row.setAttribute('data-installed-weapon', entry.id);

        const info = document.createElement('div');
        info.className = 'trade-row-info';

        const nameEl = document.createElement('div');
        nameEl.className = 'trade-good-name';
        nameEl.textContent = `${entry.weapon.name} ×${entry.count}`;

        const meta = document.createElement('div');
        meta.className = 'trade-good-meta';
        const sellSpan = document.createElement('span');
        sellSpan.className = 'trade-price-tag';
        sellSpan.textContent = `Sell: ${sellVal.toLocaleString()} cr`;
        const massSpan = document.createElement('span');
        massSpan.textContent = `${totalMass.toLocaleString()} kg`;
        meta.appendChild(sellSpan);
        meta.appendChild(massSpan);

        info.appendChild(nameEl);
        info.appendChild(meta);

        const actions = document.createElement('div');
        actions.className = 'trade-row-actions';
        const sellBtn = document.createElement('button');
        sellBtn.type = 'button';
        sellBtn.className = 'trade-btn';
        sellBtn.textContent = 'Sell 1';
        sellBtn.addEventListener('click', (event) => {
          if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
          sellWeapon(planet, entry.id);
        });
        actions.appendChild(sellBtn);

        row.appendChild(info);
        row.appendChild(actions);
        installedListEl.appendChild(row);
        renderedCount++;
      }

      // Installed System Outfits
      const installedOutfits = (playerShip.data.outfits && typeof playerShip.data.outfits === 'object')
        ? playerShip.data.outfits
        : {};
      const orderedIds = [];
      for (let i = 0; i < OUTFIT_DISPLAY_ORDER.length; i++) {
        const id = OUTFIT_DISPLAY_ORDER[i];
        if ((Number(installedOutfits[id]) || 0) > 0) orderedIds.push(id);
      }
      const extraIds = Object.keys(installedOutfits);
      for (let i = 0; i < extraIds.length; i++) {
        const id = extraIds[i];
        if ((Number(installedOutfits[id]) || 0) > 0 && !orderedIds.includes(id)) {
          orderedIds.push(id);
        }
      }

      for (let i = 0; i < orderedIds.length; i++) {
        const id = orderedIds[i];
        const qty = Number(installedOutfits[id]) || 0;
        const spec = getOutfitByIdLocal(id);
        if (!spec || qty <= 0) continue;

        const sellVal = getOutfitSellPrice(spec);
        const totalMass = Math.round((Number(spec.mass) || 0) * qty);

        const row = document.createElement('div');
        row.className = 'trade-row';
        if (typeof row.setAttribute === 'function') row.setAttribute('data-installed-outfit', id);

        const info = document.createElement('div');
        info.className = 'trade-row-info';

        const nameEl = document.createElement('div');
        nameEl.className = 'trade-good-name';
        nameEl.textContent = `${spec.name} ×${qty}`;

        const meta = document.createElement('div');
        meta.className = 'trade-good-meta';
        const sellSpan = document.createElement('span');
        sellSpan.className = 'trade-price-tag';
        sellSpan.textContent = `Sell: ${sellVal.toLocaleString()} cr`;
        const massSpan = document.createElement('span');
        massSpan.textContent = `${totalMass.toLocaleString()} kg`;
        meta.appendChild(sellSpan);
        meta.appendChild(massSpan);

        info.appendChild(nameEl);
        info.appendChild(meta);

        const actions = document.createElement('div');
        actions.className = 'trade-row-actions';
        const sellBtn = document.createElement('button');
        sellBtn.type = 'button';
        sellBtn.className = 'trade-btn';
        sellBtn.textContent = 'Sell 1';
        sellBtn.addEventListener('click', (event) => {
          if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
          sellOutfit(planet, id, 1);
        });
        actions.appendChild(sellBtn);

        row.appendChild(info);
        row.appendChild(actions);
        installedListEl.appendChild(row);
        renderedCount++;
      }

      if (renderedCount === 0) {
        const empty = document.createElement('div');
        empty.className = 'trade-empty-msg';
        empty.textContent = 'No outfits installed.';
        installedListEl.appendChild(empty);
      }
    }
  }

  function renderShipyardTab(planet) {
    if (!planet || !planet.data || !playerShip || !playerShip.data) return;
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return;

    const credits = Math.round(playerShip.data.credits != null ? playerShip.data.credits : 0);
    const currentHullName = playerShip.data.hull ? playerShip.data.hull.name : null;
    const tradeIn = getShipTradeInValue(playerShip);
    const currentCargoMass = getShipCargoMass(playerShip);
    const availShips = getPlanetAvailableShips(planet);

    const tradeInHeader = document.getElementById('shipyard-tradein-header');
    if (tradeInHeader) {
      tradeInHeader.textContent = `Trade-In: ${tradeIn.toLocaleString()} cr`;
    }

    if (
      selectedShipyardHullName &&
      !availShips.some((h) => h && h.name === selectedShipyardHullName)
    ) {
      selectedShipyardHullName = null;
    }

    // Single-column expandable accordion catalog (all devices):
    // clicking a ship expands it inline to show full specs, trade-in breakdown, and Buy button
    const listEl = document.getElementById('shipyard-list');
    if (!listEl) return;

    listEl.innerHTML = '';
    if (availShips.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'trade-empty-msg';
      empty.textContent = 'No ships available at this location.';
      listEl.appendChild(empty);
      return;
    }

    for (let i = 0; i < availShips.length; i++) {
      const hull = availShips[i];
      const stockPrice = getHullStockPrice(hull);
      const isExpanded = hull.name === selectedShipyardHullName;
      const isCurrent = hull.name === currentHullName;

      const itemWrap = document.createElement('div');
      itemWrap.className = isExpanded ? 'shipyard-item expanded' : 'shipyard-item';
      if (typeof itemWrap.setAttribute === 'function') itemWrap.setAttribute('data-hull-item', hull.name);

      const row = document.createElement('button');
      row.type = 'button';
      row.className = isExpanded ? 'shipyard-row selected' : 'shipyard-row';
      if (typeof row.setAttribute === 'function') {
        row.setAttribute('data-hull-name', hull.name);
        row.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
      }

      const left = document.createElement('div');
      left.className = 'shipyard-row-left';

      const thumb = document.createElement('img');
      thumb.className = 'shipyard-thumb';
      thumb.src = hull.img || '';
      thumb.alt = hull.name;

      const info = document.createElement('div');
      info.className = 'trade-row-info';

      const nameEl = document.createElement('div');
      nameEl.className = 'trade-good-name';
      nameEl.textContent = hull.name;

      const meta = document.createElement('div');
      meta.className = 'trade-good-meta';
      const classSpan = document.createElement('span');
      classSpan.textContent = hull.hullClass || 'Ship';
      meta.appendChild(classSpan);
      if (isCurrent) {
        const curBadge = document.createElement('span');
        curBadge.className = 'shipyard-current-badge';
        curBadge.textContent = 'Current';
        meta.appendChild(curBadge);
      }

      info.appendChild(nameEl);
      info.appendChild(meta);
      left.appendChild(thumb);
      left.appendChild(info);

      const right = document.createElement('div');
      right.className = 'shipyard-row-right';

      const priceSpan = document.createElement('span');
      priceSpan.className = 'trade-price-tag';
      priceSpan.textContent = `${stockPrice.toLocaleString()} cr`;

      const chevron = document.createElement('span');
      chevron.className = 'shipyard-chevron';
      chevron.textContent = isExpanded ? '▾' : '▸';

      right.appendChild(priceSpan);
      right.appendChild(chevron);

      row.appendChild(left);
      row.appendChild(right);
      row.addEventListener('click', (event) => {
        if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
        selectedShipyardHullName = (selectedShipyardHullName === hull.name) ? null : hull.name;
        renderShipyardTab(planet);
      });
      itemWrap.appendChild(row);

      if (isExpanded) {
        const detailPanel = document.createElement('div');
        detailPanel.className = 'shipyard-expanded-panel';
        if (typeof detailPanel.setAttribute === 'function') {
          detailPanel.setAttribute('data-shipyard-detail-for', hull.name);
        }

        const stock = getHullStockStats(hull);
        const netCost = stock.stockPrice - tradeIn;
        const newCargoCap = stock.cargoCapacity;
        const cargoOverflow = currentCargoMass > newCargoCap;
        const canAfford = credits >= 0 && credits >= netCost;

        // Hero card
        const hero = document.createElement('div');
        hero.className = 'shipyard-detail-hero';

        const heroImg = document.createElement('img');
        heroImg.className = 'shipyard-hero-img';
        heroImg.src = hull.img || '';
        heroImg.alt = hull.name;

        const heroMeta = document.createElement('div');
        heroMeta.className = 'shipyard-hero-meta';

        const heroName = document.createElement('div');
        heroName.className = 'shipyard-hero-name';
        heroName.textContent = hull.name;
        if (isCurrent) {
          const badge = document.createElement('span');
          badge.className = 'shipyard-current-badge';
          badge.textContent = 'Current Hull';
          heroName.appendChild(badge);
        }

        const heroClass = document.createElement('div');
        heroClass.className = 'shipyard-hero-class';
        heroClass.textContent = hull.hullClass || 'Ship';

        const heroSub = document.createElement('div');
        heroSub.className = 'shipyard-hero-sub';
        heroSub.textContent = `Hardpoints: ${formatHullHardpointsSummary(hull)} • Engines: ${stock.engineCount}×`;

        heroMeta.appendChild(heroName);
        heroMeta.appendChild(heroClass);
        heroMeta.appendChild(heroSub);
        hero.appendChild(heroImg);
        hero.appendChild(heroMeta);
        detailPanel.appendChild(hero);

        // Stats grid
        const grid = document.createElement('div');
        grid.className = 'shipyard-stats-grid';
        const addStat = (label, val, warn = false) => {
          const cell = document.createElement('div');
          cell.className = 'shipyard-stat-cell';
          const l = document.createElement('span');
          l.className = 'shipyard-stat-label';
          l.textContent = label;
          const v = document.createElement('span');
          v.className = warn ? 'shipyard-stat-val warn' : 'shipyard-stat-val';
          v.textContent = val;
          cell.appendChild(l);
          cell.appendChild(v);
          grid.appendChild(cell);
        };

        addStat('Stock / Mass Limit', `${Math.round(stock.totalMass).toLocaleString()} / ${Math.round(stock.massLimit).toLocaleString()} kg`);
        addStat('Cargo Capacity', `${newCargoCap.toLocaleString()} kg`, cargoOverflow);
        addStat('Armor / Shields', `${hull.armor != null ? hull.armor : 10} / ${stock.maxShield} kJ`);
        addStat('Speed / Accel', `${Math.round(stock.maxSpeed)} px/s • ${stock.accel.toFixed(1)}`);
        addStat('Power Gen / Cap', `${stock.energyGeneration} W / ${Math.round(stock.maxEnergy / 1000)} kJ`);
        addStat('Jump Capability', stock.hasJumpDrive ? `Yes (${stock.maxJumpFuel} fuel)` : 'No Jump Drive');
        detailPanel.appendChild(grid);

        // Stock outfits summary
        const stockBox = document.createElement('div');
        stockBox.className = 'shipyard-stock-outfits';
        const stockParts = [];
        if (stock.engine) {
          stockParts.push(`${stock.engineCount}× ${getEngineDisplayName(stock.engine)}`);
        }
        const wCounts = new Map();
        for (let wi = 0; wi < stock.weapons.length; wi++) {
          const wName = stock.weapons[wi] && stock.weapons[wi].weapon ? stock.weapons[wi].weapon.name : null;
          if (wName) wCounts.set(wName, (wCounts.get(wName) || 0) + 1);
        }
        for (const [wName, cnt] of wCounts.entries()) {
          stockParts.push(`${cnt}× ${wName}`);
        }
        for (let oi = 0; oi < OUTFIT_DISPLAY_ORDER.length; oi++) {
          const id = OUTFIT_DISPLAY_ORDER[oi];
          const qty = Number(stock.outfits[id]) || 0;
          const spec = getOutfitByIdLocal(id);
          if (spec && qty > 0) {
            stockParts.push(qty > 1 ? `${qty}× ${spec.name}` : spec.name);
          }
        }
        const strongLbl = document.createElement('strong');
        strongLbl.textContent = 'Stock Loadout: ';
        stockBox.appendChild(strongLbl);
        const stockText = document.createElement('span');
        stockText.textContent = stockParts.join(', ');
        stockBox.appendChild(stockText);
        detailPanel.appendChild(stockBox);

        // Pricing & Trade-in box
        const pricingBox = document.createElement('div');
        pricingBox.className = 'shipyard-pricing-box';

        const addPriceLine = (label, valueText, isTotal = false, valueClass = '') => {
          const line = document.createElement('div');
          line.className = isTotal ? 'shipyard-price-line total' : 'shipyard-price-line';
          const l = document.createElement('span');
          l.textContent = label;
          const v = document.createElement('span');
          if (valueClass) v.className = valueClass;
          v.textContent = valueText;
          line.appendChild(l);
          line.appendChild(v);
          pricingBox.appendChild(line);
        };

        addPriceLine(`${hull.name} (Stock)`, `${stock.stockPrice.toLocaleString()} cr`);
        addPriceLine(`Trade-In (${currentHullName || 'Current Ship'})`, `-${tradeIn.toLocaleString()} cr`, false, 'profit-pos');
        if (netCost >= 0) {
          addPriceLine('Net Cost', `${netCost.toLocaleString()} cr`, true, canAfford ? 'trade-price-tag' : 'profit-neg');
        } else {
          addPriceLine('Net Credit Refund', `+${Math.abs(netCost).toLocaleString()} cr`, true, 'profit-pos');
        }
        detailPanel.appendChild(pricingBox);

        // Buy bar
        const buyBar = document.createElement('div');
        buyBar.className = 'shipyard-buy-bar';

        const warnEl = document.createElement('span');
        warnEl.className = 'shipyard-buy-warning';
        if (cargoOverflow) {
          warnEl.textContent = `Cargo (${Math.round(currentCargoMass)} kg) exceeds ${newCargoCap} kg hold.`;
        } else if (!canAfford) {
          warnEl.textContent = `Need ${(netCost - credits).toLocaleString()} more credits.`;
        } else {
          warnEl.textContent = '';
        }

        const buyBtn = document.createElement('button');
        buyBtn.id = 'shipyard-buy-btn';
        buyBtn.type = 'button';
        buyBtn.className = 'btn-buy-ship';
        buyBtn.textContent = `Buy ${hull.name}`;
        buyBtn.disabled = cargoOverflow || !canAfford;
        buyBtn.addEventListener('click', (event) => {
          if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
          buyShip(planet, hull.name);
        });

        buyBar.appendChild(warnEl);
        buyBar.appendChild(buyBtn);
        detailPanel.appendChild(buyBar);
        itemWrap.appendChild(detailPanel);
      }

      listEl.appendChild(itemWrap);
    }
  }

  function landOnPlanet(planet) {
    if (!planet) return false;
    const landingPerm = canShipLandOnPlanet(playerShip, planet, currentSystemId);
    if (!landingPerm.allowed) {
      const pName = (planet.data && planet.data.name) || 'This planet';
      showGameNotification(`${pName}: Landing request denied.`);
      return false;
    }
    isLanded = true;
    currentLandedPlanet = planet;
    resetTouchControls();

    if (playerShip && playerShip.data) {
      playerShip.data.vx = 0;
      playerShip.data.vy = 0;
      if (playerShip.data.engineLitSprite) playerShip.data.engineLitSprite.visible = false;
      if (playerShip.data.engineReverseSprite) playerShip.data.engineReverseSprite.visible = false;
      if (Array.isArray(playerShip.data.subEngines)) {
        for (const se of playerShip.data.subEngines) {
          if (se.engineLitSprite) se.engineLitSprite.visible = false;
          if (se.engineReverseSprite) se.engineReverseSprite.visible = false;
        }
      }

      // Dock all live non-disabled player escorts onto this planet and refuel them at player's expense on settled ports
      const livePlayerEscorts = ships.filter((s) =>
        s && s.data && !s.data.isDestroyed && !s.data.isDisabled && s.data.escortOwnerId === playerShip.data.id
      );
      for (let i = 0; i < livePlayerEscorts.length; i++) {
        const esc = livePlayerEscorts[i];
        const rec = serializeLiveNpcToRecord(esc, currentSystemId);
        rec.systemId = currentSystemId;
        rec.worldX = planet.data ? (planet.data.x || 0) : 0;
        rec.worldY = planet.data ? (planet.data.y || 0) : 0;
        rec.vx = 0;
        rec.vy = 0;
        rec.tradeState = createInitialTradeState({
          activity: 'LANDED',
          landedPlanetName: planet.data ? planet.data.name : null,
          pausedUntilDay: null,
          pendingAction: 'TAKE_OFF',
        });
        galaxyNpcRegistry.set(rec.id, rec);
        removeShipFromActiveSpace(esc);
      }

      if (planet.data && planet.data.settled === true) {
        const dockedEscorts = getFleetEscortsForLeader(playerShip.data.id, currentSystemId, true);
        if (dockedEscorts.length > 0) {
          refuelFleetEscortsOnPlanet(playerShip, dockedEscorts, planet.data);
        }
      }

      updateShipCount();
      updatePlayerStatusUI();
    }

    for (const k in keyState) {
      keyState[k] = false;
    }

    const modal = document.getElementById('planet-modal');
    const title = document.getElementById('planet-modal-title');
    const desc = document.getElementById('planet-modal-description') || document.getElementById('planet-modal-desc');
    const img = document.getElementById('planet-modal-image');
    const popEl = document.getElementById('planet-modal-population');
    const indEl = document.getElementById('planet-modal-industry');

    if (title) {
      title.textContent = planet.data.name;
    }
    if (desc) {
      desc.textContent = planet.data.description || '';
    }
    if (popEl) {
      const popVal = planet.data.population != null ? Math.round(Number(planet.data.population)) : 0;
      popEl.textContent = popVal > 0 ? popVal.toLocaleString() : 'Unpopulated';
    }
    if (indEl) {
      const ind = planet.data.industry ? getIndustryByIdLocal(planet.data.industry) : null;
      if (ind) {
        const outG = getGoodByIdLocal(ind.outputGoodId);
        const outName = outG ? outG.name : ind.outputGoodId;
        if (Array.isArray(ind.inputs) && ind.inputs.length > 0) {
          const inNames = ind.inputs.map((inp) => {
            const ig = getGoodByIdLocal(inp.goodId);
            return ig ? ig.name : inp.goodId;
          });
          indEl.textContent = `${ind.name} (${inNames.join(' + ')} → ${outName})`;
        } else {
          indEl.textContent = `${ind.name} (Produces ${outName})`;
        }
      } else {
        indEl.textContent = 'None';
      }
    }
    if (img) {
      if (planet.data.img) {
        img.src = planet.data.img;
        img.style.display = 'block';
      } else {
        img.style.display = 'none';
      }
    }

    selectedShipyardHullName = null;
    setPlanetTab('overview');
    renderPlanetModal();

    if (modal) {
      modal.classList.remove('hidden');
    }
    focusDefaultModalButton('planet-depart-btn');
    return true;
  }

  function departPlanet() {
    const departedPlanet = currentLandedPlanet;
    const wasLanded = isLanded;
    if (isReadingNews) closeNewsModal();
    isLanded = false;
    currentLandedPlanet = null;

    const modal = document.getElementById('planet-modal');
    if (modal) {
      modal.classList.add('hidden');
    }

    if (wasLanded && departedPlanet && departedPlanet.data && departedPlanet.data.name) {
      // Refuel any landed player escorts on settled ports before departure if affordable
      const localEscorts = getFleetEscortsForLeader(playerShip.data.id, currentSystemId, true);
      if (departedPlanet.data.settled === true && localEscorts.length > 0) {
        refuelFleetEscortsOnPlanet(playerShip, localEscorts, departedPlanet.data);
      }

      // Deduct crew wages and hired fleet daily costs upon departing a planet
      const allPlayerEscorts = getFleetEscortsForLeader(playerShip.data.id, null, true);
      const wagePayment = payDailyCrewAndFleetWages(playerShip, allPlayerEscorts);

      // Mark remaining docked player escorts at this planet to take off alongside the player
      const nextDay = galacticDayCount + 1;
      for (const rec of galaxyNpcRegistry.values()) {
        if (!rec || rec.isDestroyed) continue;
        if (rec.escortOwnerId !== playerShip.data.id || rec.systemId !== currentSystemId) continue;
        if (!rec.tradeState) rec.tradeState = createInitialTradeState();
        if (rec.tradeState.activity === 'LANDED') {
          rec.tradeState.pausedUntilDay = nextDay;
          rec.tradeState.landedPlanetName = departedPlanet.data.name;
        }
      }

      const newDate = advanceGalacticDate(1);
      organizeFleets([playerShip, ...ships]);
      updatePlayerStatusUI();

      const baseMsg = `Taking off from ${departedPlanet.data.name} on ${newDate}`;
      const payMsg = formatPlayerWagePaymentNotice(wagePayment);
      showGameNotification(payMsg ? `${baseMsg}. ${payMsg}` : baseMsg);
    }
  }

  function orientShipForWormholeExit(ship, toCenterX, toCenterY) {
    if (!ship || !ship.data || !ship.sprite) return;
    const dist = Math.hypot(toCenterX, toCenterY);
    if (dist > 0) {
      const heading = normalizeAngle(Math.atan2(toCenterX, -toCenterY));
      ship.sprite.rotation = heading;
      const maxSpeed = ship.data.maxSpeed != null
        ? ship.data.maxSpeed
        : ((ship.data.accel || 0) * ACCEL_LIMIT);
      ship.data.vx = Math.sin(heading) * maxSpeed;
      ship.data.vy = -Math.cos(heading) * maxSpeed;
    } else {
      ship.data.vx = 0;
      ship.data.vy = 0;
    }
  }

  function loadSystem(targetSystemId, fromSystemId = null) {
    const nextSys = getSystemByIdLocal(targetSystemId);
    if (!nextSys) return false;

    // Persist live NPCs in the system we are leaving before clearing sprites
    saveCurrentSystemNpcs();

    // Clear active projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      removeProjectile(projectiles[i]);
    }
    projectiles.length = 0;

    // Clear NPC sprites from the previous system (persistent data saved in galaxyNpcRegistry)
    for (let i = ships.length - 1; i >= 0; i--) {
      const s = ships[i];
      if (s && s.sprite) {
        if (s.sprite.parent && typeof s.sprite.parent.removeChild === 'function') {
          s.sprite.parent.removeChild(s.sprite);
        }
        if (typeof s.sprite.destroy === 'function') {
          s.sprite.destroy({ children: true });
        }
        s.sprite = null;
      }
    }
    ships.length = 0;
    collisionGridBuiltFrame = -1;

    // System-local provocation resets when transitioning to a new star system
    systemHostileFactions.clear();

    currentSystem = nextSys;
    currentSystemId = nextSys.id;
    selectedMapSystemId = nextSys.id;

    // Determine emergence offset: emerge at the return wormhole leading back to fromSystemId
    let offsetX = 0;
    let offsetY = 0;
    if (fromSystemId) {
      const prevSys = getSystemByIdLocal(fromSystemId);
      if (prevSys && Array.isArray(nextSys.connections) && nextSys.connections.includes(fromSystemId)) {
        const returnPos = computeWormholePositionLocal(nextSys, prevSys);
        if (returnPos) {
          offsetX = -returnPos.worldX;
          offsetY = -returnPos.worldY;
        }
      }
    }

    populateSystemCelestials(nextSys, offsetX, offsetY);

    if (playerShip && playerShip.data) {
      if (fromSystemId && (offsetX !== 0 || offsetY !== 0)) {
        orientShipForWormholeExit(playerShip, offsetX, offsetY);
      } else {
        playerShip.data.vx = 0;
        playerShip.data.vy = 0;
      }
      if (playerShip.data.engineLitSprite) playerShip.data.engineLitSprite.visible = false;
      if (playerShip.data.engineReverseSprite) playerShip.data.engineReverseSprite.visible = false;
      if (Array.isArray(playerShip.data.subEngines)) {
        for (const se of playerShip.data.subEngines) {
          if (se.engineLitSprite) se.engineLitSprite.visible = false;
          if (se.engineReverseSprite) se.engineReverseSprite.visible = false;
        }
      }
    }

    // Materialize persistent NPCs belonging to the destination system
    materializeSystemNpcs(nextSys.id);

    for (const k in keyState) {
      keyState[k] = false;
    }

    currentTargetId = null;
    hasClearedTarget = false;
    getCurrentTarget();
    updateShipCount();
    updatePlayerStatusUI();
    return true;
  }

  function enterWormhole(wormhole) {
    if (!wormhole || !wormhole.data || !wormhole.data.targetSystemId) return false;
    if (!hasShipJumpDrive(playerShip)) {
      showGameNotification('A Jump Drive is required to enter a wormhole.');
      return false;
    }
    const fuelCost = wormhole.data.fuelCost != null ? wormhole.data.fuelCost : WORMHOLE_FUEL_COST;
    const currentFuel = (playerShip && playerShip.data && playerShip.data.jumpFuel != null) ? playerShip.data.jumpFuel : 0;

    if (currentFuel < fuelCost) {
      showGameNotification("You don't have enough jump fuel to enter this wormhole.");
      return false;
    }

    const fromId = currentSystemId;
    const destId = wormhole.data.targetSystemId;
    const destSys = getSystemByIdLocal(destId);
    if (!destSys) return false;

    playerShip.data.jumpFuel = Math.max(0, currentFuel - fuelCost);

    // Prepare jump-capable player escorts with enough fuel to jump through the wormhole with the player
    const jumpingEscortIds = [];
    const liveEscortsToJump = ships.filter((s) =>
      s && s.data && !s.data.isDestroyed && !s.data.isDisabled &&
      s.data.escortOwnerId === playerShip.data.id &&
      hasShipJumpDrive(s) &&
      (Number(s.data.jumpFuel) || 0) >= fuelCost
    );
    const arrivalDay = galacticDayCount + 1;
    for (let i = 0; i < liveEscortsToJump.length; i++) {
      const esc = liveEscortsToJump[i];
      esc.data.jumpFuel = Math.max(0, (Number(esc.data.jumpFuel) || 0) - fuelCost);
      const rec = serializeLiveNpcToRecord(esc, destId);
      rec.systemId = destId;
      rec.worldX = 0;
      rec.worldY = 0;
      rec.vx = 0;
      rec.vy = 0;
      rec.tradeState = createInitialTradeState({
        activity: 'JUMPING',
        landedPlanetName: null,
        pausedUntilDay: arrivalDay,
        pendingAction: 'EMERGE_FROM_WORMHOLE',
        pendingJumpFromSystemId: fromId,
      });
      galaxyNpcRegistry.set(rec.id, rec);
      jumpingEscortIds.push(rec.id);
      removeShipFromActiveSpace(esc);
    }

    const transitioned = loadSystem(destId, fromId);
    if (transitioned) {
      const newDate = advanceGalacticDate(1);

      // Deduct crew wages and hired fleet daily costs upon exiting the wormhole
      const allPlayerEscorts = getFleetEscortsForLeader(playerShip.data.id, null, true);
      const wagePayment = payDailyCrewAndFleetWages(playerShip, allPlayerEscorts);
      organizeFleets([playerShip, ...ships]);

      // If any ship in the player's fleet now has 0 jump fuel after exiting the wormhole,
      // dispatch a fleetmate with >= 2 jump fuel to dock and transfer fuel!
      dispatchFleetFuelTransfers(playerShip);

      updatePlayerStatusUI();
      const baseMsg = `Entering the ${destSys.name} system on ${newDate}`;
      const payMsg = formatPlayerWagePaymentNotice(wagePayment);
      showGameNotification(payMsg ? `${baseMsg}. ${payMsg}` : baseMsg);
    }
    return transitioned;
  }

  // =========================================================================
  // PIRACY, BOARDING, PLUNDER & EMERGENCY REPAIR SYSTEM
  // =========================================================================
  const PIRATE_FACTIONS = new Set(['Orange', 'Purple']); // Corsair Raiders & Nebula Fleet
  const BOARDING_CREDIT_SEIZE_FRACTION = 0.25; // Seize 25% of onboard credits; 75% always protected

  function isPirateShip(ship) {
    if (!ship || !ship.data || ship.data.isPlayer) return false;
    const fname = getShipFactionName(ship);
    return !!(fname && PIRATE_FACTIONS.has(fname));
  }

  function getMinNonDisabledArmor(ship) {
    if (!ship || !ship.data) return 3;
    const maxA = ship.data.maxHullHealth || ship.data.maxArmor || (ship.data.hull && ship.data.hull.armor) || 10;
    return Math.min(maxA, Math.floor(maxA * DISABLED_ARMOR_THRESHOLD) + 1);
  }

  function ensureBoardingCreditFloor(ship) {
    if (!ship || !ship.data) return 0;
    const cur = Math.max(0, Math.floor(Number(ship.data.credits) || 0));
    const candidateFloor = cur - Math.floor(cur * BOARDING_CREDIT_SEIZE_FRACTION);
    if (ship.data.boardingProtectedCredits == null) {
      ship.data.boardingProtectedCredits = candidateFloor;
    } else if (candidateFloor > ship.data.boardingProtectedCredits) {
      // If ship later earned additional credits, protect 75% of the higher balance
      // while NEVER lowering the previously protected floor!
      ship.data.boardingProtectedCredits = candidateFloor;
    }
    return ship.data.boardingProtectedCredits;
  }

  function getSeizableCredits(ship) {
    if (!ship || !ship.data) return 0;
    const cur = Math.max(0, Math.floor(Number(ship.data.credits) || 0));
    const floor = ensureBoardingCreditFloor(ship);
    return Math.max(0, cur - floor);
  }

  function hasPlunderableCargoFor(targetShip, boarderShip) {
    if (!targetShip || !targetShip.data || !boarderShip || !boarderShip.data) return false;
    const entries = getShipCargoEntries(targetShip);
    if (entries.length === 0) return false;
    const freeSpace = Math.max(0, getShipCargoCapacity(boarderShip) - getShipCargoMass(boarderShip));
    for (let i = 0; i < entries.length; i++) {
      const unitMass = entries[i].unitMass != null ? entries[i].unitMass : 0;
      if (unitMass <= 0 || unitMass <= freeSpace) return true;
    }
    return false;
  }

  function getSeizableJumpFuel(boarderShip, targetShip) {
    if (!boarderShip || !boarderShip.data || !targetShip || !targetShip.data) return 0;
    const targetFuel = Math.max(0, Math.floor(Number(targetShip.data.jumpFuel) || 0));
    const boarderFuel = Math.max(0, Math.floor(Number(boarderShip.data.jumpFuel) || 0));
    const boarderMaxFuel = Math.max(0, Math.floor(Number(boarderShip.data.maxJumpFuel) || 0));
    const freeFuelSpace = Math.max(0, boarderMaxFuel - boarderFuel);
    return Math.min(targetFuel, freeFuelSpace);
  }

  function canShipPlunderTarget(boarderShip, targetShip) {
    if (!boarderShip || !targetShip || !targetShip.data) return false;
    if (targetShip.data.isDestroyed || !targetShip.data.isDisabled) return false;
    return (
      getSeizableCredits(targetShip) > 0 ||
      getSeizableJumpFuel(boarderShip, targetShip) > 0 ||
      hasPlunderableCargoFor(targetShip, boarderShip)
    );
  }

  function seizeJumpFuelFromShip(boarderShip, targetShip, quantity = 1) {
    if (!boarderShip || !boarderShip.data || !targetShip || !targetShip.data) {
      return { ok: false, reason: 'invalid', amount: 0 };
    }
    const qty = Math.floor(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return { ok: false, reason: 'quantity', amount: 0 };
    }
    const targetFuel = Math.max(0, Math.floor(Number(targetShip.data.jumpFuel) || 0));
    if (targetFuel <= 0) {
      return { ok: false, reason: 'none', amount: 0 };
    }
    const boarderFuel = Math.max(0, Math.floor(Number(boarderShip.data.jumpFuel) || 0));
    const boarderMaxFuel = Math.max(0, Math.floor(Number(boarderShip.data.maxJumpFuel) || 0));
    const freeFuelSpace = Math.max(0, boarderMaxFuel - boarderFuel);
    if (freeFuelSpace <= 0) {
      if (boarderShip === playerShip) {
        showGameNotification('No room in your jump fuel cells.');
      }
      return { ok: false, reason: 'capacity', amount: 0 };
    }
    const amount = Math.min(qty, targetFuel, freeFuelSpace);
    if (amount <= 0) {
      return { ok: false, reason: 'none', amount: 0 };
    }

    targetShip.data.jumpFuel = targetFuel - amount;
    boarderShip.data.jumpFuel = Math.min(boarderMaxFuel, boarderFuel + amount);

    if (boarderShip === playerShip || targetShip === playerShip) {
      updatePlayerStatusUI();
    }
    if (isBoarding && currentBoardedShip === targetShip) {
      renderBoardingModal();
    }
    return { ok: true, amount };
  }

  function seizeCreditsFromShip(boarderShip, targetShip) {
    if (!boarderShip || !boarderShip.data || !targetShip || !targetShip.data) {
      return { ok: false, reason: 'invalid', amount: 0 };
    }
    const amount = getSeizableCredits(targetShip);
    if (amount <= 0) {
      return { ok: false, reason: 'none', amount: 0 };
    }
    targetShip.data.credits = Math.max(0, (Number(targetShip.data.credits) || 0) - amount);
    boarderShip.data.credits = (Number(boarderShip.data.credits) || 0) + amount;

    if (boarderShip === playerShip || targetShip === playerShip) {
      updatePlayerStatusUI();
    }
    if (isBoarding && currentBoardedShip === targetShip) {
      renderBoardingModal();
    }
    return { ok: true, amount };
  }

  function seizeCargoFromShip(boarderShip, targetShip, goodId, quantity = 1) {
    if (!boarderShip || !boarderShip.data || !targetShip || !targetShip.data || !targetShip.data.cargo) {
      return { ok: false, reason: 'invalid' };
    }
    const qty = Math.floor(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return { ok: false, reason: 'quantity' };
    }
    const entry = targetShip.data.cargo[goodId];
    if (!entry || entry.quantity < qty) {
      return { ok: false, reason: 'inventory' };
    }
    const good = getGoodByIdLocal(goodId);
    const unitMass = entry.unitMass != null ? entry.unitMass : (good && good.unitMass != null ? good.unitMass : 0);
    const goodName = entry.name || (good && good.name) || goodId;
    const freeSpace = Math.max(0, getShipCargoCapacity(boarderShip) - getShipCargoMass(boarderShip));
    if (unitMass * qty > freeSpace) {
      if (boarderShip === playerShip) {
        showGameNotification('Not enough cargo space available.');
      }
      return { ok: false, reason: 'capacity' };
    }

    entry.quantity -= qty;
    if (entry.quantity <= 0) {
      delete targetShip.data.cargo[goodId];
    }

    if (!boarderShip.data.cargo) boarderShip.data.cargo = {};
    const prev = boarderShip.data.cargo[goodId];
    const oldQty = prev ? prev.quantity : 0;
    const oldAvg = prev ? prev.avgPrice : 0;
    const newQty = oldQty + qty;
    const newAvg = newQty > 0 ? ((oldQty * oldAvg) / newQty) : 0; // Seized cargo cost 0 cr

    boarderShip.data.cargo[goodId] = {
      goodId,
      name: goodName,
      unitMass,
      quantity: newQty,
      avgPrice: newAvg,
    };

    recalculateShipPhysics(boarderShip);
    recalculateShipPhysics(targetShip);

    if (boarderShip === playerShip || targetShip === playerShip) {
      updatePlayerStatusUI();
    }
    if (isBoarding && currentBoardedShip === targetShip) {
      renderBoardingModal();
    }
    return { ok: true, goodId, name: goodName, quantity: qty, unitMass };
  }

  function seizeAllFromShip(boarderShip, targetShip) {
    if (!boarderShip || !targetShip || !targetShip.data) {
      return { creditsTaken: 0, fuelTaken: 0, cargoTaken: [] };
    }
    const credRes = seizeCreditsFromShip(boarderShip, targetShip);
    const creditsTaken = credRes.ok ? credRes.amount : 0;

    const maxFuelTake = getSeizableJumpFuel(boarderShip, targetShip);
    const fuelRes = maxFuelTake > 0 ? seizeJumpFuelFromShip(boarderShip, targetShip, maxFuelTake) : { ok: false, amount: 0 };
    const fuelTaken = fuelRes.ok ? fuelRes.amount : 0;

    const cargoTaken = [];

    // Take highest value-per-kg cargo first
    const entries = getShipCargoEntries(targetShip).slice().sort((a, b) => {
      const gA = getGoodByIdLocal(a.goodId);
      const gB = getGoodByIdLocal(b.goodId);
      const valA = ((gA && gA.basePrice) || 50) / Math.max(1, a.unitMass || 1);
      const valB = ((gB && gB.basePrice) || 50) / Math.max(1, b.unitMass || 1);
      return valB - valA;
    });

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const freeSpace = Math.max(0, getShipCargoCapacity(boarderShip) - getShipCargoMass(boarderShip));
      const maxFit = entry.unitMass > 0 ? Math.floor(freeSpace / entry.unitMass) : entry.quantity;
      const takeQty = Math.min(entry.quantity, maxFit);
      if (takeQty <= 0) continue;
      const res = seizeCargoFromShip(boarderShip, targetShip, entry.goodId, takeQty);
      if (res.ok) {
        cargoTaken.push({ goodId: res.goodId, name: res.name, quantity: res.quantity });
      }
    }

    return { creditsTaken, fuelTaken, cargoTaken };
  }

  function repairDisabledShip(targetShip, repairerShip = null) {
    if (!targetShip || !targetShip.data || targetShip.data.isDestroyed) {
      return { ok: false, reason: 'invalid' };
    }
    const wasDisabled = !!targetShip.data.isDisabled;
    const minOperational = getMinNonDisabledArmor(targetShip);
    if ((targetShip.data.hullHealth || 0) < minOperational) {
      targetShip.data.hullHealth = minOperational;
    }
    targetShip.data.armor = targetShip.data.hullHealth;
    targetShip.data.isDisabled = false;
    targetShip.data.disabledSinceDay = null;
    targetShip.data.playerBoardedWhileDisabled = false;
    targetShip.data.aiState = 'APPROACH';

    if (repairerShip === playerShip && targetShip !== playerShip) {
      targetShip.data.hostileToPlayer = false;
      targetShip.data.playerDamageDealt = 0;
      targetShip.data.playerProvokeRepApplied = false;
      if (targetShip.data.combatTarget === playerShip) {
        targetShip.data.combatTarget = null;
      }
      if (wasDisabled) {
        applyPlayerShipReputationAction(targetShip, 'repair', REPUTATION_DELTAS_LOCAL.REPAIR_SHIP);
      }
    }

    if (targetShip === playerShip || repairerShip === playerShip) {
      updatePlayerStatusUI();
    }
    return { ok: true, newArmor: targetShip.data.hullHealth };
  }

  function executeNpcPiratePlunder(pirateShip, targetShip) {
    if (!pirateShip || !targetShip || !targetShip.data) return { creditsTaken: 0, fuelTaken: 0, cargoTaken: [] };
    const result = seizeAllFromShip(pirateShip, targetShip);
    pirateShip.data.plunderTarget = null;

    if (targetShip === playerShip) {
      const pirateName = pirateShip.data.shipName || (pirateShip.data.hull && pirateShip.data.hull.name) || 'Pirates';
      const takenParts = [];
      if (result.creditsTaken > 0) {
        takenParts.push(`${result.creditsTaken.toLocaleString()} cr`);
      }
      if (result.fuelTaken > 0) {
        takenParts.push(`${result.fuelTaken} jump fuel`);
      }
      if (result.cargoTaken.length > 0) {
        takenParts.push(formatCargoListForDialogue(result.cargoTaken));
      }
      if (takenParts.length > 0) {
        const listStr = takenParts.length <= 2
          ? takenParts.join(' and ')
          : `${takenParts.slice(0, -1).join(', ')}, and ${takenParts[takenParts.length - 1]}`;
        showGameNotification(`Boarded by ${pirateName}! Seized ${listStr}.`);
      } else {
        showGameNotification(`Boarded by ${pirateName}, but they found nothing left to seize.`);
      }
    }
    return result;
  }

  function findNearestPlunderableHostile(pirateShip, allCombatants, factionEntry = null) {
    if (!pirateShip || !pirateShip.data || !pirateShip.sprite) return null;
    const originX = getSimOriginX();
    const originY = getSimOriginY();
    const sx = pirateShip.sprite.x;
    const sy = pirateShip.sprite.y;

    let best = null;
    let bestDistSq = Infinity;

    const consider = (cand) => {
      if (!cand || cand === pirateShip || !cand.sprite || cand.sprite.destroyed || !cand.data) return;
      if (cand.data.isDestroyed || !cand.data.isDisabled) return;
      if (cand === playerShip && isGodMode) return;
      if (!areShipsHostile(pirateShip, cand)) return;
      if (!canShipPlunderTarget(pirateShip, cand)) return;
      const distSq = getShortestWrappedDistSq(sx, sy, cand.sprite.x, cand.sprite.y, originX, originY);
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        best = cand;
      }
    };

    if (factionEntry) {
      const hostileArrays = factionEntry.hostileNpcArrays;
      for (let a = 0; a < hostileArrays.length; a++) {
        const arr = hostileArrays[a];
        for (let i = 0; i < arr.length; i++) {
          consider(arr[i]);
        }
      }
      if (!activeSimCtx && (factionEntry.factionHostileToPlayer || pirateShip.data.hostileToPlayer)) {
        consider(playerShip);
      }
      if (pirateShip.data.lastAttacker) {
        consider(pirateShip.data.lastAttacker);
      }
      return best;
    }

    if (Array.isArray(allCombatants)) {
      for (let i = 0; i < allCombatants.length; i++) {
        consider(allCombatants[i]);
      }
    }
    return best;
  }

  function getNpcRepairFee(ship) {
    if (!ship || !ship.data) return 0;
    const disposition = getHailDisposition(ship);
    if (disposition === 'friendly') return 0;
    if (disposition === 'neutral') {
      const shipVal = getShipTotalValue(playerShip);
      return Math.min(500, Math.max(150, Math.round(shipVal * 0.01)));
    }
    return null; // hostile ships will not repair
  }

  function requestRepairFromShip(ship = currentHailedShip) {
    if (!ship || !ship.data || ship.data.isDestroyed || ship.data.isDisabled) {
      return { ok: false, reason: 'ship_unavailable' };
    }
    if (!playerShip || !playerShip.data || !playerShip.data.isDisabled || playerShip.data.isDestroyed) {
      return { ok: false, reason: 'not_disabled' };
    }
    const disposition = getHailDisposition(ship);
    if (disposition === 'hostile') {
      return { ok: false, reason: 'hostile' };
    }
    if (ship.data.repairTarget === playerShip) {
      return { ok: false, reason: 'already_en_route' };
    }

    const fee = getNpcRepairFee(ship);
    const credits = Math.round(playerShip.data.credits != null ? playerShip.data.credits : 0);
    if (fee > 0 && credits < fee) {
      const msgEl = document.getElementById('hail-message');
      if (msgEl) {
        msgEl.textContent = `Sorry, captain—my repair crew needs ${fee.toLocaleString()} cr for parts and labor.`;
      }
      showGameNotification(`Not enough credits for emergency repair (${fee.toLocaleString()} cr required).`);
      return { ok: false, reason: 'credits', fee };
    }

    if (fee > 0) {
      playerShip.data.credits = credits - fee;
      ship.data.credits = (Number(ship.data.credits) || 0) + fee;
      updatePlayerStatusUI();
    }

    ship.data.repairTarget = playerShip;
    ship.data.aiState = 'REPAIR_ASSIST';
    const shipName = ship.data.shipName || (ship.data.hull && ship.data.hull.name) || 'Allied vessel';
    const msgEl = document.getElementById('hail-message');
    if (msgEl) {
      msgEl.textContent = fee > 0
        ? `Payment received (${fee.toLocaleString()} cr). Hold tight, captain—moving in to patch your hull.`
        : `Hang tight, friend—moving in to patch your hull back to operational status, no charge.`;
    }
    const reqBtn = document.getElementById('hail-request-repair-btn');
    if (reqBtn) {
      reqBtn.textContent = 'Repair En Route';
      reqBtn.disabled = true;
    }
    showGameNotification(`${shipName} is en route to repair your ship.`);
    return { ok: true, fee, repairer: ship };
  }

  function setBoardingViewMode(mode) {
    boardingViewMode = mode === 'plunder' ? 'plunder' : 'choice';
    if (
      boardingViewMode === 'plunder' &&
      currentBoardedShip &&
      currentBoardedShip.data &&
      currentBoardedShip !== playerShip &&
      !currentBoardedShip.data.playerBoardedWhileDisabled
    ) {
      currentBoardedShip.data.playerBoardedWhileDisabled = true;
      applyPlayerShipReputationAction(currentBoardedShip, 'board', REPUTATION_DELTAS_LOCAL.BOARD_SHIP);
    }
    const contentEl = document.getElementById('boarding-modal-content');
    const choicePanel = document.getElementById('boarding-panel-choice');
    const plunderPanel = document.getElementById('boarding-panel-plunder');

    if (contentEl && contentEl.classList) {
      if (boardingViewMode === 'choice') contentEl.classList.add('boarding-choice-mode');
      else contentEl.classList.remove('boarding-choice-mode');
    }
    if (choicePanel && choicePanel.classList) {
      if (boardingViewMode === 'choice') choicePanel.classList.remove('hidden');
      else choicePanel.classList.add('hidden');
    }
    if (plunderPanel && plunderPanel.classList) {
      if (boardingViewMode === 'plunder') plunderPanel.classList.remove('hidden');
      else plunderPanel.classList.add('hidden');
    }

    if (currentBoardedShip) {
      renderBoardingModal();
    }
    focusDefaultModalButton(boardingViewMode === 'plunder' ? 'boarding-plunder-close-btn' : 'boarding-board-btn');
  }

  function renderBoardingModal() {
    const target = currentBoardedShip;
    if (!target || !target.data || !playerShip || !playerShip.data) return;

    const hull = target.data.hull || {};
    const hullName = hull.name || 'Unknown Vessel';
    const hullClass = hull.hullClass || 'Starship';
    const shipName = target.data.shipName || `${hullName} #${target.data.id}`;
    const paint = target.data.paint || NEUTRAL_PAINT;
    const factionLabel = paint ? (paint.label || paint.name || 'Independent') : 'Independent';
    const curArmor = Math.ceil(target.data.hullHealth != null ? target.data.hullHealth : 0);
    const maxArmor = Math.round(target.data.maxHullHealth || target.data.maxArmor || 10);
    const minRepairArmor = getMinNonDisabledArmor(target);

    const playerCredits = Math.round(playerShip.data.credits != null ? playerShip.data.credits : 0);
    const playerCargoMass = getShipCargoMass(playerShip);
    const playerCargoCap = getShipCargoCapacity(playerShip);
    const remainingSpace = Math.max(0, playerCargoCap - playerCargoMass);
    const playerFuel = Math.max(0, Math.floor(Number(playerShip.data.jumpFuel) || 0));
    const playerMaxFuel = Math.max(0, Math.floor(Number(playerShip.data.maxJumpFuel) || 0));

    const seizableCredits = getSeizableCredits(target);
    const targetFuel = Math.max(0, Math.floor(Number(target.data.jumpFuel) || 0));
    const targetMaxFuel = Math.max(0, Math.floor(Number(target.data.maxJumpFuel) || 0));
    const seizableFuel = getSeizableJumpFuel(playerShip, target);
    const targetCargoEntries = getShipCargoEntries(target);
    const targetCargoMass = getShipCargoMass(target);

    const titleEl = document.getElementById('boarding-ship-title');
    const classEl = document.getElementById('boarding-ship-class');
    const armorEl = document.getElementById('boarding-ship-armor');
    const factionEl = document.getElementById('boarding-faction-badge');
    const creditsEl = document.getElementById('boarding-player-credits');
    const cargoEl = document.getElementById('boarding-player-cargo');
    const fuelEl = document.getElementById('boarding-player-fuel');
    const summaryEl = document.getElementById('boarding-choice-summary');

    if (titleEl) titleEl.textContent = shipName;
    if (classEl) classEl.textContent = `${hullName} • ${hullClass}`;
    if (armorEl) armorEl.textContent = `Armor: ${curArmor} / ${maxArmor}`;
    if (factionEl) {
      factionEl.textContent = factionLabel;
      if (factionEl.style && paint && paint.hex) factionEl.style.color = paint.hex;
    }
    if (creditsEl) creditsEl.textContent = `${playerCredits.toLocaleString()} cr`;
    if (cargoEl) cargoEl.textContent = `${Math.round(playerCargoMass).toLocaleString()} / ${Math.round(playerCargoCap).toLocaleString()} kg`;
    if (fuelEl) fuelEl.textContent = `${playerFuel} / ${playerMaxFuel}`;

    if (summaryEl) {
      const cargoInfo = targetCargoEntries.length > 0
        ? `${Math.round(targetCargoMass).toLocaleString()} kg of cargo (${targetCargoEntries.length} ${targetCargoEntries.length === 1 ? 'type' : 'types'})`
        : 'an empty cargo hold';
      summaryEl.textContent =
        `Docking clamps engaged with the disabled ${shipName}. Scanners detect ${seizableCredits.toLocaleString()} cr in unsecured credits, ` +
        `${targetFuel} jump fuel, and ${cargoInfo}. Choose whether to repair its hull so it can fly again, or board it to seize what you can carry.`;
    }

    const previewCanvas = document.getElementById('boarding-ship-preview-canvas');
    drawShipPreviewOnCanvas(previewCanvas, target, 56, 56, 10);

    // Render Plunder Left Column (Target Ship Hold & Vault)
    const targetListEl = document.getElementById('boarding-target-list');
    if (targetListEl && typeof document !== 'undefined' && typeof document.createElement === 'function') {
      targetListEl.innerHTML = '';

      // Unsecured Credits Row
      const credRow = document.createElement('div');
      credRow.className = 'trade-row';
      if (typeof credRow.setAttribute === 'function') credRow.setAttribute('data-plunder-credits', 'true');

      const credInfo = document.createElement('div');
      credInfo.className = 'trade-row-info';
      const credTitle = document.createElement('div');
      credTitle.className = 'trade-good-name';
      credTitle.textContent = 'Unsecured Credits';
      const credMeta = document.createElement('div');
      credMeta.className = 'trade-good-meta';
      const credPrice = document.createElement('span');
      credPrice.className = 'trade-price-tag';
      credPrice.textContent = `${seizableCredits.toLocaleString()} cr`;
      credMeta.appendChild(credPrice);
      credInfo.appendChild(credTitle);
      credInfo.appendChild(credMeta);

      const credActions = document.createElement('div');
      credActions.className = 'trade-row-actions';
      const seizeCredBtn = document.createElement('button');
      seizeCredBtn.id = 'boarding-seize-credits-btn';
      seizeCredBtn.type = 'button';
      seizeCredBtn.className = 'trade-btn';
      seizeCredBtn.textContent = seizableCredits > 0 ? 'Seize' : 'None';
      seizeCredBtn.disabled = seizableCredits <= 0;
      seizeCredBtn.addEventListener('click', (event) => {
        if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
        seizeCreditsFromShip(playerShip, target);
      });
      credActions.appendChild(seizeCredBtn);
      credRow.appendChild(credInfo);
      credRow.appendChild(credActions);
      targetListEl.appendChild(credRow);

      // Jump Fuel Row
      const fuelRow = document.createElement('div');
      fuelRow.className = 'trade-row';
      if (typeof fuelRow.setAttribute === 'function') fuelRow.setAttribute('data-plunder-fuel', 'true');

      const fuelInfo = document.createElement('div');
      fuelInfo.className = 'trade-row-info';
      const fuelTitle = document.createElement('div');
      fuelTitle.className = 'trade-good-name';
      fuelTitle.textContent = 'Jump Fuel';
      const fuelMeta = document.createElement('div');
      fuelMeta.className = 'trade-good-meta';
      fuelMeta.textContent = `Aboard: ${targetFuel} / ${targetMaxFuel}`;
      fuelInfo.appendChild(fuelTitle);
      fuelInfo.appendChild(fuelMeta);

      const fuelActions = document.createElement('div');
      fuelActions.className = 'trade-row-actions';
      const takeOneFuelBtn = document.createElement('button');
      takeOneFuelBtn.type = 'button';
      takeOneFuelBtn.className = 'trade-btn';
      takeOneFuelBtn.textContent = 'Take 1';
      takeOneFuelBtn.disabled = seizableFuel < 1;
      takeOneFuelBtn.addEventListener('click', (event) => {
        if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
        seizeJumpFuelFromShip(playerShip, target, 1);
      });

      const takeMaxFuelBtn = document.createElement('button');
      takeMaxFuelBtn.type = 'button';
      takeMaxFuelBtn.className = 'trade-btn';
      takeMaxFuelBtn.textContent = 'Max';
      takeMaxFuelBtn.disabled = seizableFuel < 1;
      takeMaxFuelBtn.addEventListener('click', (event) => {
        if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
        if (seizableFuel > 0) seizeJumpFuelFromShip(playerShip, target, seizableFuel);
      });

      fuelActions.appendChild(takeOneFuelBtn);
      fuelActions.appendChild(takeMaxFuelBtn);
      fuelRow.appendChild(fuelInfo);
      fuelRow.appendChild(fuelActions);
      targetListEl.appendChild(fuelRow);

      // Target Cargo Rows
      if (targetCargoEntries.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'trade-empty-msg';
        empty.textContent = 'No cargo remaining aboard target vessel.';
        targetListEl.appendChild(empty);
      } else {
        for (let i = 0; i < targetCargoEntries.length; i++) {
          const entry = targetCargoEntries[i];
          const maxFit = entry.unitMass > 0 ? Math.floor(remainingSpace / entry.unitMass) : entry.quantity;
          const maxTake = Math.max(0, Math.min(entry.quantity, maxFit));

          const row = document.createElement('div');
          row.className = 'trade-row';
          if (typeof row.setAttribute === 'function') row.setAttribute('data-plunder-good', entry.goodId);

          const info = document.createElement('div');
          info.className = 'trade-row-info';
          const nameEl = document.createElement('div');
          nameEl.className = 'trade-good-name';
          nameEl.textContent = `${entry.name} (${entry.unitMass} kg)`;
          const meta = document.createElement('div');
          meta.className = 'trade-good-meta';
          meta.textContent = `Aboard: ${entry.quantity} • Total: ${Math.round(entry.totalMass).toLocaleString()} kg`;
          info.appendChild(nameEl);
          info.appendChild(meta);

          const actions = document.createElement('div');
          actions.className = 'trade-row-actions';
          const takeOneBtn = document.createElement('button');
          takeOneBtn.type = 'button';
          takeOneBtn.className = 'trade-btn';
          takeOneBtn.textContent = 'Take 1';
          takeOneBtn.disabled = maxTake < 1;
          takeOneBtn.addEventListener('click', (event) => {
            if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
            seizeCargoFromShip(playerShip, target, entry.goodId, 1);
          });

          const takeMaxBtn = document.createElement('button');
          takeMaxBtn.type = 'button';
          takeMaxBtn.className = 'trade-btn';
          takeMaxBtn.textContent = 'Max';
          takeMaxBtn.disabled = maxTake < 1;
          takeMaxBtn.addEventListener('click', (event) => {
            if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
            if (maxTake > 0) seizeCargoFromShip(playerShip, target, entry.goodId, maxTake);
          });

          actions.appendChild(takeOneBtn);
          actions.appendChild(takeMaxBtn);
          row.appendChild(info);
          row.appendChild(actions);
          targetListEl.appendChild(row);
        }
      }
    }

    // Render Plunder Right Column (Player's Cargo Hold)
    const playerListEl = document.getElementById('boarding-player-list');
    if (playerListEl && typeof document !== 'undefined' && typeof document.createElement === 'function') {
      playerListEl.innerHTML = '';
      const playerEntries = getShipCargoEntries(playerShip);
      if (playerEntries.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'trade-empty-msg';
        empty.textContent = 'Your cargo hold is empty.';
        playerListEl.appendChild(empty);
      } else {
        for (let i = 0; i < playerEntries.length; i++) {
          const entry = playerEntries[i];
          const row = document.createElement('div');
          row.className = 'trade-row';
          const info = document.createElement('div');
          info.className = 'trade-row-info';
          const nameEl = document.createElement('div');
          nameEl.className = 'trade-good-name';
          nameEl.textContent = `${entry.name} ×${entry.quantity}`;
          const meta = document.createElement('div');
          meta.className = 'trade-good-meta';
          meta.textContent = `${Math.round(entry.totalMass).toLocaleString()} kg • Avg Paid: ${formatAvgPrice(entry.avgPrice)} cr`;
          info.appendChild(nameEl);
          info.appendChild(meta);
          row.appendChild(info);
          playerListEl.appendChild(row);
        }
      }
    }

    const seizeAllBtn = document.getElementById('boarding-seize-all-btn');
    if (seizeAllBtn) {
      seizeAllBtn.disabled = !(seizableCredits > 0 || seizableFuel > 0 || hasPlunderableCargoFor(target, playerShip));
    }
  }

  function openBoardingModal(ship) {
    if (!ship || !ship.data || ship.data.isDestroyed || !ship.data.isDisabled) return false;
    isBoarding = true;
    currentBoardedShip = ship;
    ensureBoardingCreditFloor(ship);

    for (const k in keyState) {
      keyState[k] = false;
    }
    if (playerShip && playerShip.data) {
      if (playerShip.data.engineLitSprite) playerShip.data.engineLitSprite.visible = false;
      if (playerShip.data.engineReverseSprite) playerShip.data.engineReverseSprite.visible = false;
    }

    setBoardingViewMode('choice');

    const modal = document.getElementById('boarding-modal');
    if (modal) {
      modal.classList.remove('hidden');
    }
    return true;
  }

  function attemptLanding() {
    if (isGamePaused || isLanded || isBoarding || isRecovering) return false;
    if (!playerShip || !playerShip.sprite || !playerShip.data) return false;
    if (playerShip.data.isDisabled || playerShip.data.isDestroyed) return false;

    const playerPivotX = playerShip.sprite.x;
    const playerPivotY = playerShip.sprite.y;

    // 1. Check disabled NPC ships first (overlapping hitboxes + matched speed -> Repair / Board docking modal)
    const playerHullRadius = (playerShip.data.hull && playerShip.data.hull.hullRadius) || 7;
    let targetDisabledShip = null;
    let minDisabledDistSq = Infinity;
    for (let i = 0; i < ships.length; i++) {
      const s = ships[i];
      if (!s || !s.sprite || s.sprite.destroyed || !s.data || s.data.isDestroyed || !s.data.isDisabled) continue;
      const targetHullRadius = (s.data.hull && s.data.hull.hullRadius) || 7;
      const overlapRadius = playerHullRadius + targetHullRadius;
      const distSq = getShortestWrappedDistSq(playerPivotX, playerPivotY, s.sprite.x, s.sprite.y, playerPivotX, playerPivotY);
      if (distSq <= overlapRadius * overlapRadius && distSq < minDisabledDistSq) {
        minDisabledDistSq = distSq;
        targetDisabledShip = s;
      }
    }

    if (targetDisabledShip) {
      const relSpeed = Math.hypot(
        (playerShip.data.vx || 0) - (targetDisabledShip.data.vx || 0),
        (playerShip.data.vy || 0) - (targetDisabledShip.data.vy || 0)
      );
      if (relSpeed >= LANDING_SPEED_LIMIT) {
        showGameNotification("Match speed with the disabled ship to dock.");
        return false;
      }
      return openBoardingModal(targetDisabledShip);
    }

    let targetPlanet = null;
    let targetWormhole = null;
    let minOverlapDist = Infinity;

    if (typeof planets !== 'undefined' && planets) {
      for (let i = 0; i < planets.length; i++) {
        const p = planets[i];
        if (!p || !p.sprite || (p.data && p.data.isDestroyed)) continue;
        const px = p.sprite.x != null ? p.sprite.x : (p.particle ? p.particle.x : p.data.x);
        const py = p.sprite.y != null ? p.sprite.y : (p.particle ? p.particle.y : p.data.y);
        const dist = Math.hypot(playerPivotX - px, playerPivotY - py);
        const planetRadius = (p.data && p.data.radius) || 100;
        if (dist <= planetRadius && dist < minOverlapDist) {
          minOverlapDist = dist;
          targetPlanet = p;
          targetWormhole = null;
        }
      }
    }

    if (typeof wormholes !== 'undefined' && wormholes) {
      for (let i = 0; i < wormholes.length; i++) {
        const w = wormholes[i];
        if (!w || !w.sprite || (w.data && w.data.isDestroyed)) continue;
        const wx = w.sprite.x;
        const wy = w.sprite.y;
        const dist = Math.hypot(playerPivotX - wx, playerPivotY - wy);
        const whRadius = (w.data && w.data.radius) || WORMHOLE_RADIUS;
        if (dist <= whRadius && dist < minOverlapDist) {
          minOverlapDist = dist;
          targetWormhole = w;
          targetPlanet = null;
        }
      }
    }

    if (targetWormhole) {
      return enterWormhole(targetWormhole);
    }

    if (!targetPlanet) {
      showGameNotification("You're not close enough to any locations to land.");
      return false;
    }

    const speed = Math.hypot(playerShip.data.vx || 0, playerShip.data.vy || 0);
    if (speed >= 10) {
      showGameNotification("You're moving too quickly to land.");
      return false;
    }

    return landOnPlanet(targetPlanet);
  }

  /**
   * Unified Interact key (E): acts on the currently targeted entity:
   * - Planet: checks landing permission, distance, and speed before landing.
   * - Disabled ship: checks hitbox overlap and matched speed before opening boarding modal.
   * - Non-disabled ship: hails the targeted ship.
   * - Wormhole: checks distance before entering.
   */
  function interactWithTarget() {
    if (isGamePaused || isLanded || isHailing || isBoarding || isRecovering) return false;
    if (!playerShip || !playerShip.sprite || !playerShip.data || playerShip.data.isDestroyed) return false;

    const target = getCurrentTarget();
    if (!target || !target.data) {
      showGameNotification("No target selected to interact with.");
      return false;
    }

    // 1. Targeting a non-disabled ship -> hail (allowed even if player is disabled so they can request repairs)
    if (!target.data.isPlanet && !target.data.isWormhole && !target.data.isDisabled) {
      if (target.data.isDestroyed) {
        showGameNotification("Target ship has been destroyed.");
        return false;
      }
      return openHailModal(target);
    }

    // All docking/landing/wormhole actions require an operational player ship
    if (playerShip.data.isDisabled) return false;

    const playerX = playerShip.sprite.x;
    const playerY = playerShip.sprite.y;

    // 2. Targeting a planet
    if (target.data.isPlanet) {
      const planetName = target.data.name || 'Planet';
      const perm = canShipLandOnPlanet(playerShip, target, currentSystemId);
      if (!perm.allowed) {
        showGameNotification(`${planetName}: Landing request denied.`);
        return false;
      }
      const px = target.sprite && target.sprite.x != null
        ? target.sprite.x
        : (target.particle ? target.particle.x : target.data.x);
      const py = target.sprite && target.sprite.y != null
        ? target.sprite.y
        : (target.particle ? target.particle.y : target.data.y);
      const dist = Math.hypot(playerX - px, playerY - py);
      const planetRadius = target.data.radius || 100;
      if (dist > planetRadius) {
        showGameNotification(`${planetName}: Landing request received. Approach the planet and slow to land.`);
        return false;
      }
      const speed = Math.hypot(playerShip.data.vx || 0, playerShip.data.vy || 0);
      if (speed >= LANDING_SPEED_LIMIT) {
        showGameNotification("You're moving too quickly to land.");
        return false;
      }
      return landOnPlanet(target);
    }

    // 3. Targeting a wormhole
    if (target.data.isWormhole) {
      const wx = target.sprite ? target.sprite.x : 0;
      const wy = target.sprite ? target.sprite.y : 0;
      const dist = Math.hypot(playerX - wx, playerY - wy);
      const whRadius = target.data.radius || WORMHOLE_RADIUS;
      if (dist > whRadius) {
        showGameNotification("You're not close enough to enter this wormhole.");
        return false;
      }
      return enterWormhole(target);
    }

    // 4. Targeting a disabled ship -> check proximity & matched speed before boarding
    if (target.data.isDisabled) {
      if (target.data.isDestroyed || !target.sprite || target.sprite.destroyed) {
        showGameNotification("Target ship has been destroyed.");
        return false;
      }
      const targetName = target.data.shipName || (target.data.hull && target.data.hull.name) || 'the disabled ship';
      const playerHullRadius = (playerShip.data.hull && playerShip.data.hull.hullRadius) || 7;
      const targetHullRadius = (target.data.hull && target.data.hull.hullRadius) || 7;
      const overlapRadius = playerHullRadius + targetHullRadius;
      const distSq = getShortestWrappedDistSq(playerX, playerY, target.sprite.x, target.sprite.y, playerX, playerY);
      if (distSq > overlapRadius * overlapRadius) {
        showGameNotification(`You're not close enough to board ${targetName}.`);
        return false;
      }
      const relSpeed = Math.hypot(
        (playerShip.data.vx || 0) - (target.data.vx || 0),
        (playerShip.data.vy || 0) - (target.data.vy || 0)
      );
      if (relSpeed >= LANDING_SPEED_LIMIT) {
        showGameNotification(`You're moving too quickly to board ${targetName}.`);
        return false;
      }
      return openBoardingModal(target);
    }

    return false;
  }

  function getHailDisposition(ship) {
    if (!ship || !ship.data) return 'neutral';
    if (doesShipConsiderHostile(ship, playerShip)) {
      return 'hostile';
    }
    const npcFaction = getShipFactionName(ship);
    const playerFaction = getShipFactionName(playerShip);
    if (npcFaction) {
      if (playerFaction && npcFaction === playerFaction) {
        return 'friendly';
      }
      const playerRel = getLiveFactionRelation('Player', npcFaction);
      if (playerRel && (playerRel.status === 'hero' || playerRel.status === 'member' || playerRel.status === 'respected')) {
        return 'friendly';
      }
      if (playerFaction && npcFaction !== playerFaction) {
        const factionRel = getLiveFactionRelation(npcFaction, playerFaction);
        if (factionRel && factionRel.status === 'allies') {
          return 'friendly';
        }
      }
    }
    return 'neutral';
  }

  function getHailMessage(ship, disposition) {
    const resolved = disposition || getHailDisposition(ship);
    if (resolved === 'hostile') {
      return "Stay out of our sights, or we'll turn your hull to scrap!";
    }
    if (resolved === 'friendly') {
      return 'Greetings, friend! Good to see a friendly transponder out here. Fly safe.';
    }
    return 'Greetings, captain. Clear skies and safe travels.';
  }

  function formatCargoListForDialogue(cargoEntries) {
    if (!Array.isArray(cargoEntries) || cargoEntries.length === 0) return '';
    const parts = cargoEntries.map((e) => {
      const unitWord = e.quantity === 1 ? 'unit' : 'units';
      return `${e.quantity} ${unitWord} of ${e.name}`;
    });
    if (parts.length === 1) return parts[0];
    if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
    return `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`;
  }

  function getTalkShopMessage(ship) {
    if (!ship || !ship.data) {
      return 'No response on the trade channel.';
    }
    const disposition = getHailDisposition(ship);
    if (disposition === 'hostile') {
      return "We don't talk trade with enemies—clear our vector before we open fire!";
    }
    if (!isMerchantShip(ship)) {
      const hullClass = (ship.data.hull && ship.data.hull.hullClass) || 'combat';
      return `I'm flying ${hullClass.toLowerCase()} duty, not hauling cargo. Hail a shuttle, courier, utility vessel, or freighter if you want market talk.`;
    }

    const cargoEntries = getShipCargoEntries(ship);
    const ts = ship.data.tradeState || null;
    let plan = ts ? ts.plan : null;
    if (!plan) {
      plan = planMerchantRoute(ship.data, currentSystemId);
      if (ts) ts.plan = plan;
    }

    const destLabel = plan && plan.targetPlanetName
      ? (plan.destSystemName ? `${plan.targetPlanetName} in the ${plan.destSystemName} system` : plan.targetPlanetName)
      : 'the nearest port';

    if (cargoEntries.length > 0) {
      const cargoDesc = formatCargoListForDialogue(cargoEntries);
      if (plan && plan.action === 'SELL') {
        const profitNote = plan.expectedProfit > 0
          ? `—hoping to clear roughly ${plan.expectedProfit.toLocaleString()} cr in profit.`
          : '—hoping to fetch a solid price there.';
        return `I'm hauling ${cargoDesc}, headed for ${destLabel}${profitNote}`;
      }
      return `I'm carrying ${cargoDesc} right now, making for ${destLabel} in hopes of a good payout.`;
    }

    // Empty hold
    if (plan && plan.action === 'BUY' && plan.goodName) {
      const sellLabel = plan.plannedSellPlanetName
        ? (plan.plannedSellSystemName
            ? `${plan.plannedSellPlanetName} in ${plan.plannedSellSystemName}`
            : plan.plannedSellPlanetName)
        : null;
      if (sellLabel) {
        return `My hold's empty at the moment—I'm bound for ${destLabel} to load up on cheap ${plan.goodName}, then run it to ${sellLabel} for a profit.`;
      }
      return `My hold's empty right now—I'm headed to ${destLabel} to pick up cheap ${plan.goodName} for a profit run.`;
    }

    if (plan && plan.action === 'REFUEL') {
      return `Running light with an empty hold—I'm putting in at ${destLabel} to refuel and scout cheap cargo.`;
    }

    return `Hold's empty at the moment—I'm heading toward ${destLabel} to see what's trading cheap.`;
  }

  function talkShopWithHailedShip() {
    if (!isHailing || !currentHailedShip) return '';
    const msg = getTalkShopMessage(currentHailedShip);
    const messageEl = document.getElementById('hail-message');
    if (messageEl) {
      messageEl.textContent = msg;
    }
    return msg;
  }

  function openHailModal(ship) {
    if (!ship || !ship.data) return false;
    isHailing = true;
    currentHailedShip = ship;
    for (const k in keyState) {
      keyState[k] = false;
    }

    const disposition = getHailDisposition(ship);
    const message = getHailMessage(ship, disposition);
    const hull = ship.data.hull || {};
    const hullName = hull.name || 'Unknown Vessel';
    const hullClass = hull.hullClass || 'Starship';
    const shipDisplayName = ship.data.shipName || `${hullName} #${ship.data.id}`;
    const paint = ship.data.paint || NEUTRAL_PAINT;
    const factionLabel = paint ? (paint.label || paint.name || 'Independent') : 'Independent';

    const titleEl = document.getElementById('hail-ship-title');
    const factionEl = document.getElementById('hail-faction-badge');
    const classEl = document.getElementById('hail-ship-class');
    const attitudeEl = document.getElementById('hail-attitude-badge');
    const messageEl = document.getElementById('hail-message');
    const talkShopBtn = document.getElementById('hail-talk-shop-btn');
    const requestRepairBtn = document.getElementById('hail-request-repair-btn');
    const dismissEscortBtn = document.getElementById('hail-dismiss-escort-btn');

    if (titleEl) titleEl.textContent = shipDisplayName;
    if (factionEl) {
      factionEl.textContent = factionLabel;
      if (factionEl.style && paint && paint.hex) {
        factionEl.style.color = paint.hex;
      }
    }
    if (classEl) classEl.textContent = `${hullName} • ${hullClass}`;
    if (attitudeEl) {
      attitudeEl.textContent = disposition === 'hostile' ? 'Hostile' : (disposition === 'friendly' ? 'Friendly' : 'Neutral');
      attitudeEl.className = `hail-attitude-badge attitude-${disposition}`;
    }
    if (messageEl) {
      messageEl.textContent = message;
      messageEl.className = `hail-message-box attitude-${disposition}`;
    }
    if (talkShopBtn) {
      talkShopBtn.disabled = false;
    }
    if (requestRepairBtn) {
      const canOfferRepair = !!(
        playerShip &&
        playerShip.data &&
        playerShip.data.isDisabled &&
        !playerShip.data.isDestroyed &&
        !ship.data.isDisabled &&
        !ship.data.isDestroyed &&
        (disposition === 'friendly' || disposition === 'neutral')
      );
      if (canOfferRepair) {
        const fee = getNpcRepairFee(ship);
        const playerCredits = Math.round(playerShip.data.credits != null ? playerShip.data.credits : 0);
        if (requestRepairBtn.classList) requestRepairBtn.classList.remove('hidden');
        if (ship.data.repairTarget === playerShip) {
          requestRepairBtn.textContent = 'Repair En Route';
          requestRepairBtn.disabled = true;
        } else {
          requestRepairBtn.textContent = fee > 0
            ? `Request Repair (${fee.toLocaleString()} cr)`
            : 'Request Repair (Free)';
          requestRepairBtn.disabled = fee > 0 && playerCredits < fee;
        }
      } else {
        if (requestRepairBtn.classList) requestRepairBtn.classList.add('hidden');
        requestRepairBtn.disabled = true;
      }
    }
    if (dismissEscortBtn) {
      const isPlayerEscort = !!(
        playerShip &&
        playerShip.data &&
        ship.data.escortOwnerId === playerShip.data.id &&
        !ship.data.isDestroyed
      );
      if (isPlayerEscort) {
        if (dismissEscortBtn.classList) dismissEscortBtn.classList.remove('hidden');
        dismissEscortBtn.disabled = false;
        dismissEscortBtn.textContent = 'Dismiss Escort';
      } else {
        if (dismissEscortBtn.classList) dismissEscortBtn.classList.add('hidden');
        dismissEscortBtn.disabled = true;
      }
    }

    const previewCanvas = document.getElementById('hail-ship-preview-canvas');
    drawShipPreviewOnCanvas(previewCanvas, ship, 56, 56, 10);

    const modal = document.getElementById('hail-modal');
    if (modal) {
      modal.classList.remove('hidden');
    }
    focusDefaultModalButton('hail-close-btn');
    return true;
  }

  function dismissHailedEscort() {
    if (!isHailing || !currentHailedShip || !currentHailedShip.data || !playerShip || !playerShip.data) {
      return { ok: false, reason: 'invalid' };
    }
    if (currentHailedShip.data.escortOwnerId !== playerShip.data.id) {
      return { ok: false, reason: 'not_player_escort' };
    }
    const res = dismissEscort(currentHailedShip.data.id);
    if (res && res.ok) {
      const dismissBtn = document.getElementById('hail-dismiss-escort-btn');
      if (dismissBtn) {
        if (dismissBtn.classList) dismissBtn.classList.add('hidden');
        dismissBtn.disabled = true;
      }
      const msgEl = document.getElementById('hail-message');
      if (msgEl) {
        msgEl.textContent = `"Understood, captain. Contract terminated—safe flying out there." (${res.shipName} has left your fleet.)`;
      }
      focusDefaultModalButton('hail-close-btn');
    }
    return res;
  }

  function hailTargetShip() {
    if (isGamePaused || isLanded || isHailing) return false;
    const target = getCurrentTarget();
    if (!target || !target.data || target.data.isDestroyed) {
      showGameNotification('No ship targeted to hail.');
      return false;
    }
    if (target.data.isPlanet || target.data.isWormhole) {
      showGameNotification('You can only hail ships.');
      return false;
    }
    return openHailModal(target);
  }

  onInteractPressed = interactWithTarget;
  onLaunchPressed = departPlanet;
  onPlanetTabRequested = setPlanetTab;
  onRefuelPressed = () => {
    if (activePlanetTab === 'overview' && currentLandedPlanet && currentLandedPlanet.data && currentLandedPlanet.data.settled) {
      refuelShip(currentLandedPlanet);
    }
  };

  // Galaxy Map rendering & interaction inside the Pause Modal
  function getSystemFactionPaint(sys) {
    if (!sys || !sys.faction) return null;
    const target = String(sys.faction).toLowerCase();
    return FACTION_PAINTS.find((p) => p.name.toLowerCase() === target) || null;
  }

  function getSystemFactionColor(sys) {
    const paint = getSystemFactionPaint(sys);
    if (paint && paint.hex) return paint.hex;
    return (sys && sys.starColor) ? sys.starColor : '#fbbf24';
  }

  function hexToRgba(hex, alpha) {
    if (!hex || typeof hex !== 'string') return `rgba(56, 189, 248, ${alpha})`;
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return `rgba(56, 189, 248, ${alpha})`;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return `rgba(56, 189, 248, ${alpha})`;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function isEmptySystem(sys) {
    return !!(sys && (sys.isEmpty || !Array.isArray(sys.planets) || sys.planets.length === 0));
  }

  function renderGalaxyMapLegend() {
    const legendEl = document.getElementById('galaxy-map-legend');
    if (!legendEl || typeof document === 'undefined' || typeof document.createElement !== 'function') return;

    const counts = {};
    let unclaimedCount = 0;
    for (const s of SYSTEMS_DATA) {
      if (s && s.faction) {
        counts[s.faction] = (counts[s.faction] || 0) + 1;
      } else {
        unclaimedCount++;
      }
    }

    legendEl.innerHTML = '';
    const titleEl = document.createElement('div');
    titleEl.className = 'galaxy-map-legend-title';
    titleEl.textContent = 'Faction Key';
    legendEl.appendChild(titleEl);

    const listEl = document.createElement('div');
    listEl.className = 'galaxy-map-legend-list';

    for (let i = 0; i < FACTION_PAINTS.length; i++) {
      const fp = FACTION_PAINTS[i];
      const itemEl = document.createElement('div');
      itemEl.className = 'galaxy-map-legend-item';
      if (typeof itemEl.setAttribute === 'function') {
        itemEl.setAttribute('data-faction', fp.name);
      }

      const leftEl = document.createElement('div');
      leftEl.className = 'galaxy-map-legend-left';

      const swatchEl = document.createElement('span');
      swatchEl.className = 'galaxy-map-legend-swatch';
      if (swatchEl.style) swatchEl.style.backgroundColor = fp.hex;

      const nameEl = document.createElement('span');
      nameEl.className = 'galaxy-map-legend-name';
      nameEl.textContent = fp.label || fp.name;

      leftEl.appendChild(swatchEl);
      leftEl.appendChild(nameEl);

      const countEl = document.createElement('span');
      countEl.className = 'galaxy-map-legend-count';
      countEl.textContent = String(counts[fp.name] || 0);

      itemEl.appendChild(leftEl);
      itemEl.appendChild(countEl);
      listEl.appendChild(itemEl);
    }

    if (unclaimedCount > 0) {
      const emptyItemEl = document.createElement('div');
      emptyItemEl.className = 'galaxy-map-legend-item';
      if (typeof emptyItemEl.setAttribute === 'function') {
        emptyItemEl.setAttribute('data-faction', 'Empty');
      }

      const leftEl = document.createElement('div');
      leftEl.className = 'galaxy-map-legend-left';

      const swatchEl = document.createElement('span');
      swatchEl.className = 'galaxy-map-legend-swatch';
      if (swatchEl.style) {
        swatchEl.style.backgroundColor = '#091124';
        swatchEl.style.border = '1.5px solid #94a3b8';
      }

      const nameEl = document.createElement('span');
      nameEl.className = 'galaxy-map-legend-name';
      nameEl.textContent = 'Unclaimed';

      leftEl.appendChild(swatchEl);
      leftEl.appendChild(nameEl);

      const countEl = document.createElement('span');
      countEl.className = 'galaxy-map-legend-count';
      countEl.textContent = String(unclaimedCount);

      emptyItemEl.appendChild(leftEl);
      emptyItemEl.appendChild(countEl);
      listEl.appendChild(emptyItemEl);
    }

    legendEl.appendChild(listEl);
  }

  const GALAXY_MAP_VIEW_WIDTH = 680;
  const GALAXY_MAP_VIEW_HEIGHT = 360;
  const GALAXY_MAP_BASE_WIDTH = 1360;
  const GALAXY_MAP_BASE_HEIGHT = 720;
  const GALAXY_MAP_MIN_ZOOM = 0.5;
  const GALAXY_MAP_MAX_ZOOM = 2.0;
  const GALAXY_MAP_ZOOM_STEP = 0.25;
  let galaxyMapZoom = 1.0;

  function getGalaxyMapUiScale(canvasWidth) {
    const effectiveScale = Math.max(1, (canvasWidth || Math.round(GALAXY_MAP_BASE_WIDTH * galaxyMapZoom)) / GALAXY_MAP_VIEW_WIDTH);
    return 1 + Math.max(0, effectiveScale - 1) * 0.35;
  }

  function centerGalaxyMapOnSystem(sysId = currentSystemId) {
    const sys = getSystemByIdLocal(sysId || currentSystemId);
    const mapCanvas = document.getElementById('galaxy-map-canvas');
    const viewport = document.getElementById('galaxy-map-viewport');
    if (!sys || !mapCanvas || !viewport) return;

    const canvasW = mapCanvas.width || Math.round(GALAXY_MAP_BASE_WIDTH * galaxyMapZoom);
    const canvasH = mapCanvas.height || Math.round(GALAXY_MAP_BASE_HEIGHT * galaxyMapZoom);
    const viewW = (viewport.clientWidth > 0) ? viewport.clientWidth : GALAXY_MAP_VIEW_WIDTH;
    const viewH = (viewport.clientHeight > 0) ? viewport.clientHeight : GALAXY_MAP_VIEW_HEIGHT;
    const proj = getGalaxyMapProjection(canvasW, canvasH);
    const pt = proj.toCanvas(sys.x, sys.y);
    const maxScrollX = Math.max(0, canvasW - viewW);
    const maxScrollY = Math.max(0, canvasH - viewH);
    viewport.scrollLeft = Math.max(0, Math.min(maxScrollX, Math.round(pt.cx - viewW / 2)));
    viewport.scrollTop = Math.max(0, Math.min(maxScrollY, Math.round(pt.cy - viewH / 2)));
  }

  const MAP_CURRENT_RING_MIN_RADIUS = 7.5;
  const MAP_CURRENT_RING_MAX_RADIUS = 15.5;
  const MAP_CURRENT_RING_PERIOD_MS = 2600;

  function getCurrentSystemRingRadius(nowMs) {
    const t = nowMs != null
      ? nowMs
      : (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());
    const phase = ((t % MAP_CURRENT_RING_PERIOD_MS) / MAP_CURRENT_RING_PERIOD_MS) * Math.PI * 2;
    const wave = 0.5 - 0.5 * Math.cos(phase);
    return MAP_CURRENT_RING_MIN_RADIUS + wave * (MAP_CURRENT_RING_MAX_RADIUS - MAP_CURRENT_RING_MIN_RADIUS);
  }

  function updateGalaxyMapZoomUI() {
    const zoomInBtn = document.getElementById('galaxy-map-zoom-in');
    const zoomOutBtn = document.getElementById('galaxy-map-zoom-out');
    const zoomLevelEl = document.getElementById('galaxy-map-zoom-level');
    if (zoomLevelEl) {
      zoomLevelEl.textContent = `${Math.round(galaxyMapZoom * 100)}%`;
    }
    if (zoomInBtn) {
      zoomInBtn.disabled = galaxyMapZoom >= GALAXY_MAP_MAX_ZOOM - 1e-6;
    }
    if (zoomOutBtn) {
      zoomOutBtn.disabled = galaxyMapZoom <= GALAXY_MAP_MIN_ZOOM + 1e-6;
    }
  }

  function setGalaxyMapZoom(targetZoom, options = {}) {
    const clamped = Math.max(
      GALAXY_MAP_MIN_ZOOM,
      Math.min(GALAXY_MAP_MAX_ZOOM, Math.round(Number(targetZoom) * 100) / 100)
    );
    if (!Number.isFinite(clamped)) return galaxyMapZoom;

    const prevZoom = galaxyMapZoom;
    const mapCanvas = document.getElementById('galaxy-map-canvas');
    const viewport = document.getElementById('galaxy-map-viewport');
    const oldW = (mapCanvas && mapCanvas.width) ? mapCanvas.width : Math.round(GALAXY_MAP_BASE_WIDTH * prevZoom);
    const oldH = (mapCanvas && mapCanvas.height) ? mapCanvas.height : Math.round(GALAXY_MAP_BASE_HEIGHT * prevZoom);
    const viewW = (viewport && viewport.clientWidth > 0) ? viewport.clientWidth : GALAXY_MAP_VIEW_WIDTH;
    const viewH = (viewport && viewport.clientHeight > 0) ? viewport.clientHeight : GALAXY_MAP_VIEW_HEIGHT;

    // Determine normalized focus point (0..1) to preserve while zooming
    let focusRatioX = 0.5;
    let focusRatioY = 0.5;
    if (options && options.centerOnSystemId) {
      const focusSys = getSystemByIdLocal(options.centerOnSystemId);
      if (focusSys) {
        const prevProj = getGalaxyMapProjection(oldW, oldH);
        const pt = prevProj.toCanvas(focusSys.x, focusSys.y);
        focusRatioX = pt.cx / Math.max(1, oldW);
        focusRatioY = pt.cy / Math.max(1, oldH);
      }
    } else if (prevZoom <= GALAXY_MAP_MIN_ZOOM + 1e-6 && clamped > prevZoom) {
      const focusSys = getSystemByIdLocal(selectedMapSystemId || currentSystemId);
      if (focusSys) {
        const prevProj = getGalaxyMapProjection(oldW, oldH);
        const pt = prevProj.toCanvas(focusSys.x, focusSys.y);
        focusRatioX = pt.cx / Math.max(1, oldW);
        focusRatioY = pt.cy / Math.max(1, oldH);
      }
    } else if (viewport) {
      focusRatioX = ((viewport.scrollLeft || 0) + viewW / 2) / Math.max(1, oldW);
      focusRatioY = ((viewport.scrollTop || 0) + viewH / 2) / Math.max(1, oldH);
    }

    galaxyMapZoom = clamped;
    const newW = Math.round(GALAXY_MAP_BASE_WIDTH * galaxyMapZoom);
    const newH = Math.round(GALAXY_MAP_BASE_HEIGHT * galaxyMapZoom);

    if (mapCanvas) {
      mapCanvas.width = newW;
      mapCanvas.height = newH;
      if (mapCanvas.style) {
        mapCanvas.style.width = `${newW}px`;
        mapCanvas.style.height = `${newH}px`;
      }
    }

    updateGalaxyMapZoomUI();
    if (!options || !options.skipDraw) {
      drawGalaxyMap();
    }

    if (options && options.centerOnSystemId) {
      centerGalaxyMapOnSystem(options.centerOnSystemId);
    } else if (viewport) {
      const maxScrollX = Math.max(0, newW - viewW);
      const maxScrollY = Math.max(0, newH - viewH);
      viewport.scrollLeft = Math.max(0, Math.min(maxScrollX, Math.round(focusRatioX * newW - viewW / 2)));
      viewport.scrollTop = Math.max(0, Math.min(maxScrollY, Math.round(focusRatioY * newH - viewH / 2)));
    }

    return galaxyMapZoom;
  }

  function zoomGalaxyMapIn() {
    return setGalaxyMapZoom(galaxyMapZoom + GALAXY_MAP_ZOOM_STEP);
  }

  function zoomGalaxyMapOut() {
    return setGalaxyMapZoom(galaxyMapZoom - GALAXY_MAP_ZOOM_STEP);
  }

  function getGalaxyMapProjection(width, height) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const s of SYSTEMS_DATA) {
      if (s.x < minX) minX = s.x;
      if (s.x > maxX) maxX = s.x;
      if (s.y < minY) minY = s.y;
      if (s.y > maxY) maxY = s.y;
    }
    const zoomScale = Math.max(1, width / GALAXY_MAP_VIEW_WIDTH);
    const padX = 44 * zoomScale;
    const padY = 30 * zoomScale;
    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);
    const usableW = Math.max(1, width - padX * 2);
    const usableH = Math.max(1, height - padY * 2);
    const scale = Math.min(usableW / spanX, usableH / spanY);
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    return {
      toCanvas: (gx, gy) => ({
        cx: width / 2 + (gx - midX) * scale,
        cy: height / 2 + (gy - midY) * scale,
      }),
    };
  }

  function formatSystemIndustriesSummary(sys) {
    if (!sys || !Array.isArray(sys.planets) || sys.planets.length === 0) return '';
    const seen = new Set();
    const labels = [];
    for (let i = 0; i < sys.planets.length; i++) {
      const pl = sys.planets[i];
      if (!pl || !pl.industry) continue;
      if (seen.has(pl.industry)) continue;
      seen.add(pl.industry);
      const ind = getIndustryByIdLocal(pl.industry);
      if (!ind) continue;
      const outGood = ind.outputGoodId ? getGoodByIdLocal(ind.outputGoodId) : null;
      const inputNames = Array.isArray(ind.inputs)
        ? ind.inputs
            .map((inp) => {
              const g = inp && inp.goodId ? getGoodByIdLocal(inp.goodId) : null;
              return g ? g.name : (inp && inp.goodId ? inp.goodId : null);
            })
            .filter(Boolean)
        : [];
      if (outGood) {
        const detail = inputNames.length > 0
          ? `${inputNames.join(' + ')} -> ${outGood.name}`
          : outGood.name;
        labels.push(`${ind.name} (${detail})`);
      } else {
        labels.push(ind.name);
      }
    }
    if (labels.length === 0) return '';
    return `${labels.length === 1 ? 'Industry' : 'Industries'}: ${labels.join(', ')}.`;
  }

  function updateGalaxyMapInfo(sysId) {
    const sys = getSystemByIdLocal(sysId || currentSystemId);
    if (!sys) return;

    const nameEl = document.getElementById('map-info-name');
    const metaEl = document.getElementById('map-info-meta');
    const descEl = document.getElementById('map-info-desc');
    const routesEl = document.getElementById('map-info-routes');

    const planetCount = Array.isArray(sys.planets) ? sys.planets.length : 0;
    const isCurrent = sys.id === currentSystemId;
    const isConnectedToCurrent = !isCurrent && currentSystem && Array.isArray(currentSystem.connections) && currentSystem.connections.includes(sys.id);
    const factionPaint = getSystemFactionPaint(sys);
    const factionLabel = factionPaint ? (factionPaint.label || factionPaint.name) : (sys.faction || 'Unclaimed');

    if (nameEl) {
      nameEl.textContent = sys.name.toUpperCase();
      if (nameEl.style) {
        nameEl.style.color = (factionPaint && factionPaint.hex) ? factionPaint.hex : '#94a3b8';
      }
    }
    if (metaEl) {
      const statusTag = isCurrent
        ? 'CURRENT SYSTEM'
        : (isConnectedToCurrent ? 'DIRECT WORMHOLE (1 FUEL)' : 'CHARTED SYSTEM');
      const planetLabel = planetCount === 0
        ? 'EMPTY (0 PLANETS)'
        : `${planetCount} PLANET${planetCount === 1 ? '' : 'S'}`;
      metaEl.textContent = `${factionLabel.toUpperCase()} • ${statusTag} • ${planetLabel}`;
    }
    if (descEl) {
      const baseDesc = sys.description || '';
      const industrySummary = formatSystemIndustriesSummary(sys);
      descEl.textContent = industrySummary
        ? (baseDesc ? `${baseDesc} ${industrySummary}` : industrySummary)
        : baseDesc;
    }
    if (routesEl) {
      const connList = (sys.connections || [])
        .map((cid) => {
          const target = getSystemByIdLocal(cid);
          if (!target) return null;
          const pos = computeWormholePositionLocal(sys, target);
          const brgRad = pos ? Math.atan2(Math.cos(pos.angle), -Math.sin(pos.angle)) : 0;
          const brgDeg = Math.round(((brgRad * 180) / Math.PI + 360) % 360);
          return `${target.name} (${String(brgDeg).padStart(3, '0')}°)`;
        })
        .filter(Boolean);
      routesEl.textContent = connList.length > 0
        ? `Wormholes: ${connList.join('  •  ')}`
        : 'Wormholes: None';
    }
  }

  function drawGalaxyMap(nowMs, options = {}) {
    const mapCanvas = document.getElementById('galaxy-map-canvas');
    if (!mapCanvas) return;
    const ctx = mapCanvas.getContext && mapCanvas.getContext('2d');
    if (!ctx) return;

    const width = mapCanvas.width || GALAXY_MAP_BASE_WIDTH;
    const height = mapCanvas.height || GALAXY_MAP_BASE_HEIGHT;
    const proj = getGalaxyMapProjection(width, height);

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#030814';
    ctx.fillRect(0, 0, width, height);

    // Subtle tactical grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
    ctx.lineWidth = 1;
    for (let gx = 40; gx < width; gx += 48) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, height);
      ctx.stroke();
    }
    for (let gy = 30; gy < height; gy += 48) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(width, gy);
      ctx.stroke();
    }

    // Draw wormhole hyperlane connections (deduplicated undirected edges)
    const drawnEdges = new Set();
    for (const sys of SYSTEMS_DATA) {
      const p1 = proj.toCanvas(sys.x, sys.y);
      for (const connId of (sys.connections || [])) {
        const edgeKey = [sys.id, connId].sort().join('--');
        if (drawnEdges.has(edgeKey)) continue;
        drawnEdges.add(edgeKey);

        const other = getSystemByIdLocal(connId);
        if (!other) continue;
        const p2 = proj.toCanvas(other.x, other.y);

        const touchesCurrent = sys.id === currentSystemId || other.id === currentSystemId;
        const touchesEmpty = isEmptySystem(sys) || isEmptySystem(other);
        const sameFaction = !!(sys.faction && other.faction && sys.faction === other.faction);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p1.cx, p1.cy);
        ctx.lineTo(p2.cx, p2.cy);
        if (touchesCurrent) {
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.85)';
          ctx.lineWidth = 1.8;
          if (typeof ctx.setLineDash === 'function') ctx.setLineDash([4, 3]);
        } else if (sameFaction) {
          ctx.strokeStyle = hexToRgba(getSystemFactionColor(sys), touchesEmpty ? 0.34 : 0.42);
          ctx.lineWidth = touchesEmpty ? 1.15 : 1.3;
        } else if (touchesEmpty) {
          ctx.strokeStyle = 'rgba(100, 116, 139, 0.24)';
          ctx.lineWidth = 0.95;
        } else {
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
          ctx.lineWidth = 1;
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    const uiScale = getGalaxyMapUiScale(width);
    const currentRingRadius = getCurrentSystemRingRadius(nowMs) * uiScale;
    const pulseNorm = (getCurrentSystemRingRadius(nowMs) - MAP_CURRENT_RING_MIN_RADIUS) / Math.max(0.001, MAP_CURRENT_RING_MAX_RADIUS - MAP_CURRENT_RING_MIN_RADIUS);
    const currentRingAlpha = 0.95 - pulseNorm * 0.35;

    // Draw star system nodes (filled faction-colored dots for settled systems, hollow faction-colored or slate circles for empty systems)
    for (const sys of SYSTEMS_DATA) {
      const { cx, cy } = proj.toCanvas(sys.x, sys.y);
      const isCurrent = sys.id === currentSystemId;
      const isSelected = sys.id === selectedMapSystemId;
      const emptySys = isEmptySystem(sys);
      const claimedEmpty = emptySys && !!sys.faction;
      const factionColor = getSystemFactionColor(sys);

      // Soft territory / star halo
      ctx.beginPath();
      const haloRadius = emptySys
        ? (claimedEmpty ? (isCurrent ? 10 : 6.5) : (isCurrent ? 9.5 : 5.5))
        : (isCurrent ? 11.5 : 8);
      ctx.arc(cx, cy, haloRadius * uiScale, 0, Math.PI * 2);
      ctx.fillStyle = (emptySys && !claimedEmpty)
        ? `rgba(100, 116, 139, ${isCurrent ? 0.26 : 0.11})`
        : hexToRgba(factionColor, emptySys ? (isCurrent ? 0.28 : 0.14) : (isCurrent ? 0.32 : 0.16));
      ctx.fill();

      // Slowly expanding and contracting white circle around the current system
      if (isCurrent) {
        ctx.beginPath();
        ctx.arc(cx, cy, currentRingRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(248, 250, 252, ${currentRingAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.75;
        ctx.stroke();
      }

      // Selected system tactical brackets
      if (isSelected) {
        const b = 12.5 * uiScale;
        const arm = 3.8 * uiScale;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx - b, cy - b + arm); ctx.lineTo(cx - b, cy - b); ctx.lineTo(cx - b + arm, cy - b);
        ctx.moveTo(cx + b - arm, cy - b); ctx.lineTo(cx + b, cy - b); ctx.lineTo(cx + b, cy - b + arm);
        ctx.moveTo(cx + b, cy + b - arm); ctx.lineTo(cx + b, cy + b); ctx.lineTo(cx + b - arm, cy + b);
        ctx.moveTo(cx - b + arm, cy + b); ctx.lineTo(cx - b, cy + b); ctx.lineTo(cx - b, cy + b - arm);
        ctx.stroke();
      }

      // System core dot (hollow faction-colored or muted ring for empty systems, solid faction dot for settled systems)
      const coreRadius = (emptySys
        ? (claimedEmpty ? (isCurrent ? 4.8 : 3.8) : (isCurrent ? 4.4 : 3.2))
        : (isCurrent ? 5.2 : 4.2)) * uiScale;
      ctx.beginPath();
      ctx.arc(cx, cy, coreRadius, 0, Math.PI * 2);
      ctx.fillStyle = emptySys ? '#091124' : factionColor;
      ctx.fill();

      // Crisp outline for contrast on dark space (faction color for claimed empty circles)
      ctx.beginPath();
      ctx.arc(cx, cy, coreRadius, 0, Math.PI * 2);
      ctx.strokeStyle = emptySys
        ? (claimedEmpty ? factionColor : 'rgba(148, 163, 184, 0.85)')
        : 'rgba(248, 250, 252, 0.55)';
      ctx.lineWidth = emptySys ? (claimedEmpty ? 1.65 : 1.2) : 0.85;
      ctx.stroke();

      // System name label
      const labelFontPx = ((isCurrent || isSelected) ? 9.5 : (emptySys ? 7.8 : 8.5)) * uiScale;
      ctx.font = (isCurrent || isSelected)
        ? `bold ${labelFontPx.toFixed(1)}px ui-monospace, SFMono-Regular, Menlo, monospace`
        : `${labelFontPx.toFixed(1)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = (isCurrent || isSelected) ? '#f8fafc' : ((emptySys && !claimedEmpty) ? '#94a3b8' : '#cbd5e1');
      ctx.fillText(sys.name, cx, cy + (emptySys ? 14 : 16) * uiScale);

      if (isCurrent) {
        const badgeFontPx = 8 * uiScale;
        ctx.font = `bold ${badgeFontPx.toFixed(1)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.fillStyle = '#f8fafc';
        ctx.fillText('YOU ARE HERE', cx, cy - 15 * uiScale);
      }
    }

    if (!options || !options.skipDom) {
      renderGalaxyMapLegend();
      updateGalaxyMapInfo(selectedMapSystemId || currentSystemId);
    }
  }

  onPauseMapOpened = () => {
    selectedMapSystemId = currentSystemId;
    setGalaxyMapZoom(galaxyMapZoom, { centerOnSystemId: currentSystemId });
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => centerGalaxyMapOnSystem(currentSystemId));
    }
  };
  setGalaxyMapZoom(galaxyMapZoom, { centerOnSystemId: currentSystemId, skipDraw: true });
  renderGalaxyMapLegend();

  // === PAUSE MENU: PLAYER SHIP SHEET ===
  function getShipOutfitsList(ship = playerShip) {
    if (!ship || !ship.data) return [];
    const data = ship.data;
    const outfits = [];

    // 1. Propulsion (Engines)
    if (data.engine) {
      const mounts = data.hull ? getEngineMounts(data.hull) : [null];
      const engineCount = Math.max(1, mounts.length);
      const engineDisplayName = data.engine.name === 'turbo_thruster' ? 'Turbo Thruster' : 'Standard Thruster';
      const totalThrust = (data.engine.thrust || 0) * engineCount;
      const totalEngMass = (data.engine.mass || 0) * engineCount;
      const revLabel = data.engine.reversible ? 'Reversible' : 'Forward Only';
      outfits.push({
        category: 'Propulsion',
        name: engineDisplayName,
        quantity: engineCount,
        meta: `${totalThrust} kN • ${revLabel} • ${totalEngMass.toLocaleString()} kg`,
      });
    }

    // 2. Weapons (grouped by weapon name)
    if (Array.isArray(data.weapons) && data.weapons.length > 0) {
      const weaponCounts = new Map();
      for (let i = 0; i < data.weapons.length; i++) {
        const slot = data.weapons[i];
        if (!slot || !slot.weapon) continue;
        const w = slot.weapon;
        const key = w.name || 'Weapon';
        if (!weaponCounts.has(key)) {
          weaponCounts.set(key, { weapon: w, count: 0 });
        }
        weaponCounts.get(key).count += 1;
      }
      for (const [wName, entry] of weaponCounts.entries()) {
        const w = entry.weapon;
        const dmg = w.damage != null ? w.damage : (w.projectile && w.projectile.damage != null ? w.projectile.damage : 1);
        const rate = w.fireRate != null ? w.fireRate : 1;
        const costJ = w.energyCost != null ? w.energyCost : 0;
        const range = w.projectile
          ? Math.round((w.projectile.speed || 0) * (w.projectile.lifetime || 0) * SIM_TIME_PER_REAL_SEC)
          : 0;
        const totalWeaponMass = Math.round((w.mass != null ? (Number(w.mass) || 0) : 0) * entry.count);
        const weaponMetaParts = [`${dmg} dmg`, `${rate}/s`];
        if (costJ > 0) weaponMetaParts.push(`${costJ} J/shot`);
        weaponMetaParts.push(`${range}m range`);
        if (totalWeaponMass > 0) weaponMetaParts.push(`${totalWeaponMass.toLocaleString()} kg`);
        outfits.push({
          category: 'Weapon',
          name: wName,
          quantity: entry.count,
          mass: totalWeaponMass,
          meta: weaponMetaParts.join(' • '),
        });
      }
    }

    // 3. Installed Outfits from ship.data.outfits (Jump Drive, Jump Fuel Cells, Reactors, Shield Generators, etc.)
    const installedOutfits = (data.outfits && typeof data.outfits === 'object') ? data.outfits : {};
    const orderedIds = [];
    for (let i = 0; i < OUTFIT_DISPLAY_ORDER.length; i++) {
      const id = OUTFIT_DISPLAY_ORDER[i];
      if ((Number(installedOutfits[id]) || 0) > 0) orderedIds.push(id);
    }
    const extraIds = Object.keys(installedOutfits);
    for (let i = 0; i < extraIds.length; i++) {
      const id = extraIds[i];
      if ((Number(installedOutfits[id]) || 0) > 0 && !orderedIds.includes(id)) {
        orderedIds.push(id);
      }
    }

    for (let i = 0; i < orderedIds.length; i++) {
      const id = orderedIds[i];
      const qty = Number(installedOutfits[id]) || 0;
      const spec = getOutfitByIdLocal(id);
      if (!spec || qty <= 0) continue;

      const totalOutfitMass = Math.round((spec.mass || 0) * qty);
      const metaParts = [];
      if (spec.enablesJump) {
        metaParts.push('Wormhole jump capable');
      }
      if (spec.fuelCapacity) {
        const cap = spec.fuelCapacity * qty;
        metaParts.push(`${cap} jump fuel`);
      }
      if (spec.energyGeneration || spec.energyCapacity) {
        if (spec.energyGeneration) metaParts.push(`${spec.energyGeneration * qty} W`);
        if (spec.energyCapacity) {
          const totalJ = spec.energyCapacity * qty;
          metaParts.push(totalJ >= 1000 ? `${(totalJ / 1000).toFixed(totalJ % 1000 === 0 ? 0 : 1)} kJ` : `${totalJ} J`);
        }
      }
      if (spec.shieldCapacity || spec.shieldRegenRate) {
        if (spec.shieldCapacity) metaParts.push(`${spec.shieldCapacity * qty} kJ`);
        if (spec.shieldRegenRate) {
          const totalRate = Number((spec.shieldRegenRate * qty).toFixed(2));
          metaParts.push(`+${totalRate} kJ/s`);
        }
        if (spec.shieldEnergyCost) metaParts.push(`${spec.shieldEnergyCost.toLocaleString()} J/kJ`);
      }
      metaParts.push(`${totalOutfitMass.toLocaleString()} kg`);

      outfits.push({
        id: spec.id,
        category: spec.category || 'Outfit',
        name: spec.name,
        quantity: qty,
        mass: totalOutfitMass,
        meta: metaParts.join(' • '),
      });
    }

    return outfits;
  }

  function setPlayerShipName(newName) {
    if (!playerShip || !playerShip.data) return '';
    const trimmed = String(newName || '').trim();
    if (!trimmed) return playerShip.data.shipName || DEFAULT_PLAYER_SHIP_NAME;
    playerShip.data.shipName = trimmed;
    if (activePauseTab === 'ship') {
      renderPauseShipInfo();
    }
    return playerShip.data.shipName;
  }

  function renderPauseShipInfo() {
    if (!playerShip || !playerShip.data) return;
    const data = playerShip.data;
    const hull = data.hull || {};
    const engine = data.engine || {};
    const paint = data.paint || NEUTRAL_PAINT;

    const shipName = data.shipName || DEFAULT_PLAYER_SHIP_NAME;
    const hullType = hull.name || 'Unknown';
    const hullClass = hull.hullClass || 'Starship';
    const factionLabel = paint.label || paint.name || 'Neutral';

    const mounts = getEngineMounts(hull);
    const engineCount = Math.max(1, mounts.length);
    const totalThrust = (engine.thrust || 0) * engineCount;
    const hullMass = hull.mass || 0;
    const enginesMass = (engine.mass || 0) * engineCount;
    const outfitsMass = getShipOutfitsMass(playerShip);
    const weaponsMass = getShipWeaponsMass(playerShip);
    const cargoMass = getShipCargoMass(playerShip);
    const cargoCapacity = getShipCargoCapacity(playerShip);
    const totalMass = getShipTotalMass(playerShip);
    const maxSpeed = Math.round(data.maxSpeed || 0);
    const accelVal = Number(data.accel || 0);
    const maxFuel = Math.max(0, Math.round(data.maxJumpFuel != null ? data.maxJumpFuel : 0));
    const currentFuel = Math.max(0, Math.min(maxFuel, Math.round(data.jumpFuel != null ? data.jumpFuel : 0)));
    const hasJump = hasShipJumpDrive(playerShip);

    const nameEl = document.getElementById('pause-ship-name');
    const factionEl = document.getElementById('pause-ship-faction');
    const hullTypeEl = document.getElementById('pause-ship-hull-type');
    const hullClassEl = document.getElementById('pause-ship-hull-class');
    const hardpointsEl = document.getElementById('pause-ship-hardpoints');
    const speedEl = document.getElementById('pause-ship-speed');
    const thrustEl = document.getElementById('pause-ship-thrust');
    const accelEl = document.getElementById('pause-ship-accel');
    const reverseEl = document.getElementById('pause-ship-reverse');
    const totalMassEl = document.getElementById('pause-ship-total-mass');
    const massBreakdownEl = document.getElementById('pause-ship-mass-breakdown');
    const cargoEl = document.getElementById('pause-ship-cargo');
    const fuelEl = document.getElementById('pause-ship-fuel');

    if (nameEl) nameEl.textContent = shipName;
    if (factionEl) {
      factionEl.textContent = factionLabel;
      if (factionEl.style && paint.hex) {
        factionEl.style.borderColor = paint.hex;
        factionEl.style.color = paint.hex;
      }
    }
    if (hullTypeEl) hullTypeEl.textContent = hullType;
    if (hullClassEl) hullClassEl.textContent = hullClass;
    if (hardpointsEl) hardpointsEl.textContent = formatHullHardpointsSummary(hull);
    if (speedEl) speedEl.textContent = `${maxSpeed} px/s`;
    if (thrustEl) thrustEl.textContent = `${totalThrust} kN thrust`;
    if (accelEl) accelEl.textContent = `${accelVal.toFixed(1)} px/s²`;
    if (reverseEl) reverseEl.textContent = engine.reversible ? 'Reversible' : 'Forward Only';
    if (totalMassEl) totalMassEl.textContent = `${Math.round(totalMass).toLocaleString()} kg`;
    if (massBreakdownEl) {
      massBreakdownEl.textContent = `Hull ${Math.round(hullMass).toLocaleString()} + Eng ${Math.round(enginesMass).toLocaleString()} + Wpn ${Math.round(weaponsMass).toLocaleString()} + Out ${Math.round(outfitsMass).toLocaleString()} + Cargo ${Math.round(cargoMass).toLocaleString()}`;
    }
    if (cargoEl) cargoEl.textContent = `${Math.round(cargoMass).toLocaleString()} / ${Math.round(cargoCapacity).toLocaleString()} kg`;
    if (fuelEl) {
      fuelEl.textContent = hasJump ? `Jump Fuel: ${currentFuel} / ${maxFuel}` : `No Jump Drive (${currentFuel} / ${maxFuel})`;
    }

    // Render crisp preview of the player's ship onto #pause-ship-preview-canvas
    const previewCanvas = document.getElementById('pause-ship-preview-canvas');
    drawShipPreviewOnCanvas(previewCanvas, playerShip, 64, 64, 12);

    // Render Installed Outfits list
    const outfitsListEl = document.getElementById('pause-ship-outfits-list');
    if (outfitsListEl && typeof document !== 'undefined' && typeof document.createElement === 'function') {
      outfitsListEl.innerHTML = '';
      const outfits = getShipOutfitsList(playerShip);
      for (let i = 0; i < outfits.length; i++) {
        const item = outfits[i];
        const row = document.createElement('div');
        row.className = 'ship-outfit-row';
        if (typeof row.setAttribute === 'function') {
          row.setAttribute('data-outfit', item.name);
        }

        const main = document.createElement('div');
        main.className = 'ship-outfit-main';
        const title = document.createElement('span');
        title.className = 'ship-outfit-name';
        title.textContent = item.name;
        const meta = document.createElement('span');
        meta.className = 'ship-outfit-meta';
        meta.textContent = item.meta;
        main.appendChild(title);
        main.appendChild(meta);

        const qty = document.createElement('span');
        qty.className = 'ship-outfit-qty';
        qty.textContent = `×${item.quantity}`;

        row.appendChild(main);
        row.appendChild(qty);
        outfitsListEl.appendChild(row);
      }
    }

    // Render Cargo Hold contents
    const cargoListEl = document.getElementById('pause-ship-cargo-list');
    if (cargoListEl && typeof document !== 'undefined' && typeof document.createElement === 'function') {
      cargoListEl.innerHTML = '';
      const entries = getShipCargoEntries(playerShip);
      if (entries.length === 0) {
        const emptyEl = document.createElement('div');
        emptyEl.className = 'ship-cargo-empty';
        emptyEl.textContent = 'Cargo hold empty';
        cargoListEl.appendChild(emptyEl);
      } else {
        for (let i = 0; i < entries.length; i++) {
          const item = entries[i];
          const row = document.createElement('div');
          row.className = 'ship-cargo-row';

          const main = document.createElement('div');
          main.className = 'ship-outfit-main';
          const title = document.createElement('span');
          title.className = 'ship-outfit-name';
          title.textContent = item.name;
          const meta = document.createElement('span');
          meta.className = 'ship-outfit-meta';
          meta.textContent = `${Math.round(item.totalMass).toLocaleString()} kg`;
          main.appendChild(title);
          main.appendChild(meta);

          const qty = document.createElement('span');
          qty.className = 'ship-outfit-qty';
          qty.textContent = `×${item.quantity}`;

          row.appendChild(main);
          row.appendChild(qty);
          cargoListEl.appendChild(row);
        }
      }
    }
  }

  onPauseShipOpened = () => {
    renderPauseShipInfo();
  };
  renderPauseShipInfo();

  // === FACTION & PLAYER DIPLOMACY MATRIX UI ===
  function renderDiplomacyTable() {
    const tableEl = document.getElementById('diplomacy-table');
    if (!tableEl || typeof document === 'undefined' || typeof document.createElement !== 'function') return;

    const entities = getDiplomacyEntitiesFn(FACTION_PAINTS);
    tableEl.innerHTML = '';

    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');
    const cornerTh = document.createElement('th');
    cornerTh.className = 'diplomacy-corner';
    cornerTh.textContent = 'Faction';
    headerRow.appendChild(cornerTh);

    for (let j = 0; j < entities.length; j++) {
      const colEntity = entities[j];
      const th = document.createElement('th');
      th.title = colEntity.label || colEntity.name;
      if (colEntity.isPlayer) {
        th.className = 'diplomacy-player-header';
      }
      if (typeof th.setAttribute === 'function') {
        th.setAttribute('data-faction', colEntity.name);
      }
      const inner = document.createElement('div');
      inner.className = 'diplomacy-col-header-inner';
      const swatch = document.createElement('span');
      swatch.className = 'diplomacy-swatch';
      if (swatch.style) swatch.style.backgroundColor = colEntity.hex;
      const nameSpan = document.createElement('span');
      nameSpan.textContent = colEntity.label || colEntity.name;
      inner.appendChild(swatch);
      inner.appendChild(nameSpan);
      th.appendChild(inner);
      headerRow.appendChild(th);
    }
    thead.appendChild(headerRow);
    tableEl.appendChild(thead);

    const tbody = document.createElement('tbody');
    for (let i = 0; i < entities.length; i++) {
      const rowEntity = entities[i];
      const tr = document.createElement('tr');
      if (typeof tr.setAttribute === 'function') {
        tr.setAttribute('data-row-faction', rowEntity.name);
      }

      const rowTh = document.createElement('th');
      rowTh.className = rowEntity.isPlayer
        ? 'diplomacy-row-header diplomacy-player-header'
        : 'diplomacy-row-header';
      if (typeof rowTh.setAttribute === 'function') {
        rowTh.setAttribute('scope', 'row');
        rowTh.setAttribute('data-faction', rowEntity.name);
      }
      const tag = document.createElement('span');
      tag.className = 'diplomacy-faction-tag';
      const swatch = document.createElement('span');
      swatch.className = 'diplomacy-swatch';
      if (swatch.style) swatch.style.backgroundColor = rowEntity.hex;
      const labelSpan = document.createElement('span');
      labelSpan.textContent = rowEntity.label || rowEntity.name;
      tag.appendChild(swatch);
      tag.appendChild(labelSpan);
      rowTh.appendChild(tag);
      tr.appendChild(rowTh);

      for (let j = 0; j < entities.length; j++) {
        const colEntity = entities[j];
        const td = document.createElement('td');
        if (typeof td.setAttribute === 'function') {
          td.setAttribute('data-row-faction', rowEntity.name);
          td.setAttribute('data-col-faction', colEntity.name);
        }

        if (rowEntity.name === colEntity.name) {
          td.className = 'diplomacy-cell-self';
          td.textContent = '—';
          if (typeof td.setAttribute === 'function') {
            td.setAttribute('data-status', 'self');
          }
        } else {
          const rel = getLiveFactionRelation(rowEntity.name, colEntity.name);
          const isPlayerCell = !!(rowEntity.isPlayer || colEntity.isPlayer);
          const status = rel.status || (isPlayerCell ? 'unknown' : 'peace');
          const score = rel.score;
          const scoreText = score > 0 ? `+${score}` : `${score}`;
          const statusLabel = formatStatusLabelFn(status);

          td.className = `diplomacy-cell diplomacy-status-${status}`;
          td.title = `${rowEntity.label || rowEntity.name} ↔ ${colEntity.label || colEntity.name}: ${scoreText} (${statusLabel})`;
          if (typeof td.setAttribute === 'function') {
            td.setAttribute('data-score', String(score));
            td.setAttribute('data-status', status);
          }

          const scoreEl = document.createElement('span');
          scoreEl.className = 'diplomacy-score';
          scoreEl.textContent = scoreText;

          const statusEl = document.createElement('span');
          statusEl.className = 'diplomacy-status';
          statusEl.textContent = statusLabel;

          td.appendChild(scoreEl);
          td.appendChild(statusEl);
        }
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    tableEl.appendChild(tbody);
  }

  onPauseDiplomacyOpened = () => {
    renderDiplomacyTable();
  };
  onPauseDebugOpened = () => {
    syncDebugControlsUI();
  };
  renderDiplomacyTable();
  syncDebugControlsUI();

  const galaxyMapViewport = document.getElementById('galaxy-map-viewport');
  const galaxyMapCanvas = document.getElementById('galaxy-map-canvas');
  let mapDragActive = false;
  let mapDragMoved = false;
  let mapDragStartX = 0;
  let mapDragStartY = 0;
  let mapDragStartScrollLeft = 0;
  let mapDragStartScrollTop = 0;

  if (galaxyMapViewport) {
    galaxyMapViewport.addEventListener('mousedown', (event) => {
      if (event && event.button != null && event.button !== 0) return;
      mapDragActive = true;
      mapDragMoved = false;
      mapDragStartX = event ? (event.clientX || 0) : 0;
      mapDragStartY = event ? (event.clientY || 0) : 0;
      mapDragStartScrollLeft = galaxyMapViewport.scrollLeft || 0;
      mapDragStartScrollTop = galaxyMapViewport.scrollTop || 0;
      if (galaxyMapViewport.classList) galaxyMapViewport.classList.add('dragging');
    });
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('mousemove', (event) => {
        if (!mapDragActive || !galaxyMapViewport) return;
        const dx = (event ? (event.clientX || 0) : 0) - mapDragStartX;
        const dy = (event ? (event.clientY || 0) : 0) - mapDragStartY;
        if (!mapDragMoved && Math.hypot(dx, dy) > 4) {
          mapDragMoved = true;
        }
        if (mapDragMoved) {
          galaxyMapViewport.scrollLeft = Math.max(0, mapDragStartScrollLeft - dx);
          galaxyMapViewport.scrollTop = Math.max(0, mapDragStartScrollTop - dy);
        }
      });
      window.addEventListener('mouseup', () => {
        if (!mapDragActive) return;
        mapDragActive = false;
        if (galaxyMapViewport && galaxyMapViewport.classList) {
          galaxyMapViewport.classList.remove('dragging');
        }
      });
    }
  }

  const galaxyMapZoomInBtn = document.getElementById('galaxy-map-zoom-in');
  if (galaxyMapZoomInBtn) {
    galaxyMapZoomInBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      zoomGalaxyMapIn();
    });
  }

  const galaxyMapZoomOutBtn = document.getElementById('galaxy-map-zoom-out');
  if (galaxyMapZoomOutBtn) {
    galaxyMapZoomOutBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      zoomGalaxyMapOut();
    });
  }

  if (galaxyMapCanvas) {
    galaxyMapCanvas.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      if (mapDragMoved) {
        mapDragMoved = false;
        return;
      }
      const width = galaxyMapCanvas.width || GALAXY_MAP_BASE_WIDTH;
      const height = galaxyMapCanvas.height || GALAXY_MAP_BASE_HEIGHT;
      const rect = galaxyMapCanvas.getBoundingClientRect
        ? galaxyMapCanvas.getBoundingClientRect()
        : { left: 0, top: 0, width, height };
      const scaleX = width / (rect.width > 0 ? rect.width : width);
      const scaleY = height / (rect.height > 0 ? rect.height : height);
      const mx = event.clientX != null && rect.left != null
        ? (event.clientX - rect.left) * scaleX
        : (event.offsetX != null ? event.offsetX * scaleX : 0);
      const my = event.clientY != null && rect.top != null
        ? (event.clientY - rect.top) * scaleY
        : (event.offsetY != null ? event.offsetY * scaleY : 0);

      const proj = getGalaxyMapProjection(width, height);
      let closest = null;
      const hitRadius = 24 * getGalaxyMapUiScale(width);
      let bestDistSq = hitRadius * hitRadius;
      for (const sys of SYSTEMS_DATA) {
        const { cx, cy } = proj.toCanvas(sys.x, sys.y);
        const dSq = (mx - cx) * (mx - cx) + (my - cy) * (my - cy);
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          closest = sys;
        }
      }
      if (closest) {
        selectedMapSystemId = closest.id;
        drawGalaxyMap();
      }
    });
  }

  const pauseTabControlsBtn = document.getElementById('pause-tab-controls');
  if (pauseTabControlsBtn) {
    pauseTabControlsBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      setPauseTab('controls');
    });
  }

  const pauseTabShipBtn = document.getElementById('pause-tab-ship');
  if (pauseTabShipBtn) {
    pauseTabShipBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      setPauseTab('ship');
    });
  }

  const pauseTabMapBtn = document.getElementById('pause-tab-map');
  if (pauseTabMapBtn) {
    pauseTabMapBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      setPauseTab('map');
    });
  }

  const pauseTabDiplomacyBtn = document.getElementById('pause-tab-diplomacy');
  if (pauseTabDiplomacyBtn) {
    pauseTabDiplomacyBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      setPauseTab('diplomacy');
    });
  }

  const pauseTabDebugBtn = document.getElementById('pause-tab-debug');
  if (pauseTabDebugBtn) {
    pauseTabDebugBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      setPauseTab('debug');
    });
  }

  const departBtn = document.getElementById('planet-depart-btn');
  if (departBtn) {
    departBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      departPlanet();
    });
  }

  const refuelBtn = document.getElementById('planet-refuel-btn');
  if (refuelBtn) {
    refuelBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      refuelShip(currentLandedPlanet);
    });
  }

  const planetTabOverviewBtn = document.getElementById('planet-tab-overview');
  if (planetTabOverviewBtn) {
    planetTabOverviewBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      setPlanetTab('overview');
    });
  }

  const planetTabTradeBtn = document.getElementById('planet-tab-trade');
  if (planetTabTradeBtn) {
    planetTabTradeBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      setPlanetTab('trade');
    });
  }

  const planetTabOutfitterBtn = document.getElementById('planet-tab-outfitter');
  if (planetTabOutfitterBtn) {
    planetTabOutfitterBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      setPlanetTab('outfitter');
    });
  }

  const planetTabShipyardBtn = document.getElementById('planet-tab-shipyard');
  if (planetTabShipyardBtn) {
    planetTabShipyardBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      setPlanetTab('shipyard');
    });
  }

  const planetTabEscortsBtn = document.getElementById('planet-tab-escorts');
  if (planetTabEscortsBtn) {
    planetTabEscortsBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      setPlanetTab('escorts');
    });
  }

  const planetTabBarBtn = document.getElementById('planet-tab-bar');
  if (planetTabBarBtn) {
    planetTabBarBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      setPlanetTab('bar');
    });
  }

  const barGalacticNewsBtn = document.getElementById('bar-galactic-news-btn');
  if (barGalacticNewsBtn) {
    barGalacticNewsBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      openGalacticNewsModal();
    });
  }

  const newsModal = document.getElementById('news-modal');
  if (newsModal) {
    newsModal.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
    });
  }

  const newsNextBtn = document.getElementById('news-next-btn');
  if (newsNextBtn) {
    newsNextBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      openGalacticNewsModal(currentNewsStory ? currentNewsStory.id : null);
    });
  }

  const newsCloseBtn = document.getElementById('news-close-btn');
  if (newsCloseBtn) {
    newsCloseBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      closeNewsModal();
    });
  }

  const planetModal = document.getElementById('planet-modal');
  if (planetModal) {
    planetModal.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
    });
  }

  const pauseModal = document.getElementById('pause-modal');
  if (pauseModal) {
    pauseModal.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
    });
  }

  const pauseResumeBtn = document.getElementById('pause-resume-btn');
  if (pauseResumeBtn) {
    pauseResumeBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      unpauseGame();
    });
  }

  const hailModal = document.getElementById('hail-modal');
  if (hailModal) {
    hailModal.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
    });
  }

  const hailTalkShopBtn = document.getElementById('hail-talk-shop-btn');
  if (hailTalkShopBtn) {
    hailTalkShopBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      talkShopWithHailedShip();
    });
  }

  const hailRequestRepairBtn = document.getElementById('hail-request-repair-btn');
  if (hailRequestRepairBtn) {
    hailRequestRepairBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      requestRepairFromShip(currentHailedShip);
    });
  }

  const hailDismissEscortBtn = document.getElementById('hail-dismiss-escort-btn');
  if (hailDismissEscortBtn) {
    hailDismissEscortBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      dismissHailedEscort();
    });
  }

  const hailCloseBtn = document.getElementById('hail-close-btn');
  if (hailCloseBtn) {
    hailCloseBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      closeHailModal();
    });
  }

  const boardingModal = document.getElementById('boarding-modal');
  if (boardingModal) {
    boardingModal.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
    });
  }

  const boardingRepairBtn = document.getElementById('boarding-repair-btn');
  if (boardingRepairBtn) {
    boardingRepairBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      if (currentBoardedShip) {
        const repairedName = currentBoardedShip.data.shipName || (currentBoardedShip.data.hull && currentBoardedShip.data.hull.name) || 'Vessel';
        repairDisabledShip(currentBoardedShip, playerShip);
        closeBoardingModal();
        showGameNotification(`Repaired ${repairedName} — its engines are back online.`);
      }
    });
  }

  const boardingBoardBtn = document.getElementById('boarding-board-btn');
  if (boardingBoardBtn) {
    boardingBoardBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      setBoardingViewMode('plunder');
    });
  }

  const boardingUndockBtn = document.getElementById('boarding-undock-btn');
  if (boardingUndockBtn) {
    boardingUndockBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      closeBoardingModal();
    });
  }

  const boardingSeizeAllBtn = document.getElementById('boarding-seize-all-btn');
  if (boardingSeizeAllBtn) {
    boardingSeizeAllBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      if (currentBoardedShip) {
        seizeAllFromShip(playerShip, currentBoardedShip);
        renderBoardingModal();
      }
    });
  }

  const boardingPlunderCloseBtn = document.getElementById('boarding-plunder-close-btn');
  if (boardingPlunderCloseBtn) {
    boardingPlunderCloseBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      closeBoardingModal();
    });
  }

  const recoveryModal = document.getElementById('recovery-modal');
  if (recoveryModal) {
    recoveryModal.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
    });
  }

  const recoveryContinueBtn = document.getElementById('recovery-continue-btn');
  if (recoveryContinueBtn) {
    recoveryContinueBtn.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      closeRecoveryModal();
    });
  }

  const playerStatusPanel = document.getElementById('player-status-panel');
  if (playerStatusPanel) {
    playerStatusPanel.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
    });
  }

  if (app && app.canvas) {
    app.canvas.addEventListener('click', onMainScreenClick);
  }
  const gameContainer = document.getElementById('game-container');
  if (gameContainer) {
    gameContainer.addEventListener('click', (event) => {
      if (app && app.canvas && event.target === app.canvas) return;
      onMainScreenClick(event);
    });
  }

  if (radarCanvas) {
    radarCanvas.addEventListener('click', onRadarScreenClick);
  }

  if (typeof window !== 'undefined') {
    window.getTargetableShips = getTargetableShips;
    window.getCurrentTarget = getCurrentTarget;
    window.cycleTarget = cycleTarget;
    window.selectNearestHostile = selectNearestHostile;
    window.selectClosestShipToStagePoint = selectClosestShipToStagePoint;
    window.selectClosestShipToRadarPoint = selectClosestShipToRadarPoint;
    window.onMainScreenClick = onMainScreenClick;
    window.onRadarScreenClick = onRadarScreenClick;
    window.getRadarDotPosition = getRadarDotPosition;
    window.drawTargetView = drawTargetView;
    window.drawRadar = drawRadar;
    window.getRadarRadiusFraction = getRadarRadiusFraction;
    window.RADAR_RINGS = RADAR_RINGS;
    window.RADAR_MAX_DIST = RADAR_MAX_DIST;
    window.gameLoop = gameLoop;
    window.setPerfProfiling = (enabled) => {
      perfProfilingEnabled = !!enabled;
      return perfProfilingEnabled;
    };
    window.resetPerfStats = () => {
      perfState = createEmptyPerfState();
    };
    window.getPerfStats = () => {
      const frames = perfState.frames;
      const denom = Math.max(1, frames);
      const totalAvgMs = perfState.phases.totalFrame.totalMs / denom;
      const phases = {};
      for (let i = 0; i < PERF_PHASE_NAMES.length; i++) {
        const key = PERF_PHASE_NAMES[i];
        const p = perfState.phases[key];
        const avgMs = p.totalMs / denom;
        phases[key] = {
          totalMs: p.totalMs,
          avgMs,
          maxMs: p.maxMs,
          pctOfFrame: totalAvgMs > 0 ? (avgMs / totalAvgMs) * 100 : 0,
        };
      }
      const perFrameCounters = {};
      for (const [k, v] of Object.entries(perfState.counters)) {
        perFrameCounters[k] = v / denom;
      }
      let currentVisibleShips = 0;
      let visibleShipChildSprites = 0;
      for (let i = 0; i < ships.length; i++) {
        const s = ships[i];
        if (s && s.sprite && s.data && !s.data.isDestroyed && s.sprite.visible) {
          currentVisibleShips++;
          visibleShipChildSprites += Array.isArray(s.sprite.children) ? s.sprite.children.length : 1;
        }
      }
      return {
        enabled: perfProfilingEnabled,
        frames,
        phases,
        countersTotal: { ...perfState.counters },
        countersPerFrame: perFrameCounters,
        scene: {
          totalNpcShips: ships.length,
          currentVisibleShips,
          visibleShipChildSprites,
          activeProjectiles: projectiles.length,
          stageChildren: (app && app.stage && Array.isArray(app.stage.children)) ? app.stage.children.length : 0,
          bakedTextureCacheSize: bakedTextureCache.size,
        },
      };
    };
    window.getLeadSolution = getLeadSolution;
    window.aimAndShoot = aimAndShoot;
    window.updateShipTurrets = updateShipTurrets;
    window.isTurretWeapon = isTurretWeapon;
    window.getDefaultWeaponsForHull = getDefaultWeaponsForHull;
    window.AVOCADO_TURRET_CHANCE = AVOCADO_TURRET_CHANCE;
    window.BOAT_TURRET_CHANCE = BOAT_TURRET_CHANCE;
    window.fireShipWeapons = fireShipWeapons;
    window.getShipMinWeaponEnergyCost = getShipMinWeaponEnergyCost;
    window.isShipOutOfWeaponEnergy = isShipOutOfWeaponEnergy;
    window.hasShipRecoveredEnergy = hasShipRecoveredEnergy;
    window.findNearestHostile = findNearestHostile;
    window.areShipsHostile = areShipsHostile;
    window.areShipsSameOrAlliedFaction = areShipsSameOrAlliedFaction;
    window.canProjectileHitShip = canProjectileHitShip;
    window.getShipSelectedTarget = getShipSelectedTarget;
    window.NEUTRAL_PAINT = NEUTRAL_PAINT;
    window.PLAYER_PROVOCATION_SHIELD_FRACTION = PLAYER_PROVOCATION_SHIELD_FRACTION;
    window.systemHostileFactions = systemHostileFactions;
    window.setPlayerFactionByPaint = setPlayerFactionByPaint;
    window.updateNpcCombat = updateNpcCombat;
    window.getStrategyDisplayName = getStrategyDisplayName;
    window.getRandomCombatStrategy = getRandomCombatStrategy;
    window.handleShipHit = handleShipHit;
    window.destroyShip = destroyShip;
    Object.defineProperty(window, 'currentTargetId', {
      get: () => currentTargetId,
      set: (val) => {
        currentTargetId = val;
        hasClearedTarget = (val === null);
      },
      configurable: true,
    });
    Object.defineProperty(window, 'isGodMode', {
      get: () => isGodMode,
      set: (val) => {
        isGodMode = !!val;
        if (isGodMode && typeof ships !== 'undefined') {
          const allCombatants = [playerShip, ...ships].filter((s) => s && s.data && !s.data.isDestroyed);
          for (const s of ships) {
            if (s && s.data && s.data.combatTarget === playerShip) {
              s.data.combatTarget = findNearestHostile(s, allCombatants);
            }
          }
        }
      },
      configurable: true,
    });
    Object.defineProperty(window, 'showHitboxes', {
      get: () => showHitboxes,
      set: (val) => {
        showHitboxes = !!val;
        syncHitboxButtons();
        updateHitboxGraphics();
      },
      configurable: true,
    });
    window.hitboxGraphics = hitboxGraphics;
    window.shieldGraphics = shieldGraphics;
    window.shieldParticleContainer = shieldParticleContainer;
    window.updateHitboxGraphics = updateHitboxGraphics;
    Object.defineProperty(window, 'showPivots', {
      get: () => showPivots,
      set: (val) => {
        showPivots = !!val;
        syncPivotButtons();
        updatePivotGraphics();
      },
      configurable: true,
    });
    window.pivotGraphics = pivotGraphics;
    window.updatePivotGraphics = updatePivotGraphics;
    window.PIVOT_SIZE = PIVOT_SIZE;
    window.DISABLED_ARMOR_THRESHOLD = DISABLED_ARMOR_THRESHOLD;
    window.playerShip = playerShip;
    window.spawnNpcShips = spawnNpcShips;
    window.clonePlayerShip = clonePlayerShip;
    window.ships = ships;
    window.projectiles = projectiles;
    window.planets = planets;
    window.wormholes = wormholes;
    window.systemCenter = systemCenter;
    window.wormholeContainer = wormholeContainer;
    window.PLANETS_DATA = PLANETS_DATA;
    window.SYSTEMS_DATA = SYSTEMS_DATA;
    Object.defineProperty(window, 'currentSystemId', {
      get: () => currentSystemId,
      configurable: true,
    });
    Object.defineProperty(window, 'currentSystem', {
      get: () => currentSystem,
      configurable: true,
    });
    window.loadSystem = loadSystem;
    window.enterWormhole = enterWormhole;
    window.orientShipForWormholeExit = orientShipForWormholeExit;
    window.drawGalaxyMap = drawGalaxyMap;
    window.getCurrentSystemRingRadius = getCurrentSystemRingRadius;
    window.setGalaxyMapZoom = setGalaxyMapZoom;
    window.zoomGalaxyMapIn = zoomGalaxyMapIn;
    window.zoomGalaxyMapOut = zoomGalaxyMapOut;
    window.centerGalaxyMapOnSystem = centerGalaxyMapOnSystem;
    window.getGalaxyMapProjection = getGalaxyMapProjection;
    Object.defineProperty(window, 'galaxyMapZoom', {
      get: () => galaxyMapZoom,
      set: (val) => { setGalaxyMapZoom(val); },
      configurable: true,
    });
    window.renderGalaxyMapLegend = renderGalaxyMapLegend;
    window.getSystemFactionColor = getSystemFactionColor;
    window.computeWormholePosition = computeWormholePositionLocal;
    window.getAllTargets = getAllTargets;
    window.getStellarObjects = getStellarObjects;
    window.selectStellarObjectByIndex = selectStellarObjectByIndex;
    window.planetContainer = planetContainer;
    window.planetTextureContainers = planetTextureContainers;
    window.buildShip = buildShip;
    window.organizeFleets = organizeFleets;
    window.getFleetLeader = getFleetLeader;
    window.resolveStoredFleetLeader = resolveStoredFleetLeader;
    window.getShipMaxWeaponRange = getShipMaxWeaponRange;
    window.DEFAULT_MAX_SHIELD = DEFAULT_MAX_SHIELD;
    window.DEFAULT_SHIELD_REGEN_RATE = DEFAULT_SHIELD_REGEN_RATE;
    window.COMBAT_RETARGET_AVG_INTERVAL_SEC = COMBAT_RETARGET_AVG_INTERVAL_SEC;
    window.getCombatRetargetProbability = getCombatRetargetProbability;
    window.computeStarBrightness = computeStarBrightness;
    window.diplomacyState = diplomacyState;
    window.getFactionRelation = getLiveFactionRelation;
    window.setFactionRelation = setLiveFactionRelation;
    window.REPUTATION_DELTAS = REPUTATION_DELTAS_LOCAL;
    window.getWarringFactions = (faction) => getWarringFactionsFn(diplomacyState, faction);
    window.adjustPlayerReputationForFaction = adjustPlayerReputationForFaction;
    window.dailyPlayerRepLog = dailyPlayerRepLog;
    window.getPlanetGoverningFaction = getPlanetGoverningFaction;
    window.canShipLandOnPlanet = canShipLandOnPlanet;
    window.renderDiplomacyTable = renderDiplomacyTable;
    window.getShipOutfitsList = getShipOutfitsList;
    window.renderPauseShipInfo = renderPauseShipInfo;
    window.setPlayerShipName = setPlayerShipName;
    window.regenerateShields = regenerateShields;
    window.attemptLanding = attemptLanding;
    window.landOnPlanet = landOnPlanet;
    window.departPlanet = departPlanet;
    window.setPlanetTab = setPlanetTab;
    Object.defineProperty(window, 'activePlanetTab', {
      get: () => activePlanetTab,
      configurable: true,
    });
    window.buyCargo = buyCargo;
    window.sellCargo = sellCargo;
    window.refuelShip = refuelShip;
    window.renderPlanetModal = renderPlanetModal;
    window.renderOutfitterTab = renderOutfitterTab;
    window.renderShipyardTab = renderShipyardTab;
    window.renderEscortsTab = renderEscortsTab;
    window.renderBarTab = renderBarTab;
    window.getSpaceportBarInfo = getSpaceportBarInfo;
    window.getGalaxyCommodityExtremes = getGalaxyCommodityExtremes;
    window.buildGalacticNewsStories = buildGalacticNewsStories;
    window.openGalacticNewsModal = openGalacticNewsModal;
    window.hireEscort = hireEscort;
    window.dismissEscort = dismissEscort;
    window.dismissHailedEscort = dismissHailedEscort;
    window.formatSystemIndustriesSummary = formatSystemIndustriesSummary;
    window.CREW_DAILY_WAGE = CREW_DAILY_WAGE;
    window.ESCORT_HIRE_FEE_RATIO = ESCORT_HIRE_FEE_RATIO;
    window.ESCORT_DAILY_FEE_RATIO = ESCORT_DAILY_FEE_RATIO;
    window.getHullCrew = getHullCrew;
    window.getLeadShipCrewWage = getLeadShipCrewWage;
    window.getEscortHireCost = getEscortHireCost;
    window.getEscortDailyShipFee = getEscortDailyShipFee;
    window.getEscortDailyCrewWage = getEscortDailyCrewWage;
    window.getEscortTotalDailyCost = getEscortTotalDailyCost;
    window.getFleetEscortsForLeader = getFleetEscortsForLeader;
    window.getFleetCargoCapacity = getFleetCargoCapacity;
    window.getFleetCargoMass = getFleetCargoMass;
    window.getFleetFreeCargoSpace = getFleetFreeCargoSpace;
    window.getFleetCargoEntries = getFleetCargoEntries;
    window.loadCargoIntoFleet = loadCargoIntoFleet;
    window.unloadCargoFromFleet = unloadCargoFromFleet;
    window.getFleetDailyUpkeep = getFleetDailyUpkeep;
    window.payDailyCrewAndFleetWages = payDailyCrewAndFleetWages;
    window.refuelFleetEscortsOnPlanet = refuelFleetEscortsOnPlanet;
    window.dispatchFleetFuelTransfers = dispatchFleetFuelTransfers;
    window.resolveOffscreenFleetFuelTransfer = resolveOffscreenFleetFuelTransfer;
    window.getFleetGunsPerCargoRatio = getFleetGunsPerCargoRatio;
    window.tryNpcHireEscortOnPlanet = tryNpcHireEscortOnPlanet;
    window.findBestOutboundGoodFromPlanet = findBestOutboundGoodFromPlanet;
    window.generateIdealGunsPerCargo = generateIdealGunsPerCargo;
    window.getPlanetAvailableOutfits = getPlanetAvailableOutfits;
    window.getPlanetAvailableShips = getPlanetAvailableShips;
    window.OUTFIT_SELL_RATIO = OUTFIT_SELL_RATIO;
    window.SHIP_TRADE_IN_RATIO = SHIP_TRADE_IN_RATIO;
    window.getOutfitSellPrice = getOutfitSellPrice;
    window.getWeaponSellPrice = getWeaponSellPrice;
    window.getEngineSwapCost = getEngineSwapCost;
    window.getShipTotalValue = getShipTotalValue;
    window.getShipTradeInValue = getShipTradeInValue;
    window.getHullStockStats = getHullStockStats;
    window.getHullStockPrice = getHullStockPrice;
    window.getStockWeaponsForHull = getStockWeaponsForHull;
    window.buyOutfit = buyOutfit;
    window.sellOutfit = sellOutfit;
    window.buyWeapon = buyWeapon;
    window.sellWeapon = sellWeapon;
    window.buyEngine = buyEngine;
    window.buyShip = buyShip;
    window.getShipCargoMass = getShipCargoMass;
    window.getShipDryMass = getShipDryMass;
    window.getShipMassLimit = getShipMassLimit;
    window.getShipAvailableMass = getShipAvailableMass;
    window.getShipCargoCapacity = getShipCargoCapacity;
    window.getShipCargoEntries = getShipCargoEntries;
    window.getShipTotalMass = getShipTotalMass;
    window.getShipWeaponsMass = getShipWeaponsMass;
    window.recalculateShipPhysics = recalculateShipPhysics;
    window.GOODS_DATA = GOODS_DATA;
    window.CONSUMER_GOOD_IDS = CONSUMER_GOOD_IDS;
    window.RAW_MATERIAL_IDS = RAW_MATERIAL_IDS;
    window.INDUSTRIES_DATA = INDUSTRIES_DATA;
    window.INDUSTRIES_BY_ID = INDUSTRIES_BY_ID;
    window.getIndustryById = getIndustryByIdLocal;
    window.getGoodById = getGoodByIdLocal;
    window.getGalacticPriceRating = getGalacticPriceRatingLocal;
    window.simulatePlanetEconomyDay = simulatePlanetEconomyDay;
    window.simulateDailyPlanetEconomies = simulateDailyPlanetEconomies;
    window.showGameNotification = showGameNotification;
    window.formatGalacticDate = formatGalacticDate;
    window.getGalacticDate = getGalacticDate;
    window.getGalacticDayCount = getGalacticDayCount;
    window.advanceGalacticDate = advanceGalacticDate;
    Object.defineProperty(window, 'galacticDate', {
      get: () => getGalacticDate(),
      configurable: true,
    });
    window.galaxyNpcRegistry = galaxyNpcRegistry;
    window.MERCHANT_HULL_CLASSES = MERCHANT_HULL_CLASSES_LOCAL;
    window.isMerchantHull = isMerchantHull;
    window.isMerchantShip = isMerchantShip;
    window.generateShipName = generateShipNameLocal;
    window.planMerchantRoute = planMerchantRoute;
    window.executeNpcPlanetTrade = executeNpcPlanetTrade;
    window.getLivePlanetMarket = getLivePlanetMarket;
    window.replenishAllPlanetMarkets = replenishAllPlanetMarkets;
    window.simulateOffscreenMerchantDay = simulateOffscreenMerchantDay;
    window.OFFSCREEN_BATTLE_MAX_SECONDS = OFFSCREEN_BATTLE_MAX_SECONDS;
    window.OFFSCREEN_BATTLE_MAX_TICKS = OFFSCREEN_BATTLE_MAX_TICKS;
    window.DISABLED_RECOVERY_TIMEOUT_DAYS = DISABLED_RECOVERY_TIMEOUT_DAYS;
    window.getRecordMaxSpeed = getRecordMaxSpeed;
    window.hasHostileConflictInSystemRecords = hasHostileConflictInSystemRecords;
    window.simulateOffscreenSystemBattle = simulateOffscreenSystemBattle;
    window.resolveDisabledShipsInSystem = resolveDisabledShipsInSystem;
    window.lastOffscreenBattleReports = lastOffscreenBattleReports;
    window.saveCurrentSystemNpcs = saveCurrentSystemNpcs;
    window.materializeSystemNpcs = materializeSystemNpcs;
    window.interactWithTarget = interactWithTarget;
    window.onInteractPressed = onInteractPressed;
    window.hailTargetShip = hailTargetShip;
    window.openHailModal = openHailModal;
    window.closeHailModal = closeHailModal;
  window.closeNewsModal = closeNewsModal;
    window.getHailDisposition = getHailDisposition;
    window.getHailMessage = getHailMessage;
    window.getTalkShopMessage = getTalkShopMessage;
    window.talkShopWithHailedShip = talkShopWithHailedShip;
    window.RECOVERY_MIN_DAYS = RECOVERY_MIN_DAYS;
    window.RECOVERY_MAX_DAYS = RECOVERY_MAX_DAYS;
    window.RECOVERY_MIN_CREDITS = RECOVERY_MIN_CREDITS;
    window.planetHasShipyard = planetHasShipyard;
    window.findNearestShipyardPlanet = findNearestShipyardPlanet;
    window.computeShipRecoveryOutcome = computeShipRecoveryOutcome;
    window.recoverPlayerShip = recoverPlayerShip;
    window.scheduleNpcRecovery = scheduleNpcRecovery;
    window.openRecoveryModal = openRecoveryModal;
    window.closeRecoveryModal = closeRecoveryModal;
    window.PIRATE_FACTIONS = PIRATE_FACTIONS;
    window.BOARDING_CREDIT_SEIZE_FRACTION = BOARDING_CREDIT_SEIZE_FRACTION;
    window.isPirateShip = isPirateShip;
    window.getMinNonDisabledArmor = getMinNonDisabledArmor;
    window.ensureBoardingCreditFloor = ensureBoardingCreditFloor;
    window.getSeizableCredits = getSeizableCredits;
    window.getSeizableJumpFuel = getSeizableJumpFuel;
    window.canShipPlunderTarget = canShipPlunderTarget;
    window.seizeCreditsFromShip = seizeCreditsFromShip;
    window.seizeJumpFuelFromShip = seizeJumpFuelFromShip;
    window.seizeCargoFromShip = seizeCargoFromShip;
    window.seizeAllFromShip = seizeAllFromShip;
    window.repairDisabledShip = repairDisabledShip;
    window.executeNpcPiratePlunder = executeNpcPiratePlunder;
    window.findNearestPlunderableHostile = findNearestPlunderableHostile;
    window.getNpcRepairFee = getNpcRepairFee;
    window.requestRepairFromShip = requestRepairFromShip;
    window.openBoardingModal = openBoardingModal;
    window.closeBoardingModal = closeBoardingModal;
    window.setBoardingViewMode = setBoardingViewMode;
    window.renderBoardingModal = renderBoardingModal;
    window.pauseGame = pauseGame;
    window.unpauseGame = unpauseGame;
    window.togglePause = togglePause;
    window.toggleControlsPanel = toggleControlsPanel;
    window.isGamePaused = isGamePaused;
    window.CONSTANTS = globalThis.CONSTANTS;
    window.DEFAULT_KEYBINDINGS = DEFAULT_KEYBINDINGS;
    window.GAME_KEYS = GAME_KEYS;
    window.HULLS_DATA = HULLS_DATA;
    window.ENGINES_DATA = ENGINES_DATA;
    window.WEAPONS_DATA = WEAPONS_DATA;
    window.HARDPOINT_RATINGS = HARDPOINT_RATINGS;
    window.WEAPON_MOUNT_TYPES = WEAPON_MOUNT_TYPES;
    window.canMountWeaponOnHardpoint = canMountWeaponOnHardpointLocal;
    window.getHardpointSupportedWeaponTypes = getHardpointSupportedWeaponTypesLocal;
    window.formatHullHardpointsSummary = formatHullHardpointsSummary;
    window.OUTFITS_DATA = OUTFITS_DATA;
    window.getOutfitById = getOutfitByIdLocal;
    window.computeOutfitsStats = computeOutfitsStatsLocal;
    window.getDefaultOutfitsForHull = getDefaultOutfitsForHull;
    window.getShipOutfitsMass = getShipOutfitsMass;
    window.hasShipJumpDrive = hasShipJumpDrive;
    window.getProjectileFadeFactor = getProjectileFadeFactor;
    window.getProjectileEffectiveDamage = getProjectileEffectiveDamage;
    window.FACTION_PAINTS = FACTION_PAINTS;
    window.ASSET_PATHS = ASSET_PATHS;
    window.HEX_DIRECTIONS = HEX_DIRECTIONS;
    window.ACCEL_LIMIT = ACCEL_LIMIT;
    window.SIM_TIME_PER_REAL_SEC = SIM_TIME_PER_REAL_SEC;
    window.TURN_RATE = TURN_RATE;
    window.WRAPAROUND_RADIUS = WRAPAROUND_RADIUS;
    window.WRAPAROUND_RADIUS_SQ = WRAPAROUND_RADIUS_SQ;
    window.wrapPositionAroundOrigin = wrapPositionAroundOrigin;
    window.getShortestWrappedVector = getShortestWrappedVector;
    window.getShortestWrappedDistSq = getShortestWrappedDistSq;
  }

  const COMPACT_UI_BREAKPOINT = 800;
  let isCompactUi = viewportWidth < COMPACT_UI_BREAKPOINT;

  function updateResponsiveUiMode(width = viewportWidth) {
    isCompactUi = Number.isFinite(width) && width < COMPACT_UI_BREAKPOINT;
    const containerEl = typeof document !== 'undefined' && typeof document.getElementById === 'function'
      ? document.getElementById('game-container')
      : null;
    if (containerEl && containerEl.classList) {
      if (typeof containerEl.classList.toggle === 'function') {
        containerEl.classList.toggle('compact-ui', isCompactUi);
      } else if (isCompactUi && typeof containerEl.classList.add === 'function') {
        containerEl.classList.add('compact-ui');
      } else if (!isCompactUi && typeof containerEl.classList.remove === 'function') {
        containerEl.classList.remove('compact-ui');
      }
    }
    return isCompactUi;
  }

  function resizeGameViewport(explicitWidth = null, explicitHeight = null) {
    const dims = getViewportDimensions();
    const targetWidth = (typeof explicitWidth === 'number' && explicitWidth > 0)
      ? Math.round(explicitWidth)
      : dims.width;
    const targetHeight = (typeof explicitHeight === 'number' && explicitHeight > 0)
      ? Math.round(explicitHeight)
      : dims.height;
    if (
      !Number.isFinite(targetWidth) || targetWidth <= 0 ||
      !Number.isFinite(targetHeight) || targetHeight <= 0
    ) {
      return viewportWidth;
    }

    const changed = targetWidth !== viewportWidth || targetHeight !== viewportHeight;
    viewportWidth = targetWidth;
    viewportHeight = targetHeight;

    if (changed && app && app.renderer && typeof app.renderer.resize === 'function') {
      app.renderer.resize(viewportWidth, viewportHeight);
    }

    // Update only the stage camera offset so no world/space object coordinates ever change
    applyCameraOffset();
    updateResponsiveUiMode(viewportWidth);

    return viewportWidth;
  }

  updateResponsiveUiMode(viewportWidth);

  if (typeof window !== 'undefined') {
    window.COMPACT_UI_BREAKPOINT = COMPACT_UI_BREAKPOINT;
    window.resizeGameViewport = resizeGameViewport;
    window.getViewportBounds = getViewportBounds;
    window.getCameraOffset = getCameraOffset;
    Object.defineProperty(window, 'isCompactUi', {
      get: () => isCompactUi,
      configurable: true,
    });
    Object.defineProperty(window, 'viewportWidth', {
      get: () => viewportWidth,
      configurable: true,
    });
    Object.defineProperty(window, 'viewportHeight', {
      get: () => viewportHeight,
      configurable: true,
    });
    Object.defineProperty(window, 'gameWidth', {
      get: () => viewportWidth,
      configurable: true,
    });
    if (typeof window.addEventListener === 'function') {
      window.addEventListener('resize', () => {
        resizeGameViewport();
      });
    }
    if (typeof ResizeObserver === 'function') {
      const containerEl = document.getElementById('game-container');
      if (containerEl) {
        const ro = new ResizeObserver(() => {
          resizeGameViewport();
        });
        ro.observe(containerEl);
      }
    }
  }

  if (targetIdBadge) {
    targetIdBadge.addEventListener('click', () => {
      cycleTarget(false);
      targetIdBadge.blur();
    });
  }
  if (targetCanvas && typeof targetCanvas.addEventListener === 'function') {
    targetCanvas.addEventListener('click', (event) => {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      if (isGamePaused || isLanded) return;
      cycleTarget(false);
    });
  }

  // Offscreen static backdrop cache & reusable per-color dot batches for drawRadar
  let radarStaticCanvas = null;
  let radarStaticKey = '';
  const radarDotsByColor = new Map();
  const radarDotArrayPool = [];

  function drawRadarStaticBackdrop(ctx, width, height, cx, cy, radius, maxR) {
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#030814';
    ctx.fill();
    ctx.clip();

    // Concentric range rings (500m, 1000m, 2000m, 4000m)
    ctx.lineWidth = 1;
    for (const ringDist of RADAR_RINGS) {
      const ringFrac = getRadarRadiusFraction(ringDist);
      const ringR = maxR * ringFrac;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.strokeStyle = ringDist === RADAR_MAX_DIST ? 'rgba(56, 189, 248, 0.45)' : 'rgba(56, 189, 248, 0.18)';
      ctx.stroke();
    }

    // Range ring text labels (500m, 1km, 2km, 4km)
    ctx.fillStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.font = '8px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const ringLabels = { 500: '500m', 1000: '1km', 2000: '2km', 4000: '4km' };
    for (const ringDist of RADAR_RINGS) {
      const ringFrac = getRadarRadiusFraction(ringDist);
      const ringR = maxR * ringFrac;
      ctx.fillText(ringLabels[ringDist], cx + 4, cy - ringR + 5);
    }

    // Crosshairs
    ctx.beginPath();
    ctx.moveTo(cx - radius, cy);
    ctx.lineTo(cx + radius, cy);
    ctx.moveTo(cx, cy - radius);
    ctx.lineTo(cx, cy + radius);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
    ctx.stroke();

    // Subtle screen viewport bounds rectangle
    const vpX = maxR * getRadarRadiusFraction(viewportWidth / 2);
    const vpY = maxR * getRadarRadiusFraction(viewportHeight / 2);
    ctx.beginPath();
    ctx.rect(cx - vpX, cy - vpY, vpX * 2, vpY * 2);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.setLineDash([2, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function getCachedRadarBackdrop(width, height, cx, cy, radius, maxR) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
    const key = `${width}_${height}_${viewportWidth}_${viewportHeight}`;
    if (radarStaticCanvas && radarStaticKey === key) return radarStaticCanvas;
    const canvas = radarStaticCanvas || document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
    if (!ctx || typeof ctx.arc !== 'function' || typeof ctx.setLineDash !== 'function') return null;
    drawRadarStaticBackdrop(ctx, width, height, cx, cy, radius, maxR);
    radarStaticCanvas = canvas;
    radarStaticKey = key;
    return radarStaticCanvas;
  }

  function drawRadar(delta) {
    if (!radarCtx || !radarCanvas || !playerShip) return;

    const width = radarCanvas.width || RADAR_CANVAS_SIZE;
    const height = radarCanvas.height || RADAR_CANVAS_SIZE;
    const cx = width / 2;
    const cy = height / 2;
    const radius = RADAR_RADIUS;
    const maxR = RADAR_MAX_R;

    radarCtx.clearRect(0, 0, width, height);

    // 1. Draw cached static scope backdrop (rings, labels, crosshairs, viewport rect)
    const cachedBackdrop = typeof radarCtx.drawImage === 'function'
      ? getCachedRadarBackdrop(width, height, cx, cy, radius, maxR)
      : null;

    radarCtx.save();
    radarCtx.beginPath();
    radarCtx.arc(cx, cy, radius, 0, Math.PI * 2);
    if (cachedBackdrop) {
      radarCtx.clip();
      radarCtx.drawImage(cachedBackdrop, 0, 0);
    } else {
      radarCtx.fillStyle = '#030814';
      radarCtx.fill();
      radarCtx.clip();
      drawRadarStaticBackdrop(radarCtx, width, height, cx, cy, radius, maxR);
    }

    const currentTarget = getCurrentTarget();
    const currentTargetShipId = (currentTarget && currentTarget.data && !currentTarget.data.isPlanet && !currentTarget.data.isWormhole)
      ? currentTarget.data.id
      : null;

    // Helper to draw player dot on radar
    function plotPlayerDot() {
      if (!playerShip || !playerShip.sprite || !playerShip.data || playerShip.data.isDestroyed) return;
      const color = (playerShip.data && playerShip.data.paint) ? playerShip.data.paint.hex : '#ffffff';
      radarCtx.fillStyle = color;
      radarCtx.beginPath();
      radarCtx.arc(cx, cy, 3.5, 0, Math.PI * 2);
      radarCtx.fill();

      radarCtx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      radarCtx.lineWidth = 1;
      radarCtx.beginPath();
      radarCtx.arc(cx, cy, 6, 0, Math.PI * 2);
      radarCtx.stroke();

      const heading = playerShip.sprite.rotation;
      radarCtx.beginPath();
      radarCtx.moveTo(cx, cy);
      radarCtx.lineTo(cx + 9 * Math.sin(heading), cy - 9 * Math.cos(heading));
      radarCtx.strokeStyle = color;
      radarCtx.lineWidth = 1.5;
      radarCtx.stroke();
      radarCtx.lineWidth = 1;
    }

    function drawShipTargetBracketOnRadar(rx, ry) {
      radarCtx.strokeStyle = '#38bdf8';
      radarCtx.lineWidth = 2;
      const b = 6;
      radarCtx.beginPath();
      // Top-left
      radarCtx.moveTo(rx - b, ry - b + 3);
      radarCtx.lineTo(rx - b, ry - b);
      radarCtx.lineTo(rx - b + 3, ry - b);
      // Top-right
      radarCtx.moveTo(rx + b - 3, ry - b);
      radarCtx.lineTo(rx + b, ry - b);
      radarCtx.lineTo(rx + b, ry - b + 3);
      // Bottom-right
      radarCtx.moveTo(rx + b, ry + b - 3);
      radarCtx.lineTo(rx + b, ry + b);
      radarCtx.lineTo(rx + b - 3, ry + b);
      // Bottom-left
      radarCtx.moveTo(rx - b + 3, ry + b);
      radarCtx.lineTo(rx - b, ry + b);
      radarCtx.lineTo(rx - b, ry + b - 3);
      radarCtx.stroke();
      radarCtx.lineWidth = 1;
    }

    // Helper to plot a planet on radar (hollow yellow circle, bigger than ship dots)
    function plotPlanetDot(planet) {
      if (!planet || !planet.sprite || !planet.data) return;
      const dotPos = getRadarDotPosition(planet, playerShip);
      if (!dotPos) return;

      const rx = dotPos.rx;
      const ry = dotPos.ry;
      const radius = 7.5;

      radarCtx.strokeStyle = '#facc15';
      radarCtx.lineWidth = 1.5;
      radarCtx.beginPath();
      radarCtx.arc(rx, ry, radius, 0, Math.PI * 2);
      radarCtx.stroke();

      // Draw tactical targeting bracket if this planet is the current target
      if (currentTarget && currentTarget.data && planet.data.id === currentTarget.data.id) {
        radarCtx.strokeStyle = '#38bdf8';
        radarCtx.lineWidth = 2;
        const b = 11;
        radarCtx.beginPath();
        // Top-left
        radarCtx.moveTo(rx - b, ry - b + 4);
        radarCtx.lineTo(rx - b, ry - b);
        radarCtx.lineTo(rx - b + 4, ry - b);
        // Top-right
        radarCtx.moveTo(rx + b - 4, ry - b);
        radarCtx.lineTo(rx + b, ry - b);
        radarCtx.lineTo(rx + b, ry - b + 4);
        // Bottom-right
        radarCtx.moveTo(rx + b, ry + b - 4);
        radarCtx.lineTo(rx + b, ry + b);
        radarCtx.lineTo(rx + b - 4, ry + b);
        // Bottom-left
        radarCtx.moveTo(rx - b + 4, ry + b);
        radarCtx.lineTo(rx - b, ry + b);
        radarCtx.lineTo(rx - b, ry + b - 4);
        radarCtx.stroke();
        radarCtx.lineWidth = 1;
      }
    }

    // Helper to plot a wormhole on radar (shimmering purple concentric hollow rings)
    function plotWormholeDot(wormhole) {
      if (!wormhole || !wormhole.sprite || !wormhole.data || wormhole.data.isDestroyed) return;
      const dotPos = getRadarDotPosition(wormhole, playerShip);
      if (!dotPos) return;

      const rx = dotPos.rx;
      const ry = dotPos.ry;

      radarCtx.strokeStyle = '#c084fc';
      radarCtx.lineWidth = 1.5;
      radarCtx.beginPath();
      radarCtx.arc(rx, ry, 6.2, 0, Math.PI * 2);
      radarCtx.stroke();

      radarCtx.strokeStyle = '#38bdf8';
      radarCtx.lineWidth = 1;
      radarCtx.beginPath();
      radarCtx.arc(rx, ry, 3.2, 0, Math.PI * 2);
      radarCtx.stroke();

      // Draw tactical targeting bracket if this wormhole is the current target
      if (currentTarget && currentTarget.data && wormhole.data.id === currentTarget.data.id) {
        radarCtx.strokeStyle = '#38bdf8';
        radarCtx.lineWidth = 2;
        const b = 10;
        radarCtx.beginPath();
        // Top-left
        radarCtx.moveTo(rx - b, ry - b + 4);
        radarCtx.lineTo(rx - b, ry - b);
        radarCtx.lineTo(rx - b + 4, ry - b);
        // Top-right
        radarCtx.moveTo(rx + b - 4, ry - b);
        radarCtx.lineTo(rx + b, ry - b);
        radarCtx.lineTo(rx + b, ry - b + 4);
        // Bottom-right
        radarCtx.moveTo(rx + b, ry + b - 4);
        radarCtx.lineTo(rx + b, ry + b);
        radarCtx.lineTo(rx + b - 4, ry + b);
        // Bottom-left
        radarCtx.moveTo(rx - b + 4, ry + b);
        radarCtx.lineTo(rx - b, ry + b);
        radarCtx.lineTo(rx - b, ry + b - 4);
        radarCtx.stroke();
        radarCtx.lineWidth = 1;
      }
    }

    // Draw planets
    if (typeof planets !== 'undefined' && planets) {
      for (let i = 0; i < planets.length; i++) {
        plotPlanetDot(planets[i]);
      }
    }

    // Draw wormholes
    if (typeof wormholes !== 'undefined' && wormholes) {
      for (let i = 0; i < wormholes.length; i++) {
        plotWormholeDot(wormholes[i]);
      }
    }

    // Draw fleet follower ships batched by faction color (1 beginPath + 1 fill per color!)
    for (const arr of radarDotsByColor.values()) {
      arr.length = 0;
      radarDotArrayPool.push(arr);
    }
    radarDotsByColor.clear();

    let targetedDotX = null;
    let targetedDotY = null;
    for (let i = 0; i < ships.length; i++) {
      const s = ships[i];
      if (!s || !s.sprite || !s.data || s.data.isDestroyed) continue;
      const dotPos = getRadarDotPosition(s, playerShip);
      const rx = dotPos ? dotPos.rx : cx;
      const ry = dotPos ? dotPos.ry : cy;
      const color = (s.data.paint && s.data.paint.hex) ? s.data.paint.hex : '#ffffff';
      let arr = radarDotsByColor.get(color);
      if (!arr) {
        arr = radarDotArrayPool.length > 0 ? radarDotArrayPool.pop() : [];
        radarDotsByColor.set(color, arr);
      }
      arr.push(rx, ry);
      if (currentTargetShipId !== null && s.data.id === currentTargetShipId) {
        targetedDotX = rx;
        targetedDotY = ry;
      }
    }

    for (const [color, coords] of radarDotsByColor.entries()) {
      if (coords.length === 0) continue;
      radarCtx.fillStyle = color;
      radarCtx.beginPath();
      for (let j = 0; j < coords.length; j += 2) {
        const rx = coords[j];
        const ry = coords[j + 1];
        radarCtx.moveTo(rx + 2.5, ry);
        radarCtx.arc(rx, ry, 2.5, 0, Math.PI * 2);
      }
      radarCtx.fill();
    }

    if (targetedDotX !== null && targetedDotY !== null) {
      drawShipTargetBracketOnRadar(targetedDotX, targetedDotY);
    }

    // Draw player ship on top
    plotPlayerDot();

    radarCtx.restore();

    // Outer border
    radarCtx.beginPath();
    radarCtx.arc(cx, cy, radius, 0, Math.PI * 2);
    radarCtx.strokeStyle = '#1e3a5f';
    radarCtx.lineWidth = 2;
    radarCtx.stroke();
    radarCtx.lineWidth = 1;
  }

  function drawShipTurretsOnCtx(ctx, shipObj, onTopFilter, overrideRotation = null) {
    if (!ctx || !shipObj || !shipObj.data || !shipObj.data.hull || !Array.isArray(shipObj.data.weapons)) return;
    const hull = shipObj.data.hull;
    for (let i = 0; i < shipObj.data.weapons.length; i++) {
      const slot = shipObj.data.weapons[i];
      if (!slot || !slot.weapon || !slot.hardpoint || !isTurretWeapon(slot.weapon)) continue;
      const isOnTop = !!slot.hardpoint.onTop;
      if (onTopFilter !== null && isOnTop !== onTopFilter) continue;
      const wImg = rawImages[slot.weapon.img];
      if (!wImg) continue;
      const localX = slot.hardpoint.location.x - hull.pivot.x;
      const localY = slot.hardpoint.location.y - hull.pivot.y;
      const turretRot = overrideRotation != null
        ? overrideRotation
        : (slot.turretLocalRotation != null
            ? slot.turretLocalRotation
            : (slot.turretSprite ? (slot.turretSprite.rotation || 0) : 0));
      ctx.save();
      ctx.translate(localX, localY);
      ctx.rotate(turretRot);
      ctx.drawImage(wImg, -slot.weapon.attachmentPoint.x, -slot.weapon.attachmentPoint.y);
      ctx.restore();
    }
  }

  function drawShipPreviewOnCanvas(previewCanvas, shipObj, defaultW, defaultH, padding) {
    if (!previewCanvas || typeof previewCanvas.getContext !== 'function' || !shipObj || !shipObj.data) return;
    const pctx = previewCanvas.getContext('2d');
    if (!pctx) return;
    const pw = previewCanvas.width || defaultW;
    const ph = previewCanvas.height || defaultH;
    pctx.clearRect(0, 0, pw, ph);
    const data = shipObj.data;
    if (!data.bakedCanvas || typeof pctx.drawImage !== 'function') return;

    const bw = data.bakedCanvas.width || 30;
    const bh = data.bakedCanvas.height || 30;
    const scale = Math.min((pw - padding) / Math.max(1, bw), (ph - padding) / Math.max(1, bh), 2);
    const dw = bw * scale;
    const dh = bh * scale;
    const originX = (pw - dw) / 2;
    const originY = (ph - dh) / 2;
    const hull = data.hull;
    const bakedOffsetX = data.bakedOffsetX || 0;
    const bakedOffsetY = data.bakedOffsetY || 0;

    pctx.save();
    if ('imageSmoothingEnabled' in pctx) pctx.imageSmoothingEnabled = false;
    if (
      hull &&
      hull.pivot &&
      typeof pctx.translate === 'function' &&
      typeof pctx.scale === 'function' &&
      typeof pctx.rotate === 'function'
    ) {
      pctx.translate(
        originX + (bakedOffsetX + hull.pivot.x) * scale,
        originY + (bakedOffsetY + hull.pivot.y) * scale
      );
      pctx.scale(scale, scale);
      drawShipTurretsOnCtx(pctx, shipObj, false, 0);
      pctx.drawImage(data.bakedCanvas, -(hull.pivot.x + bakedOffsetX), -(hull.pivot.y + bakedOffsetY));
      drawShipTurretsOnCtx(pctx, shipObj, true, 0);
    } else {
      pctx.drawImage(data.bakedCanvas, originX, originY, dw, dh);
    }
    pctx.restore();
  }

  function drawShipOnTargetCtx(ctx, shipObj, screenX, screenY, zoom) {
    if (!ctx || !shipObj || !shipObj.data || !shipObj.sprite || shipObj.data.isDestroyed) return false;
    const hull = shipObj.data.hull;
    const engineData = shipObj.data.engine;
    const bakedCanvas = shipObj.data.bakedCanvas;
    if (!bakedCanvas || !hull) return false;
    const bakedOffsetX = shipObj.data.bakedOffsetX || 0;
    const bakedOffsetY = shipObj.data.bakedOffsetY || 0;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(screenX, screenY);
    ctx.scale(zoom, zoom);
    ctx.rotate(shipObj.sprite.rotation || 0);

    // Draw under-hull turret weapons (onTop === false)
    drawShipTurretsOnCtx(ctx, shipObj, false);

    // Draw baked static ship
    ctx.drawImage(
      bakedCanvas,
      -(hull.pivot.x + bakedOffsetX),
      -(hull.pivot.y + bakedOffsetY)
    );

    // Draw lit thruster flame if active
    if (engineData) {
      const litImg = rawImages[engineData.imgLit];
      if (litImg) {
        const mounts = getEngineMounts(hull);
        if (shipObj.data.engineLitSprites && shipObj.data.engineLitSprites.length) {
          shipObj.data.engineLitSprites.forEach((sprite, idx) => {
            if (sprite.visible) {
              const m = mounts[idx] || hull.engine_mount;
              ctx.drawImage(
                litImg,
                m.x - hull.pivot.x - engineData.pivot.x,
                m.y - hull.pivot.y - engineData.pivot.y
              );
            }
          });
        } else if (shipObj.data.engineLitSprite && shipObj.data.engineLitSprite.visible) {
          ctx.drawImage(
            litImg,
            hull.engine_mount.x - hull.pivot.x - engineData.pivot.x,
            hull.engine_mount.y - hull.pivot.y - engineData.pivot.y
          );
        }
      }
    }

    // Draw reverse thruster flame if active
    if (engineData && engineData.reversible) {
      const revImg = rawImages[engineData.imgReverse];
      if (revImg) {
        const mounts = getEngineMounts(hull);
        if (shipObj.data.engineReverseSprites && shipObj.data.engineReverseSprites.length) {
          shipObj.data.engineReverseSprites.forEach((sprite, idx) => {
            if (sprite.visible) {
              const m = mounts[idx] || hull.engine_mount;
              ctx.drawImage(
                revImg,
                m.x - hull.pivot.x - engineData.pivot.x,
                m.y - hull.pivot.y - engineData.pivot.y
              );
            }
          });
        } else if (shipObj.data.engineReverseSprite && shipObj.data.engineReverseSprite.visible) {
          ctx.drawImage(
            revImg,
            hull.engine_mount.x - hull.pivot.x - engineData.pivot.x,
            hull.engine_mount.y - hull.pivot.y - engineData.pivot.y
          );
        }
      }
    }

    // Draw on-top turret weapons (onTop === true)
    drawShipTurretsOnCtx(ctx, shipObj, true);

    // Draw shield impact circle if active
    if (shipObj.data.shieldHitTimer > 0) {
      const alpha = Math.min(1, shipObj.data.shieldHitTimer / 0.25);
      const r = (hull && hull.shieldRadius) ? hull.shieldRadius : 20;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(56, 189, 248, ${0.25 * alpha})`;
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.85 * alpha})`;
      ctx.lineWidth = 2 / zoom;
      ctx.fill();
      ctx.stroke();
    }

    // Draw hull hitbox circle if active
    if (showHitboxes) {
      const hr = (hull && hull.hullRadius) ? hull.hullRadius : 6;
      ctx.beginPath();
      ctx.arc(0, 0, hr, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.9)';
      ctx.lineWidth = 1.5 / zoom;
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
    return true;
  }

  function drawNearbyProjectilesOnTargetCtx(ctx, targetEntity, cx, cy, width, height, zoom, onTopLayer) {
    if (!ctx || !targetEntity || !targetEntity.sprite || !Array.isArray(projectiles) || projectiles.length === 0) return;
    const originX = playerShip && playerShip.sprite ? playerShip.sprite.x : GAME_WIDTH / 2;
    const originY = playerShip && playerShip.sprite ? playerShip.sprite.y : GAME_HEIGHT / 2;
    const tx = targetEntity.sprite.x;
    const ty = targetEntity.sprite.y;
    const projMargin = 8;
    const maxWorldX = (width / 2) / zoom + projMargin;
    const maxWorldY = (height / 2) / zoom + projMargin;
    const defaultProjImg = (WEAPONS_DATA && WEAPONS_DATA.light_blaster && WEAPONS_DATA.light_blaster.projectile)
      ? WEAPONS_DATA.light_blaster.projectile.img
      : null;

    for (let i = 0; i < projectiles.length; i++) {
      const p = projectiles[i];
      if (!p) continue;
      const isOver = p.onTop !== undefined ? !!p.onTop : (p.container === projectileContainerOver);
      if (onTopLayer !== null && isOver !== onTopLayer) continue;
      const pNode = p.particle || p.sprite;
      if (!pNode || pNode.x == null || pNode.y == null) continue;

      const rel = getShortestWrappedVector(tx, ty, pNode.x, pNode.y, originX, originY);
      if (Math.abs(rel.dx) > maxWorldX || Math.abs(rel.dy) > maxWorldY) continue;

      const sx = cx + rel.dx * zoom;
      const sy = cy + rel.dy * zoom;
      const fadeAlpha = pNode.alpha != null ? pNode.alpha : (p.fadeFactor != null ? p.fadeFactor : 1);
      const rot = pNode.rotation || 0;
      const imgKey = p.img || defaultProjImg;
      const projImg = imgKey ? rawImages[imgKey] : null;
      const pivotX = (p.pivot && p.pivot.x != null) ? p.pivot.x : 2;
      const pivotY = (p.pivot && p.pivot.y != null) ? p.pivot.y : 2;

      const prevAlpha = ctx.globalAlpha != null ? ctx.globalAlpha : 1;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = Math.max(0, Math.min(1, fadeAlpha));
      ctx.translate(sx, sy);
      ctx.scale(zoom, zoom);
      ctx.rotate(rot);
      if (projImg) {
        ctx.drawImage(projImg, -(pivotX + 0.5), -(pivotY + 0.5));
      } else {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-2.5, -2.5, 5, 5);
      }
      ctx.restore();
      ctx.globalAlpha = prevAlpha;
    }
  }

  function drawNearbyShipsOnTargetCtx(ctx, targetEntity, cx, cy, width, height, zoom) {
    if (!ctx || !targetEntity || !targetEntity.sprite || targetEntity.sprite.destroyed) return;
    const originX = playerShip && playerShip.sprite && !playerShip.sprite.destroyed ? playerShip.sprite.x : GAME_WIDTH / 2;
    const originY = playerShip && playerShip.sprite && !playerShip.sprite.destroyed ? playerShip.sprite.y : GAME_HEIGHT / 2;
    const tx = targetEntity.sprite.x;
    const ty = targetEntity.sprite.y;
    const shipMargin = 26;
    const maxWorldX = (width / 2) / zoom + shipMargin;
    const maxWorldY = (height / 2) / zoom + shipMargin;

    // Fast path: when the spatial collision grid was built this frame and the target is not near the wraparound seam,
    // query only the overlapping grid cells instead of scanning all ships.
    if (
      collisionGridBuiltFrame === currentGameFrame &&
      lastCollisionGridInfo &&
      ships.length > 32
    ) {
      const tRelX = tx - originX;
      const tRelY = ty - originY;
      const safeDist = Math.max(0, WRAPAROUND_RADIUS - Math.max(maxWorldX, maxWorldY) - 64);
      if (tRelX * tRelX + tRelY * tRelY < safeDist * safeDist) {
        const invCell = lastCollisionGridInfo.invCellSize;
        const minCx = Math.floor((tx - maxWorldX) * invCell);
        const maxCx = Math.floor((tx + maxWorldX) * invCell);
        const minCy = Math.floor((ty - maxWorldY) * invCell);
        const maxCy = Math.floor((ty + maxWorldY) * invCell);
        for (let gx = minCx; gx <= maxCx; gx++) {
          const colBase = (gx + COLLISION_CELL_OFFSET) * COLLISION_CELL_STRIDE;
          for (let gy = minCy; gy <= maxCy; gy++) {
            const bucket = collisionGrid.get(colBase + (gy + COLLISION_CELL_OFFSET));
            if (!bucket) continue;
            for (let bIdx = 0; bIdx < bucket.length; bIdx++) {
              const other = bucket[bIdx];
              if (!other || other === targetEntity || !other.sprite || other.sprite.destroyed || !other.data || other.data.isDestroyed) continue;
              const dx = other.sprite.x - tx;
              const dy = other.sprite.y - ty;
              if (Math.abs(dx) > maxWorldX || Math.abs(dy) > maxWorldY) continue;
              drawShipOnTargetCtx(ctx, other, cx + dx * zoom, cy + dy * zoom, zoom);
            }
          }
        }
        return;
      }
    }

    const allShips = [playerShip, ...ships];
    for (let i = 0; i < allShips.length; i++) {
      const other = allShips[i];
      if (!other || other === targetEntity || !other.sprite || other.sprite.destroyed || !other.data || other.data.isDestroyed) continue;
      const rel = getShortestWrappedVector(tx, ty, other.sprite.x, other.sprite.y, originX, originY);
      if (Math.abs(rel.dx) > maxWorldX || Math.abs(rel.dy) > maxWorldY) continue;
      drawShipOnTargetCtx(ctx, other, cx + rel.dx * zoom, cy + rel.dy * zoom, zoom);
    }
  }

  function drawWormholeOnTargetCtx(ctx, screenX, screenY, zoom, animTime) {
    if (!ctx) return;
    const scaleFactor = zoom / 0.5; // 1.0 at wormhole target zoom (0.5), 4.4 at ship target zoom (2.2)
    const t = animTime || 0;
    ctx.save();
    for (let ring = 0; ring < 3; ring++) {
      const baseR = (20 + ring * 14) * scaleFactor;
      ctx.beginPath();
      const segs = 36;
      for (let s = 0; s <= segs; s++) {
        const theta = (s / segs) * Math.PI * 2;
        const wobble = (Math.sin(theta * 3 + t * 2.6 + ring) * 2.5 + Math.cos(theta * 5 - t * 3.1) * 1.5) * scaleFactor;
        const r = baseR + wobble;
        const px = screenX + Math.cos(theta) * r;
        const py = screenY + Math.sin(theta) * r;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = ring % 2 === 0 ? 'rgba(192, 132, 252, 0.8)' : 'rgba(56, 189, 248, 0.7)';
      ctx.lineWidth = (ring === 0 ? 2 : 1.5) * Math.max(1, Math.min(2.2, scaleFactor * 0.6));
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(screenX, screenY, 13 * scaleFactor, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(12, 5, 32, 0.92)';
    ctx.fill();
    ctx.restore();
  }

  function drawNearbyStellarObjectsOnTargetCtx(ctx, targetEntity, cx, cy, width, height, zoom) {
    if (!ctx || !targetEntity || !targetEntity.sprite) return;
    const originX = playerShip && playerShip.sprite ? playerShip.sprite.x : GAME_WIDTH / 2;
    const originY = playerShip && playerShip.sprite ? playerShip.sprite.y : GAME_HEIGHT / 2;
    const tx = targetEntity.sprite.x;
    const ty = targetEntity.sprite.y;
    const halfWorldW = (width / 2) / zoom;
    const halfWorldH = (height / 2) / zoom;

    if (typeof planets !== 'undefined' && Array.isArray(planets)) {
      for (let i = 0; i < planets.length; i++) {
        const p = planets[i];
        if (!p || p === targetEntity || !p.data || p.data.isDestroyed || !p.sprite) continue;
        const px = p.sprite.x != null ? p.sprite.x : (p.particle ? p.particle.x : 0);
        const py = p.sprite.y != null ? p.sprite.y : (p.particle ? p.particle.y : 0);
        const radius = p.data.radius || 100;
        const rel = getShortestWrappedVector(tx, ty, px, py, originX, originY);
        if (Math.abs(rel.dx) > halfWorldW + radius + 10 || Math.abs(rel.dy) > halfWorldH + radius + 10) continue;

        const planetImg = rawImages[p.data.img];
        if (!planetImg) continue;
        const drawSize = radius * 2 * zoom;
        const sx = cx + rel.dx * zoom;
        const sy = cy + rel.dy * zoom;
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(planetImg, sx - drawSize / 2, sy - drawSize / 2, drawSize, drawSize);
        ctx.restore();
      }
    }

    if (typeof wormholes !== 'undefined' && Array.isArray(wormholes)) {
      for (let i = 0; i < wormholes.length; i++) {
        const w = wormholes[i];
        if (!w || w === targetEntity || !w.data || w.data.isDestroyed || !w.sprite) continue;
        const radius = w.data.radius || WORMHOLE_RADIUS;
        const rel = getShortestWrappedVector(tx, ty, w.sprite.x, w.sprite.y, originX, originY);
        if (Math.abs(rel.dx) > halfWorldW + radius + 10 || Math.abs(rel.dy) > halfWorldH + radius + 10) continue;

        const sx = cx + rel.dx * zoom;
        const sy = cy + rel.dy * zoom;
        drawWormholeOnTargetCtx(ctx, sx, sy, zoom, wormholeAnimTime);
      }
    }
  }

  // Offscreen static reticle/backdrop cache for drawTargetView
  let targetStaticCanvas = null;
  let targetStaticKey = '';

  function drawTargetStaticBackdrop(ctx, width, height, cx, cy) {
    ctx.clearRect(0, 0, width, height);

    // Translucent HUD backdrop
    ctx.fillStyle = 'rgba(3, 8, 20, 0.72)';
    ctx.fillRect(0, 0, width, height);

    // Subtle tactical range rings and grid lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 4]);

    ctx.beginPath();
    ctx.arc(cx, cy, 30, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 60, 0, Math.PI * 2);
    ctx.stroke();

    // Crosshairs with center gap
    ctx.beginPath();
    ctx.moveTo(14, cy);
    ctx.lineTo(cx - 20, cy);
    ctx.moveTo(cx + 20, cy);
    ctx.lineTo(width - 14, cy);

    ctx.moveTo(cx, 14);
    ctx.lineTo(cx, cy - 20);
    ctx.moveTo(cx, cy + 20);
    ctx.lineTo(cx, height - 14);
    ctx.stroke();
    ctx.setLineDash([]);

    // Corner targeting brackets
    const bInset = 14;
    const bLen = 10;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(bInset, bInset + bLen);
    ctx.lineTo(bInset, bInset);
    ctx.lineTo(bInset + bLen, bInset);
    // Top-right
    ctx.moveTo(width - bInset - bLen, bInset);
    ctx.lineTo(width - bInset, bInset);
    ctx.lineTo(width - bInset, bInset + bLen);
    // Bottom-right
    ctx.moveTo(width - bInset, height - bInset - bLen);
    ctx.lineTo(width - bInset, height - bInset);
    ctx.lineTo(width - bInset - bLen, height - bInset);
    // Bottom-left
    ctx.moveTo(bInset + bLen, height - bInset);
    ctx.lineTo(bInset, height - bInset);
    ctx.lineTo(bInset, height - bInset - bLen);
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  function getCachedTargetBackdrop(width, height, cx, cy) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
    const key = `${width}_${height}`;
    if (targetStaticCanvas && targetStaticKey === key) return targetStaticCanvas;
    const canvas = targetStaticCanvas || document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
    if (!ctx || typeof ctx.arc !== 'function' || typeof ctx.setLineDash !== 'function') return null;
    drawTargetStaticBackdrop(ctx, width, height, cx, cy);
    targetStaticCanvas = canvas;
    targetStaticKey = key;
    return targetStaticCanvas;
  }

  function drawTargetView() {
    if (!targetCtx || !targetCanvas || !playerShip) return;

    const width = targetCanvas.width;
    const height = targetCanvas.height;
    const cx = width / 2;
    const cy = height / 2;

    targetCtx.clearRect(0, 0, width, height);

    const cachedTargetBackdrop = typeof targetCtx.drawImage === 'function'
      ? getCachedTargetBackdrop(width, height, cx, cy)
      : null;
    if (cachedTargetBackdrop) {
      targetCtx.drawImage(cachedTargetBackdrop, 0, 0);
    } else {
      drawTargetStaticBackdrop(targetCtx, width, height, cx, cy);
    }

    const targetShip = getCurrentTarget();
    updateTouchInteractButton(targetShip);

    if (!targetShip || !targetShip.data || targetShip.data.isDestroyed) {
      targetCtx.fillStyle = '#64748b';
      targetCtx.font = '13px ui-monospace, SFMono-Regular, Menlo, monospace';
      targetCtx.textAlign = 'center';
      targetCtx.fillText('NO TARGET ACQUIRED', cx, cy + 5);
      targetCtx.textAlign = 'start';
      if (targetIdBadge) targetIdBadge.textContent = 'NONE';
      if (targetHullVal) targetHullVal.textContent = '--';
      if (targetFactionVal) targetFactionVal.textContent = '--';
      if (targetDistVal) targetDistVal.textContent = '--';
      if (targetStateVal) targetStateVal.textContent = '--';
      if (targetShieldVal) targetShieldVal.textContent = '--';
      if (targetShieldBar) targetShieldBar.style.width = '0%';
      if (targetArmorVal) targetArmorVal.textContent = '--';
      if (targetArmorBar) targetArmorBar.style.width = '0%';
      return;
    }

    // Calculate distance & bearing relative to player
    const dx = targetShip.sprite.x - playerShip.sprite.x;
    const dy = targetShip.sprite.y - playerShip.sprite.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const bearingRad = Math.atan2(dx, -dy);
    const bearingDeg = Math.round((bearingRad * 180 / Math.PI + 360) % 360);

    if (targetShip.data.isWormhole) {
      // Draw animated shimmering wormhole distortion preview + nearby stellar objects, ships & projectiles
      targetCtx.save();
      if (typeof targetCtx.rect === 'function' && typeof targetCtx.clip === 'function') {
        targetCtx.beginPath();
        targetCtx.rect(0, 0, width, height);
        targetCtx.clip();
      }
      const whZoom = 0.5;
      drawNearbyStellarObjectsOnTargetCtx(targetCtx, targetShip, cx, cy, width, height, whZoom);
      drawWormholeOnTargetCtx(targetCtx, cx, cy, whZoom, wormholeAnimTime);
      drawNearbyProjectilesOnTargetCtx(targetCtx, targetShip, cx, cy, width, height, whZoom, false);
      drawNearbyShipsOnTargetCtx(targetCtx, targetShip, cx, cy, width, height, whZoom);
      drawNearbyProjectilesOnTargetCtx(targetCtx, targetShip, cx, cy, width, height, whZoom, true);
      targetCtx.restore();

      // Upper OSD header: centered "Target: Wormhole to <destination system>"
      const maxHeaderWidth = Math.max(80, width - 16);
      targetCtx.font = '13px ui-monospace, SFMono-Regular, Menlo, monospace';
      targetCtx.textAlign = 'center';
      targetCtx.fillStyle = '#c084fc';
      const destSysLabel = targetShip.data.targetSystemName || 'Unknown';
      targetCtx.fillText(`Target: Wormhole to ${destSysLabel}`, cx, 22, maxHeaderWidth);
      targetCtx.textAlign = 'start';

      targetCtx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
      targetCtx.fillStyle = '#94a3b8';
      targetCtx.fillText(`RNG: ${Math.round(dist)}m`, 12, height - 9);
      targetCtx.textAlign = 'right';
      targetCtx.fillText(`BRG: ${bearingDeg.toString().padStart(3, '0')}°`, width - 12, height - 9);
      targetCtx.textAlign = 'start';

      if (targetIdBadge) {
        targetIdBadge.textContent = `ID #${targetShip.data.id}`;
      }
      if (targetHullVal) {
        targetHullVal.textContent = targetShip.data.targetSystemName || 'Wormhole';
      }
      if (targetFactionVal) {
        targetFactionVal.textContent = `Wormhole -> ${targetShip.data.targetSystemName || 'Unknown'}`;
        targetFactionVal.style.color = '#c084fc';
      }
      if (targetDistVal) {
        targetDistVal.textContent = `${Math.round(dist).toLocaleString()}m`;
      }
      if (targetStateVal) {
        targetStateVal.textContent = `JUMP (${targetShip.data.fuelCost || WORMHOLE_FUEL_COST} FUEL)`;
        targetStateVal.style.color = '#c084fc';
      }
      if (targetShieldVal) targetShieldVal.textContent = '--';
      if (targetShieldBar) targetShieldBar.style.width = '0%';
      if (targetArmorVal) targetArmorVal.textContent = '--';
      if (targetArmorBar) targetArmorBar.style.width = '0%';
      return;
    }

    if (targetShip.data.isPlanet) {
      const planetImg = rawImages[targetShip.data.img];
      const planetZoom = 0.5;
      targetCtx.save();
      if (typeof targetCtx.rect === 'function' && typeof targetCtx.clip === 'function') {
        targetCtx.beginPath();
        targetCtx.rect(0, 0, width, height);
        targetCtx.clip();
      }
      drawNearbyStellarObjectsOnTargetCtx(targetCtx, targetShip, cx, cy, width, height, planetZoom);
      if (planetImg) {
        targetCtx.save();
        targetCtx.imageSmoothingEnabled = true;
        const pSize = 100;
        targetCtx.drawImage(
          planetImg,
          cx - pSize / 2,
          cy - pSize / 2,
          pSize,
          pSize
        );
        targetCtx.restore();
      }
      drawNearbyProjectilesOnTargetCtx(targetCtx, targetShip, cx, cy, width, height, planetZoom, false);
      drawNearbyShipsOnTargetCtx(targetCtx, targetShip, cx, cy, width, height, planetZoom);
      drawNearbyProjectilesOnTargetCtx(targetCtx, targetShip, cx, cy, width, height, planetZoom, true);
      targetCtx.restore();

      // Upper OSD header: centered "Target: <planet name>" + governing faction on second line
      const maxHeaderWidth = Math.max(80, width - 16);
      targetCtx.font = '13px ui-monospace, SFMono-Regular, Menlo, monospace';
      targetCtx.textAlign = 'center';
      targetCtx.fillStyle = '#facc15';
      targetCtx.fillText(`Target: ${targetShip.data.name || 'Planet'}`, cx, 22, maxHeaderWidth);
      const planetFactionKey = getPlanetGoverningFaction(targetShip);
      const planetFactionPaint = planetFactionKey
        ? FACTION_PAINTS.find((p) => p.name === planetFactionKey) || null
        : null;
      const planetFactionLabel = planetFactionPaint
        ? (planetFactionPaint.label || planetFactionPaint.name)
        : planetFactionKey;
      if (planetFactionLabel) {
        targetCtx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
        targetCtx.fillStyle = (planetFactionPaint && planetFactionPaint.hex) ? planetFactionPaint.hex : '#94a3b8';
        targetCtx.fillText(planetFactionLabel, cx, 37, maxHeaderWidth);
      }
      targetCtx.textAlign = 'start';

      // Range & Bearing
      targetCtx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
      targetCtx.fillStyle = '#94a3b8';
      targetCtx.fillText(`RNG: ${Math.round(dist)}m`, 12, height - 9);
      targetCtx.textAlign = 'right';
      targetCtx.fillText(`BRG: ${bearingDeg.toString().padStart(3, '0')}°`, width - 12, height - 9);
      targetCtx.textAlign = 'start';

      // HTML target panel readouts
      if (targetIdBadge) {
        targetIdBadge.textContent = `ID #${targetShip.data.id}`;
      }
      if (targetHullVal) {
        targetHullVal.textContent = targetShip.data.name;
      }
      if (targetFactionVal) {
        targetFactionVal.textContent = 'Celestial Body';
        targetFactionVal.style.color = '#facc15';
      }
      if (targetDistVal) {
        targetDistVal.textContent = `${Math.round(dist).toLocaleString()}m`;
      }
      if (targetStateVal) {
        targetStateVal.textContent = 'DESTINATION';
        targetStateVal.style.color = '#facc15';
      }
      if (targetShieldVal) {
        targetShieldVal.textContent = '--';
      }
      if (targetShieldBar) {
        targetShieldBar.style.width = '0%';
      }
      if (targetArmorVal) {
        targetArmorVal.textContent = '--';
      }
      if (targetArmorBar) {
        targetArmorBar.style.width = '0%';
      }
      return;
    }

    // 1. Draw live target ship along with nearby ships and projectiles visible in the target camera frame
    const hull = targetShip.data.hull;
    const bakedCanvas = targetShip.data.bakedCanvas;
    const zoom = 2.2;

    if (bakedCanvas && hull) {
      targetCtx.save();
      if (typeof targetCtx.rect === 'function' && typeof targetCtx.clip === 'function') {
        targetCtx.beginPath();
        targetCtx.rect(0, 0, width, height);
        targetCtx.clip();
      }

      // Layer order matches the main view: stellar objects -> under-projectiles -> nearby ships -> target ship -> over-projectiles
      drawNearbyStellarObjectsOnTargetCtx(targetCtx, targetShip, cx, cy, width, height, zoom);
      drawNearbyProjectilesOnTargetCtx(targetCtx, targetShip, cx, cy, width, height, zoom, false);
      drawNearbyShipsOnTargetCtx(targetCtx, targetShip, cx, cy, width, height, zoom);
      drawShipOnTargetCtx(targetCtx, targetShip, cx, cy, zoom);
      drawNearbyProjectilesOnTargetCtx(targetCtx, targetShip, cx, cy, width, height, zoom, true);

      targetCtx.restore();

      // Draw pivot highlight on target monitor if active
      if (showPivots) {
        targetCtx.fillStyle = '#c084fc';
        targetCtx.fillRect(Math.round(cx) - PIVOT_HALF, Math.round(cy) - PIVOT_HALF, PIVOT_SIZE, PIVOT_SIZE);
      }
    }

    // 2. Tactical OSD overlay — upper segment shows centered "Target: <ship name>" + faction on second line
    const maxHeaderWidth = Math.max(80, width - 16);
    targetCtx.font = '13px ui-monospace, SFMono-Regular, Menlo, monospace';
    targetCtx.textAlign = 'center';
    targetCtx.fillStyle = '#e2e8f0';
    const targetNameLabel = targetShip.data.shipName || (hull ? hull.name : 'Unknown');
    targetCtx.fillText(`Target: ${targetNameLabel}`, cx, 22, maxHeaderWidth);
    const shipPaint = targetShip.data.paint || null;
    const shipFactionKey = !shipPaint ? getShipFactionName(targetShip) : null;
    const resolvedShipPaint = shipPaint || (shipFactionKey ? FACTION_PAINTS.find((p) => p.name === shipFactionKey) || null : null);
    const shipFactionLabel = resolvedShipPaint
      ? (resolvedShipPaint.label || resolvedShipPaint.name)
      : shipFactionKey;
    if (shipFactionLabel) {
      targetCtx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
      targetCtx.fillStyle = (resolvedShipPaint && resolvedShipPaint.hex) ? resolvedShipPaint.hex : '#94a3b8';
      targetCtx.fillText(shipFactionLabel, cx, 37, maxHeaderWidth);
    }
    targetCtx.textAlign = 'start';

    const maxTargetShield = Math.max(1, Math.round(targetShip.data.maxShield != null ? targetShip.data.maxShield : DEFAULT_MAX_SHIELD));
    const currentTargetShield = Math.max(0, Math.min(maxTargetShield, targetShip.data.shield != null ? targetShip.data.shield : maxTargetShield));
    const targetShieldPct = Math.max(0, Math.min(100, (currentTargetShield / maxTargetShield) * 100));

    const maxTargetArmor = Math.max(1, Math.round(targetShip.data.maxHullHealth != null ? targetShip.data.maxHullHealth : (targetShip.data.maxArmor != null ? targetShip.data.maxArmor : 10)));
    const currentTargetArmor = Math.max(0, Math.min(maxTargetArmor, targetShip.data.hullHealth != null ? targetShip.data.hullHealth : (targetShip.data.armor != null ? targetShip.data.armor : maxTargetArmor)));
    const targetArmorPct = Math.max(0, Math.min(100, (currentTargetArmor / maxTargetArmor) * 100));

    let stateText = 'IDLE';
    let stateColor = '#e2e8f0';
    const tsTarget = targetShip.data.tradeState;
    if (targetShip.data.isDestroyed) {
      stateText = 'DESTROYED';
      stateColor = '#ef4444';
    } else if (targetShip.data.isDisabled) {
      stateText = 'DISABLED';
      stateColor = '#f87171';
    } else if (tsTarget && tsTarget.activity === 'LANDING') {
      stateText = tsTarget.landedPlanetName ? `LANDING: ${tsTarget.landedPlanetName}` : 'LANDING';
      stateColor = '#fbbf24';
    } else if (tsTarget && tsTarget.activity === 'TAKING_OFF') {
      stateText = 'TAKING OFF';
      stateColor = '#34d399';
    } else if (targetShip.data.aiState === 'PLUNDER') {
      stateText = 'PLUNDERING';
      stateColor = '#fb923c';
    } else if (targetShip.data.aiState === 'REPAIR_ASSIST') {
      stateText = 'REPAIR ASSIST';
      stateColor = '#4ade80';
    } else if (targetShip.data.combatStrategy && (targetShip.data.aiState === 'COMBAT' || targetShip.data.aiState === 'RETREAT')) {
      stateText = getStrategyDisplayName(targetShip.data.combatStrategy, targetShip.data.strategySubState);
      stateColor = targetShip.data.isRetreating ? '#fbbf24' : '#38bdf8';
    } else if (isMerchantShip(targetShip) && tsTarget && tsTarget.plan) {
      const p = tsTarget.plan;
      if (p.targetSystemId && p.targetSystemId !== currentSystemId && p.destSystemName) {
        stateText = `TRADING: ${p.destSystemName}`;
      } else if (p.targetPlanetName) {
        stateText = `TRADING: ${p.targetPlanetName}`;
      } else {
        stateText = 'TRADING';
      }
      stateColor = '#34d399';
    } else {
      const baseState = targetShip.data.aiState || 'IDLE';
      if (targetShip.data.strategySubState && baseState !== targetShip.data.strategySubState) {
        stateText = `${baseState}: ${targetShip.data.strategySubState}`;
      } else {
        stateText = baseState;
      }
    }

    // State, Range & Bearing (lower segment)
    targetCtx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
    targetCtx.fillStyle = stateColor;
    targetCtx.fillText(stateText, 12, height - 24, maxHeaderWidth);
    targetCtx.fillStyle = '#94a3b8';
    targetCtx.fillText(`RNG: ${Math.round(dist)}m`, 12, height - 9);
    targetCtx.textAlign = 'right';
    targetCtx.fillText(`BRG: ${bearingDeg.toString().padStart(3, '0')}°`, width - 12, height - 9);
    targetCtx.textAlign = 'start';

    // 3. Update HTML target panel readouts (if present)
    if (targetIdBadge) {
      targetIdBadge.textContent = `ID #${targetShip.data.id}`;
    }
    if (targetHullVal) {
      targetHullVal.textContent = hull ? hull.name : 'Unknown';
    }
    if (targetFactionVal) {
      targetFactionVal.textContent = targetShip.data.paint ? (targetShip.data.paint.label || targetShip.data.paint.name) : 'Unknown';
      if (targetShip.data.paint && targetShip.data.paint.hex) {
        targetFactionVal.style.color = targetShip.data.paint.hex;
      }
    }
    if (targetDistVal) {
      targetDistVal.textContent = `${Math.round(dist).toLocaleString()}m`;
    }
    if (targetStateVal) {
      targetStateVal.textContent = stateText;
      targetStateVal.style.color = stateColor;
    }
    if (targetShieldVal) {
      targetShieldVal.textContent = `${Math.ceil(currentTargetShield)} / ${maxTargetShield} kJ`;
    }
    if (targetShieldBar) {
      targetShieldBar.style.width = `${targetShieldPct}%`;
    }
    if (targetArmorVal) {
      targetArmorVal.textContent = `${Math.ceil(currentTargetArmor)} / ${maxTargetArmor}`;
    }
    if (targetArmorBar) {
      targetArmorBar.style.width = `${targetArmorPct}%`;
    }
  }

  function updateTargetBracket() {
    targetBracketGraphics.clear();
    const target = getCurrentTarget();
    if (!target || !target.sprite || target === playerShip || target.data.isDestroyed) {
      return;
    }

    const tx = Math.round(target.sprite.x);
    const ty = Math.round(target.sprite.y);

    // Do not render brackets if the target ship or destination is completely off-screen
    const isLargeBody = target.data.isPlanet || target.data.isWormhole;
    const margin = isLargeBody ? 150 : 50;
    const bracketBounds = getViewportBounds();
    if (tx < bracketBounds.minX - margin || tx > bracketBounds.maxX + margin || ty < bracketBounds.minY - margin || ty > bracketBounds.maxY + margin) {
      return;
    }

    if (isLargeBody) {
      const b = 110;
      const arm = 24;

      // Top-left
      targetBracketGraphics.moveTo(tx - b, ty - b + arm);
      targetBracketGraphics.lineTo(tx - b, ty - b);
      targetBracketGraphics.lineTo(tx - b + arm, ty - b);

      // Top-right
      targetBracketGraphics.moveTo(tx + b - arm, ty - b);
      targetBracketGraphics.lineTo(tx + b, ty - b);
      targetBracketGraphics.lineTo(tx + b, ty - b + arm);

      // Bottom-right
      targetBracketGraphics.moveTo(tx + b, ty + b - arm);
      targetBracketGraphics.lineTo(tx + b, ty + b);
      targetBracketGraphics.lineTo(tx + b - arm, ty + b);

      // Bottom-left
      targetBracketGraphics.moveTo(tx - b + arm, ty + b);
      targetBracketGraphics.lineTo(tx - b, ty + b);
      targetBracketGraphics.lineTo(tx - b, ty + b - arm);

      targetBracketGraphics.stroke({ width: 2, color: target.data.isWormhole ? '#c084fc' : '#facc15' });
      return;
    }

    // Corner brackets matching the tactical radar display
    const b = 24;
    const arm = 8;

    // Top-left
    targetBracketGraphics.moveTo(tx - b, ty - b + arm);
    targetBracketGraphics.lineTo(tx - b, ty - b);
    targetBracketGraphics.lineTo(tx - b + arm, ty - b);

    // Top-right
    targetBracketGraphics.moveTo(tx + b - arm, ty - b);
    targetBracketGraphics.lineTo(tx + b, ty - b);
    targetBracketGraphics.lineTo(tx + b, ty - b + arm);

    // Bottom-right
    targetBracketGraphics.moveTo(tx + b, ty + b - arm);
    targetBracketGraphics.lineTo(tx + b, ty + b);
    targetBracketGraphics.lineTo(tx + b - arm, ty + b);

    // Bottom-left
    targetBracketGraphics.moveTo(tx - b + arm, ty + b);
    targetBracketGraphics.lineTo(tx - b, ty + b);
    targetBracketGraphics.lineTo(tx - b, ty + b - arm);

    targetBracketGraphics.stroke({ width: 2, color: '#38bdf8' });
  }

  let fpsTimer = 0;

  // Reusable spatial hash structures for projectile-vs-ship collision broadphase (zero per-frame array/string churn)
  const collisionGrid = new Map();
  const collisionBucketPool = [];
  const collisionSeamShips = [];
  const activeShipsById = new Map();
  const activeShipsByFaction = new Map();
  const factionBucketPool = [];
  const factionHostileIndex = new Map();

  function shipHasPotentialHostiles(ship, factionEntry) {
    if (!ship || !ship.data) return false;
    if (!activeSimCtx && ship === playerShip) return true;
    if (!activeSimCtx && playerShip && playerShip.data && ship.data.escortOwnerId === playerShip.data.id) return true;
    if (factionEntry && factionEntry.hasAnyFactionHostile) return true;
    if (!activeSimCtx && ship.data.hostileToPlayer && !isGodMode && playerShip && playerShip.sprite && playerShip.data && !playerShip.data.isDestroyed) {
      return true;
    }
    const lastAtk = ship.data.lastAttacker;
    if (lastAtk && lastAtk !== ship && lastAtk.sprite && lastAtk.data && !lastAtk.data.isDestroyed) {
      return true;
    }
    return false;
  }

  let currentGameFrame = 0;
  let collisionGridBuiltFrame = -1;
  let lastCollisionGridInfo = null;
  const COLLISION_CELL_OFFSET = 1048576;
  const COLLISION_CELL_STRIDE = 2097152;

  function buildShipCollisionGrid(allShips, wrapOriginX, wrapOriginY) {
    const grid = activeSimCtx ? activeSimCtx.collisionGrid : collisionGrid;
    const seamShips = activeSimCtx ? activeSimCtx.collisionSeamShips : collisionSeamShips;
    for (const bucket of grid.values()) {
      bucket.length = 0;
      collisionBucketPool.push(bucket);
    }
    grid.clear();
    seamShips.length = 0;

    let maxRadius = 20;
    for (let i = 0; i < allShips.length; i++) {
      const s = allShips[i];
      if (!s || !s.sprite || !s.data || s.data.isDestroyed) continue;
      const sr = (s.data.hull && s.data.hull.shieldRadius) ? s.data.hull.shieldRadius : 20;
      if (sr > maxRadius) maxRadius = sr;
    }

    const cellSize = Math.max(64, maxRadius * 2);
    const invCellSize = 1 / cellSize;
    const seamThreshold = Math.max(0, WRAPAROUND_RADIUS - maxRadius - cellSize);
    const seamThresholdSq = seamThreshold * seamThreshold;

    for (let i = 0; i < allShips.length; i++) {
      const s = allShips[i];
      if (!s || !s.sprite || !s.data || s.data.isDestroyed || isShipDockingTransition(s)) continue;
      const sx = s.sprite.x;
      const sy = s.sprite.y;
      const cx = Math.floor(sx * invCellSize);
      const cy = Math.floor(sy * invCellSize);
      const key = (cx + COLLISION_CELL_OFFSET) * COLLISION_CELL_STRIDE + (cy + COLLISION_CELL_OFFSET);
      let bucket = grid.get(key);
      if (!bucket) {
        bucket = collisionBucketPool.length > 0 ? collisionBucketPool.pop() : [];
        grid.set(key, bucket);
      }
      bucket.push(s);

      // Track any ships near the circular wraparound seam so seam-straddling collisions remain exact
      const relX = sx - wrapOriginX;
      const relY = sy - wrapOriginY;
      if (relX * relX + relY * relY >= seamThresholdSq) {
        seamShips.push(s);
      }
    }

    return { invCellSize, seamThresholdSq };
  }

  function resolveProjectileAgainstShip(proj, targetShip, distSq, allShips) {
    const shieldRadius = (targetShip.data.hull && targetShip.data.hull.shieldRadius) ? targetShip.data.hull.shieldRadius : 20;
    const hullRadius = (targetShip.data.hull && targetShip.data.hull.hullRadius) ? targetShip.data.hull.hullRadius : 6;
    const hasShield = targetShip.data.shield > 0;
    const isPlayerGod = targetShip === playerShip && isGodMode;
    const maxHitRadius = (hasShield || isPlayerGod) ? shieldRadius : hullRadius;

    // Fast distance rejection BEFORE faction/hostility checks
    if (distSq > maxHitRadius * maxHitRadius) return 0; // 0 = no collision

    // Avoid self-hits and accidental friendly fire (only checked on actual hitbox overlap!)
    if (!canProjectileHitShip(proj, targetShip, allShips)) return 0;

    if (isPlayerGod) {
      targetShip.data.shieldHitTimer = 0.25;
      handleShipHit(targetShip, proj, allShips);
      return 2; // 2 = hit and consume projectile
    }

    if (hasShield) {
      // Collision with outer shield hitbox: trigger shield impact visual effect
      targetShip.data.shieldHitTimer = 0.25;

      if (proj.damage <= targetShip.data.shield) {
        // Shield fully absorbs the projectile damage
        const appliedDmg = proj.damage;
        targetShip.data.shield -= appliedDmg;
        if (targetShip.data.shield <= 0) {
          targetShip.data.shield = 0;
          targetShip.data.shieldDownDelay = 1.0;
        }
        handleShipHit(targetShip, proj, allShips, appliedDmg);
        return 2; // consumed
      } else {
        // Projectile does more damage than shield can absorb:
        // Partially block: subtract remaining shield strength from projectile damage
        const absorbed = targetShip.data.shield;
        proj.absorbedDamage = (proj.absorbedDamage || 0) + absorbed;
        proj.damage = Math.max(0, proj.damage - absorbed);
        targetShip.data.shield = 0;
        targetShip.data.shieldDownDelay = 1.0;

        // If projectile has also reached inner hull hitbox in the same frame, impact armor
        if (distSq <= hullRadius * hullRadius) {
          const wasDisabled = !!targetShip.data.isDisabled;
          const wasDestroyed = !!targetShip.data.isDestroyed;
          const attackerIsPlayer = !activeSimCtx && playerShip && (
            proj.parentShip === playerShip ||
            proj.ship === playerShip ||
            (playerShip.data && proj.shipId === playerShip.data.id)
          );
          const hullDmg = proj.damage;
          targetShip.data.hullHealth = Math.max(0, targetShip.data.hullHealth - hullDmg);
          targetShip.data.armor = targetShip.data.hullHealth;
          handleShipHit(targetShip, proj, allShips, absorbed + hullDmg);
          const maxA = targetShip.data.maxHullHealth || targetShip.data.maxArmor || 10;
          if (targetShip.data.hullHealth <= 0) {
            if (!wasDestroyed && attackerIsPlayer && targetShip !== playerShip) {
              applyPlayerShipReputationAction(targetShip, 'destroy', REPUTATION_DELTAS_LOCAL.DESTROY_SHIP);
            }
            destroyShip(targetShip);
          } else if (targetShip.data.hullHealth <= maxA * DISABLED_ARMOR_THRESHOLD) {
            markShipDisabled(targetShip);
            if (!wasDisabled && attackerIsPlayer && targetShip !== playerShip) {
              applyPlayerShipReputationAction(targetShip, 'disable', REPUTATION_DELTAS_LOCAL.DISABLE_SHIP);
            }
          }
          return 2; // consumed
        }

        handleShipHit(targetShip, proj, allShips, absorbed);
        // Otherwise projectile continues flying with remaining damage to potentially impact armor
        return 1; // 1 = stop checking other ships this frame, do not consume projectile
      }
    } else {
      // Collision with inner hull hitbox: shields are down, absorb damage into hull
      const wasDisabled = !!targetShip.data.isDisabled;
      const wasDestroyed = !!targetShip.data.isDestroyed;
      const attackerIsPlayer = !activeSimCtx && playerShip && (
        proj.parentShip === playerShip ||
        proj.ship === playerShip ||
        (playerShip.data && proj.shipId === playerShip.data.id)
      );
      const hullDmg = proj.damage;
      targetShip.data.hullHealth = Math.max(0, targetShip.data.hullHealth - hullDmg);
      targetShip.data.armor = targetShip.data.hullHealth;
      targetShip.data.shieldDownDelay = 1.0;
      handleShipHit(targetShip, proj, allShips, hullDmg);
      const maxA = targetShip.data.maxHullHealth || targetShip.data.maxArmor || 10;
      if (targetShip.data.hullHealth <= 0) {
        if (!wasDestroyed && attackerIsPlayer && targetShip !== playerShip) {
          applyPlayerShipReputationAction(targetShip, 'destroy', REPUTATION_DELTAS_LOCAL.DESTROY_SHIP);
        }
        destroyShip(targetShip);
      } else if (targetShip.data.hullHealth <= maxA * DISABLED_ARMOR_THRESHOLD) {
        markShipDisabled(targetShip);
        if (!wasDisabled && attackerIsPlayer && targetShip !== playerShip) {
          applyPlayerShipReputationAction(targetShip, 'disable', REPUTATION_DELTAS_LOCAL.DISABLE_SHIP);
        }
      }
      return 2; // consumed
    }
  }

  function gameLoop(delta){
    if (isGamePaused) {
      if (activePauseTab === 'map') {
        drawGalaxyMap(performance.now(), { skipDom: true });
      }
      return;
    }
    if (isLanded || isHailing || isRecovering || isBoarding) return;

    currentGameFrame++;
    const profiling = perfProfilingEnabled;
    const tFrameStart = profiling ? perfNow() : 0;
    let tMark = tFrameStart;

    fpsTimer += delta;
    if (fpsTimer >= 15) {
      fpsTimer = 0;
      updateFpsDisplays();
    }

    // Check player ship disabled & destroyed state
    if (isGodMode) {
      playerShip.data.isDisabled = false;
      playerShip.data.isDestroyed = false;
      playerShip.data.shield = playerShip.data.maxShield || DEFAULT_MAX_SHIELD;
      playerShip.data.hullHealth = playerShip.data.maxHullHealth || (playerShip.data.hull && playerShip.data.hull.armor) || 10;
      playerShip.data.armor = playerShip.data.maxArmor || (playerShip.data.hull && playerShip.data.hull.armor) || 10;
    } else {
      const playerMaxArmor = playerShip.data.maxHullHealth || playerShip.data.maxArmor || 10;
      if (playerShip.data.hullHealth <= playerMaxArmor * DISABLED_ARMOR_THRESHOLD && !playerShip.data.isDestroyed) {
        playerShip.data.isDisabled = true;
        playerShip.data.aiState = 'DISABLED';
        ensureBoardingCreditFloor(playerShip);
      }
    }

    if (playerShip.data.isDisabled || playerShip.data.isDestroyed) {
      if (playerShip.data.engineLitSprite) playerShip.data.engineLitSprite.visible = false;
      if (playerShip.data.engineReverseSprite) playerShip.data.engineReverseSprite.visible = false;
      updateShipTurrets(playerShip, null);

      // Violate Newtonian physics: slowly drift to a stop
      const damping = Math.pow(0.95, delta);
      playerShip.data.vx *= damping;
      playerShip.data.vy *= damping;
      if (playerShip.data.vx * playerShip.data.vx + playerShip.data.vy * playerShip.data.vy < 0.01) {
        playerShip.data.vx = 0;
        playerShip.data.vy = 0;
      }
    } else {
      let joystickAutoThrust = false;
      let joystickAutoReverse = false;
      const keyboardLeft = isTurningLeft();
      const keyboardRight = isTurningRight();

      if (keyboardLeft && !keyboardRight) {
        playerShip.sprite.rotation -= TURN_RATE;
        playerShip.data.turnDirection = 'left';
        touchControlState.joystickMode = 'idle';
      } else if (keyboardRight && !keyboardLeft) {
        playerShip.sprite.rotation += TURN_RATE;
        playerShip.data.turnDirection = 'right';
        touchControlState.joystickMode = 'idle';
      } else if (touchControlState.joystickActive && touchControlState.joystickAngle !== null) {
        const inputAngle = touchControlState.joystickAngle;
        const canReverse = !!(playerShip.data.engine && playerShip.data.engine.reversible);
        const backDiff = Math.abs(normalizeAngle(inputAngle - (playerShip.sprite.rotation + Math.PI)));
        const useReverse = canReverse && backDiff <= JOYSTICK_REVERSE_CONE_RAD;
        const desiredAngle = useReverse ? normalizeAngle(inputAngle + Math.PI) : inputAngle;
        const angleDiff = normalizeAngle(desiredAngle - playerShip.sprite.rotation);

        if (Math.abs(angleDiff) <= TURN_RATE) {
          playerShip.sprite.rotation = desiredAngle;
          playerShip.data.turnDirection = null;
          if (touchControlState.joystickThrottle > 0) {
            if (useReverse) {
              joystickAutoReverse = true;
              touchControlState.joystickMode = 'reverse_thrust';
            } else {
              joystickAutoThrust = true;
              touchControlState.joystickMode = 'forward_thrust';
            }
          } else {
            touchControlState.joystickMode = 'idle';
          }
        } else if (angleDiff < 0) {
          playerShip.sprite.rotation -= TURN_RATE;
          playerShip.data.turnDirection = 'left';
          touchControlState.joystickMode = useReverse ? 'reverse_turn' : 'forward_turn';
        } else {
          playerShip.sprite.rotation += TURN_RATE;
          playerShip.data.turnDirection = 'right';
          touchControlState.joystickMode = useReverse ? 'reverse_turn' : 'forward_turn';
        }
      } else {
        playerShip.data.turnDirection = null;
        touchControlState.joystickMode = 'idle';
      }

      const keyboardThrusting = isThrusting();
      const keyboardReversing = isReversing();
      const forwardThrottle = keyboardThrusting ? 1 : (joystickAutoThrust ? touchControlState.joystickThrottle : 0);
      const reverseThrottle = keyboardReversing ? 1 : (joystickAutoReverse ? touchControlState.joystickThrottle : 0);

      if (forwardThrottle > 0) {
        const newSpeed = applyThrust(playerShip, delta, ACCEL_LIMIT, forwardThrottle);
        playerShip.data.vx = newSpeed.vx;
        playerShip.data.vy = newSpeed.vy;

        if (playerShip.data.engineLitSprite) {
          playerShip.data.engineLitSprite.visible = true;
        }
      } else if (playerShip.data.engineLitSprite && playerShip.data.engineLitSprite.visible) {
        playerShip.data.engineLitSprite.visible = false;
      }
      updateShipEngineVisuals(playerShip);

      if (reverseThrottle > 0 && playerShip.data.engine.reversible) {
        const newSpeed = applyReverseThrust(playerShip, delta, ACCEL_LIMIT, reverseThrottle);
        playerShip.data.vx = newSpeed.vx;
        playerShip.data.vy = newSpeed.vy;

        if (playerShip.data.engineReverseSprite) {
          playerShip.data.engineReverseSprite.visible = true;
        }
      } else if (playerShip.data.engine.reversible && playerShip.data.engineReverseSprite && playerShip.data.engineReverseSprite.visible) {
        playerShip.data.engineReverseSprite.visible = false;
      }

      // Rotate any mounted turrets to intercept the player's currently targeted ship
      updateShipTurrets(playerShip, getCurrentTarget());

      // Fire weapons when spacebar is engaged
      if (isFiring()) {
        fireShipWeapons(playerShip);
      }
    }

    // Update active projectiles
    const dtSec = delta / 60;

    if (profiling) {
      const tNow = perfNow();
      recordPerfPhase('playerUpdate', tNow - tMark);
      tMark = tNow;
    }

    // Regenerate shields for all active ships at their shield regen rate (hulls do not regenerate)
    regenerateShields(dtSec);

    if (profiling) {
      const tNow = perfNow();
      recordPerfPhase('shieldsRegen', tNow - tMark);
      tMark = tNow;
      perfState.counters.activeProjectilesSum += projectiles.length;
    }

    // Update active projectiles and check collisions against active ships using spatial hash grid
    const now = performance.now();
    const allShips = [playerShip, ...ships];
    const wrapOriginX = playerShip && playerShip.sprite ? playerShip.sprite.x : GAME_WIDTH / 2;
    const wrapOriginY = playerShip && playerShip.sprite ? playerShip.sprite.y : GAME_HEIGHT / 2;
    const gridInfo = projectiles.length > 0 ? buildShipCollisionGrid(allShips, wrapOriginX, wrapOriginY) : null;
    if (gridInfo) {
      collisionGridBuiltFrame = currentGameFrame;
      lastCollisionGridInfo = gridInfo;
    }
    const hasSeamShips = collisionSeamShips.length > 0;
    const dtMove = delta * (60 / 1000);
    const playerVx = playerShip.data.vx;
    const playerVy = playerShip.data.vy;

    for (let i = projectiles.length - 1; i >= 0; i--) {
      if (isRecovering) return;
      const proj = projectiles[i];
      if (!proj) continue;
      if ((now - proj.originTime) / 1000 >= proj.lifetime) {
        removeProjectile(proj);
        projectiles.splice(i, 1);
        continue;
      }

      const pObj = proj.particle || proj.sprite;
      pObj.x += (proj.vx - playerVx) * dtMove;
      pObj.y += (proj.vy - playerVy) * dtMove;
      wrapPositionAroundOrigin(pObj, wrapOriginX, wrapOriginY);
      pObj.rotation += (proj.rotation || proj.rotationSpeed || 0) * delta;

      // Apply projectile fade-out to both opacity and effective damage
      if (proj.baseDamage == null) {
        proj.baseDamage = proj.damage != null ? proj.damage : 1;
      }
      const fadeFactor = getProjectileFadeFactor(proj, now);
      const effectiveDamage = Math.max(0, proj.baseDamage * fadeFactor - (proj.absorbedDamage || 0));
      proj.fadeFactor = fadeFactor;
      proj.damage = effectiveDamage;
      pObj.alpha = fadeFactor;

      // Spatial hash broadphase: query the 3x3 neighborhood of grid cells around the projectile
      const px = pObj.x;
      const py = pObj.y;
      const baseCx = Math.floor(px * gridInfo.invCellSize);
      const baseCy = Math.floor(py * gridInfo.invCellSize);
      const projShipId = proj.shipId;

      let hitOutcome = 0; // 0 = miss, 1 = shield pierced (keep projectile), 2 = consumed
      for (let ox = -1; ox <= 1 && hitOutcome === 0; ox++) {
        const colBase = (baseCx + ox + COLLISION_CELL_OFFSET) * COLLISION_CELL_STRIDE;
        for (let oy = -1; oy <= 1 && hitOutcome === 0; oy++) {
          const bucket = collisionGrid.get(colBase + (baseCy + oy + COLLISION_CELL_OFFSET));
          if (!bucket) continue;
          for (let bIdx = 0; bIdx < bucket.length; bIdx++) {
            if (profiling) perfState.counters.projectileCollisionChecks++;
            const targetShip = bucket[bIdx];
            if (targetShip.data.isDestroyed || targetShip.data.id === projShipId) continue;

            const dx = targetShip.sprite.x - px;
            const dy = targetShip.sprite.y - py;
            const distSq = dx * dx + dy * dy;
            hitOutcome = resolveProjectileAgainstShip(proj, targetShip, distSq, allShips);
            if (hitOutcome !== 0) break;
          }
        }
      }

      // Wraparound seam fallback: only runs when BOTH a ship and this projectile are near the seam
      if (hitOutcome === 0 && hasSeamShips) {
        const pRelX = px - wrapOriginX;
        const pRelY = py - wrapOriginY;
        if (pRelX * pRelX + pRelY * pRelY >= gridInfo.seamThresholdSq) {
          for (let sIdx = 0; sIdx < collisionSeamShips.length; sIdx++) {
            if (profiling) perfState.counters.projectileCollisionChecks++;
            const targetShip = collisionSeamShips[sIdx];
            if (targetShip.data.isDestroyed || targetShip.data.id === projShipId) continue;

            const distSq = getShortestWrappedDistSq(px, py, targetShip.sprite.x, targetShip.sprite.y, wrapOriginX, wrapOriginY);
            hitOutcome = resolveProjectileAgainstShip(proj, targetShip, distSq, allShips);
            if (hitOutcome !== 0) break;
          }
        }
      }

      if (isRecovering) return;

      if (hitOutcome === 2) {
        removeProjectile(proj);
        if (projectiles[i] === proj) {
          projectiles.splice(i, 1);
        }
      }
    }

    if (profiling) {
      const tNow = perfNow();
      recordPerfPhase('projectiles', tNow - tMark);
      tMark = tNow;
    }

    // Build O(1) active ship lookup map by ID and per-faction hostile buckets once per frame
    activeShipsById.clear();
    for (const arr of activeShipsByFaction.values()) {
      arr.length = 0;
      factionBucketPool.push(arr);
    }
    activeShipsByFaction.clear();
    factionHostileIndex.clear();

    for (let i = 0; i < allShips.length; i++) {
      const s = allShips[i];
      if (!s || !s.data || s.data.isDestroyed) continue;
      activeShipsById.set(s.data.id, s);
      if (s !== playerShip && !isShipDockingTransition(s)) {
        const fname = getShipFactionName(s);
        if (fname) {
          let arr = activeShipsByFaction.get(fname);
          if (!arr) {
            arr = factionBucketPool.length > 0 ? factionBucketPool.pop() : [];
            activeShipsByFaction.set(fname, arr);
          }
          arr.push(s);
        }
      }
    }

    const playerAliveAndTargetable = !!(
      playerShip && playerShip.sprite && playerShip.data && !playerShip.data.isDestroyed && !isGodMode
    );
    const playerFactionForFrame = playerAliveAndTargetable ? getShipFactionName(playerShip) : null;
    const presentFactions = Array.from(activeShipsByFaction.keys());
    for (let fi = 0; fi < presentFactions.length; fi++) {
      const factionA = presentFactions[fi];
      const hostileNpcArrays = [];
      for (let fj = 0; fj < presentFactions.length; fj++) {
        if (fi === fj) continue;
        const factionB = presentFactions[fj];
        const rel = getLiveFactionRelation(factionA, factionB);
        if (rel && rel.status === 'war') {
          hostileNpcArrays.push(activeShipsByFaction.get(factionB));
        }
      }
      let factionHostileToPlayer = false;
      if (playerAliveAndTargetable) {
        if (systemHostileFactions.has(factionA)) {
          factionHostileToPlayer = true;
        } else {
          const pRel = getLiveFactionRelation('Player', factionA);
          if (pRel && (pRel.status === 'wanted' || pRel.status === 'hunted')) {
            factionHostileToPlayer = true;
          } else if (playerFactionForFrame && playerFactionForFrame !== factionA) {
            const wRel = getLiveFactionRelation(factionA, playerFactionForFrame);
            if (wRel && wRel.status === 'war') {
              factionHostileToPlayer = true;
            }
          }
        }
      }
      factionHostileIndex.set(factionA, {
        hostileNpcArrays,
        factionHostileToPlayer,
        hasAnyFactionHostile: hostileNpcArrays.length > 0 || factionHostileToPlayer,
      });
    }

    const pendingSpaceRemovals = [];
    for (let i = ships.length - 1; i >= 0; i--) {
      const ship = ships[i];
      if (!ship || !ship.sprite || !ship.data || ship.data.isDestroyed) continue;
      const shipSprite = ship.sprite;
      const shipData = ship.data;

      // Ships mid-landing or mid-takeoff smoothly animate scale over their planet
      if (isShipDockingTransition(ship)) {
        updateMerchantDockingTransition(ship, delta, pendingSpaceRemovals);
        continue;
      }

      // Check if ship is disabled (armor <= 20%)
      const maxA = shipData.maxHullHealth || shipData.maxArmor || 10;
      if (shipData.hullHealth <= maxA * DISABLED_ARMOR_THRESHOLD) {
        markShipDisabled(ship);
      }

      if (shipData.isDisabled) {
        // Disabled ships turn off thrusters and cannot maneuver
        if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
        if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
        updateShipTurrets(ship, null);

        // Violate Newtonian physics: slowly drift to a stop
        const damping = Math.pow(0.95, delta);
        shipData.vx *= damping;
        shipData.vy *= damping;
        if (shipData.vx * shipData.vx + shipData.vy * shipData.vy < 0.01) {
          shipData.vx = 0;
          shipData.vy = 0;
        }

        // Relative motion tracking with camera
        shipSprite.x -= (playerShip.data.vx - shipData.vx) * delta * (60 / 1000) || 0;
        shipSprite.y -= (playerShip.data.vy - shipData.vy) * delta * (60 / 1000) || 0;
        wrapPositionAroundOrigin(shipSprite, wrapOriginX, wrapOriginY);
        continue;
      }

      // Dynamic diplomacy-driven combat: ships engage automatically when hostile targets exist
      // (factions at war, provoked ships/factions, or hostile player standing) or while retreating.
      // Pirate factions (Corsair Raiders & Nebula Fleet) fight non-disabled hostiles first, then
      // switch to plundering disabled hostiles once active combat has ended.
      const shipFaction = getShipFactionName(ship);
      const factionEntry = shipFaction ? (factionHostileIndex.get(shipFaction) || null) : null;
      const isPirate = isPirateShip(ship);
      let activeTarget = shipData.combatTarget;
      if (
        activeTarget &&
        (
          !activeTarget.sprite ||
          activeTarget.sprite.destroyed ||
          !activeTarget.data ||
          activeTarget.data.isDestroyed ||
          !areShipsHostile(ship, activeTarget) ||
          (isPirate && activeTarget.data.isDisabled)
        )
      ) {
        activeTarget = null;
        shipData.combatTarget = null;
      }
      if (!activeTarget && !shipData.isRetreating && shipHasPotentialHostiles(ship, factionEntry)) {
        activeTarget = findNearestHostile(ship, allShips, !isPirate, factionEntry);
        if (activeTarget) {
          shipData.combatTarget = activeTarget;
        }
      }

      if (shipData.isRetreating || activeTarget) {
        shipData.aiState = shipData.isRetreating ? 'RETREAT' : 'COMBAT';
        shipData.plunderTarget = null;
        if (!shipData.combatStrategy) {
          shipData.combatStrategy = getRandomCombatStrategy();
        }
        updateNpcCombat(ship, delta, delta * (60 / 1000), allShips, activeShipsById, factionEntry, pendingSpaceRemovals);
        continue;
      }

      // No active combat targets present: handle emergency repair assist, pirate plundering, trading, or formation
      if (shipData.aiState === 'COMBAT') {
        shipData.aiState = 'APPROACH';
        shipData.strategySubState = null;
      }
      updateShipTurrets(ship, null);

      // 1. Friendly/neutral emergency repair assist (dispatched when disabled player hails and requests repair)
      if (shipData.repairTarget) {
        const repTarget = shipData.repairTarget;
        if (
          !repTarget.sprite ||
          repTarget.sprite.destroyed ||
          !repTarget.data ||
          repTarget.data.isDestroyed ||
          !repTarget.data.isDisabled ||
          areShipsHostile(ship, repTarget)
        ) {
          shipData.repairTarget = null;
        } else {
          const dtSec = delta * (60 / 1000);
          const myR = (shipData.hull && shipData.hull.hullRadius) || 7;
          const targetR = (repTarget.data.hull && repTarget.data.hull.hullRadius) || 7;
          const overlapR = myR + targetR;
          const preVec = getShortestWrappedVector(shipSprite.x, shipSprite.y, repTarget.sprite.x, repTarget.sprite.y, wrapOriginX, wrapOriginY);
          const preRelSpeed = Math.hypot((shipData.vx || 0) - (repTarget.data.vx || 0), (shipData.vy || 0) - (repTarget.data.vy || 0));
          if (preVec.distSq <= overlapR * overlapR && preRelSpeed < LANDING_SPEED_LIMIT) {
            repairDisabledShip(repTarget, ship);
            shipData.repairTarget = null;
            shipData.aiState = 'APPROACH';
            if (repTarget === playerShip) {
              const repName = shipData.shipName || (shipData.hull && shipData.hull.name) || 'Allied vessel';
              showGameNotification(`${repName} completed emergency hull repairs — your engines are back online!`);
            }
          } else {
            const nav = steerNpcTowardPoint(ship, repTarget.sprite.x, repTarget.sprite.y, true, overlapR, delta, dtSec, wrapOriginX, wrapOriginY);
            shipData.aiState = 'REPAIR_ASSIST';
            const postRelSpeed = Math.hypot((shipData.vx || 0) - (repTarget.data.vx || 0), (shipData.vy || 0) - (repTarget.data.vy || 0));
            if (nav.dist <= overlapR && postRelSpeed < LANDING_SPEED_LIMIT) {
              repairDisabledShip(repTarget, ship);
              shipData.repairTarget = null;
              shipData.aiState = 'APPROACH';
              if (repTarget === playerShip) {
                const repName = shipData.shipName || (shipData.hull && shipData.hull.name) || 'Allied vessel';
                showGameNotification(`${repName} completed emergency hull repairs — your engines are back online!`);
              }
            }
          }
          continue;
        }
      }

      // 1b. Fleet mid-space jump fuel transfer (donor with >=2 fuel flies to dock with 0-fuel fleetmate,
      // or 0-fuel escort flies to dock with player/donor to receive 1 jump fuel)
      if (shipData.fuelTransferTarget) {
        const fTarget = shipData.fuelTransferTarget;
        const donorFuel = Math.floor(Number(shipData.jumpFuel) || 0);
        const targetFuel = fTarget && fTarget.data ? Math.floor(Number(fTarget.data.jumpFuel) || 0) : -1;
        if (
          !fTarget ||
          !fTarget.sprite ||
          fTarget.sprite.destroyed ||
          !fTarget.data ||
          fTarget.data.isDestroyed ||
          !areShipsInSameHiredFleet(ship, fTarget) ||
          !hasShipJumpDrive(fTarget) ||
          targetFuel > 0 ||
          donorFuel < 2
        ) {
          shipData.fuelTransferTarget = null;
        } else {
          const dtSec = delta * (60 / 1000);
          const myR = (shipData.hull && shipData.hull.hullRadius) || 7;
          const targetR = (fTarget.data.hull && fTarget.data.hull.hullRadius) || 7;
          const overlapR = myR + targetR;
          const completeTransfer = () => {
            shipData.jumpFuel = Math.max(0, donorFuel - 1);
            const maxTargetFuel = Math.max(1, Math.floor(Number(fTarget.data.maxJumpFuel) || 1));
            fTarget.data.jumpFuel = Math.min(maxTargetFuel, targetFuel + 1);
            shipData.fuelTransferTarget = null;
            shipData.aiState = 'APPROACH';
            if (fTarget === playerShip) {
              updatePlayerStatusUI();
              const dName = shipData.shipName || (shipData.hull && shipData.hull.name) || 'Your escort';
              showGameNotification(`${dName} docked and transferred 1 jump fuel to your ship.`);
            }
          };
          const preVec = getShortestWrappedVector(shipSprite.x, shipSprite.y, fTarget.sprite.x, fTarget.sprite.y, wrapOriginX, wrapOriginY);
          const preRelSpeed = Math.hypot((shipData.vx || 0) - (fTarget.data.vx || 0), (shipData.vy || 0) - (fTarget.data.vy || 0));
          if (preVec.distSq <= overlapR * overlapR && preRelSpeed < LANDING_SPEED_LIMIT) {
            completeTransfer();
          } else {
            const nav = steerNpcTowardPoint(ship, fTarget.sprite.x, fTarget.sprite.y, true, overlapR, delta, dtSec, wrapOriginX, wrapOriginY);
            shipData.aiState = 'FUEL_TRANSFER';
            const postRelSpeed = Math.hypot((shipData.vx || 0) - (fTarget.data.vx || 0), (shipData.vy || 0) - (fTarget.data.vy || 0));
            if (nav.dist <= overlapR && postRelSpeed < LANDING_SPEED_LIMIT) {
              completeTransfer();
            }
          }
          continue;
        }
      }

      if (shipData.fuelRequestDonor) {
        const donor = shipData.fuelRequestDonor;
        const myFuel = Math.floor(Number(shipData.jumpFuel) || 0);
        const donorFuel = donor && donor.data ? Math.floor(Number(donor.data.jumpFuel) || 0) : 0;
        if (
          !donor ||
          !donor.sprite ||
          donor.sprite.destroyed ||
          !donor.data ||
          donor.data.isDestroyed ||
          !areShipsInSameHiredFleet(ship, donor) ||
          !hasShipJumpDrive(ship) ||
          myFuel > 0 ||
          donorFuel < 2
        ) {
          shipData.fuelRequestDonor = null;
        } else {
          const dtSec = delta * (60 / 1000);
          const myR = (shipData.hull && shipData.hull.hullRadius) || 7;
          const donorR = (donor.data.hull && donor.data.hull.hullRadius) || 7;
          const overlapR = myR + donorR;
          const completeRequestTransfer = () => {
            donor.data.jumpFuel = Math.max(0, donorFuel - 1);
            const maxMyFuel = Math.max(1, Math.floor(Number(shipData.maxJumpFuel) || 1));
            shipData.jumpFuel = Math.min(maxMyFuel, myFuel + 1);
            shipData.fuelRequestDonor = null;
            shipData.aiState = 'APPROACH';
            if (donor === playerShip) {
              updatePlayerStatusUI();
              const rName = shipData.shipName || (shipData.hull && shipData.hull.name) || 'Your escort';
              showGameNotification(`Transferred 1 jump fuel to ${rName}.`);
            }
          };
          const preVec = getShortestWrappedVector(shipSprite.x, shipSprite.y, donor.sprite.x, donor.sprite.y, wrapOriginX, wrapOriginY);
          const preRelSpeed = Math.hypot((shipData.vx || 0) - (donor.data.vx || 0), (shipData.vy || 0) - (donor.data.vy || 0));
          if (preVec.distSq <= overlapR * overlapR && preRelSpeed < LANDING_SPEED_LIMIT) {
            completeRequestTransfer();
          } else {
            const nav = steerNpcTowardPoint(ship, donor.sprite.x, donor.sprite.y, true, overlapR, delta, dtSec, wrapOriginX, wrapOriginY);
            shipData.aiState = 'FUEL_TRANSFER';
            const postRelSpeed = Math.hypot((shipData.vx || 0) - (donor.data.vx || 0), (shipData.vy || 0) - (donor.data.vy || 0));
            if (nav.dist <= overlapR && postRelSpeed < LANDING_SPEED_LIMIT) {
              completeRequestTransfer();
            }
          }
          continue;
        }
      }

      // 2. Pirate faction plundering: once active combat has ended, Corsair Raiders & Nebula Fleet
      // fly to board & plunder disabled hostile ships (including disabled player)
      if (isPirate && shipHasPotentialHostiles(ship, factionEntry)) {
        let pTarget = shipData.plunderTarget;
        if (
          pTarget &&
          (
            !pTarget.sprite ||
            pTarget.sprite.destroyed ||
            !pTarget.data ||
            pTarget.data.isDestroyed ||
            !pTarget.data.isDisabled ||
            !areShipsHostile(ship, pTarget) ||
            !canShipPlunderTarget(ship, pTarget)
          )
        ) {
          pTarget = null;
          shipData.plunderTarget = null;
        }
        if (!pTarget) {
          pTarget = findNearestPlunderableHostile(ship, allShips, factionEntry);
          if (pTarget) shipData.plunderTarget = pTarget;
        }
        if (pTarget) {
          const dtSec = delta * (60 / 1000);
          const myR = (shipData.hull && shipData.hull.hullRadius) || 7;
          const targetR = (pTarget.data.hull && pTarget.data.hull.hullRadius) || 7;
          const overlapR = myR + targetR;
          const preVec = getShortestWrappedVector(shipSprite.x, shipSprite.y, pTarget.sprite.x, pTarget.sprite.y, wrapOriginX, wrapOriginY);
          const preRelSpeed = Math.hypot((shipData.vx || 0) - (pTarget.data.vx || 0), (shipData.vy || 0) - (pTarget.data.vy || 0));
          if (preVec.distSq <= overlapR * overlapR && preRelSpeed < LANDING_SPEED_LIMIT) {
            executeNpcPiratePlunder(ship, pTarget);
            shipData.aiState = 'APPROACH';
          } else {
            const nav = steerNpcTowardPoint(ship, pTarget.sprite.x, pTarget.sprite.y, true, overlapR, delta, dtSec, wrapOriginX, wrapOriginY);
            shipData.aiState = 'PLUNDER';
            const postRelSpeed = Math.hypot((shipData.vx || 0) - (pTarget.data.vx || 0), (shipData.vy || 0) - (pTarget.data.vy || 0));
            if (nav.dist <= overlapR && postRelSpeed < LANDING_SPEED_LIMIT) {
              executeNpcPiratePlunder(ship, pTarget);
              shipData.aiState = 'APPROACH';
            }
          }
          continue;
        }
      }

      if (isMerchantShip(ship)) {
        updateMerchantNpc(ship, delta, delta * (60 / 1000), wrapOriginX, wrapOriginY, pendingSpaceRemovals);
        continue;
      }

      // Fleet formation: resolve stored leader by ID in O(1), only rescanning if missing/invalid
      const leader = resolveStoredFleetLeader(ship, allShips, activeShipsById);

      // If this ship is the fleet leader (or lone ship), it leads and does not follow in formation
      if (!leader || leader === ship) {
        if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
        if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
        shipSprite.x -= (playerShip.data.vx - shipData.vx) * delta * (60 / 1000) || 0;
        shipSprite.y -= (playerShip.data.vy - shipData.vy) * delta * (60 / 1000) || 0;
        wrapPositionAroundOrigin(shipSprite, wrapOriginX, wrapOriginY);
        continue;
      }

      // Formation offset relative to the formation leader based on the hexagonal grid
      shipData._prevRotation = shipSprite.rotation;
      const offset = shipData.formationOffset || { x: 0, y: FORMATION_DISTANCE };
      const targetX = leader.sprite.x + offset.x;
      const targetY = leader.sprite.y + offset.y;

      // Shortest wrapped distance and vector from ship to its assigned formation position
      const formVec = getShortestWrappedVector(shipSprite.x, shipSprite.y, targetX, targetY, wrapOriginX, wrapOriginY);
      const dx = formVec.dx;
      const dy = formVec.dy;
      const distSq = formVec.distSq;

      // Relative velocity: v_npc - v_leader
      const relVx = shipData.vx - leader.data.vx;
      const relVy = shipData.vy - leader.data.vy;
      const relSpeedSq = relVx * relVx + relVy * relVy;
      const relSpeed = Math.sqrt(relSpeedSq);

      const dt = delta * (60 / 1000);
      const dvMax = shipData.accel * dt;
      const matchTolerance = Math.max(1.5, dvMax * 0.8);
      const matchToleranceSq = matchTolerance * matchTolerance;
      const formationRelSpeedTolSq = (matchTolerance * 2.5) * (matchTolerance * 2.5);

      // Stopping distance based on total relative speed and turn time to eliminate drift
      const targetForceAngle = Math.PI / 2 + Math.atan2(-relVy, -relVx);
      const revHeading = normalizeAngle(targetForceAngle + Math.PI);
      const diffForward = Math.abs(normalizeAngle(targetForceAngle - shipSprite.rotation));
      const diffReverse = Math.abs(normalizeAngle(revHeading - shipSprite.rotation));
      const useReverse = shipData.engine.reversible && (diffReverse < diffForward - 0.2);

      const diffAngle = useReverse ? diffReverse : diffForward;
      const turnDist = (diffAngle / TURN_RATE) * dt * relSpeed;
      const stopDist = (relSpeed * relSpeed) / (2 * shipData.accel);
      const currentStopDist = turnDist + stopDist;
      const brakeThreshold = Math.max(18, currentStopDist * 1.05 + 5);
      const brakeThresholdSq = brakeThreshold * brakeThreshold;
      const formationDistSq = 30 * 30; // 900
      const brakeExitThreshold = brakeThreshold * 1.3 + 10;
      const brakeExitThresholdSq = brakeExitThreshold * brakeExitThreshold;

      // Behavior state transitions using distance squared comparisons to avoid square roots
      if (!shipData.aiState) {
        shipData.aiState = distSq > brakeThresholdSq ? 'APPROACH' : 'FORMATION';
      }

      if (shipData.aiState === 'APPROACH') {
        if (distSq <= brakeThresholdSq) {
          shipData.aiState = 'BRAKE';
        }
      } else if (shipData.aiState === 'BRAKE') {
        if (relSpeedSq <= matchToleranceSq) {
          shipData.aiState = distSq <= formationDistSq ? 'FORMATION' : 'APPROACH';
        } else if (distSq > brakeExitThresholdSq) {
          shipData.aiState = 'APPROACH';
        }
      } else if (shipData.aiState === 'FORMATION') {
        // Fall out of formation if displaced from station or relative speed becomes significant
        if (distSq > formationDistSq || relSpeedSq > formationRelSpeedTolSq) {
          shipData.aiState = 'APPROACH';
        }
      }

      // Execute current behavior
      if (shipData.aiState === 'APPROACH') {
        const dist = Math.sqrt(distSq);
        // Safe approach speed scales down with distance and respects maximum turn rate
        // to prevent overrunning the ship's ability to steer toward the destination.
        const turnLimitedSpeed = Math.max(25, dist * (TURN_RATE / dt) * 0.5);
        const safeApproachSpeed = Math.min(
          shipData.maxSpeed,
          Math.sqrt(2 * shipData.accel * Math.max(0, dist - 12)),
          turnLimitedSpeed
        );
        const desiredSpeed = Math.min(shipData.maxSpeed, Math.max(15, safeApproachSpeed));

        const desiredVx = dist > 0 ? (dx / dist) * desiredSpeed : 0;
        const desiredVy = dist > 0 ? (dy / dist) * desiredSpeed : 0;

        // Desired velocity change (delta V) to close distance while actively canceling lateral drift
        const dvX = desiredVx - relVx;
        const dvY = desiredVy - relVy;
        const dvMag = Math.sqrt(dvX * dvX + dvY * dvY);

        if (dvMag > matchTolerance * 0.5) {
          // 1. Turn to face toward the velocity correction vector
          const targetAngle = Math.PI / 2 + Math.atan2(dvY, dvX);
          let angleDiff = normalizeAngle(targetAngle - shipSprite.rotation);
          shipSprite.rotation = normalizeAngle(shipSprite.rotation + Math.max(Math.min(angleDiff, TURN_RATE), -TURN_RATE));

          // 2. Once roughly facing the correction direction, apply forward thrust under own power
          if (Math.abs(angleDiff) < 0.35) {
            const forwardX = Math.sin(shipSprite.rotation);
            const forwardY = -Math.cos(shipSprite.rotation);
            const currentSpeedInDir = shipData.vx * forwardX + shipData.vy * forwardY;
            const targetSpeedInDir = (leader.data.vx + desiredVx) * forwardX + (leader.data.vy + desiredVy) * forwardY;

            if (currentSpeedInDir < targetSpeedInDir) {
              const dvNeeded = targetSpeedInDir - currentSpeedInDir;
              const step = Math.min(dvMax, dvNeeded);
              const clamped = checkSpeed(shipData.vx + step * forwardX, shipData.vy + step * forwardY, shipData.maxSpeed);
              shipData.vx = clamped.vx;
              shipData.vy = clamped.vy;
              if (shipData.engineLitSprite) shipData.engineLitSprite.visible = true;
              if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
            } else {
              if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
              if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
            }
          } else {
            if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
            if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
          }
        } else {
          if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
          if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
        }
      } else if (shipData.aiState === 'BRAKE') {
        const targetAngle = useReverse ? revHeading : targetForceAngle;
        let angleDiff = normalizeAngle(targetAngle - shipSprite.rotation);
        shipSprite.rotation = normalizeAngle(shipSprite.rotation + Math.max(Math.min(angleDiff, TURN_RATE), -TURN_RATE));

        if (Math.abs(angleDiff) < 0.35) {
          const heading = shipSprite.rotation;
          const forwardX = Math.sin(heading);
          const forwardY = -Math.cos(heading);

          if (useReverse) {
            // Apply reverse thrust along -forward: throttle down if full frame would overshoot
            const dvNeeded = relVx * forwardX + relVy * forwardY;
            if (dvNeeded > 0) {
              const step = Math.min(dvMax, dvNeeded);
              const clamped = checkSpeed(shipData.vx - step * forwardX, shipData.vy - step * forwardY, shipData.maxSpeed);
              shipData.vx = clamped.vx;
              shipData.vy = clamped.vy;
              if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = true;
              if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
            } else {
              if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
              if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
            }
          } else {
            // Apply forward thrust along forward: throttle down if full frame would overshoot
            const dvNeeded = -relVx * forwardX - relVy * forwardY;
            if (dvNeeded > 0) {
              const step = Math.min(dvMax, dvNeeded);
              const clamped = checkSpeed(shipData.vx + step * forwardX, shipData.vy + step * forwardY, shipData.maxSpeed);
              shipData.vx = clamped.vx;
              shipData.vy = clamped.vy;
              if (shipData.engineLitSprite) shipData.engineLitSprite.visible = true;
              if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
            } else {
              if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
              if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
            }
          }
        } else {
          if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
          if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
        }
      } else if (shipData.aiState === 'FORMATION') {
        // Matched velocity: turn to face the same direction as the leader to follow their lead
        const targetAngle = leader.sprite.rotation;
        let angleDiff = normalizeAngle(targetAngle - shipSprite.rotation);
        shipSprite.rotation = normalizeAngle(shipSprite.rotation + Math.max(Math.min(angleDiff, TURN_RATE), -TURN_RATE));

        // When flying in formation, ships only maneuver along their physical heading under their own power.
        // If one frame of acceleration would overshoot their velocity target, apply less thrust to hit it exactly.
        const heading = shipSprite.rotation;
        const forwardX = Math.sin(heading);
        const forwardY = -Math.cos(heading);

        // Longitudinal distance gap along heading to fine-tune station keeping
        const distFwd = dx * forwardX + dy * forwardY;
        const targetRelFwdSpeed = Math.min(20, Math.max(-20, distFwd * 1.0));
        const currentRelFwdSpeed = relVx * forwardX + relVy * forwardY;
        const dvForwardNeeded = targetRelFwdSpeed - currentRelFwdSpeed;

        if (dvForwardNeeded > 0.05) {
          const step = Math.min(dvMax, dvForwardNeeded);
          const clamped = checkSpeed(shipData.vx + step * forwardX, shipData.vy + step * forwardY, shipData.maxSpeed);
          shipData.vx = clamped.vx;
          shipData.vy = clamped.vy;
          if (shipData.engineLitSprite) shipData.engineLitSprite.visible = true;
          if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
        } else if (dvForwardNeeded < -0.05 && shipData.engine.reversible) {
          const step = Math.min(dvMax, -dvForwardNeeded);
          const clamped = checkSpeed(shipData.vx - step * forwardX, shipData.vy - step * forwardY, shipData.maxSpeed);
          shipData.vx = clamped.vx;
          shipData.vy = clamped.vy;
          if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = true;
          if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
        } else {
          if (shipData.engineLitSprite) shipData.engineLitSprite.visible = false;
          if (shipData.engineReverseSprite) shipData.engineReverseSprite.visible = false;
        }
      }

      // Hard physical constraint: ensure ship never exceeds its engine's max speed
      const speedCheck = checkSpeed(shipData.vx, shipData.vy, shipData.maxSpeed);
      shipData.vx = speedCheck.vx;
      shipData.vy = speedCheck.vy;

      shipSprite.x -= (playerShip.data.vx - shipData.vx) * delta * (60 / 1000) || 0;
      shipSprite.y -= (playerShip.data.vy - shipData.vy) * delta * (60 / 1000) || 0;
      wrapPositionAroundOrigin(shipSprite, wrapOriginX, wrapOriginY);

      updateShipEngineVisuals(ship);
    }

    if (pendingSpaceRemovals.length > 0) {
      for (let i = 0; i < pendingSpaceRemovals.length; i++) {
        removeShipFromActiveSpace(pendingSpaceRemovals[i]);
      }
      // Invalidate this frame's spatial grid so drawNearbyShipsOnTargetCtx never reads stale removed ships
      collisionGridBuiltFrame = -1;
      updateShipCount();
    }

    if (profiling) {
      const tNow = perfNow();
      recordPerfPhase('npcUpdate', tNow - tMark);
      tMark = tNow;
    }

    // Viewport / Frustum Culling:
    // Toggle ship.sprite.visible so PixiJS skips container transforms and draw calls
    // for all offscreen ships. All simulation, physics, AI, weapons, collisions,
    // and radar blips continue operating at 100% fidelity.
    const viewBounds = getViewportBounds();
    const CULL_MARGIN = 80;
    for (let i = 0; i < ships.length; i++) {
      const s = ships[i];
      if (!s || !s.sprite || !s.data || s.data.isDestroyed) continue;
      const sx = s.sprite.x;
      const sy = s.sprite.y;
      s.sprite.visible = (
        sx >= viewBounds.minX - CULL_MARGIN &&
        sx <= viewBounds.maxX + CULL_MARGIN &&
        sy >= viewBounds.minY - CULL_MARGIN &&
        sy <= viewBounds.maxY + CULL_MARGIN
      );
      if (profiling && s.sprite.visible) perfState.counters.visibleShipsSum++;
    }

    // Grouped stellar movement & simultaneous wraparound when systemCenter exceeds WRAPAROUND_RADIUS_SQ
    const stellarMoveX = -(playerShip.data.vx * delta * (60 / 1000) || 0);
    const stellarMoveY = -(playerShip.data.vy * delta * (60 / 1000) || 0);
    const prevCenterX = systemCenter.x;
    const prevCenterY = systemCenter.y;
    systemCenter.x += stellarMoveX;
    systemCenter.y += stellarMoveY;
    wrapPositionAroundOrigin(systemCenter, wrapOriginX, wrapOriginY);
    const totalStellarShiftX = systemCenter.x - prevCenterX;
    const totalStellarShiftY = systemCenter.y - prevCenterY;

    // Planet movement relative to player ship & viewport culling
    const PLANET_CULL_MARGIN = 150;
    if (typeof planets !== 'undefined' && planets) {
      for (let i = 0; i < planets.length; i++) {
        const p = planets[i];
        if (!p || !p.sprite) continue;
        p.sprite.x += totalStellarShiftX;
        p.sprite.y += totalStellarShiftY;

        const px = p.sprite.x;
        const py = p.sprite.y;
        const isVisible = (
          px >= viewBounds.minX - PLANET_CULL_MARGIN &&
          px <= viewBounds.maxX + PLANET_CULL_MARGIN &&
          py >= viewBounds.minY - PLANET_CULL_MARGIN &&
          py <= viewBounds.maxY + PLANET_CULL_MARGIN
        );
        p.sprite.visible = isVisible;
        if (p.container) {
          p.container.visible = isVisible;
        }
      }
    }

    // Wormhole movement relative to player ship, viewport culling & shimmering distortion animation
    wormholeAnimTime += delta / 60;
    if (typeof wormholes !== 'undefined' && wormholes) {
      for (let i = 0; i < wormholes.length; i++) {
        const w = wormholes[i];
        if (!w || !w.sprite) continue;
        w.sprite.x += totalStellarShiftX;
        w.sprite.y += totalStellarShiftY;

        const wx = w.sprite.x;
        const wy = w.sprite.y;
        const isVisible = (
          wx >= viewBounds.minX - WORMHOLE_CULL_MARGIN &&
          wx <= viewBounds.maxX + WORMHOLE_CULL_MARGIN &&
          wy >= viewBounds.minY - WORMHOLE_CULL_MARGIN &&
          wy <= viewBounds.maxY + WORMHOLE_CULL_MARGIN
        );
        w.sprite.visible = isVisible;

        const vis = w.sprite._wormholeVisual;
        if (isVisible && vis) {
          const t = wormholeAnimTime + (vis.phase || 0);
          if (vis.haloSprite) {
            vis.haloSprite.rotation += 0.004 * delta;
            if (vis.haloSprite.scale) {
              vis.haloSprite.scale.x = 1.0 + 0.045 * Math.sin(t * 2.1);
              vis.haloSprite.scale.y = 1.0 + 0.045 * Math.cos(t * 1.7);
            }
            vis.haloSprite.alpha = 0.78 + 0.16 * Math.sin(t * 2.7);
          }
          if (vis.vortexSprite) {
            vis.vortexSprite.rotation -= 0.012 * delta;
            if (vis.vortexSprite.scale) {
              const vs = 1.0 + 0.03 * Math.sin(t * 3.0);
              vis.vortexSprite.scale.x = vs;
              vis.vortexSprite.scale.y = vs;
            }
          }
          if (vis.shimmerSprite) {
            vis.shimmerSprite.rotation += 0.019 * delta;
            if (vis.shimmerSprite.scale) {
              vis.shimmerSprite.scale.x = 1.0 + 0.05 * Math.cos(t * 2.5);
              vis.shimmerSprite.scale.y = 1.0 + 0.05 * Math.sin(t * 2.9);
            }
            vis.shimmerSprite.alpha = 0.45 + 0.28 * Math.sin(t * 3.8);
          }
          if (vis.displacementSprite) {
            vis.displacementSprite.x = Math.sin(t * 1.4) * 32;
            vis.displacementSprite.y = Math.cos(t * 1.1) * 32;
          }
          if (vis.ringGraphics && typeof vis.ringGraphics.clear === 'function') {
            const g = vis.ringGraphics;
            g.clear();
            if (typeof g.moveTo === 'function' && typeof g.lineTo === 'function' && typeof g.stroke === 'function') {
              const ringConfigs = [
                { baseR: 44, freq1: 3, freq2: 5, amp: 3.5, speed: 2.8, color: 0xc084fc, alpha: 0.65, width: 2 },
                { baseR: 72, freq1: 4, freq2: 6, amp: 4.5, speed: -2.2, color: 0x38bdf8, alpha: 0.48, width: 1.5 },
                { baseR: 98, freq1: 3, freq2: 7, amp: 5.0, speed: 1.7, color: 0xa855f7, alpha: 0.42, width: 1.5 },
              ];
              const segments = 40;
              for (let rIdx = 0; rIdx < ringConfigs.length; rIdx++) {
                const rc = ringConfigs[rIdx];
                for (let s = 0; s <= segments; s++) {
                  const theta = (s / segments) * Math.PI * 2;
                  const distort = Math.sin(theta * rc.freq1 + t * rc.speed) * rc.amp
                    + Math.cos(theta * rc.freq2 - t * rc.speed * 1.3) * (rc.amp * 0.45);
                  const rad = rc.baseR + distort;
                  const rx = Math.cos(theta) * rad;
                  const ry = Math.sin(theta) * rad;
                  if (s === 0) g.moveTo(rx, ry);
                  else g.lineTo(rx, ry);
                }
                g.stroke({ width: rc.width, color: rc.color, alpha: rc.alpha });
              }
            }
          }
        }
      }
    }

    for (var i = 0; i < stars.length; i++) {
      let star = stars[i];
      star.x -= playerShip.data.vx * delta * (60 / 1000) * star.distanceMod || 0;
      star.y -= playerShip.data.vy * delta * (60 / 1000) * star.distanceMod || 0;

      let wrapped = false;
      if (star.x + OFFSCREEN < viewBounds.minX) {
        star.x += viewBounds.width + randomInt(OFFSCREEN, 2 * OFFSCREEN);
        wrapped = true;
      }
      if (star.x - OFFSCREEN > viewBounds.maxX) {
        star.x -= viewBounds.width + randomInt(OFFSCREEN, 2 * OFFSCREEN);
        wrapped = true;
      }
      if (star.y + OFFSCREEN < viewBounds.minY) {
        star.y += viewBounds.height + randomInt(OFFSCREEN, 2 * OFFSCREEN);
        wrapped = true;
      }
      if (star.y - OFFSCREEN > viewBounds.maxY) {
        star.y -= viewBounds.height + randomInt(OFFSCREEN, 2 * OFFSCREEN);
        wrapped = true;
      }
      if (wrapped) {
        assignStarDepthAndBrightness(star);
      }
    }

    // Refresh player turret visuals after all ships have moved for this frame
    if (playerShip && playerShip.data && !playerShip.data.isDisabled && !playerShip.data.isDestroyed) {
      updateShipTurrets(playerShip, getCurrentTarget());
    }

    if (profiling) {
      const tNow = perfNow();
      recordPerfPhase('cullingAndStellar', tNow - tMark);
      tMark = tNow;
    }

    // Render active shield hit circles, hitboxes, pivots, and targeting brackets AFTER all ships have moved for this frame
    updateShieldEffects(dtSec);
    updateHitboxGraphics();
    updatePivotGraphics();
    updateTargetBracket();

    if (profiling) {
      const tNow = perfNow();
      recordPerfPhase('overlayGraphics', tNow - tMark);
      tMark = tNow;
    }

    // Render tactical radar screen
    drawRadar(delta);

    if (profiling) {
      const tNow = perfNow();
      recordPerfPhase('radar', tNow - tMark);
      tMark = tNow;
    }

    // Render live target view
    drawTargetView();

    if (profiling) {
      const tNow = perfNow();
      recordPerfPhase('targetView', tNow - tMark);
      tMark = tNow;
    }

    // Update player ship status readout
    updatePlayerStatusUI();

    if (profiling) {
      const tEnd = perfNow();
      recordPerfPhase('statusUI', tEnd - tMark);
      recordPerfPhase('totalFrame', tEnd - tFrameStart);
      perfState.frames++;
    }
  }

  app.ticker.add((ticker) => {
    const delta = typeof ticker === 'number' ? ticker : (ticker && ticker.deltaTime != null ? ticker.deltaTime : 1);
    gameLoop(delta);
  });
}

async function init() {
  const initDims = getViewportDimensions();
  viewportWidth = initDims.width;
  viewportHeight = initDims.height;
  app = new PIXI.Application();
  await app.init({
    width: viewportWidth,
    height: viewportHeight,
    backgroundColor: '#010d21',
  });
  const container = document.getElementById("game-container");
  if (container) {
    container.appendChild(app.canvas);
  } else {
    document.body.appendChild(app.canvas);
  }

  await Promise.all([
    PIXI.Assets.load(ASSET_PATHS),
    preloadRawImages(ASSET_PATHS),
  ]);
  setup();
}

init().catch(err => {
  console.error('Initialization error:', err);
  if (DEBUG) {
    DEBUG.textContent = 'Error initializing game: ' + err.message;
  }
});
