const path = require('path');
const fs = require('fs');

const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');

// 1. Verify Ship Status box is removed
if (html.includes('id="player-status-panel"') || html.includes('class="status-header"') || html.includes('SHIP STATUS')) {
  throw new Error('Ship Status box (#player-status-panel) must be removed from index.html');
}

// 2. Verify required stripped-down HUD elements exist in HTML
const requiredIds = [
  'target-canvas',
  'radar-hud',
  'radar-canvas',
  'radar-status-bars',
  'hud-shield-row',
  'hud-armor-row',
  'hud-energy-row',
  'hud-fuel-row',
  'shield-bar',
  'armor-bar',
  'energy-bar',
  'fuel-segments-container',
];

for (const id of requiredIds) {
  if (!html.includes(`id="${id}"`)) {
    throw new Error(`Missing expected element id="${id}" in index.html`);
  }
}

// 3. Verify all HUD overlays live inside #game-container before #controls-panel
const posGame = html.indexOf('id="game-container"');
const posTargetCanvas = html.indexOf('id="target-canvas"');
const posRadarHud = html.indexOf('id="radar-hud"');
const posRadarCanvas = html.indexOf('id="radar-canvas"');
const posRadarBars = html.indexOf('id="radar-status-bars"');
const posControls = html.indexOf('id="controls-panel"');

if (posGame === -1 || posControls === -1) {
  throw new Error('Missing #game-container or #controls-panel');
}
if (!(posTargetCanvas > posGame && posTargetCanvas < posControls)) {
  throw new Error('#target-canvas must live inside #game-container');
}
if (!(posRadarHud > posGame && posRadarHud < posControls)) {
  throw new Error('#radar-hud must live inside #game-container');
}
if (!(posRadarBars > posRadarHud && posRadarCanvas > posRadarBars && posRadarCanvas < posControls)) {
  throw new Error('#radar-status-bars must sit inside #radar-hud to the upper-left of #radar-canvas');
}

// 4. Verify each of the 4 radar status bar rows has a simple icon to the left of its bar
const barSpecs = [
  { rowId: 'hud-shield-row', iconClass: 'hud-icon-shield', barId: 'shield-bar' },
  { rowId: 'hud-armor-row', iconClass: 'hud-icon-armor', barId: 'armor-bar' },
  { rowId: 'hud-energy-row', iconClass: 'hud-icon-energy', barId: 'energy-bar' },
  { rowId: 'hud-fuel-row', iconClass: 'hud-icon-fuel', barId: 'fuel-segments-container' },
];

for (const spec of barSpecs) {
  const rowPos = html.indexOf(`id="${spec.rowId}"`);
  const iconPos = html.indexOf(spec.iconClass, rowPos);
  const barPos = html.indexOf(`id="${spec.barId}"`, rowPos);
  if (rowPos === -1 || iconPos === -1 || barPos === -1 || !(iconPos < barPos)) {
    throw new Error(`Bar row #${spec.rowId} must render icon .${spec.iconClass} to the left of #${spec.barId}`);
  }
}

// 5. Verify CSS positioning: full-width container, target pane at top-left, radar + bars at top-right
const styleBlock = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
if (styleBlock.includes('@media (max-width: 1560px)')) {
  throw new Error('Layout should fill width fluidly without a snapping breakpoint media query');
}
if (styleBlock.includes('#player-status-panel')) {
  throw new Error('Removed #player-status-panel CSS rules should be cleaned up');
}

const viewLayoutMatch = styleBlock.match(/#view-layout\s*\{[^}]*\}/);
const gameContainerMatch = styleBlock.match(/#game-container\s*\{[^}]*\}/);
const radarHudMatch = styleBlock.match(/#radar-hud\s*\{[^}]*\}/);
const radarCanvasMatch = styleBlock.match(/#radar-canvas\s*\{[^}]*\}/);
const targetCanvasMatch = styleBlock.match(/#target-canvas\s*\{[^}]*\}/);
const planetModalMatch = styleBlock.match(/#planet-modal\s*\{[^}]*\}/);
const pauseModalMatch = styleBlock.match(/#pause-modal\s*\{[^}]*\}/);

if (!viewLayoutMatch || !viewLayoutMatch[0].includes('width: 100%') || !viewLayoutMatch[0].includes('position: relative')) {
  throw new Error('#view-layout must span full viewport width (width: 100%) with position: relative');
}
if (!gameContainerMatch || !gameContainerMatch[0].includes('width: 100%') || !gameContainerMatch[0].includes('height: min(900px, 100vh)') || !gameContainerMatch[0].includes('position: relative')) {
  throw new Error('#game-container must span all horizontal space and use 900px vertical height smoothly clamped to 100vh');
}
if (!html.includes('<div id="controls-panel" class="hidden">')) {
  throw new Error('#controls-panel must start hidden by default until toggled with the backtick (`) debug key');
}
const controlsHiddenMatch = styleBlock.match(/#controls-panel\.hidden\s*\{[^}]*\}/);
if (!controlsHiddenMatch || !controlsHiddenMatch[0].includes('display: none')) {
  throw new Error('#controls-panel.hidden must hide the developer controls panel via display: none');
}
if (!targetCanvasMatch || !targetCanvasMatch[0].includes('position: absolute') || !targetCanvasMatch[0].includes('top: 10px') || !targetCanvasMatch[0].includes('left: 10px')) {
  throw new Error('#target-canvas must be positioned at the top-left of #game-container (top: 10px; left: 10px)');
}
if (!radarHudMatch || !radarHudMatch[0].includes('position: absolute') || !radarHudMatch[0].includes('top: 10px') || !radarHudMatch[0].includes('right: 10px')) {
  throw new Error('#radar-hud must be anchored at the top-right of #game-container');
}
const radarBarsMatch = styleBlock.match(/#radar-status-bars\s*\{[^}]*\}/);
if (!radarBarsMatch || !radarBarsMatch[0].includes('position: absolute') || !radarBarsMatch[0].includes('left: 0') || !radarBarsMatch[0].includes('align-items: flex-start')) {
  throw new Error('#radar-status-bars must sit at the upper-left of #radar-hud with icons left-aligned');
}
const shieldW = Number((styleBlock.match(/#hud-shield-row\s+\.hud-bar-track\s*\{[^}]*width:\s*(\d+)px/) || [])[1]);
const armorW = Number((styleBlock.match(/#hud-armor-row\s+\.hud-bar-track\s*\{[^}]*width:\s*(\d+)px/) || [])[1]);
const energyW = Number((styleBlock.match(/#hud-energy-row\s+\.hud-bar-track\s*\{[^}]*width:\s*(\d+)px/) || [])[1]);
const fuelW = Number((styleBlock.match(/\.hud-fuel-track\s*\{[^}]*width:\s*(\d+)px/) || [])[1]);
if (!(shieldW > armorW && armorW > energyW && energyW > fuelW && fuelW > 0)) {
  throw new Error(`Bar widths must taper smoothly along the radar curve (got shield=${shieldW}, armor=${armorW}, energy=${energyW}, fuel=${fuelW})`);
}
if (!radarCanvasMatch || !radarCanvasMatch[0].includes('right: 0') || !radarCanvasMatch[0].includes('background: transparent') || !radarCanvasMatch[0].includes('border: none') || !radarCanvasMatch[0].includes('border-radius: 50%') || !radarCanvasMatch[0].includes('box-shadow: none')) {
  throw new Error('#radar-canvas must remain a transparent, borderless circular scope anchored to the right of #radar-hud');
}

// 6. Verify 75%-sized responsive UI media query below 800px width
const compactMediaIdx = styleBlock.indexOf('@media (max-width: 799px)');
if (compactMediaIdx === -1) {
  throw new Error('Missing @media (max-width: 799px) responsive breakpoint for 75%-sized game UI elements');
}
const compactBlock = styleBlock.slice(compactMediaIdx);
const compactTargetMatch = compactBlock.match(/#target-canvas\s*\{[^}]*\}/);
const compactRadarHudMatch = compactBlock.match(/#radar-hud\s*\{[^}]*\}/);
const compactRadarCanvasMatch = compactBlock.match(/#radar-canvas\s*\{[^}]*\}/);
const compactIconMatch = compactBlock.match(/\.hud-bar-icon\s*\{[^}]*\}/);
const compactTrackMatch = compactBlock.match(/\.hud-bar-track\s*\{[^}]*\}/);
const compactNotifMatch = compactBlock.match(/#game-notification\s*\{[^}]*\}/);

if (!compactTargetMatch || !compactTargetMatch[0].includes('width: 165px') || !compactTargetMatch[0].includes('height: 128px') || !compactTargetMatch[0].includes('top: 8px') || !compactTargetMatch[0].includes('left: 8px')) {
  throw new Error('Compact (<800px) #target-canvas must be 75%-sized (165x128 at top: 8px, left: 8px)');
}
if (!compactRadarHudMatch || !compactRadarHudMatch[0].includes('width: 201px') || !compactRadarHudMatch[0].includes('height: 132px') || !compactRadarHudMatch[0].includes('top: 8px') || !compactRadarHudMatch[0].includes('right: 8px')) {
  throw new Error('Compact (<800px) #radar-hud must be 75%-sized (201x132 at top: 8px, right: 8px)');
}
if (!compactRadarCanvasMatch || !compactRadarCanvasMatch[0].includes('width: 132px') || !compactRadarCanvasMatch[0].includes('height: 132px')) {
  throw new Error('Compact (<800px) #radar-canvas must be 75%-sized (132x132)');
}
if (!compactIconMatch || !compactIconMatch[0].includes('width: 9px') || !compactIconMatch[0].includes('height: 9px')) {
  throw new Error('Compact (<800px) .hud-bar-icon must be 75%-sized (9x9)');
}
if (!compactTrackMatch || !compactTrackMatch[0].includes('height: 6px')) {
  throw new Error('Compact (<800px) .hud-bar-track must be 75%-sized (height: 6px)');
}
const cShieldW = Number((compactBlock.match(/#hud-shield-row\s+\.hud-bar-track\s*\{[^}]*width:\s*(\d+)px/) || [])[1]);
const cArmorW = Number((compactBlock.match(/#hud-armor-row\s+\.hud-bar-track\s*\{[^}]*width:\s*(\d+)px/) || [])[1]);
const cEnergyW = Number((compactBlock.match(/#hud-energy-row\s+\.hud-bar-track\s*\{[^}]*width:\s*(\d+)px/) || [])[1]);
const cFuelW = Number((compactBlock.match(/\.hud-fuel-track\s*\{[^}]*width:\s*(\d+)px/) || [])[1]);
if (!(cShieldW > cArmorW && cArmorW > cEnergyW && cEnergyW > cFuelW && cFuelW > 0)) {
  throw new Error(`Compact (<800px) bar widths must taper smoothly at 75% size (got shield=${cShieldW}, armor=${cArmorW}, energy=${cEnergyW}, fuel=${cFuelW})`);
}
if (Math.abs(cShieldW - Math.round(shieldW * 0.75)) > 1 || Math.abs(cArmorW - Math.round(armorW * 0.75)) > 1 || Math.abs(cEnergyW - Math.round(energyW * 0.75)) > 1 || Math.abs(cFuelW - Math.round(fuelW * 0.75)) > 1) {
  throw new Error(`Compact (<800px) bar widths must be 75% of desktop widths`);
}
if (!compactNotifMatch || !compactNotifMatch[0].includes('left: 12px')) {
  throw new Error('Compact (<800px) #game-notification must reposition cleanly inside narrow viewports');
}
if (!html.includes('<canvas id="radar-canvas" width="176" height="176"></canvas>')) {
  throw new Error('#radar-canvas must be tightly sized to the circular scope (176x176)');
}
if (!planetModalMatch || !planetModalMatch[0].includes('width: 100%') || !pauseModalMatch || !pauseModalMatch[0].includes('width: 100%')) {
  throw new Error('Modals must span 100% width of the full-width game container');
}

if (html.includes('id="radar-panel"') || html.includes('class="radar-header"') || html.includes('class="radar-legend"')) {
  throw new Error('Outer radar panel chrome (panel, header, legend) must be removed');
}
if (html.includes('id="target-panel"') || html.includes('id="sidebar-panel"') || html.includes('class="target-header"')) {
  throw new Error('Outer target panel chrome and right sidebar container must be removed');
}

console.log('HTML layout verification passed: Ship Status removed, top-left target pane, top-right circular radar with 4 icon-labeled bars');
