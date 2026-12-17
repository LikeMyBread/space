'use strict';

/**
 * Ship Outfit definitions: Jump Drive, Jump Fuel Cells, Reactors, and Shield Generators.
 * Mass is in kg; energy generation is in Watts (J/s); energy capacity is in Joules (J);
 * shield regen rate is in shield points/second; shield energy cost is in Joules per shield point.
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
  const OUTFITS_DATA = {
    jump_drive: {
      id: 'jump_drive',
      name: 'Jump Drive',
      category: 'Navigation',
      mass: 800, // kg
      price: 15000, // credits
      maxPerShip: 1,
      enablesJump: true,
      description: 'Required for wormhole jumps.',
    },
    jump_fuel_cell: {
      id: 'jump_fuel_cell',
      name: 'Jump Fuel Cell',
      category: 'Navigation',
      mass: 100, // kg
      price: 1200, // credits
      fuelCapacity: 1, // jump fuel units
      description: 'Storage container that holds one jump worth of fuel.',
    },
    small_reactor: {
      id: 'small_reactor',
      name: 'Small Reactor',
      category: 'Power',
      mass: 180, // kg
      price: 2500, // credits
      energyGeneration: 300, // W (J/s)
      energyCapacity: 10000, // J (10 kJ)
      description: 'Generates 300 W and holds 10 kJ.',
    },
    medium_reactor: {
      id: 'medium_reactor',
      name: 'Medium Reactor',
      category: 'Power',
      mass: 600, // kg
      price: 9000, // credits
      energyGeneration: 1000, // W (J/s)
      energyCapacity: 80000, // J (80 kJ)
      description: 'Generates 1,000 W and holds 80 kJ.',
    },
    small_shield_generator: {
      id: 'small_shield_generator',
      name: 'Small Shield Generator',
      category: 'Defense',
      mass: 80, // kg
      price: 2000, // credits
      shieldCapacity: 20, // maximum shield points provided
      shieldRegenRate: 0.1, // shield points / s
      shieldEnergyCost: 1000, // J per 1 point of shield restored
      description: 'Provides 20 kJ max shields and restores 0.1 kJ/s (1,000 J per kJ).',
    },
    medium_shield_generator: {
      id: 'medium_shield_generator',
      name: 'Medium Shield Generator',
      category: 'Defense',
      mass: 300, // kg
      price: 8500, // credits
      shieldCapacity: 100, // maximum shield points provided
      shieldRegenRate: 1, // shield points / s
      shieldEnergyCost: 800, // J per 1 point of shield restored
      description: 'Provides 100 kJ max shields and restores 1 kJ/s (800 J per kJ).',
    },
  };

  const OUTFIT_DISPLAY_ORDER = [
    'jump_drive',
    'jump_fuel_cell',
    'small_reactor',
    'medium_reactor',
    'small_shield_generator',
    'medium_shield_generator',
  ];

  function getOutfitById(id) {
    if (!id) return null;
    return OUTFITS_DATA[id] || null;
  }

  /**
   * Compute aggregate mass and system specs from an outfits map ({ [outfitId]: quantity }).
   */
  function computeOutfitsStats(outfitsMap) {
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
        const outfit = OUTFITS_DATA[id];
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

    const shieldEnergyCost = shieldRegenRate > 0
      ? (shieldPowerAtFullRate / shieldRegenRate)
      : 0;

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

  return {
    OUTFITS_DATA,
    OUTFIT_DISPLAY_ORDER,
    getOutfitById,
    computeOutfitsStats,
  };
});
