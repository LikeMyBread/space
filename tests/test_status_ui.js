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

// Check layout order in HTML: player-status-panel then game-container then sidebar-panel
const posStatus = html.indexOf('id="player-status-panel"');
const posGame = html.indexOf('id="game-container"');
const posSidebar = html.indexOf('id="sidebar-panel"');

if (posStatus === -1 || posGame === -1 || posSidebar === -1) {
  throw new Error('Missing one of the main panels');
}

if (!(posStatus < posGame && posGame < posSidebar)) {
  throw new Error(`Panels not in expected order! posStatus=${posStatus}, posGame=${posGame}, posSidebar=${posSidebar}`);
}

// Verify continuous edge-anchored responsive layout (no media-query snap)
const styleBlock = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
if (styleBlock.includes('@media (max-width: 1560px)')) {
  throw new Error('Sidebars should overlap continuously without a snapping breakpoint media query');
}
const viewLayoutMatch = styleBlock.match(/#view-layout\s*\{[^}]*\}/);
const leftPanelMatch = styleBlock.match(/#player-status-panel\s*\{[^}]*\}/);
const rightPanelMatch = styleBlock.match(/#sidebar-panel\s*\{[^}]*\}/);

if (!viewLayoutMatch || !viewLayoutMatch[0].includes('width: 100%') || !viewLayoutMatch[0].includes('position: relative')) {
  throw new Error('#view-layout must span viewport width (width: 100%) with position: relative');
}
if (!leftPanelMatch || !leftPanelMatch[0].includes('position: absolute') || !leftPanelMatch[0].includes('left: 0') || !leftPanelMatch[0].includes('z-index: 30')) {
  throw new Error('#player-status-panel must be anchored continuously to the outer left edge at z-index: 30');
}
if (!rightPanelMatch || !rightPanelMatch[0].includes('position: absolute') || !rightPanelMatch[0].includes('right: 0') || !rightPanelMatch[0].includes('z-index: 30')) {
  throw new Error('#sidebar-panel must be anchored continuously to the outer right edge at z-index: 30');
}

// Verify stripped-down radar canvas is pinned directly to the upper right corner of #game-container
if (html.includes('id="radar-panel"') || html.includes('class="radar-header"') || html.includes('class="radar-legend"')) {
  throw new Error('Outer radar panel chrome (panel, header, legend) must be removed');
}
const posRadarCanvas = html.indexOf('id="radar-canvas"');
if (!(posRadarCanvas > posGame && posRadarCanvas < posSidebar)) {
  throw new Error('#radar-canvas must live inside #game-container (not inside #sidebar-panel)');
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

console.log('HTML layout verification passed: Continuous edge-anchored sidebars and upper-right viewport radar canvas');
