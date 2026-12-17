'use strict';

/**
 * Ship name generator for NPC vessels (merchants, couriers, freighters, shuttles, and escorts).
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
  const MERCHANT_HULL_CLASSES = [
    'Utility',
    'Courier',
    'Light Freighter',
    'Light Shuttle',
  ];

  const MERCHANT_PREFIXES = ['MV', 'FV', 'SS', 'CSV', 'ITV', 'MS'];
  const COMBAT_PREFIXES = ['ISV', 'CS', 'FS', 'RNS', 'USV', 'VGS'];

  const NAME_ADJECTIVES = [
    'Amber', 'Ashen', 'Bright', 'Cinder', 'Cobalt', 'Copper', 'Crimson', 'Distant',
    'Dusty', 'Emerald', 'Far', 'Gilded', 'Golden', 'Hollow', 'Iron', 'Ivory',
    'Jade', 'Long', 'Lucky', 'Misty', 'North', 'Ochre', 'Pale', 'Quiet',
    'Red', 'Rusty', 'Salt', 'Silver', 'Solar', 'South', 'Star', 'Steady',
    'Sunken', 'Swift', 'Timber', 'True', 'Velvet', 'Wandering', 'West', 'Wild',
  ];

  const NAME_NOUNS_MERCHANT = [
    'Albatross', 'Barge', 'Caravan', 'Clipper', 'Compass', 'Courier', 'Current',
    'Drift', 'Finch', 'Galleon', 'Gull', 'Harbor', 'Horizon', 'Kestrel', 'Lantern',
    'Lark', 'Mariner', 'Meridian', 'Osprey', 'Packet', 'Passage', 'Pelican', 'Pigeon',
    'Runner', 'Schooner', 'Skiff', 'Sparrow', 'Starling', 'Swallow', 'Tide',
    'Trader', 'Venture', 'Voyager', 'Wagon', 'Wayfarer', 'Wind',
  ];

  const NAME_NOUNS_COMBAT = [
    'Aegis', 'Arrow', 'Bastion', 'Blade', 'Corsair', 'Dagger', 'Drifter', 'Eagle',
    'Falcon', 'Fang', 'Gladius', 'Halberd', 'Hawk', 'Hunter', 'Jackal', 'Lance',
    'Mantis', 'Pike', 'Raptor', 'Sabre', 'Scythe', 'Sentinel', 'Shrike', 'Spear',
    'Sting', 'Talon', 'Tempest', 'Trident', 'Valiant', 'Viper', 'Warden', 'Wasp',
  ];

  function isMerchantHullClass(hullClass) {
    return typeof hullClass === 'string' && MERCHANT_HULL_CLASSES.includes(hullClass);
  }

  function generateShipName(hullClass, usedNames = null, rng = Math.random) {
    const merchant = isMerchantHullClass(hullClass);
    const prefixes = merchant ? MERCHANT_PREFIXES : COMBAT_PREFIXES;
    const nouns = merchant ? NAME_NOUNS_MERCHANT : NAME_NOUNS_COMBAT;
    const pick = (arr) => arr[Math.floor(rng() * arr.length) % arr.length];

    for (let attempt = 0; attempt < 24; attempt++) {
      const candidate = `${pick(prefixes)} ${pick(NAME_ADJECTIVES)} ${pick(nouns)}`;
      if (!usedNames || !usedNames.has(candidate)) {
        if (usedNames && typeof usedNames.add === 'function') {
          usedNames.add(candidate);
        }
        return candidate;
      }
    }

    const base = `${pick(prefixes)} ${pick(NAME_ADJECTIVES)} ${pick(nouns)}`;
    let suffix = 2;
    let candidate = `${base} ${suffix}`;
    while (usedNames && usedNames.has(candidate)) {
      suffix++;
      candidate = `${base} ${suffix}`;
    }
    if (usedNames && typeof usedNames.add === 'function') {
      usedNames.add(candidate);
    }
    return candidate;
  }

  return {
    MERCHANT_HULL_CLASSES,
    isMerchantHullClass,
    generateShipName,
  };
});
