'use strict';

/**
 * Planet system definitions: orbital coordinates, radii, graphic assets,
 * and narrative descriptions for planetary exploration and landing.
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
  const gw = typeof GAME_WIDTH !== 'undefined' ? GAME_WIDTH : (typeof globalThis !== 'undefined' && globalThis.GAME_WIDTH) || 1000;
  const gh = typeof GAME_HEIGHT !== 'undefined' ? GAME_HEIGHT : (typeof globalThis !== 'undefined' && globalThis.GAME_HEIGHT) || 600;

  const PLANETS_DATA = [
    {
      name: 'Sugar',
      img: 'img/planets/Sugar.png',
      description: 'Sugar is a frozen world from the poles to the equator. The spaceport is nestled in a crevasse, offering a bit of protection from the constant winds.',
      x: gw / 2 - 600,
      y: gh / 2 - 600,
      radius: 100,
      settled: true,
      population: 2200,
      industry: 'ice_harvesting',
      fuelPrice: 50,
      market: [
        { goodId: 'water_ice', price: 25, quantity: 80 },
        { goodId: 'food', price: 50, quantity: 50 },
        { goodId: 'household_goods', price: 155, quantity: 35 },
        { goodId: 'medical', price: 185, quantity: 25 },
        { goodId: 'electronics', price: 250, quantity: 20 },
        { goodId: 'luxury_goods', price: 410, quantity: 10 },
        { goodId: 'ore', price: 125, quantity: 10 },
        { goodId: 'refined_metals', price: 230, quantity: 15 },
        { goodId: 'machinery', price: 390, quantity: 12 },
        { goodId: 'exotic_crystals', price: 820, quantity: 4 },
      ],
    },
    {
      name: 'Pepper',
      img: 'img/planets/Pepper.png',
      description: 'The mines of Pepper work constantly, with workers living in habitats deep underground for months at a time.',
      x: gw / 2 + 1300,
      y: gh / 2 + 1100,
      radius: 100,
      settled: true,
      population: 1800,
      industry: 'mining',
      fuelPrice: 65,
      market: [
        { goodId: 'ore', price: 60, quantity: 90 },
        { goodId: 'refined_metals', price: 140, quantity: 55 },
        { goodId: 'machinery', price: 260, quantity: 25 },
        { goodId: 'electronics', price: 280, quantity: 18 },
        { goodId: 'water_ice', price: 70, quantity: 15 },
        { goodId: 'food', price: 105, quantity: 10 },
        { goodId: 'household_goods', price: 165, quantity: 20 },
        { goodId: 'medical', price: 290, quantity: 8 },
        { goodId: 'luxury_goods', price: 510, quantity: 6 },
        { goodId: 'exotic_crystals', price: 710, quantity: 5 },
      ],
    },
    {
      name: 'Pepper II',
      img: 'img/planets/Pepper2.png',
      description: 'Mining is officially banned on Pepper II due to the extreme danger of its constant volcanic activity, but that doesn\'t stop wildcatters from trying. The precious ores make the survivors rich.',
      x: gw / 2 - 2000,
      y: gh / 2 + 1800,
      radius: 100,
      settled: false,
      population: 250,
      industry: 'crystal_mining',
      fuelPrice: null,
      market: [
        { goodId: 'ore', price: 45, quantity: 40 },
        { goodId: 'exotic_crystals', price: 420, quantity: 12 },
        { goodId: 'water_ice', price: 95, quantity: 0 },
        { goodId: 'food', price: 130, quantity: 0 },
        { goodId: 'household_goods', price: 190, quantity: 0 },
        { goodId: 'medical', price: 340, quantity: 0 },
        { goodId: 'machinery', price: 430, quantity: 0 },
      ],
    },
  ];

  return {
    PLANETS_DATA,
  };
});
