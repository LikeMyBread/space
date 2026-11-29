'use strict';

/**
 * Tradable commodity definitions: unit mass (kg) and reference base prices (credits).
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
  const GOODS_DATA = [
    {
      id: 'water_ice',
      name: 'Water Ice',
      unitMass: 50, // kg per unit
      basePrice: 40, // credits
    },
    {
      id: 'food',
      name: 'Food Rations',
      unitMass: 25,
      basePrice: 65,
    },
    {
      id: 'ore',
      name: 'Raw Ore',
      unitMass: 100,
      basePrice: 90,
    },
    {
      id: 'refined_metals',
      name: 'Refined Metals',
      unitMass: 80,
      basePrice: 180,
    },
    {
      id: 'machinery',
      name: 'Industrial Machinery',
      unitMass: 100,
      basePrice: 320,
    },
    {
      id: 'electronics',
      name: 'Electronics',
      unitMass: 20,
      basePrice: 260,
    },
    {
      id: 'medical',
      name: 'Medical Supplies',
      unitMass: 15,
      basePrice: 220,
    },
    {
      id: 'luxury_goods',
      name: 'Luxury Goods',
      unitMass: 25,
      basePrice: 420,
    },
    {
      id: 'exotic_crystals',
      name: 'Exotic Crystals',
      unitMass: 50,
      basePrice: 650,
    },
  ];

  const GOODS_BY_ID = {};
  for (const good of GOODS_DATA) {
    GOODS_BY_ID[good.id] = good;
  }

  function getGoodById(id) {
    return GOODS_BY_ID[id] || null;
  }

  return {
    GOODS_DATA,
    GOODS_BY_ID,
    getGoodById,
  };
});
