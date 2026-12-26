'use strict';

const path = require('path');
const assert = require('assert');
const fs = require('fs');

console.log('--- Testing Data Refactoring & Modular Data Architecture ---');

// 1. Directory and file structure
const dataDir = path.resolve(__dirname, '../data');
assert(fs.existsSync(dataDir) && fs.statSync(dataDir).isDirectory(), 'data/ folder must exist');

const expectedFiles = [
  'constants.js',
  'keybindings.js',
  'hulls.js',
  'engines.js',
  'weapons.js',
  'outfits.js',
  'goods.js',
  'planets.js',
  'systems.js',
  'paints.js',
  'diplomacy.js',
  'assets.js',
  'index.js',
];

for (const file of expectedFiles) {
  const filePath = path.join(dataDir, file);
  assert(fs.existsSync(filePath), `data/${file} must exist`);
}
console.log('✓ All expected data files exist in data/ folder');

// 2. Test constants.js
const constantsModule = require('../data/constants.js');
assert(constantsModule.CONSTANTS, 'constants.js must export CONSTANTS object');
assert.strictEqual(constantsModule.ACCEL_LIMIT, 5, 'ACCEL_LIMIT must equal 5');
assert.strictEqual(constantsModule.GAME_WIDTH, 1000, 'GAME_WIDTH must equal 1000');
assert.strictEqual(constantsModule.GAME_HEIGHT, 600, 'GAME_HEIGHT must equal 600');
assert.strictEqual(constantsModule.DISABLED_ARMOR_THRESHOLD, 0.2, 'DISABLED_ARMOR_THRESHOLD must equal 0.2');
assert.strictEqual(constantsModule.DEFAULT_MAX_SHIELD, 100, 'DEFAULT_MAX_SHIELD must equal 100');
assert.strictEqual(constantsModule.DEFAULT_SHIELD_REGEN_RATE, 1, 'DEFAULT_SHIELD_REGEN_RATE must equal 1');
assert.strictEqual(constantsModule.COMBAT_RETARGET_AVG_INTERVAL_SEC, 60, 'COMBAT_RETARGET_AVG_INTERVAL_SEC must equal 60');
assert.strictEqual(constantsModule.LANDING_SPEED_LIMIT, 10, 'LANDING_SPEED_LIMIT must equal 10');
assert.deepStrictEqual(constantsModule.RADAR_RINGS, [500, 1000, 2000, 4000], 'RADAR_RINGS must match expected distances');
assert.strictEqual(constantsModule.HEX_DIRECTIONS.length, 6, 'HEX_DIRECTIONS must contain 6 axial directions');
console.log('✓ data/constants.js exports universal constants and magic numbers correctly');

// 3. Test keybindings.js
const keybindingsModule = require('../data/keybindings.js');
const { DEFAULT_KEYBINDINGS, GAME_KEYS, isBindingPressed, isEventMatch } = keybindingsModule;

assert(DEFAULT_KEYBINDINGS, 'DEFAULT_KEYBINDINGS must be exported');
const expectedActions = ['thrust', 'reverse', 'turnLeft', 'turnRight', 'fire', 'cycleTarget', 'selectNearestHostile', 'interact', 'launch', 'map', 'pause'];
for (const action of expectedActions) {
  assert(DEFAULT_KEYBINDINGS[action], `DEFAULT_KEYBINDINGS must define action "${action}"`);
  assert(Array.isArray(DEFAULT_KEYBINDINGS[action].keys), `Action "${action}" must define keys array`);
  assert(Array.isArray(DEFAULT_KEYBINDINGS[action].keyCodes), `Action "${action}" must define keyCodes array`);
}

assert(GAME_KEYS instanceof Set, 'GAME_KEYS must be a Set');
assert(GAME_KEYS.has('ArrowUp') && GAME_KEYS.has('Space') && GAME_KEYS.has('ArrowLeft'), 'GAME_KEYS must include primary game keys');
assert(!GAME_KEYS.has('KeyW') && !GAME_KEYS.has('KeyA') && !GAME_KEYS.has('KeyS') && !GAME_KEYS.has('KeyD'), 'GAME_KEYS must not include WASD');

// Test input helpers
assert(isBindingPressed(DEFAULT_KEYBINDINGS.thrust, { ArrowUp: true }), 'isBindingPressed should match ArrowUp');
assert(isBindingPressed(DEFAULT_KEYBINDINGS.thrust, { 38: true }), 'isBindingPressed should match keyCode 38 in keyState');
assert(!isBindingPressed(DEFAULT_KEYBINDINGS.thrust, { KeyW: true }), 'isBindingPressed should not match removed KeyW');
assert(!isBindingPressed(DEFAULT_KEYBINDINGS.thrust, { 87: true }), 'isBindingPressed should not match removed keyCode 87');
assert(!isBindingPressed(DEFAULT_KEYBINDINGS.thrust, { KeyK: true }), 'isBindingPressed should return false for unbound key');
assert(isEventMatch(DEFAULT_KEYBINDINGS.interact, { code: 'KeyE', key: 'e', keyCode: 69 }), 'isEventMatch should match interact event');
assert(isEventMatch(DEFAULT_KEYBINDINGS.launch, { code: 'KeyL', key: 'l', keyCode: 76 }), 'isEventMatch should match launch event');
assert.strictEqual(DEFAULT_KEYBINDINGS.land, undefined, 'redundant land binding should be removed');
assert.strictEqual(DEFAULT_KEYBINDINGS.hail, undefined, 'redundant hail binding should be removed');
assert(isEventMatch(DEFAULT_KEYBINDINGS.pause, { code: 'Escape', key: 'escape', keyCode: 27 }), 'isEventMatch should match pause event');
console.log('✓ data/keybindings.js exports default keybindings and input matchers');

// 4. Test hulls.js
const hullsModule = require('../data/hulls.js');
const { HULLS_DATA } = hullsModule;
assert(Array.isArray(HULLS_DATA), 'HULLS_DATA must be an array');
assert.strictEqual(HULLS_DATA.length, 10, 'HULLS_DATA must contain all 10 ship hulls');

const hullNames = HULLS_DATA.map((h) => h.name);
const expectedHulls = ['Anvil', 'Avocado', 'Boat', 'Crab', 'Delta', 'Hammer', 'Protogon', 'Shadow', 'Shuttle', 'Skate'];
assert.deepStrictEqual(hullNames.sort(), expectedHulls.sort(), 'All 10 expected hulls must be present');

const shadowHull = HULLS_DATA.find((h) => h.name === 'Shadow');
const boatHull = HULLS_DATA.find((h) => h.name === 'Boat');
const hammerHull = HULLS_DATA.find((h) => h.name === 'Hammer');
assert.strictEqual(shadowHull.engine_mounts.length, 2, 'Shadow must have 2 engine mounts');
assert.strictEqual(boatHull.engine_mounts.length, 2, 'Boat must have 2 engine mounts');
assert.strictEqual(hammerHull.armor, 100, 'Hammer must have 100 armor');
assert.strictEqual(boatHull.armor, 40, 'Boat must have 40 armor');
assert.strictEqual(boatHull.hardpoints.length, 1, 'Boat must have 1 hardpoint');
assert.deepStrictEqual(boatHull.hardpoints[0].location, { x: 14, y: 6 }, 'Boat hardpoint must be at (14, 6)');
for (const hull of HULLS_DATA) {
  assert(typeof hull.hullClass === 'string' && hull.hullClass.trim().length > 0, `Hull ${hull.name} must define a non-empty hullClass`);
  const expectedCrew = hull.name === 'Boat' ? 3 : (hull.name === 'Shadow' ? 2 : 1);
  assert.strictEqual(hull.crew, expectedCrew, `Hull ${hull.name} must have crew=${expectedCrew} (got ${hull.crew})`);
  assert(Array.isArray(hull.hardpoints) && hull.hardpoints.length > 0, `Hull ${hull.name} must define hardpoints`);
  for (const hp of hull.hardpoints) {
    if (hull.name === 'Avocado' || hull.name === 'Boat') {
      assert.strictEqual(hp.rating, 'Light Turret', `${hull.name} hardpoint must be rated "Light Turret"`);
      assert.strictEqual(hp.allowsTurret, true, `${hull.name} Light Turret hardpoint must allow turrets`);
      assert.deepStrictEqual(hp.allowedWeaponTypes, ['fixed', 'turret'], `${hull.name} hardpoint must accept fixed and turret weapons`);
    } else {
      assert.strictEqual(hp.rating, 'Light', `${hull.name} hardpoint must be rated "Light"`);
      assert.strictEqual(hp.allowsTurret, false, `${hull.name} Light hardpoint must not allow turrets`);
      assert.deepStrictEqual(hp.allowedWeaponTypes, ['fixed'], `${hull.name} Light hardpoint must only accept fixed weapons`);
    }
  }
}
console.log('✓ data/hulls.js exports complete hull specifications and hardpoint ratings (Light vs Light Turret)');

// 5. Test engines.js
const enginesModule = require('../data/engines.js');
const { ENGINES_DATA } = enginesModule;
assert(Array.isArray(ENGINES_DATA), 'ENGINES_DATA must be an array');
assert.strictEqual(ENGINES_DATA.length, 2, 'ENGINES_DATA must contain 2 engines');
const thruster = ENGINES_DATA.find((e) => e.name === 'thruster');
const turbo = ENGINES_DATA.find((e) => e.name === 'turbo_thruster');
assert(thruster && thruster.reversible === true && thruster.thrust === 60 && thruster.mass === 1500, 'Standard thruster must be reversible with 60 kN thrust and 1500 kg mass');
assert(turbo && turbo.reversible === false && turbo.thrust === 80 && turbo.mass === 1200, 'Turbo thruster must be non-reversible with 80 kN thrust and 1200 kg mass');
console.log('✓ data/engines.js exports engine specifications');

// 6. Test weapons.js
const weaponsModule = require('../data/weapons.js');
const { WEAPONS_DATA, HARDPOINT_RATINGS, WEAPON_MOUNT_TYPES, canMountWeaponOnHardpoint, getHardpointSupportedWeaponTypes } = weaponsModule;
assert(WEAPONS_DATA && WEAPONS_DATA.light_blaster, 'WEAPONS_DATA must define light_blaster');
assert.strictEqual(WEAPONS_DATA.light_blaster.rating, HARDPOINT_RATINGS.LIGHT, 'Light blaster must have Light rating');
assert.strictEqual(WEAPONS_DATA.light_blaster.mountType, WEAPON_MOUNT_TYPES.FIXED, 'Light blaster must be a fixed weapon');
assert.strictEqual(WEAPONS_DATA.light_blaster.isTurret, false, 'Light blaster isTurret must be false');
assert.strictEqual(WEAPONS_DATA.light_blaster.mass, 50, 'Light blaster mass must be 50 kg');
assert.strictEqual(WEAPONS_DATA.light_blaster.damage, 4, 'Light blaster base damage must be 4');

// Verify Light Blaster Turret inherits all Light Blaster properties with turret mount geometry
assert(WEAPONS_DATA.light_blaster_turret, 'WEAPONS_DATA must define light_blaster_turret');
const turret = WEAPONS_DATA.light_blaster_turret;
const blaster = WEAPONS_DATA.light_blaster;
assert.strictEqual(turret.name, 'Light Blaster Turret', 'Light Blaster Turret name must match');
assert.strictEqual(turret.img, 'img/weapons/Blaster Turret.png', 'Light Blaster Turret must use Blaster Turret.png');
assert.strictEqual(turret.mountType, WEAPON_MOUNT_TYPES.TURRET, 'Light Blaster Turret mountType must be turret');
assert.strictEqual(turret.isTurret, true, 'Light Blaster Turret isTurret must be true');
assert.strictEqual(turret.mass, 150, 'Light Blaster Turret mass must be 150 kg');
assert.deepStrictEqual(turret.attachmentPoint, { x: 9, y: 10 }, 'Light Blaster Turret attachmentPoint must be (9, 10)');
assert.deepStrictEqual(turret.projectileOrigin, { x: 9, y: 1 }, 'Light Blaster Turret projectileOrigin must be (9, 1)');
assert.strictEqual(turret.rating, blaster.rating);
assert.strictEqual(turret.damage, blaster.damage);
assert.strictEqual(turret.size, blaster.size);
assert.strictEqual(turret.fireRate, blaster.fireRate);
assert.strictEqual(turret.energyCost, blaster.energyCost);
assert.strictEqual(turret.inaccuracy, blaster.inaccuracy);
assert.strictEqual(turret.durationVariability, blaster.durationVariability);
assert.strictEqual(turret.fadeStart, blaster.fadeStart);
assert.deepStrictEqual(turret.projectile, blaster.projectile);

// Verify hardpoint compatibility rules
const lightHp = HULLS_DATA.find((h) => h.name === 'Anvil').hardpoints[0];
const lightTurretHp = HULLS_DATA.find((h) => h.name === 'Avocado').hardpoints[0];
const mockMediumFixedWeapon = { name: 'Medium Blaster', rating: 'Medium', mountType: 'fixed', isTurret: false, size: 1 };

assert.strictEqual(canMountWeaponOnHardpoint(WEAPONS_DATA.light_blaster, lightHp), true, 'Light hardpoint must accept Light fixed weapon');
assert.strictEqual(canMountWeaponOnHardpoint(WEAPONS_DATA.light_blaster_turret, lightHp), false, 'Light hardpoint must REJECT Light turreted weapon');
assert.strictEqual(canMountWeaponOnHardpoint(mockMediumFixedWeapon, lightHp), false, 'Light hardpoint must REJECT Medium weapon');

assert.strictEqual(canMountWeaponOnHardpoint(WEAPONS_DATA.light_blaster, lightTurretHp), true, 'Light Turret hardpoint must accept Light fixed weapon');
assert.strictEqual(canMountWeaponOnHardpoint(WEAPONS_DATA.light_blaster_turret, lightTurretHp), true, 'Light Turret hardpoint must accept Light turreted weapon');
assert.strictEqual(canMountWeaponOnHardpoint(mockMediumFixedWeapon, lightTurretHp), false, 'Light Turret hardpoint must REJECT Medium weapon');

assert.deepStrictEqual(getHardpointSupportedWeaponTypes(lightHp), ['Light Fixed']);
assert.deepStrictEqual(getHardpointSupportedWeaponTypes(lightTurretHp), ['Light Fixed', 'Light Turret']);
assert.strictEqual(WEAPONS_DATA.light_blaster.energyCost, 200, 'Light blaster energyCost must be 200 J');
assert.strictEqual(WEAPONS_DATA.light_blaster.projectile.damage, 4, 'Light blaster projectile damage must be 4');
assert.strictEqual(WEAPONS_DATA.light_blaster.inaccuracy, 2, 'Light blaster inaccuracy must be 2 degrees');
assert.strictEqual(WEAPONS_DATA.light_blaster.durationVariability, 5, 'Light blaster durationVariability must be 5 percent');
assert.strictEqual(WEAPONS_DATA.light_blaster.fadeStart, 0.5, 'Light blaster fadeStart must be 0.5');
assert.strictEqual(WEAPONS_DATA.light_blaster.projectile.speed, 100, 'Light blaster speed must be 100');
assert.strictEqual(WEAPONS_DATA.light_blaster.projectile.lifetime, 0.875, 'Light blaster lifetime must be 0.875');
console.log('✓ data/weapons.js exports weapon specifications');

// 7. Test planets.js
const planetsModule = require('../data/planets.js');
const { PLANETS_DATA } = planetsModule;
assert(Array.isArray(PLANETS_DATA) && PLANETS_DATA.length === 3, 'PLANETS_DATA must contain 3 planets');
for (const p of PLANETS_DATA) {
  assert(p.name && p.description && p.radius === 100 && p.img, `Planet ${p.name} must have name, description, radius, and image`);
  assert(typeof p.description === 'string' && p.description.length > 20, `Planet ${p.name} must have a descriptive text`);
}
console.log('✓ data/planets.js exports planetary data and descriptions');

// 7b. Test systems.js
const systemsModule = require('../data/systems.js');
const { SYSTEMS_DATA, DEFAULT_SYSTEM_ID, getSystemById, computeWormholePosition } = systemsModule;
assert(Array.isArray(SYSTEMS_DATA) && SYSTEMS_DATA.length >= 2, 'SYSTEMS_DATA must contain multiple star systems');
assert(getSystemById(DEFAULT_SYSTEM_ID), 'DEFAULT_SYSTEM_ID must resolve to a valid system');
assert(typeof computeWormholePosition === 'function', 'computeWormholePosition must be exported');
console.log('✓ data/systems.js exports star systems and wormhole positioning');

// 8. Test paints.js
const paintsModule = require('../data/paints.js');
const { FACTION_PAINTS } = paintsModule;
assert(Array.isArray(FACTION_PAINTS) && FACTION_PAINTS.length === 8, 'FACTION_PAINTS must contain 8 factions');
console.log('✓ data/paints.js exports faction paint schemes');

// 9. Test assets.js
const assetsModule = require('../data/assets.js');
const { ASSET_PATHS } = assetsModule;
assert(Array.isArray(ASSET_PATHS) && ASSET_PATHS.length >= 21, 'ASSET_PATHS must contain all 21 game assets');
console.log('✓ data/assets.js exports static asset paths');

// 10. Test unified index.js
const allData = require('../data/index.js');
assert(allData.HULLS_DATA && allData.ENGINES_DATA && allData.WEAPONS_DATA && allData.PLANETS_DATA, 'data/index.js must aggregate all datasets');
assert(allData.CONSTANTS && allData.DEFAULT_KEYBINDINGS, 'data/index.js must aggregate constants and keybindings');
console.log('✓ data/index.js unified re-export works correctly');

// 11. Test index.html script inclusion
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
const scriptOrder = [
  'data/constants.js',
  'data/keybindings.js',
  'data/weapons.js',
  'data/outfits.js',
  'data/hulls.js',
  'data/engines.js',
  'data/goods.js',
  'data/planets.js',
  'data/systems.js',
  'data/paints.js',
  'data/assets.js',
  'main.js',
];

let lastPos = -1;
for (const script of scriptOrder) {
  const pos = html.indexOf(script);
  assert(pos !== -1, `index.html must include script tag for ${script}`);
  assert(pos > lastPos, `Scripts in index.html must maintain dependency order: ${script}`);
  lastPos = pos;
}
console.log('✓ index.html includes all modular data scripts in correct dependency order');

console.log('\n--- All Data Refactoring tests passed! ---');
