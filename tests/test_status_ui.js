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

// Check layout order in HTML: player-status-panel then game-container
const posStatus = html.indexOf('id="player-status-panel"');
const posGame = html.indexOf('id="game-container"');
const posControls = html.indexOf('id="controls-panel"');

if (posStatus === -1 || posGame === -1 || posControls === -1) {
  throw new Error('Missing one of the main panels');
}

if (!(posStatus < posGame && posGame < posControls)) {
  throw new Error(`Panels not in expected order! posStatus=${posStatus}, posGame=${posGame}, posControls=${posControls}`);
}

// Verify continuous edge-anchored responsive layout (no media-query snap)
const styleBlock = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
if (styleBlock.includes('@media (max-width: 1560px)')) {
  throw new Error('Sidebars should overlap continuously without a snapping breakpoint media query');
}
const viewLayoutMatch = styleBlock.match(/#view-layout\s*\{[^}]*\}/);
const leftPanelMatch = styleBlock.match(/#player-status-panel\s*\{[^}]*\}/);

if (!viewLayoutMatch || !viewLayoutMatch[0].includes('width: 100%') || !viewLayoutMatch[0].includes('position: relative') || !viewLayoutMatch[0].includes('justify-content: flex-end')) {
  throw new Error('#view-layout must span viewport width (width: 100%), position: relative, and right-justify the game container (justify-content: flex-end)');
}
if (!leftPanelMatch || !leftPanelMatch[0].includes('position: absolute') || !leftPanelMatch[0].includes('left: 0') || !leftPanelMatch[0].includes('z-index: 30')) {
  throw new Error('#player-status-panel must be anchored continuously to the outer left edge at z-index: 30');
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

console.log('HTML layout verification passed: Edge-anchored status sidebar with circular radar and target monitor HUD canvases in game viewport');
