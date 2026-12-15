'use strict';

/**
 * Unified index for all space game data modules.
 */
(function (root, factory) {
  const exported = factory();
  if (typeof globalThis !== 'undefined') {
    Object.assign(globalThis, exported);
  }
  if (typeof root !== 'undefined' && root !== globalThis) {
    Object.assign(root, exported);
  }
  if (typeof module === 'object' && module && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  if (typeof require !== 'undefined') {
    const constants = require('./constants.js');
    const keybindings = require('./keybindings.js');
    const outfits = require('./outfits.js');
    const hulls = require('./hulls.js');
    const engines = require('./engines.js');
    const weapons = require('./weapons.js');
    const goods = require('./goods.js');
    const planets = require('./planets.js');
    const systems = require('./systems.js');
    const paints = require('./paints.js');
    const diplomacy = require('./diplomacy.js');
    const assets = require('./assets.js');

    return {
      ...constants,
      ...keybindings,
      ...outfits,
      ...hulls,
      ...engines,
      ...weapons,
      ...goods,
      ...planets,
      ...systems,
      ...paints,
      ...diplomacy,
      ...assets,
    };
  }

  return {
    CONSTANTS: (typeof globalThis !== 'undefined' && globalThis.CONSTANTS) || {},
    DEFAULT_KEYBINDINGS: (typeof globalThis !== 'undefined' && globalThis.DEFAULT_KEYBINDINGS) || {},
    GAME_KEYS: (typeof globalThis !== 'undefined' && globalThis.GAME_KEYS) || new Set(),
    OUTFITS_DATA: (typeof globalThis !== 'undefined' && globalThis.OUTFITS_DATA) || {},
    OUTFIT_DISPLAY_ORDER: (typeof globalThis !== 'undefined' && globalThis.OUTFIT_DISPLAY_ORDER) || [],
    HULLS_DATA: (typeof globalThis !== 'undefined' && globalThis.HULLS_DATA) || [],
    ENGINES_DATA: (typeof globalThis !== 'undefined' && globalThis.ENGINES_DATA) || [],
    HARDPOINT_RATINGS: (typeof globalThis !== 'undefined' && globalThis.HARDPOINT_RATINGS) || {},
    WEAPON_MOUNT_TYPES: (typeof globalThis !== 'undefined' && globalThis.WEAPON_MOUNT_TYPES) || {},
    WEAPONS_DATA: (typeof globalThis !== 'undefined' && globalThis.WEAPONS_DATA) || {},
    GOODS_DATA: (typeof globalThis !== 'undefined' && globalThis.GOODS_DATA) || [],
    PLANETS_DATA: (typeof globalThis !== 'undefined' && globalThis.PLANETS_DATA) || [],
    SYSTEMS_DATA: (typeof globalThis !== 'undefined' && globalThis.SYSTEMS_DATA) || [],
    DEFAULT_SYSTEM_ID: (typeof globalThis !== 'undefined' && globalThis.DEFAULT_SYSTEM_ID) || 'spice',
    NEUTRAL_PAINT: (typeof globalThis !== 'undefined' && globalThis.NEUTRAL_PAINT) || null,
    FACTION_PAINTS: (typeof globalThis !== 'undefined' && globalThis.FACTION_PAINTS) || [],
    PLAYER_DIPLOMACY_ID: (typeof globalThis !== 'undefined' && globalThis.PLAYER_DIPLOMACY_ID) || 'Player',
    DIPLOMACY_STATUS: (typeof globalThis !== 'undefined' && globalThis.DIPLOMACY_STATUS) || {},
    PLAYER_STANDING: (typeof globalThis !== 'undefined' && globalThis.PLAYER_STANDING) || {},
    INITIAL_DIPLOMACY_PAIRS: (typeof globalThis !== 'undefined' && globalThis.INITIAL_DIPLOMACY_PAIRS) || [],
    INITIAL_PLAYER_RELATIONS: (typeof globalThis !== 'undefined' && globalThis.INITIAL_PLAYER_RELATIONS) || [],
    ASSET_PATHS: (typeof globalThis !== 'undefined' && globalThis.ASSET_PATHS) || [],
  };
});
