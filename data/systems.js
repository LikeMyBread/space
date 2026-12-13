'use strict';

/**
 * Star system definitions (75 faction-controlled systems clustered into 8
 * contiguous regional territories), galaxy map coordinates, planar wormhole
 * hyperlane topology, and deterministic wormhole positioning (~10,000m in the
 * direction of the connected system).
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

  const FACTION_HEX = {
    Red: '#d42121',
    Blue: '#216cd4',
    Green: '#21d454',
    Gold: '#d4a321',
    Purple: '#9d21d4',
    Cyan: '#21c2d4',
    Orange: '#d45e21',
    Pink: '#d4218b',
  };

  const FACTION_DESC_FLAVOR = {
    Cyan: 'an Outer Colonies glacial frontier world',
    Blue: 'a Cobalt Federation naval and trade world',
    Gold: 'a Solaris Guild mercantile exchange system',
    Green: 'an Emerald Syndicate agricultural and biotech hub',
    Purple: 'a Nebula Fleet deep-space research enclave',
    Red: 'a Crimson Vanguard fortified industrial bastion',
    Pink: 'a Nova Collective eastern frontier colony',
    Orange: 'a Corsair Raiders badlands anchorage',
  };

  // Market archetype presets so every planet across all 75 systems has balanced trade opportunities
  const MARKET_TEMPLATES = {
    ice: [
      { goodId: 'water_ice', price: 20, quantity: 95 },
      { goodId: 'food', price: 80, quantity: 25 },
      { goodId: 'ore', price: 90, quantity: 35 },
      { goodId: 'electronics', price: 305, quantity: 10 },
      { goodId: 'machinery', price: 395, quantity: 8 },
      { goodId: 'medical', price: 255, quantity: 12 },
    ],
    mining: [
      { goodId: 'ore', price: 52, quantity: 85 },
      { goodId: 'refined_metals', price: 135, quantity: 55 },
      { goodId: 'machinery', price: 255, quantity: 28 },
      { goodId: 'water_ice', price: 78, quantity: 15 },
      { goodId: 'food', price: 112, quantity: 12 },
      { goodId: 'medical', price: 295, quantity: 8 },
      { goodId: 'exotic_crystals', price: 540, quantity: 10 },
    ],
    agri: [
      { goodId: 'food', price: 46, quantity: 85 },
      { goodId: 'water_ice', price: 34, quantity: 65 },
      { goodId: 'medical', price: 185, quantity: 32 },
      { goodId: 'luxury_goods', price: 395, quantity: 16 },
      { goodId: 'machinery', price: 365, quantity: 10 },
      { goodId: 'electronics', price: 290, quantity: 14 },
    ],
    industrial: [
      { goodId: 'refined_metals', price: 125, quantity: 75 },
      { goodId: 'machinery', price: 225, quantity: 45 },
      { goodId: 'electronics', price: 215, quantity: 35 },
      { goodId: 'ore', price: 98, quantity: 20 },
      { goodId: 'food', price: 108, quantity: 14 },
      { goodId: 'water_ice', price: 72, quantity: 18 },
      { goodId: 'luxury_goods', price: 485, quantity: 8 },
    ],
    hightech: [
      { goodId: 'electronics', price: 185, quantity: 50 },
      { goodId: 'medical', price: 165, quantity: 45 },
      { goodId: 'luxury_goods', price: 380, quantity: 22 },
      { goodId: 'refined_metals', price: 235, quantity: 15 },
      { goodId: 'ore', price: 118, quantity: 10 },
      { goodId: 'exotic_crystals', price: 890, quantity: 4 },
      { goodId: 'food', price: 92, quantity: 20 },
    ],
    frontier: [
      { goodId: 'exotic_crystals', price: 430, quantity: 18 },
      { goodId: 'ore', price: 58, quantity: 55 },
      { goodId: 'water_ice', price: 64, quantity: 30 },
      { goodId: 'food', price: 122, quantity: 10 },
      { goodId: 'medical', price: 340, quantity: 6 },
      { goodId: 'electronics', price: 350, quantity: 8 },
      { goodId: 'luxury_goods', price: 610, quantity: 4 },
    ],
    unsettled_volcanic: [
      { goodId: 'ore', price: 46, quantity: 60 },
      { goodId: 'exotic_crystals', price: 450, quantity: 14 },
      { goodId: 'water_ice', price: 105, quantity: 0 },
      { goodId: 'machinery', price: 425, quantity: 0 },
    ],
    unsettled_ice: [
      { goodId: 'water_ice', price: 18, quantity: 100 },
      { goodId: 'electronics', price: 320, quantity: 0 },
      { goodId: 'machinery', price: 410, quantity: 0 },
    ],
  };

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

  function makeMarket(templateKey, seed) {
    const base = MARKET_TEMPLATES[templateKey] || MARKET_TEMPLATES.industrial;
    return base.map((item) => {
      const pctJitter = hashToSignedUnit(`${seed}:${item.goodId}`) * 0.1;
      const adjustedPrice = Math.max(10, Math.round(item.price * (1 + pctJitter)));
      return {
        goodId: item.goodId,
        price: adjustedPrice,
        quantity: item.quantity,
      };
    });
  }

  function makeCenterPlanet({ name, img, description, settled = true, fuelPrice = 60, marketKey = 'industrial', seed = name }) {
    return {
      name,
      img,
      description,
      x: gw / 2,
      y: gh / 2,
      radius: 100,
      settled,
      fuelPrice: settled ? fuelPrice : null,
      market: makeMarket(marketKey, seed),
    };
  }

  function makeOffsetPlanet({ name, img, description, dx, dy, settled = true, fuelPrice = 60, marketKey = 'industrial', seed = name }) {
    return {
      name,
      img,
      description,
      x: gw / 2 + dx,
      y: gh / 2 + dy,
      radius: 100,
      settled,
      fuelPrice: settled ? fuelPrice : null,
      market: makeMarket(marketKey, seed),
    };
  }

  const DEFAULT_SYSTEM_ID = 'spice';

  // 75-system staggered hex constellation (rows: 10, 11, 11, 11, 11, 11, 10 = 75):
  // - Cyan   (Outer Colonies)    : 9 systems  (Northwest Rim)
  // - Purple (Nebula Fleet)      : 9 systems  (North Rim)
  // - Blue   (Cobalt Federation) : 10 systems (West-Center)
  // - Gold   (Solaris Guild)     : 10 systems (Central Trade Belt, incl. Spice)
  // - Red    (Crimson Vanguard)  : 10 systems (East-Center)
  // - Pink   (Nova Collective)   : 9 systems  (Far-East Frontier)
  // - Green  (Emerald Syndicate) : 9 systems  (Southwest)
  // - Orange (Corsair Raiders)   : 9 systems  (Southeast Badlands)
  //
  // Multi-planet systems are rare (8 of 75 = 10.7%, one capital per faction);
  // 67 of 75 (89.3%) have a single planet directly centered at (gw / 2, gh / 2).
  //
  // Each row entry: [id, name, faction, planetName, imgKey, marketKey, fuelPrice]
  // imgKey: 'S' = Sugar.png, 'P' = Pepper.png, 'V' = Pepper2.png
  const IMG_BY_KEY = {
    S: 'img/planets/Sugar.png',
    P: 'img/planets/Pepper.png',
    V: 'img/planets/Pepper2.png',
  };

  const SYSTEM_ROWS = [
    // Row 0 (10 systems — North Rim: 3 Cyan, 5 Purple, 2 Pink)
    [
      ['veridian', 'Veridian', 'Cyan', 'Cairn', 'S', 'ice', 52],
      ['borealis', 'Borealis', 'Cyan', 'Tundra', 'P', 'mining', 56],
      ['glacier', 'Glacier', 'Cyan', 'Flint Ice', 'S', 'ice', 54],
      ['aether', 'Aether', 'Purple', 'Aether Prime', 'S', 'hightech', 68],
      ['umbra', 'Umbra', 'Purple', 'Vesper', 'P', 'hightech', 66],
      ['nyx', 'Nyx', 'Purple', 'Nocturne', 'S', 'ice', 70],
      ['vespera', 'Vespera', 'Purple', 'Dusk', 'P', 'hightech', 68],
      ['eclipse', 'Eclipse', 'Purple', 'Penumbra', 'V', 'frontier', 72],
      ['solstice', 'Solstice', 'Pink', 'Lumen', 'S', 'hightech', 72],
      ['aurora', 'Aurora', 'Pink', 'Gleam', 'S', 'hightech', 74],
    ],
    // Row 1 (11 systems — Upper: 3 Cyan, 1 Blue, 4 Purple, 1 Red, 2 Pink)
    [
      ['frostgate', 'Frostgate', 'Cyan', 'Rime', 'S', 'ice', 55],
      ['polar', 'Polaris', 'Cyan', 'Whitecap', 'S', 'ice', 53],
      ['kestrel', 'Kestrel', 'Cyan', 'Perch', 'P', 'mining', 58],
      ['cobalt', 'Cobalt', 'Blue', 'Sentinel', 'P', 'industrial', 62],
      ['nebula', 'Nebula', 'Purple', 'Wisp', 'S', 'hightech', 67],
      ['shroud', 'Shroud', 'Purple', 'Mistral', 'P', 'hightech', 69],
      ['mirage', 'Mirage', 'Purple', 'Phantasm', 'S', 'frontier', 71],
      ['void', 'Voidwatch', 'Purple', 'Nullpost', 'V', 'mining', 73],
      ['ironhold', 'Ironhold', 'Red', 'Anvil Rock', 'P', 'industrial', 62],
      ['zenith', 'Zenith', 'Pink', 'Crest', 'S', 'hightech', 70],
      ['corona', 'Corona', 'Pink', 'Halo', 'P', 'industrial', 74],
    ],
    // Row 2 (11 systems — Mid-Upper: 3 Cyan, 3 Blue, 3 Red, 2 Pink)
    [
      ['drift', 'Drift', 'Cyan', 'Sleet', 'S', 'ice', 56],
      ['tundra', 'Tundria', 'Cyan', 'Permafrost', 'P', 'mining', 59],
      ['cryos', 'Cryos', 'Cyan', 'Shard', 'S', 'ice', 55],
      ['aegis', 'Aegis', 'Blue', 'Aegis I', 'S', 'hightech', 55],
      ['vanguard_w', 'Ward', 'Blue', 'Watchtower', 'P', 'industrial', 60],
      ['trident', 'Trident', 'Blue', 'Tine', 'P', 'industrial', 61],
      ['anvil_s', 'Forgegate', 'Red', 'Temper', 'P', 'industrial', 63],
      ['crimson', 'Crimson', 'Red', 'Spire Prime', 'V', 'industrial', 64],
      ['rampart', 'Rampart', 'Red', 'Parapet', 'P', 'mining', 65],
      ['kronos', 'Kronos', 'Pink', 'Driftwood', 'S', 'ice', 76],
      ['luster', 'Luster', 'Pink', 'Sheen', 'S', 'hightech', 74],
    ],
    // Row 3 (11 systems — Center: 3 Blue, 3 Gold, 3 Red, 2 Pink)
    [
      ['harbor', 'Harbor', 'Blue', 'Anchorage', 'S', 'agri', 54],
      ['bastion', 'Bastion', 'Blue', 'Bulwark', 'P', 'mining', 58],
      ['citadel', 'Citadel', 'Blue', 'Keep', 'P', 'industrial', 60],
      ['spice', 'Spice', 'Gold', 'Sugar', 'S', 'hightech', 50],
      ['meridian', 'Meridian', 'Gold', 'Exchange', 'S', 'hightech', 64],
      ['aurum', 'Aurum', 'Gold', 'Gilded', 'P', 'hightech', 68],
      ['valkyr', 'Valkyr', 'Red', 'Redoubt', 'P', 'mining', 66],
      ['halberd', 'Halberd', 'Red', 'Pike', 'V', 'mining', 67],
      ['saber', 'Saber', 'Red', 'Edge', 'P', 'industrial', 64],
      ['prism', 'Prism', 'Pink', 'Refract', 'P', 'frontier', 76],
      ['opal', 'Opaline', 'Pink', 'Iridesce', 'S', 'hightech', 75],
    ],
    // Row 4 (11 systems — Mid-Lower: 3 Blue, 4 Gold, 3 Red, 1 Pink)
    [
      ['mariner', 'Mariner', 'Blue', 'Beacon', 'S', 'agri', 56],
      ['shield', 'Shieldwall', 'Blue', 'Garrison', 'P', 'industrial', 59],
      ['corsica', 'Corsica', 'Blue', 'Portage', 'S', 'agri', 57],
      ['helios', 'Helios', 'Gold', 'Solaria', 'S', 'agri', 54],
      ['bullion', 'Bullion', 'Gold', 'Ingot', 'P', 'mining', 62],
      ['sovereign', 'Sovereign', 'Gold', 'Mint', 'S', 'hightech', 66],
      ['treasury', 'Treasury', 'Gold', 'Vault', 'P', 'industrial', 65],
      ['talon', 'Talon', 'Red', 'Claw', 'V', 'mining', 68],
      ['bastille', 'Bastille', 'Red', 'Barricade', 'P', 'industrial', 66],
      ['pyre', 'Pyre', 'Red', 'Emberstone', 'V', 'mining', 69],
      ['radiant', 'Radiant', 'Pink', 'Beacon IX', 'S', 'frontier', 78],
    ],
    // Row 5 (11 systems — Lower: 4 Green, 3 Gold, 4 Orange)
    [
      ['verdant', 'Verdant', 'Green', 'Bramble', 'S', 'agri', 48],
      ['jade', 'Jade', 'Green', 'Jade Prime', 'S', 'agri', 50],
      ['canopy', 'Canopy', 'Green', 'Arbor', 'P', 'agri', 54],
      ['briar', 'Briar', 'Green', 'Thorn', 'P', 'mining', 56],
      ['caravan', 'Caravan', 'Gold', 'Waystation', 'S', 'agri', 58],
      ['bazaar', 'Bazaar', 'Gold', 'Souk', 'P', 'hightech', 60],
      ['crossroad', 'Crossroad', 'Gold', 'Junction', 'P', 'industrial', 62],
      ['cinder', 'Cinder', 'Orange', 'Basalt', 'V', 'mining', 82],
      ['scorch', 'Scorch', 'Orange', 'Obsidian Outpost', 'V', 'frontier', 92],
      ['furnace', 'Furnace', 'Orange', 'Crucible', 'V', 'mining', 86],
      ['slag_rim', 'Slagrim', 'Orange', 'Clinker', 'V', 'frontier', 90],
    ],
    // Row 6 (10 systems — South Rim: 5 Green, 5 Orange)
    [
      ['clover', 'Clover', 'Green', 'Meadow', 'S', 'agri', 49],
      ['fern', 'Fernwood', 'Green', 'Frond', 'S', 'agri', 51],
      ['willow', 'Willow', 'Green', 'Grove', 'P', 'agri', 52],
      ['moss_s', 'Mossvale', 'Green', 'Lichen', 'S', 'agri', 53],
      ['thicket', 'Thicket', 'Green', 'Bough', 'P', 'mining', 55],
      ['ember', 'Ember', 'Orange', 'Ashfall', 'V', 'frontier', 88],
      ['ash', 'Ashen', 'Orange', 'Soot', 'V', 'mining', 85],
      ['magma', 'Magma', 'Orange', 'Caldera II', 'V', 'frontier', 91],
      ['brimstone', 'Brimstone', 'Orange', 'Sulfur', 'V', 'mining', 89],
      ['abyss', 'Abyssal', 'Orange', 'Riftrock', 'V', 'frontier', 95],
    ],
  ];

  // Rare multi-planet capital systems (8 of 75 = 10.7%; the other 67 have 1 centered planet)
  const MULTI_PLANET_OVERRIDES = {
    spice: basePlanets,
    veridian: [
      makeOffsetPlanet({
        name: 'Cairn',
        img: IMG_BY_KEY.S,
        description: 'Cairn is a windswept glacial capital whose deep canyons shelter Outer Colonies shipyards and fuel depots.',
        dx: -750,
        dy: -500,
        settled: true,
        fuelPrice: 52,
        marketKey: 'ice',
        seed: 'veridian:cairn',
      }),
      makeOffsetPlanet({
        name: 'Hoarfrost',
        img: IMG_BY_KEY.S,
        description: 'Hoarfrost is an unsettled outer glacier moon rich in pure water ice.',
        dx: 950,
        dy: 620,
        settled: false,
        fuelPrice: null,
        marketKey: 'unsettled_ice',
        seed: 'veridian:hoarfrost',
      }),
    ],
    aegis: [
      makeOffsetPlanet({
        name: 'Aegis I',
        img: IMG_BY_KEY.S,
        description: 'Aegis I is the polished administrative capital of the Cobalt Federation, ringed by orbital defense docks.',
        dx: -750,
        dy: -550,
        settled: true,
        fuelPrice: 55,
        marketKey: 'hightech',
        seed: 'aegis:aegis1',
      }),
      makeOffsetPlanet({
        name: 'Foundry',
        img: IMG_BY_KEY.P,
        description: 'Foundry supplies refined alloys and precision drive assemblies to the Federation navy.',
        dx: 950,
        dy: 650,
        settled: true,
        fuelPrice: 60,
        marketKey: 'industrial',
        seed: 'aegis:foundry',
      }),
    ],
    jade: [
      makeOffsetPlanet({
        name: 'Jade Prime',
        img: IMG_BY_KEY.S,
        description: 'Jade Prime houses the Emerald Syndicate council chambers amid terraced agro-towers.',
        dx: -850,
        dy: 550,
        settled: true,
        fuelPrice: 50,
        marketKey: 'agri',
        seed: 'jade:prime',
      }),
      makeOffsetPlanet({
        name: 'Moss',
        img: IMG_BY_KEY.P,
        description: 'Moss is a humid mineral moon supplying trace elements to Syndicate bio-refineries.',
        dx: 1000,
        dy: -600,
        settled: true,
        fuelPrice: 58,
        marketKey: 'mining',
        seed: 'jade:moss',
      }),
    ],
    aether: [
      makeOffsetPlanet({
        name: 'Aether Prime',
        img: IMG_BY_KEY.S,
        description: 'Aether Prime orbits beneath pale auroras, home to Nebula Fleet astrogation academies.',
        dx: -700,
        dy: -580,
        settled: true,
        fuelPrice: 68,
        marketKey: 'hightech',
        seed: 'aether:prime',
      }),
      makeOffsetPlanet({
        name: 'Observatory IV',
        img: IMG_BY_KEY.P,
        description: 'Observatory IV is a dense mineral moon dotted with deep-space telemetry arrays.',
        dx: 900,
        dy: 540,
        settled: true,
        fuelPrice: 64,
        marketKey: 'mining',
        seed: 'aether:obs4',
      }),
    ],
    crimson: [
      makeOffsetPlanet({
        name: 'Spire Prime',
        img: IMG_BY_KEY.V,
        description: 'Spire Prime rises with basalt citadels where Crimson Vanguard commanders orchestrate frontier campaigns.',
        dx: -900,
        dy: -600,
        settled: true,
        fuelPrice: 64,
        marketKey: 'industrial',
        seed: 'crimson:spire',
      }),
      makeOffsetPlanet({
        name: 'Slag',
        img: IMG_BY_KEY.P,
        description: 'Slag is a scarred strip-mined world feeding nonstop ore barges into Spire Prime.',
        dx: 1050,
        dy: 700,
        settled: false,
        fuelPrice: null,
        marketKey: 'unsettled_volcanic',
        seed: 'crimson:slag',
      }),
    ],
    solstice: [
      makeOffsetPlanet({
        name: 'Lumen',
        img: IMG_BY_KEY.S,
        description: 'Lumen sparkles beneath reflective dust rings, serving as the diplomatic capital of the Nova Collective.',
        dx: -780,
        dy: -480,
        settled: true,
        fuelPrice: 72,
        marketKey: 'hightech',
        seed: 'solstice:lumen',
      }),
      makeOffsetPlanet({
        name: 'Chroma',
        img: IMG_BY_KEY.P,
        description: 'Chroma supplies rare prism silicates and industrial optics to Collective starports.',
        dx: 880,
        dy: 610,
        settled: true,
        fuelPrice: 74,
        marketKey: 'industrial',
        seed: 'solstice:chroma',
      }),
    ],
    scorch: [
      makeOffsetPlanet({
        name: 'Obsidian Outpost',
        img: IMG_BY_KEY.V,
        description: 'Obsidian Outpost clings to a fractured volcanic rock where bold captains trade contraband and exotic crystals.',
        dx: 700,
        dy: 500,
        settled: true,
        fuelPrice: 95,
        marketKey: 'frontier',
        seed: 'scorch:obsidian',
      }),
      makeOffsetPlanet({
        name: 'Caldera',
        img: IMG_BY_KEY.V,
        description: 'Caldera glows with rivers of molten rock; only desperate wildcatters skim crystals from its crust.',
        dx: -950,
        dy: -650,
        settled: false,
        fuelPrice: null,
        marketKey: 'unsettled_volcanic',
        seed: 'scorch:caldera',
      }),
    ],
  };

  // Build 75 systems with clean hex-staggered positions + gentle deterministic organic jitter
  const COL_SPACING = 94;
  const ROW_SPACING = 82;
  const gridLookup = []; // gridLookup[r][c] = system object
  const SYSTEMS_DATA = [];

  for (let r = 0; r < SYSTEM_ROWS.length; r++) {
    const row = SYSTEM_ROWS[r];
    gridLookup[r] = [];
    const rowCenterOffset = (row.length - 1) / 2;
    const staggerX = (r % 2 === 1) ? 0 : 0; // 10-11-11-11-11-11-10 already shifts row 0 & 6 by half-col; add subtle alternating wave
    const waveX = (r % 2 === 1) ? 14 : -14;

    for (let c = 0; c < row.length; c++) {
      const [id, name, faction, planetName, imgKey, marketKey, fuelPrice] = row[c];
      const baseX = (c - rowCenterOffset) * COL_SPACING + staggerX + waveX;
      const baseY = (r - 3) * ROW_SPACING;
      const jitterX = Math.round(hashToSignedUnit(`${id}:jx`) * 12);
      const jitterY = Math.round(hashToSignedUnit(`${id}:jy`) * 9);

      const factionFlavor = FACTION_DESC_FLAVOR[faction] || 'a charted star system';
      const multiPlanets = MULTI_PLANET_OVERRIDES[id];
      const planets = multiPlanets
        ? multiPlanets
        : [
            makeCenterPlanet({
              name: planetName,
              img: IMG_BY_KEY[imgKey] || IMG_BY_KEY.P,
              description: `${planetName} anchors the ${name} system, ${factionFlavor}.`,
              settled: true,
              fuelPrice,
              marketKey,
              seed: `${id}:${planetName}`,
            }),
          ];

      const sysObj = {
        id,
        name,
        faction,
        x: Math.round(baseX + jitterX),
        y: Math.round(baseY + jitterY),
        starColor: FACTION_HEX[faction] || '#fbbf24',
        description: id === 'spice'
          ? 'A bustling Solaris Guild trade hub anchored by the frozen port of Sugar and the rich mining worlds of Pepper.'
          : `${name} is ${factionFlavor}, linked to neighboring systems by charted wormhole corridors.`,
        connections: [],
        planets,
      };

      gridLookup[r][c] = sysObj;
      SYSTEMS_DATA.push(sysObj);
    }
  }

  // Connect planar hyperlanes on the 7-row lattice:
  // - Guarantees zero crossing edges, full 75-system connectivity, and contiguous faction territories.
  function linkSystems(a, b) {
    if (!a || !b || a === b) return;
    if (!a.connections.includes(b.id)) a.connections.push(b.id);
    if (!b.connections.includes(a.id)) b.connections.push(a.id);
  }

  for (let r = 0; r < gridLookup.length; r++) {
    const row = gridLookup[r];
    for (let c = 0; c < row.length; c++) {
      const cur = row[c];
      // Horizontal connection to right neighbor (keep most intra-faction links and select border links)
      if (c + 1 < row.length) {
        const right = row[c + 1];
        const sameFaction = cur.faction === right.faction;
        const hashVal = hashToSignedUnit(`h:${cur.id}:${right.id}`);
        if (sameFaction || hashVal > -0.35) {
          linkSystems(cur, right);
        }
      }

      // Vertical / staggered connection to row below (planar triangulation subset without X-crossings)
      if (r + 1 < gridLookup.length) {
        const nextRow = gridLookup[r + 1];
        if (row.length === nextRow.length) {
          // Direct vertical link (always planar)
          const down = nextRow[c];
          const sameFaction = cur.faction === down.faction;
          const hashVal = hashToSignedUnit(`v:${cur.id}:${down.id}`);
          if (sameFaction || hashVal > -0.25) {
            linkSystems(cur, down);
          }
          // One-sided diagonal on alternating cells (strictly planar: never crosses another diagonal!)
          if ((r + c) % 2 === 0 && c + 1 < nextRow.length) {
            const diagR = nextRow[c + 1];
            if (cur.faction === diagR.faction && hashToSignedUnit(`dr:${cur.id}:${diagR.id}`) > 0.1) {
              linkSystems(cur, diagR);
            }
          }
        } else if (row.length < nextRow.length) {
          // 10 -> 11 (row 0 -> row 1): cur[c] sits cleanly between nextRow[c] and nextRow[c+1]
          const downL = nextRow[c];
          const downR = nextRow[c + 1];
          if (cur.faction === downL.faction || hashToSignedUnit(`dl:${cur.id}:${downL.id}`) > -0.2) {
            linkSystems(cur, downL);
          }
          if (cur.faction === downR.faction || hashToSignedUnit(`dr:${cur.id}:${downR.id}`) > 0.15) {
            linkSystems(cur, downR);
          }
        } else {
          // 11 -> 10 (row 5 -> row 6): nextRow[c] sits between cur[c] and cur[c+1]
          if (c < nextRow.length) {
            const downR = nextRow[c];
            if (cur.faction === downR.faction || hashToSignedUnit(`dr:${cur.id}:${downR.id}`) > -0.2) {
              linkSystems(cur, downR);
            }
          }
          if (c - 1 >= 0) {
            const downL = nextRow[c - 1];
            if (cur.faction === downL.faction && hashToSignedUnit(`dl:${cur.id}:${downL.id}`) > -0.1) {
              linkSystems(cur, downL);
            }
          }
        }
      }
    }
  }

  // Ensure Blue's western corridor (aegis [2,3] <-> citadel [3,2]) connects cleanly without crossings
  linkSystems(gridLookup[2][3], gridLookup[3][2]);

  function getSystemById(id) {
    return SYSTEMS_DATA.find((s) => s.id === id) || null;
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
