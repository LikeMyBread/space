'use strict';

/**
 * Star system definitions, galaxy map coordinates, wormhole hyperlane topology,
 * and deterministic wormhole positioning (~10,000m in the direction of the next system).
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
  const wormholeDistance = typeof WORMHOLE_DISTANCE !== 'undefined' ? WORMHOLE_DISTANCE : (typeof globalThis !== 'undefined' && globalThis.WORMHOLE_DISTANCE) || 10000;
  const wormholeDistScatter = typeof WORMHOLE_DISTANCE_SCATTER !== 'undefined' ? WORMHOLE_DISTANCE_SCATTER : (typeof globalThis !== 'undefined' && globalThis.WORMHOLE_DISTANCE_SCATTER) || 800;
  const wormholeAngleScatter = typeof WORMHOLE_ANGLE_SCATTER !== 'undefined' ? WORMHOLE_ANGLE_SCATTER : (typeof globalThis !== 'undefined' && globalThis.WORMHOLE_ANGLE_SCATTER) || 0.06;
  const wormholeRadius = typeof WORMHOLE_RADIUS !== 'undefined' ? WORMHOLE_RADIUS : (typeof globalThis !== 'undefined' && globalThis.WORMHOLE_RADIUS) || 100;

  let basePlanets = (typeof PLANETS_DATA !== 'undefined' && Array.isArray(PLANETS_DATA))
    ? PLANETS_DATA
    : ((typeof globalThis !== 'undefined' && Array.isArray(globalThis.PLANETS_DATA)) ? globalThis.PLANETS_DATA : null);

  if (!basePlanets && typeof require !== 'undefined') {
    try {
      const pMod = require('./planets.js');
      if (pMod && Array.isArray(pMod.PLANETS_DATA)) {
        basePlanets = pMod.PLANETS_DATA;
      }
    } catch (e) {
      // ignore
    }
  }

  if (!basePlanets) {
    basePlanets = [];
  }

  const DEFAULT_SYSTEM_ID = 'spice';

  const SYSTEMS_DATA = [
    {
      id: 'spice',
      name: 'Spice',
      x: -60,
      y: 10,
      starColor: '#fbbf24',
      description: 'A bustling trade hub anchored by the frozen port of Sugar and the rich mining worlds of Pepper.',
      connections: ['aether', 'cinder', 'veridian'],
      planets: basePlanets,
    },
    {
      id: 'veridian',
      name: 'Veridian Drift',
      x: -165,
      y: -75,
      starColor: '#38bdf8',
      description: 'A quiet glacial frontier on the outer rim, favored by long-range scouts and ice haulers.',
      connections: ['spice', 'aether'],
      planets: [
        {
          name: 'Rime',
          img: 'img/planets/Sugar.png',
          description: 'Rime is an expanse of unbroken crystalline glaciers. Automated listening beacons dot its frozen ridges, relaying traffic across the Drift.',
          x: gw / 2 - 900,
          y: gh / 2 + 500,
          radius: 100,
          settled: false,
          fuelPrice: null,
          market: [
            { goodId: 'water_ice', price: 18, quantity: 100 },
            { goodId: 'electronics', price: 320, quantity: 0 },
            { goodId: 'machinery', price: 410, quantity: 0 },
          ],
        },
        {
          name: 'Cairn',
          img: 'img/planets/Pepper.png',
          description: 'Cairn is a windswept rocky world whose deep canyons shelter a handful of independent fuel depots and salvage yards.',
          x: gw / 2 + 1100,
          y: gh / 2 - 800,
          radius: 100,
          settled: true,
          fuelPrice: 55,
          market: [
            { goodId: 'ore', price: 70, quantity: 65 },
            { goodId: 'machinery', price: 245, quantity: 30 },
            { goodId: 'refined_metals', price: 155, quantity: 40 },
            { goodId: 'food', price: 95, quantity: 15 },
            { goodId: 'electronics', price: 310, quantity: 10 },
            { goodId: 'medical', price: 265, quantity: 12 },
            { goodId: 'luxury_goods', price: 495, quantity: 5 },
          ],
        },
      ],
    },
    {
      id: 'aether',
      name: 'Aether Reach',
      x: 55,
      y: -80,
      starColor: '#a855f7',
      description: 'An astral crossroads known for unusually stable spacetime currents and deep-space research stations.',
      connections: ['spice', 'veridian', 'kronos'],
      planets: [
        {
          name: 'Aether Prime',
          img: 'img/planets/Sugar.png',
          description: 'Aether Prime orbits beneath pale auroras caused by nearby wormhole radiation. Its orbital observatories chart shifting transit corridors.',
          x: gw / 2 + 700,
          y: gh / 2 - 700,
          radius: 100,
          settled: true,
          fuelPrice: 70,
          market: [
            { goodId: 'electronics', price: 195, quantity: 45 },
            { goodId: 'medical', price: 170, quantity: 40 },
            { goodId: 'luxury_goods', price: 540, quantity: 8 },
            { goodId: 'exotic_crystals', price: 910, quantity: 3 },
            { goodId: 'food', price: 85, quantity: 25 },
            { goodId: 'water_ice', price: 35, quantity: 50 },
            { goodId: 'refined_metals', price: 225, quantity: 20 },
          ],
        },
        {
          name: 'Vesper',
          img: 'img/planets/Pepper.png',
          description: 'Vesper is a dense mineral-rich planet covered in terraced domes. Freighters regularly stop here to replenish jump fuel before heading east.',
          x: gw / 2 - 1400,
          y: gh / 2 + 900,
          radius: 100,
          settled: true,
          fuelPrice: 45,
          market: [
            { goodId: 'food', price: 55, quantity: 60 },
            { goodId: 'refined_metals', price: 150, quantity: 45 },
            { goodId: 'ore', price: 75, quantity: 70 },
            { goodId: 'water_ice', price: 55, quantity: 30 },
            { goodId: 'electronics', price: 240, quantity: 22 },
            { goodId: 'machinery', price: 310, quantity: 18 },
            { goodId: 'luxury_goods', price: 390, quantity: 16 },
          ],
        },
      ],
    },
    {
      id: 'cinder',
      name: 'Cinder Forge',
      x: 45,
      y: 95,
      starColor: '#f97316',
      description: 'A scorched industrial system lit by an orange giant, prized for volcanic heavy alloys.',
      connections: ['spice', 'kronos'],
      planets: [
        {
          name: 'Caldera',
          img: 'img/planets/Pepper2.png',
          description: 'Caldera glows with rivers of molten rock visible from orbit. Heat-shielded refineries skim exotic metals straight from its crust.',
          x: gw / 2 - 800,
          y: gh / 2 - 900,
          radius: 100,
          settled: false,
          fuelPrice: null,
          market: [
            { goodId: 'ore', price: 48, quantity: 75 },
            { goodId: 'exotic_crystals', price: 460, quantity: 15 },
            { goodId: 'water_ice', price: 110, quantity: 0 },
            { goodId: 'machinery', price: 420, quantity: 0 },
          ],
        },
        {
          name: 'Basalt',
          img: 'img/planets/Pepper.png',
          description: 'Basalt is a dark, cratered forge world where shipwrights temper heavy hull plating for frontier fleets.',
          x: gw / 2 + 1500,
          y: gh / 2 + 600,
          radius: 100,
          settled: true,
          fuelPrice: 75,
          market: [
            { goodId: 'refined_metals', price: 120, quantity: 80 },
            { goodId: 'machinery', price: 230, quantity: 40 },
            { goodId: 'ore', price: 65, quantity: 60 },
            { goodId: 'water_ice', price: 85, quantity: 10 },
            { goodId: 'food', price: 115, quantity: 10 },
            { goodId: 'medical', price: 300, quantity: 8 },
            { goodId: 'electronics', price: 295, quantity: 15 },
          ],
        },
      ],
    },
    {
      id: 'kronos',
      name: 'Kronos Gate',
      x: 185,
      y: 5,
      starColor: '#34d399',
      description: 'A remote deep-space terminus at the edge of charted space, guarding distant rift corridors.',
      connections: ['aether', 'cinder'],
      planets: [
        {
          name: 'Obsidian Outpost',
          img: 'img/planets/Pepper2.png',
          description: 'Obsidian Outpost clings to a fractured volcanic moon at the far eastern frontier. Only bold pilots and smuggler convoys frequent its docks.',
          x: gw / 2 + 600,
          y: gh / 2 + 400,
          radius: 100,
          settled: true,
          fuelPrice: 110,
          market: [
            { goodId: 'exotic_crystals', price: 440, quantity: 18 },
            { goodId: 'ore', price: 55, quantity: 50 },
            { goodId: 'luxury_goods', price: 620, quantity: 4 },
            { goodId: 'electronics', price: 360, quantity: 8 },
            { goodId: 'food', price: 125, quantity: 8 },
            { goodId: 'medical', price: 350, quantity: 5 },
          ],
        },
        {
          name: 'Driftwood',
          img: 'img/planets/Sugar.png',
          description: 'Driftwood is a solitary ice-sheathed world whose quiet refueling station serves as the last safe harbor before the uncharted void.',
          x: gw / 2 - 1100,
          y: gh / 2 - 600,
          radius: 100,
          settled: true,
          fuelPrice: 85,
          market: [
            { goodId: 'water_ice', price: 22, quantity: 90 },
            { goodId: 'food', price: 70, quantity: 35 },
            { goodId: 'machinery', price: 440, quantity: 6 },
            { goodId: 'refined_metals', price: 265, quantity: 12 },
            { goodId: 'luxury_goods', price: 560, quantity: 5 },
            { goodId: 'exotic_crystals', price: 860, quantity: 3 },
          ],
        },
      ],
    },
  ];

  function getSystemById(id) {
    return SYSTEMS_DATA.find((s) => s.id === id) || null;
  }

  // Deterministic hash in [-1, 1] from a string seed
  function hashToSignedUnit(seed) {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const norm = ((h >>> 0) % 10000) / 10000; // [0, 1)
    return norm * 2 - 1; // [-1, 1)
  }

  /**
   * Computes a wormhole's coordinates in sourceSystem leading toward targetSystem.
   * Placed scattered around WORMHOLE_DISTANCE (~10,000m) from the system center
   * in the direction of targetSystem on the galaxy map.
   */
  function computeWormholePosition(sourceSystem, targetSystem) {
    if (!sourceSystem || !targetSystem) return null;
    const dx = targetSystem.x - sourceSystem.x;
    const dy = targetSystem.y - sourceSystem.y;
    const baseAngle = Math.atan2(dy, dx);

    const seedBase = `${sourceSystem.id}->${targetSystem.id}`;
    const distJitter = hashToSignedUnit(`${seedBase}:dist`) * wormholeDistScatter;
    const angleJitter = hashToSignedUnit(`${seedBase}:angle`) * wormholeAngleScatter;

    const distance = wormholeDistance + distJitter;
    const angle = baseAngle + angleJitter;
    const worldX = Math.cos(angle) * distance;
    const worldY = Math.sin(angle) * distance;

    return {
      worldX,
      worldY,
      x: gw / 2 + worldX,
      y: gh / 2 + worldY,
      distance,
      angle,
      baseAngle,
      radius: wormholeRadius,
    };
  }

  return {
    DEFAULT_SYSTEM_ID,
    SYSTEMS_DATA,
    getSystemById,
    computeWormholePosition,
  };
});
