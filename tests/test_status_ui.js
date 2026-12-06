const path = require('path');
const fs = require('fs');

const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');

// Check elements exist in HTML
const requiredIds = [
  'player-status-panel',
  'player-status-badge',
  'shield-val',
  'shield-bar',
  'armor-val',
  'armor-bar',
  'energy-val',
  'energy-bar',
  'fuel-val',
  'fuel-segments-container',
  'status-hull-name',
  'status-engine-name',
  'status-speed-val',
  'status-mass-val',
];

for (const id of requiredIds) {
  if (!html.includes(`id="${id}"`)) {
    throw new Error(`Missing expected element id="${id}" in index.html`);
  }
}

// Check layout structure in HTML: player-status-panel, radar-canvas, and target-canvas all inside full-width game-container
const posStatus = html.indexOf('id="player-status-panel"');
const posGame = html.indexOf('id="game-container"');
const posControls = html.indexOf('id="controls-panel"');

if (posStatus === -1 || posGame === -1 || posControls === -1) {
  throw new Error('Missing one of the main panels');
}

if (!(posGame < posStatus && posStatus < posControls)) {
  throw new Error(`#player-status-panel must live inside #game-container! posGame=${posGame}, posStatus=${posStatus}, posControls=${posControls}`);
}

// Verify full-width game container and in-canvas HUD overlays
const styleBlock = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
if (styleBlock.includes('@media (max-width: 1560px)')) {
  throw new Error('Layout should fill width fluidly without a snapping breakpoint media query');
}
const viewLayoutMatch = styleBlock.match(/#view-layout\s*\{[^}]*\}/);
const gameContainerMatch = styleBlock.match(/#game-container\s*\{[^}]*\}/);
const leftPanelMatch = styleBlock.match(/#player-status-panel\s*\{[^}]*\}/);
const planetModalMatch = styleBlock.match(/#planet-modal\s*\{[^}]*\}/);
const pauseModalMatch = styleBlock.match(/#pause-modal\s*\{[^}]*\}/);

if (!viewLayoutMatch || !viewLayoutMatch[0].includes('width: 100%') || !viewLayoutMatch[0].includes('position: relative')) {
  throw new Error('#view-layout must span full viewport width (width: 100%) with position: relative');
}
if (!gameContainerMatch || !gameContainerMatch[0].includes('width: 100%') || !gameContainerMatch[0].includes('position: relative')) {
  throw new Error('#game-container must span all horizontal space (width: 100%) with position: relative');
}
if (!leftPanelMatch || !leftPanelMatch[0].includes('position: absolute') || !leftPanelMatch[0].includes('left: 10px') || !leftPanelMatch[0].includes('z-index: 25')) {
  throw new Error('#player-status-panel must be anchored inside the left side of #game-container at z-index: 25');
}
if (!planetModalMatch || !planetModalMatch[0].includes('width: 100%') || !pauseModalMatch || !pauseModalMatch[0].includes('width: 100%')) {
  throw new Error('Modals must span 100% width of the full-width game container');
}

// Verify stripped-down radar and target canvases are pinned directly inside #game-container with no outer right sidebar
if (html.includes('id="radar-panel"') || html.includes('class="radar-header"') || html.includes('class="radar-legend"')) {
  throw new Error('Outer radar panel chrome (panel, header, legend) must be removed');
}
if (html.includes('id="target-panel"') || html.includes('id="sidebar-panel"') || html.includes('class="target-header"')) {
  throw new Error('Outer target panel chrome and right sidebar container must be removed');
}

const posRadarCanvas = html.indexOf('id="radar-canvas"');
const posTargetCanvas = html.indexOf('id="target-canvas"');
if (!(posRadarCanvas > posGame && posRadarCanvas < posControls)) {
  throw new Error('#radar-canvas must live inside #game-container');
}
if (!(posTargetCanvas > posRadarCanvas && posTargetCanvas < posControls)) {
  throw new Error('#target-canvas must live inside #game-container below #radar-canvas');
}

const radarCanvasMatch = styleBlock.match(/#radar-canvas\s*\{[^}]*\}/);
if (!radarCanvasMatch || !radarCanvasMatch[0].includes('position: absolute') || !radarCanvasMatch[0].includes('top:') || !radarCanvasMatch[0].includes('right:')) {
  throw new Error('#radar-canvas must be absolutely positioned in the upper right corner of #game-container');
}
if (!radarCanvasMatch[0].includes('background: transparent') || !radarCanvasMatch[0].includes('border: none') || !radarCanvasMatch[0].includes('border-radius: 50%') || !radarCanvasMatch[0].includes('box-shadow: none')) {
  throw new Error('#radar-canvas must have no rectangular box, border, shadow, or background and be clipped to a circle');
}
if (!html.includes('<canvas id="radar-canvas" width="176" height="176"></canvas>')) {
  throw new Error('#radar-canvas must be tightly sized to the circular scope (176x176)');
}

const targetCanvasMatch = styleBlock.match(/#target-canvas\s*\{[^}]*\}/);
if (!targetCanvasMatch || !targetCanvasMatch[0].includes('position: absolute') || !targetCanvasMatch[0].includes('right: 10px')) {
  throw new Error('#target-canvas must be absolutely positioned on the right side of #game-container');
}
const radarTop = Number((radarCanvasMatch[0].match(/top:\s*(\d+)px/) || [])[1]);
const targetTop = Number((targetCanvasMatch[0].match(/top:\s*(\d+)px/) || [])[1]);
if (!(targetTop >= radarTop + 176)) {
  throw new Error(`#target-canvas top (${targetTop}px) must sit below #radar-canvas (${radarTop + 176}px)`);
}

console.log('HTML layout verification passed: Full-width game canvas with left status HUD, circular radar, and target monitor overlays');
