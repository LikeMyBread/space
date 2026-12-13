'use strict';

/**
 * Star system definitions (25 faction-controlled systems clustered into
 * contiguous regional territories), galaxy map coordinates, wormhole hyperlane
 * topology, and deterministic wormhole positioning (~10,000m in the direction
 * of the connected system).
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

  // Market archetype presets so every planet across all 25 systems has balanced trade opportunities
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

  function makeMarket(templateKey, priceDelta = 0) {
    const base = MARKET_TEMPLATES[templateKey] || MARKET_TEMPLATES.industrial;
    return base.map((item) => ({
      goodId: item.goodId,
      price: Math.max(10, item.price + priceDelta),
      quantity: item.quantity,
    }));
  }

  function makeCenterPlanet({ name, img, description, settled = true, fuelPrice = 60, marketKey = 'industrial', priceDelta = 0 }) {
    return {
      name,
      img,
      description,
      x: gw / 2,
      y: gh / 2,
      radius: 100,
      settled,
      fuelPrice: settled ? fuelPrice : null,
      market: makeMarket(marketKey, priceDelta),
    };
  }

  function makeOffsetPlanet({ name, img, description, dx, dy, settled = true, fuelPrice = 60, marketKey = 'industrial', priceDelta = 0 }) {
    return {
      name,
      img,
      description,
      x: gw / 2 + dx,
      y: gh / 2 + dy,
      radius: 100,
      settled,
      fuelPrice: settled ? fuelPrice : null,
      market: makeMarket(marketKey, priceDelta),
    };
  }

  const DEFAULT_SYSTEM_ID = 'spice';

  // 25 star systems grouped into 8 contiguous faction territories:
  // - Cyan   (Outer Colonies)     : Northwest Rim (3 systems)
  // - Blue   (Cobalt Federation)  : West-Center (3 systems)
  // - Gold   (Solaris Guild)      : Central Trade Belt (4 systems, incl. Spice)
  // - Green  (Emerald Syndicate)  : Southwest (3 systems)
  // - Purple (Nebula Fleet)       : North Rim (3 systems)
  // - Red    (Crimson Vanguard)   : East-Center (3 systems)
  // - Pink   (Nova Collective)    : Far-East Frontier (3 systems)
  // - Orange (Corsair Raiders)    : Southeast Badlands (3 systems)
  // 20 systems have a single planet centered at (gw/2, gh/2); 5 rare systems have multiple planets.
  const SYSTEMS_DATA = [
    // ==================== OUTER COLONIES (Cyan — Northwest) ====================
    {
      id: 'veridian',
      name: 'Veridian Drift',
      faction: 'Cyan',
      x: -295,
      y: -135,
      starColor: FACTION_HEX.Cyan,
      description: 'A quiet glacial frontier on the outer northwestern rim, favored by long-range scouts and ice haulers.',
      connections: ['frostgate', 'borealis'],
      planets: [
        makeCenterPlanet({
          name: 'Cairn',
          img: 'img/planets/Sugar.png',
          description: 'Cairn is a windswept glacial world whose deep canyons shelter Outer Colonies fuel depots and ice-mining rigs.',
          settled: true,
          fuelPrice: 52,
          marketKey: 'ice',
        }),
      ],
    },
    {
      id: 'frostgate',
      name: 'Frostgate',
      faction: 'Cyan',
      x: -290,
      y: -25,
      starColor: FACTION_HEX.Cyan,
      description: 'An icy customs waypoint linking the Outer Colonies heartland to Cobalt Federation trade lanes.',
      connections: ['veridian', 'borealis', 'aegis'],
      planets: [
        makeCenterPlanet({
          name: 'Rime',
          img: 'img/planets/Sugar.png',
          description: 'Rime gleams beneath crystalline glaciers and orbital relay towers guiding convoys along the western frontier.',
          settled: true,
          fuelPrice: 55,
          marketKey: 'ice',
          priceDelta: 4,
        }),
      ],
    },
    {
      id: 'borealis',
      name: 'Borealis',
      faction: 'Cyan',
      x: -205,
      y: -140,
      starColor: FACTION_HEX.Cyan,
      description: 'An aurora-lit colonial hub on the northern rim, exporting harvested volatiles and frontier ore.',
      connections: ['veridian', 'frostgate', 'cobalt'],
      planets: [
        makeCenterPlanet({
          name: 'Tundra',
          img: 'img/planets/Pepper.png',
          description: 'Tundra hosts dome-covered frontier townships built over geothermal vents beneath brilliant polar auroras.',
          settled: true,
          fuelPrice: 58,
          marketKey: 'mining',
          priceDelta: -4,
        }),
      ],
    },

    // ==================== COBALT FEDERATION (Blue — West-Center) ====================
    {
      id: 'aegis',
      name: 'Aegis Prime',
      faction: 'Blue',
      x: -175,
      y: -45,
      starColor: FACTION_HEX.Blue,
      description: 'The fortified seat of the Cobalt Federation, anchored by twin worlds of shipyards and fleet academies.',
      connections: ['frostgate', 'cobalt', 'bastion', 'spice'],
      planets: [
        makeOffsetPlanet({
          name: 'Aegis I',
          img: 'img/planets/Sugar.png',
          description: 'Aegis I is the polished administrative capital of the Cobalt Federation, ringed by orbital defense docks.',
          dx: -750,
          dy: -550,
          settled: true,
          fuelPrice: 55,
          marketKey: 'hightech',
        }),
        makeOffsetPlanet({
          name: 'Foundry',
          img: 'img/planets/Pepper.png',
          description: 'Foundry supplies refined alloys and precision drive assemblies to the Federation navy.',
          dx: 950,
          dy: 650,
          settled: true,
          fuelPrice: 60,
          marketKey: 'industrial',
        }),
      ],
    },
    {
      id: 'cobalt',
      name: 'Cobalt Reach',
      faction: 'Blue',
      x: -105,
      y: -110,
      starColor: FACTION_HEX.Blue,
      description: 'A bustling Federation patrol corridor watching the northern border toward Nebula Fleet space.',
      connections: ['borealis', 'aegis', 'aether', 'meridian'],
      planets: [
        makeCenterPlanet({
          name: 'Sentinel',
          img: 'img/planets/Pepper.png',
          description: 'Sentinel is a heavily monitored rocky world serving as a logistics base for northern Federation fleets.',
          settled: true,
          fuelPrice: 62,
          marketKey: 'industrial',
          priceDelta: 5,
        }),
      ],
    },
    {
      id: 'bastion',
      name: 'Bastion',
      faction: 'Blue',
      x: -195,
      y: 55,
      starColor: FACTION_HEX.Blue,
      description: 'A southern Federation garrison system bridging Cobalt space with the Emerald Syndicate and Spice.',
      connections: ['aegis', 'spice', 'verdant', 'jade'],
      planets: [
        makeCenterPlanet({
          name: 'Bulwark',
          img: 'img/planets/Pepper.png',
          description: 'Bulwark is a high-gravity armored world whose subterranean hangars refit convoy escorts.',
          settled: true,
          fuelPrice: 58,
          marketKey: 'mining',
          priceDelta: 6,
        }),
      ],
    },

    // ==================== SOLARIS GUILD (Gold — Central Trade Belt) ====================
    {
      id: 'spice',
      name: 'Spice',
      faction: 'Gold',
      x: -75,
      y: 15,
      starColor: FACTION_HEX.Gold,
      description: 'A bustling Solaris Guild trade hub anchored by the frozen port of Sugar and the rich mining worlds of Pepper.',
      connections: ['aegis', 'bastion', 'meridian', 'aurum', 'helios'],
      planets: basePlanets,
    },
    {
      id: 'meridian',
      name: 'Meridian',
      faction: 'Gold',
      x: -5,
      y: -45,
      starColor: FACTION_HEX.Gold,
      description: 'A central clearinghouse along the core crossroads, where merchants from four empires exchange cargo.',
      connections: ['cobalt', 'spice', 'aether', 'ironhold', 'aurum'],
      planets: [
        makeCenterPlanet({
          name: 'Exchange',
          img: 'img/planets/Sugar.png',
          description: 'Exchange is a gleaming commercial world run by Solaris Guild factors, bustling with bulk freighters.',
          settled: true,
          fuelPrice: 64,
          marketKey: 'hightech',
          priceDelta: -8,
        }),
      ],
    },
    {
      id: 'aurum',
      name: 'Aurum',
      faction: 'Gold',
      x: 15,
      y: 25,
      starColor: FACTION_HEX.Gold,
      description: 'The golden banking capital of the Solaris Guild, radiating mercantile convoys in every direction.',
      connections: ['spice', 'meridian', 'valkyr', 'cinder'],
      planets: [
        makeCenterPlanet({
          name: 'Gilded',
          img: 'img/planets/Pepper.png',
          description: 'Gilded sits beneath golden dust clouds, home to the Guild vault complexes and luxury markets.',
          settled: true,
          fuelPrice: 68,
          marketKey: 'hightech',
          priceDelta: 10,
        }),
      ],
    },
    {
      id: 'helios',
      name: 'Helios',
      faction: 'Gold',
      x: -90,
      y: 95,
      starColor: FACTION_HEX.Gold,
      description: 'A sun-drenched southern trade station linking Solaris routes to Emerald agriculture and the Ember Rift.',
      connections: ['spice', 'jade', 'canopy', 'ember'],
      planets: [
        makeCenterPlanet({
          name: 'Solaria',
          img: 'img/planets/Sugar.png',
          description: 'Solaria harvests abundant solar energy to power hydroponic trade depots for south-bound freighters.',
          settled: true,
          fuelPrice: 54,
          marketKey: 'agri',
          priceDelta: 5,
        }),
      ],
    },

    // ==================== EMERALD SYNDICATE (Green — Southwest) ====================
    {
      id: 'verdant',
      name: 'Verdant',
      faction: 'Green',
      x: -275,
      y: 130,
      starColor: FACTION_HEX.Green,
      description: 'A lush southwestern breadbasket system controlled by the Emerald Syndicate.',
      connections: ['bastion', 'jade'],
      planets: [
        makeCenterPlanet({
          name: 'Bramble',
          img: 'img/planets/Sugar.png',
          description: 'Bramble is blanketed in biodome orchards and pharmaceutical labs supplying half the western galaxy.',
          settled: true,
          fuelPrice: 48,
          marketKey: 'agri',
          priceDelta: -5,
        }),
      ],
    },
    {
      id: 'jade',
      name: 'Jade Hollow',
      faction: 'Green',
      x: -180,
      y: 145,
      starColor: FACTION_HEX.Green,
      description: 'The prosperous dual-world heart of the Emerald Syndicate, famous for botanical medicine and discreet brokers.',
      connections: ['bastion', 'verdant', 'helios', 'canopy'],
      planets: [
        makeOffsetPlanet({
          name: 'Jade Prime',
          img: 'img/planets/Sugar.png',
          description: 'Jade Prime houses the Syndicate council chambers amid terraced emerald agro-towers.',
          dx: -850,
          dy: 550,
          settled: true,
          fuelPrice: 50,
          marketKey: 'agri',
        }),
        makeOffsetPlanet({
          name: 'Moss',
          img: 'img/planets/Pepper.png',
          description: 'Moss is a humid mineral moon supplying trace elements to Syndicate bio-refineries.',
          dx: 1000,
          dy: -600,
          settled: true,
          fuelPrice: 58,
          marketKey: 'mining',
        }),
      ],
    },
    {
      id: 'canopy',
      name: 'Canopy',
      faction: 'Green',
      x: -80,
      y: 160,
      starColor: FACTION_HEX.Green,
      description: 'An eastern Syndicate border post standing watch against Corsair Raider incursions from Ember Rift.',
      connections: ['jade', 'helios', 'ember'],
      planets: [
        makeCenterPlanet({
          name: 'Arbor',
          img: 'img/planets/Pepper.png',
          description: 'Arbor is a forested frontier colony whose fortified orbital ring screens incoming southern traffic.',
          settled: true,
          fuelPrice: 56,
          marketKey: 'agri',
          priceDelta: 8,
        }),
      ],
    },

    // ==================== NEBULA FLEET (Purple — North Rim) ====================
    {
      id: 'aether',
      name: 'Aether Reach',
      faction: 'Purple',
      x: -5,
      y: -145,
      starColor: FACTION_HEX.Purple,
      description: 'An astral Nebula Fleet crossroads known for unusually stable spacetime currents and deep-space observatories.',
      connections: ['cobalt', 'meridian', 'umbra'],
      planets: [
        makeCenterPlanet({
          name: 'Aether Prime',
          img: 'img/planets/Sugar.png',
          description: 'Aether Prime orbits beneath pale auroras caused by nearby wormhole radiation. Its orbital observatories chart shifting transit corridors.',
          settled: true,
          fuelPrice: 68,
          marketKey: 'hightech',
        }),
      ],
    },
    {
      id: 'umbra',
      name: 'Umbra Veil',
      faction: 'Purple',
      x: 95,
      y: -150,
      starColor: FACTION_HEX.Purple,
      description: 'A shadowed nebula sanctuary housing the covert shipyards and research vaults of the Nebula Fleet.',
      connections: ['aether', 'nyx', 'ironhold', 'crimson'],
      planets: [
        makeCenterPlanet({
          name: 'Vesper',
          img: 'img/planets/Pepper.png',
          description: 'Vesper is shrouded in ionized dust clouds that conceal Nebula Fleet sensor arrays and dark-matter labs.',
          settled: true,
          fuelPrice: 65,
          marketKey: 'hightech',
          priceDelta: -4,
        }),
      ],
    },
    {
      id: 'nyx',
      name: 'Nyx',
      faction: 'Purple',
      x: 195,
      y: -140,
      starColor: FACTION_HEX.Purple,
      description: 'A serene northeastern border system linking the Nebula Fleet with their Nova Collective allies.',
      connections: ['umbra', 'solstice'],
      planets: [
        makeCenterPlanet({
          name: 'Nocturne',
          img: 'img/planets/Sugar.png',
          description: 'Nocturne orbits a dim violet star, supplying rare cryogenics and optical components to allied fleets.',
          settled: true,
          fuelPrice: 70,
          marketKey: 'ice',
          priceDelta: 8,
        }),
      ],
    },

    // ==================== CRIMSON VANGUARD (Red — East-Center) ====================
    {
      id: 'ironhold',
      name: 'Ironhold',
      faction: 'Red',
      x: 80,
      y: -65,
      starColor: FACTION_HEX.Red,
      description: 'A bristling Crimson Vanguard forward staging system facing the central trade belt.',
      connections: ['meridian', 'umbra', 'crimson', 'valkyr'],
      planets: [
        makeCenterPlanet({
          name: 'Anvil Rock',
          img: 'img/planets/Pepper.png',
          description: 'Anvil Rock is an ore-heavy fortress world whose surface foundries forge Vanguard armor plating.',
          settled: true,
          fuelPrice: 62,
          marketKey: 'industrial',
          priceDelta: -6,
        }),
      ],
    },
    {
      id: 'crimson',
      name: 'Crimson Spire',
      faction: 'Red',
      x: 170,
      y: -50,
      starColor: FACTION_HEX.Red,
      description: 'The twin-world martial capital of the Crimson Vanguard, dominated by heavy drydocks and slag refineries.',
      connections: ['ironhold', 'umbra', 'valkyr', 'solstice', 'kronos'],
      planets: [
        makeOffsetPlanet({
          name: 'Spire Prime',
          img: 'img/planets/Pepper2.png',
          description: 'Spire Prime rises with towering basalt citadels where Vanguard commanders orchestrate frontier campaigns.',
          dx: -900,
          dy: -600,
          settled: true,
          fuelPrice: 64,
          marketKey: 'industrial',
        }),
        makeOffsetPlanet({
          name: 'Slag',
          img: 'img/planets/Pepper.png',
          description: 'Slag is a scarred strip-mined world feeding nonstop ore barges into Spire Prime.',
          dx: 1050,
          dy: 700,
          settled: false,
          fuelPrice: null,
          marketKey: 'unsettled_volcanic',
        }),
      ],
    },
    {
      id: 'valkyr',
      name: 'Valkyr',
      faction: 'Red',
      x: 115,
      y: 20,
      starColor: FACTION_HEX.Red,
      description: 'A contested southern Vanguard patrol hub guarding the approach from Corsair Raider badlands.',
      connections: ['aurum', 'ironhold', 'crimson', 'cinder'],
      planets: [
        makeCenterPlanet({
          name: 'Redoubt',
          img: 'img/planets/Pepper.png',
          description: 'Redoubt is an austere military fuel depot frequented by Vanguard strike wings.',
          settled: true,
          fuelPrice: 66,
          marketKey: 'mining',
          priceDelta: 4,
        }),
      ],
    },

    // ==================== NOVA COLLECTIVE (Pink — Far-East Frontier) ====================
    {
      id: 'solstice',
      name: 'Solstice',
      faction: 'Pink',
      x: 280,
      y: -90,
      starColor: FACTION_HEX.Pink,
      description: 'A luminous northeastern collective colony celebrated for experimental optics and diplomatic salons.',
      connections: ['nyx', 'crimson', 'kronos'],
      planets: [
        makeCenterPlanet({
          name: 'Lumen',
          img: 'img/planets/Sugar.png',
          description: 'Lumen sparkles beneath rings of reflective dust, home to Nova Collective synth-crystal artisans.',
          settled: true,
          fuelPrice: 72,
          marketKey: 'hightech',
          priceDelta: 6,
        }),
      ],
    },
    {
      id: 'kronos',
      name: 'Kronos Gate',
      faction: 'Pink',
      x: 285,
      y: 5,
      starColor: FACTION_HEX.Pink,
      description: 'A remote eastern deep-space terminus administered by the Nova Collective at the edge of charted space.',
      connections: ['solstice', 'crimson', 'prism'],
      planets: [
        makeCenterPlanet({
          name: 'Driftwood',
          img: 'img/planets/Sugar.png',
          description: 'Driftwood is a solitary ice-sheathed world whose quiet refueling station anchors the far eastern rim.',
          settled: true,
          fuelPrice: 78,
          marketKey: 'ice',
          priceDelta: 6,
        }),
      ],
    },
    {
      id: 'prism',
      name: 'Prism',
      faction: 'Pink',
      x: 265,
      y: 95,
      starColor: FACTION_HEX.Pink,
      description: 'A southeastern Collective frontier outpost watching the raider-infested approaches of Scorch and Cinder.',
      connections: ['kronos', 'cinder', 'scorch'],
      planets: [
        makeCenterPlanet({
          name: 'Refract',
          img: 'img/planets/Pepper.png',
          description: 'Refract is a crystalline canyon world whose shielded starport trades high-tech gear for frontier minerals.',
          settled: true,
          fuelPrice: 76,
          marketKey: 'frontier',
          priceDelta: -5,
        }),
      ],
    },

    // ==================== CORSAIR RAIDERS (Orange — Southeast Badlands) ====================
    {
      id: 'cinder',
      name: 'Cinder Forge',
      faction: 'Orange',
      x: 105,
      y: 105,
      starColor: FACTION_HEX.Orange,
      description: 'A scorched industrial system seized by Corsair Raiders, prized for volcanic heavy alloys and black-market salvage.',
      connections: ['aurum', 'valkyr', 'prism', 'ember', 'scorch'],
      planets: [
        makeCenterPlanet({
          name: 'Basalt',
          img: 'img/planets/Pepper2.png',
          description: 'Basalt is a dark volcanic forge world where raider shipwrights temper heavy hull plating and strip captured hulls.',
          settled: true,
          fuelPrice: 82,
          marketKey: 'mining',
          priceDelta: -6,
        }),
      ],
    },
    {
      id: 'ember',
      name: 'Ember Rift',
      faction: 'Orange',
      x: 20,
      y: 155,
      starColor: FACTION_HEX.Orange,
      description: 'A hazardous southern rift frequented by smugglers and Corsair ambush squadrons.',
      connections: ['helios', 'canopy', 'cinder', 'scorch'],
      planets: [
        makeCenterPlanet({
          name: 'Ashfall',
          img: 'img/planets/Pepper2.png',
          description: 'Ashfall smolders beneath ash-choked skies; independent captains dock quickly for cheap ore and rare crystals.',
          settled: true,
          fuelPrice: 88,
          marketKey: 'frontier',
        }),
      ],
    },
    {
      id: 'scorch',
      name: 'Scorch',
      faction: 'Orange',
      x: 185,
      y: 145,
      starColor: FACTION_HEX.Orange,
      description: 'The notorious twin-world stronghold of the Corsair Raiders, hidden deep in the southeastern badlands.',
      connections: ['cinder', 'ember', 'prism'],
      planets: [
        makeOffsetPlanet({
          name: 'Obsidian Outpost',
          img: 'img/planets/Pepper2.png',
          description: 'Obsidian Outpost clings to a fractured volcanic rock where bold captains trade contraband and exotic crystals.',
          dx: 700,
          dy: 500,
          settled: true,
          fuelPrice: 95,
          marketKey: 'frontier',
          priceDelta: 8,
        }),
        makeOffsetPlanet({
          name: 'Caldera',
          img: 'img/planets/Pepper2.png',
          description: 'Caldera glows with rivers of molten rock; only desperate wildcatters skim crystals from its crust.',
          dx: -950,
          dy: -650,
          settled: false,
          fuelPrice: null,
          marketKey: 'unsettled_volcanic',
        }),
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
