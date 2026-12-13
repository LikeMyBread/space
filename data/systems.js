'use strict';

/**
 * Star system definitions (50 faction-controlled systems scattered organically
 * across 8 contiguous regional territories with natural rifts and chokepoints),
 * planar wormhole hyperlane topology, and deterministic wormhole positioning
 * (~10,000m in the direction of the connected system).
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

  const IMG_BY_KEY = {
    S: 'img/planets/Sugar.png',
    P: 'img/planets/Pepper.png',
    V: 'img/planets/Pepper2.png',
  };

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

  function hashToSignedUnit(seed) {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const norm = ((h >>> 0) % 10000) / 10000;
    return norm * 2 - 1;
  }

  function makeMarket(templateKey, seed) {
    const base = MARKET_TEMPLATES[templateKey] || MARKET_TEMPLATES.industrial;
    return base.map((item) => {
      const pctJitter = hashToSignedUnit(`${seed}:${item.goodId}`) * 0.1;
      return {
        goodId: item.goodId,
        price: Math.max(10, Math.round(item.price * (1 + pctJitter))),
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

  // Rare multi-planet capital systems (6 of 50 = 12%);
  // the remaining 44 systems (88%) have a single planet centered at (gw / 2, gh / 2).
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

  // 50 organically scattered star systems forming curved arms, natural rifts,
  // and 8 contiguous faction territories (6–7 systems per faction):
  //   Cyan   (Outer Colonies, NW arc)          : 6
  //   Blue   (Cobalt Federation, West cluster) : 7
  //   Green  (Emerald Syndicate, SW reach)     : 6
  //   Gold   (Solaris Guild, Central nexus)    : 7
  //   Purple (Nebula Fleet, North arc)         : 6
  //   Red    (Crimson Vanguard, East-Center)   : 6
  //   Pink   (Nova Collective, Far-East spur)  : 6
  //   Orange (Corsair Raiders, SE badlands)    : 6
  //
  // Entry: [id, name, faction, x, y, planetName, imgKey, marketKey, fuelPrice]
  const SYSTEM_SPECS = [
    // === OUTER COLONIES (Cyan — 6 systems, Northwest curved frontier) ===
    ['veridian', 'Veridian', 'Cyan', -470, -170, 'Cairn', 'S', 'ice', 52],
    ['borealis', 'Borealis', 'Cyan', -355, -245, 'Tundra', 'P', 'mining', 56],
    ['glacier', 'Glacier', 'Cyan', -215, -225, 'Flint Ice', 'S', 'ice', 54],
    ['frostgate', 'Frostgate', 'Cyan', -390, -85, 'Rime', 'S', 'ice', 55],
    ['drift', 'Drift', 'Cyan', -495, -25, 'Sleet', 'S', 'ice', 56],
    ['kestrel', 'Kestrel', 'Cyan', -285, -140, 'Perch', 'P', 'mining', 58],

    // === COBALT FEDERATION (Blue — 7 systems, West-Central cluster) ===
    ['cobalt', 'Cobalt', 'Blue', -170, -135, 'Sentinel', 'P', 'industrial', 62],
    ['aegis', 'Aegis', 'Blue', -255, -45, 'Aegis I', 'S', 'hightech', 55],
    ['harbor', 'Harbor', 'Blue', -410, 45, 'Anchorage', 'S', 'agri', 54],
    ['bastion', 'Bastion', 'Blue', -310, 60, 'Bulwark', 'P', 'mining', 58],
    ['citadel', 'Citadel', 'Blue', -190, 40, 'Keep', 'P', 'industrial', 60],
    ['trident', 'Trident', 'Blue', -135, -45, 'Tine', 'P', 'industrial', 61],
    ['mariner', 'Mariner', 'Blue', -255, 130, 'Beacon', 'S', 'agri', 56],

    // === EMERALD SYNDICATE (Green — 6 systems, Southwest curved reach) ===
    ['verdant', 'Verdant', 'Green', -465, 145, 'Bramble', 'S', 'agri', 48],
    ['clover', 'Clover', 'Green', -390, 235, 'Meadow', 'S', 'agri', 49],
    ['jade', 'Jade', 'Green', -315, 195, 'Jade Prime', 'S', 'agri', 50],
    ['willow', 'Willow', 'Green', -220, 250, 'Grove', 'P', 'agri', 52],
    ['canopy', 'Canopy', 'Green', -145, 185, 'Arbor', 'P', 'agri', 54],
    ['briar', 'Briar', 'Green', -85, 255, 'Thorn', 'P', 'mining', 56],

    // === SOLARIS GUILD (Gold — 7 systems, Central trade belt) ===
    ['spice', 'Spice', 'Gold', -85, 20, 'Sugar', 'S', 'hightech', 50],
    ['meridian', 'Meridian', 'Gold', -35, -75, 'Exchange', 'S', 'hightech', 64],
    ['aurum', 'Aurum', 'Gold', 35, -5, 'Gilded', 'P', 'hightech', 68],
    ['helios', 'Helios', 'Gold', -110, 105, 'Solaria', 'S', 'agri', 54],
    ['bullion', 'Bullion', 'Gold', -5, 100, 'Ingot', 'P', 'mining', 62],
    ['caravan', 'Caravan', 'Gold', -30, 185, 'Waystation', 'S', 'agri', 58],
    ['bazaar', 'Bazaar', 'Gold', 85, 95, 'Souk', 'P', 'hightech', 60],

    // === NEBULA FLEET (Purple — 6 systems, North-Central/Northeast arc) ===
    ['aether', 'Aether', 'Purple', -95, -205, 'Aether Prime', 'S', 'hightech', 68],
    ['nebula', 'Nebula', 'Purple', 20, -175, 'Wisp', 'S', 'hightech', 67],
    ['umbra', 'Umbra', 'Purple', 100, -245, 'Vesper', 'P', 'hightech', 66],
    ['shroud', 'Shroud', 'Purple', 155, -165, 'Mistral', 'P', 'hightech', 69],
    ['nyx', 'Nyx', 'Purple', 235, -240, 'Nocturne', 'S', 'ice', 70],
    ['void', 'Voidwatch', 'Purple', 270, -155, 'Nullpost', 'V', 'mining', 73],

    // === CRIMSON VANGUARD (Red — 6 systems, East-Central martial core) ===
    ['ironhold', 'Ironhold', 'Red', 90, -90, 'Anvil Rock', 'P', 'industrial', 62],
    ['crimson', 'Crimson', 'Red', 210, -75, 'Spire Prime', 'V', 'industrial', 64],
    ['valkyr', 'Valkyr', 'Red', 150, -5, 'Redoubt', 'P', 'mining', 66],
    ['rampart', 'Rampart', 'Red', 285, -35, 'Parapet', 'P', 'mining', 65],
    ['halberd', 'Halberd', 'Red', 240, 45, 'Pike', 'V', 'mining', 67],
    ['talon', 'Talon', 'Red', 165, 80, 'Claw', 'V', 'mining', 68],

    // === NOVA COLLECTIVE (Pink — 6 systems, Far-East nebula spur) ===
    ['solstice', 'Solstice', 'Pink', 375, -210, 'Lumen', 'S', 'hightech', 72],
    ['aurora', 'Aurora', 'Pink', 480, -145, 'Gleam', 'S', 'hightech', 74],
    ['zenith', 'Zenith', 'Pink', 385, -100, 'Crest', 'S', 'hightech', 70],
    ['kronos', 'Kronos', 'Pink', 485, -20, 'Driftwood', 'S', 'ice', 76],
    ['prism', 'Prism', 'Pink', 375, 20, 'Refract', 'P', 'frontier', 76],
    ['opal', 'Opaline', 'Pink', 465, 100, 'Iridesce', 'S', 'hightech', 75],

    // === CORSAIR RAIDERS (Orange — 6 systems, Southeast badlands) ===
    ['ember', 'Ember', 'Orange', 60, 215, 'Ashfall', 'V', 'frontier', 88],
    ['cinder', 'Cinder', 'Orange', 155, 175, 'Basalt', 'V', 'mining', 82],
    ['ash', 'Ashen', 'Orange', 245, 250, 'Soot', 'V', 'mining', 85],
    ['scorch', 'Scorch', 'Orange', 270, 150, 'Obsidian Outpost', 'V', 'frontier', 92],
    ['furnace', 'Furnace', 'Orange', 360, 125, 'Crucible', 'V', 'mining', 86],
    ['abyss', 'Abyssal', 'Orange', 400, 225, 'Riftrock', 'V', 'frontier', 95],
  ];

  // Hand-curated planar hyperlanes: natural corridors, rift chokepoints, and
  // contiguous faction territories with zero crossing edges.
  const HYPERLANE_PAIRS = [
    // Cyan (Northwest)
    ['veridian', 'borealis'],
    ['veridian', 'drift'],
    ['veridian', 'frostgate'],
    ['borealis', 'glacier'],
    ['borealis', 'kestrel'],
    ['glacier', 'kestrel'],
    ['frostgate', 'drift'],
    ['frostgate', 'kestrel'],

    // Cyan <-> Blue & Purple borders
    ['glacier', 'aether'],
    ['kestrel', 'cobalt'],
    ['frostgate', 'aegis'],
    ['drift', 'harbor'],

    // Blue (West-Center)
    ['cobalt', 'aegis'],
    ['cobalt', 'trident'],
    ['aegis', 'trident'],
    ['aegis', 'bastion'],
    ['aegis', 'citadel'],
    ['harbor', 'bastion'],
    ['bastion', 'citadel'],
    ['bastion', 'mariner'],
    ['citadel', 'mariner'],
    ['citadel', 'trident'],

    // Blue <-> Purple, Gold, Green borders
    ['cobalt', 'aether'],
    ['trident', 'meridian'],
    ['trident', 'spice'],
    ['citadel', 'spice'],
    ['harbor', 'verdant'],
    ['mariner', 'jade'],
    ['mariner', 'helios'],

    // Green (Southwest)
    ['verdant', 'clover'],
    ['verdant', 'jade'],
    ['clover', 'jade'],
    ['jade', 'willow'],
    ['jade', 'canopy'],
    ['willow', 'canopy'],
    ['willow', 'briar'],
    ['canopy', 'briar'],

    // Green <-> Gold & Orange borders
    ['canopy', 'helios'],
    ['canopy', 'caravan'],
    ['briar', 'caravan'],
    ['briar', 'ember'],

    // Gold (Central Trade Belt)
    ['spice', 'meridian'],
    ['spice', 'aurum'],
    ['spice', 'helios'],
    ['meridian', 'aurum'],
    ['helios', 'bullion'],
    ['helios', 'caravan'],
    ['aurum', 'bullion'],
    ['aurum', 'bazaar'],
    ['bullion', 'caravan'],
    ['bullion', 'bazaar'],

    // Gold <-> Purple, Red, Orange borders
    ['meridian', 'aether'],
    ['meridian', 'nebula'],
    ['meridian', 'ironhold'],
    ['aurum', 'valkyr'],
    ['caravan', 'ember'],
    ['bazaar', 'talon'],
    ['bazaar', 'cinder'],
    ['bazaar', 'ember'],

    // Purple (North Arc)
    ['aether', 'nebula'],
    ['nebula', 'umbra'],
    ['nebula', 'shroud'],
    ['umbra', 'shroud'],
    ['umbra', 'nyx'],
    ['shroud', 'nyx'],
    ['shroud', 'void'],
    ['nyx', 'void'],

    // Purple <-> Red & Pink borders
    ['nebula', 'ironhold'],
    ['shroud', 'ironhold'],
    ['shroud', 'crimson'],
    ['void', 'crimson'],
    ['nyx', 'solstice'],
    ['void', 'zenith'],

    // Red (East-Center)
    ['ironhold', 'crimson'],
    ['ironhold', 'valkyr'],
    ['crimson', 'valkyr'],
    ['crimson', 'rampart'],
    ['valkyr', 'halberd'],
    ['valkyr', 'talon'],
    ['rampart', 'halberd'],
    ['halberd', 'talon'],

    // Red <-> Pink & Orange borders
    ['rampart', 'zenith'],
    ['rampart', 'prism'],
    ['halberd', 'prism'],
    ['halberd', 'scorch'],
    ['talon', 'cinder'],
    ['talon', 'scorch'],

    // Pink (Far-East Spur)
    ['solstice', 'aurora'],
    ['solstice', 'zenith'],
    ['aurora', 'zenith'],
    ['aurora', 'kronos'],
    ['zenith', 'kronos'],
    ['zenith', 'prism'],
    ['kronos', 'prism'],
    ['kronos', 'opal'],
    ['prism', 'opal'],

    // Pink <-> Orange border
    ['prism', 'furnace'],
    ['opal', 'furnace'],
    ['opal', 'abyss'],

    // Orange (Southeast Badlands)
    ['ember', 'cinder'],
    ['ember', 'ash'],
    ['cinder', 'ash'],
    ['cinder', 'scorch'],
    ['ash', 'scorch'],
    ['ash', 'abyss'],
    ['scorch', 'furnace'],
    ['scorch', 'abyss'],
    ['furnace', 'abyss'],
  ];

  const SYSTEMS_DATA = [];
  const byId = new Map();

  for (let i = 0; i < SYSTEM_SPECS.length; i++) {
    const [id, name, faction, x, y, planetName, imgKey, marketKey, fuelPrice] = SYSTEM_SPECS[i];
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
      x,
      y,
      starColor: FACTION_HEX[faction] || '#fbbf24',
      description: id === 'spice'
        ? 'A bustling Solaris Guild trade hub anchored by the frozen port of Sugar and the rich mining worlds of Pepper.'
        : `${name} is ${factionFlavor}, linked to neighboring systems by charted wormhole corridors.`,
      connections: [],
      planets,
    };

    SYSTEMS_DATA.push(sysObj);
    byId.set(id, sysObj);
  }

  for (let i = 0; i < HYPERLANE_PAIRS.length; i++) {
    const [aId, bId] = HYPERLANE_PAIRS[i];
    const a = byId.get(aId);
    const b = byId.get(bId);
    if (!a || !b || a === b) continue;
    if (!a.connections.includes(bId)) a.connections.push(bId);
    if (!b.connections.includes(aId)) b.connections.push(aId);
  }

  function getSystemById(id) {
    return byId.get(id) || null;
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
