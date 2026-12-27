'use strict';

/**
 * Star system definitions (95 total systems: 70 settled faction-controlled systems
 * across 8 contiguous regional territories plus 25 empty unclaimed systems),
 * positioned nearly equidistant across the map so core density is expressed
 * through abundant wormholes and few empty systems while outer rim worlds
 * are inhabited, sparsely connected (1-2 wormholes), and ringed/separated
 * by inward empty transit systems, plus deterministic wormhole positioning (~10,000m in the direction of the connected system).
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

  let goodsById = (typeof GOODS_BY_ID !== 'undefined' && GOODS_BY_ID)
    ? GOODS_BY_ID
    : ((typeof globalThis !== 'undefined' && globalThis.GOODS_BY_ID) ? globalThis.GOODS_BY_ID : null);
  let industriesById = (typeof INDUSTRIES_BY_ID !== 'undefined' && INDUSTRIES_BY_ID)
    ? INDUSTRIES_BY_ID
    : ((typeof globalThis !== 'undefined' && globalThis.INDUSTRIES_BY_ID) ? globalThis.INDUSTRIES_BY_ID : null);
  let consumerGoodIds = (typeof CONSUMER_GOOD_IDS !== 'undefined' && Array.isArray(CONSUMER_GOOD_IDS))
    ? CONSUMER_GOOD_IDS
    : ((typeof globalThis !== 'undefined' && Array.isArray(globalThis.CONSUMER_GOOD_IDS)) ? globalThis.CONSUMER_GOOD_IDS : null);

  if ((!goodsById || !industriesById) && typeof require !== 'undefined') {
    try {
      const gMod = require('./goods.js');
      if (gMod) {
        if (!goodsById && gMod.GOODS_BY_ID) goodsById = gMod.GOODS_BY_ID;
        if (!industriesById && gMod.INDUSTRIES_BY_ID) industriesById = gMod.INDUSTRIES_BY_ID;
        if (!consumerGoodIds && Array.isArray(gMod.CONSUMER_GOOD_IDS)) consumerGoodIds = gMod.CONSUMER_GOOD_IDS;
      }
    } catch (e) {
      // ignore
    }
  }
  if (!goodsById) goodsById = {};
  if (!industriesById) industriesById = {};
  if (!consumerGoodIds) consumerGoodIds = ['water_ice', 'food', 'household_goods', 'electronics', 'medical', 'luxury_goods'];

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

  const EMPTY_STAR_COLOR = '#64748b';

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

  function makeMarket(templateKey, seed, industryId = null, population = 1200, settled = true) {
    const base = MARKET_TEMPLATES[templateKey] || MARKET_TEMPLATES.industrial;
    const byGood = new Map();
    for (let i = 0; i < base.length; i++) {
      const item = base[i];
      const pctJitter = hashToSignedUnit(`${seed}:${item.goodId}`) * 0.1;
      byGood.set(item.goodId, {
        goodId: item.goodId,
        price: Math.max(10, Math.round(item.price * (1 + pctJitter))),
        quantity: item.quantity,
      });
    }

    // Ensure every settled planet stocks all 6 core consumer goods
    if (settled) {
      for (let i = 0; i < consumerGoodIds.length; i++) {
        const gId = consumerGoodIds[i];
        if (!byGood.has(gId)) {
          const g = goodsById[gId];
          const baseP = g && g.basePrice ? g.basePrice : 100;
          const pctJitter = hashToSignedUnit(`${seed}:cons:${gId}`) * 0.1;
          const dailyUnits = (g && g.unitMass > 0 && g.dailyConsumptionKgPerPerson > 0)
            ? Math.max(1, Math.round((population * g.dailyConsumptionKgPerPerson) / g.unitMass))
            : 4;
          byGood.set(gId, {
            goodId: gId,
            price: Math.max(10, Math.round(baseP * (1.05 + pctJitter))),
            quantity: Math.max(4, dailyUnits * 2),
          });
        }
      }
    }

    // Tailor local supply & demand around the planet's single industry
    const ind = industryId ? industriesById[industryId] : null;
    if (ind) {
      const batches = Math.max(1, Math.round((population * (ind.batchesPer1000Pop || 10)) / 1000));
      const outGood = goodsById[ind.outputGoodId];
      if (outGood) {
        const outBaseP = outGood.basePrice || 100;
        const jitter = hashToSignedUnit(`${seed}:out:${ind.outputGoodId}`) * 0.06;
        const outQty = Math.max(15, batches * (ind.outputQuantity || 1) * 3);
        const existingOut = byGood.get(ind.outputGoodId);
        byGood.set(ind.outputGoodId, {
          goodId: ind.outputGoodId,
          price: Math.max(10, Math.round(outBaseP * (0.76 + jitter))),
          quantity: existingOut ? Math.max(existingOut.quantity, outQty) : outQty,
        });
      }
      if (Array.isArray(ind.inputs)) {
        for (let i = 0; i < ind.inputs.length; i++) {
          const inp = ind.inputs[i];
          const inGood = goodsById[inp.goodId];
          if (!inGood) continue;
          const inBaseP = inGood.basePrice || 100;
          const jitter = hashToSignedUnit(`${seed}:in:${inp.goodId}`) * 0.06;
          const startStock = Math.max(4, batches * inp.quantity * 2);
          byGood.set(inp.goodId, {
            goodId: inp.goodId,
            price: Math.max(10, Math.round(inBaseP * (1.16 + jitter))),
            quantity: startStock,
          });
        }
      }
    }

    return Array.from(byGood.values());
  }

  function makeCenterPlanet({ name, img, description, settled = true, population = 1400, industry = 'mining', fuelPrice = 60, marketKey = 'industrial', seed = name }) {
    return {
      name,
      img,
      description,
      x: gw / 2,
      y: gh / 2,
      radius: 100,
      settled,
      population,
      industry,
      fuelPrice: settled ? fuelPrice : null,
      market: makeMarket(marketKey, seed, industry, population, settled),
    };
  }

  function makeOffsetPlanet({ name, img, description, dx, dy, settled = true, population = 1400, industry = 'mining', fuelPrice = 60, marketKey = 'industrial', seed = name }) {
    return {
      name,
      img,
      description,
      x: gw / 2 + dx,
      y: gh / 2 + dy,
      radius: 100,
      settled,
      population,
      industry,
      fuelPrice: settled ? fuelPrice : null,
      market: makeMarket(marketKey, seed, industry, population, settled),
    };
  }

  const DEFAULT_SYSTEM_ID = 'spice';

  // Rare multi-planet capital systems (6 of 70 settled systems);
  // the remaining 64 settled systems have a single planet centered at (gw / 2, gh / 2).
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
        population: 3100,
        industry: 'ice_harvesting',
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
        population: 220,
        industry: 'ice_harvesting',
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
        population: 4600,
        industry: 'electronics_manufacturing',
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
        population: 2400,
        industry: 'smelting',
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
        population: 4200,
        industry: 'farming',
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
        population: 1500,
        industry: 'bio_harvesting',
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
        population: 4400,
        industry: 'heavy_manufacturing',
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
        population: 320,
        industry: 'mining',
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
        population: 1100,
        industry: 'luxury_manufacturing',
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
        population: 240,
        industry: 'crystal_mining',
        fuelPrice: null,
        marketKey: 'unsettled_volcanic',
        seed: 'scorch:caldera',
      }),
    ],
  };

  // Single-industry & population assignment for all 64 single-planet settled systems so every one
  // of the 14 supply-chain industries is well represented across faction territories and near Spice.
  const SYSTEM_INDUSTRY_OVERRIDES = {
    // Cyan (ice & extraction)
    borealis: { industry: 'silicate_mining', population: 1350 },
    glacier: { industry: 'ice_harvesting', population: 1100 },
    frostgate: { industry: 'ice_harvesting', population: 1450 },
    drift: { industry: 'ice_harvesting', population: 850 },
    kestrel: { industry: 'mining', population: 1600 },
    permafrost: { industry: 'ice_harvesting', population: 1050 },
    whiteout: { industry: 'silicate_mining', population: 950 },
    icefall: { industry: 'mining', population: 1150 },
    // Blue (balanced industrial/tech/agri federation)
    cobalt: { industry: 'smelting', population: 2400 },
    harbor: { industry: 'farming', population: 2100 },
    bastion: { industry: 'silicate_mining', population: 1750 },
    citadel: { industry: 'heavy_manufacturing', population: 2600 },
    trident: { industry: 'consumer_manufacturing', population: 2300 },
    mariner: { industry: 'bio_harvesting', population: 1650 },
    anchor: { industry: 'heavy_manufacturing', population: 2200 },
    pelagic: { industry: 'farming', population: 1800 },
    // Green (agriculture, bio-polymers, & pharmaceuticals)
    verdant: { industry: 'farming', population: 2700 },
    clover: { industry: 'farming', population: 2200 },
    willow: { industry: 'bio_harvesting', population: 1950 },
    canopy: { industry: 'bio_harvesting', population: 2100 },
    briar: { industry: 'chemical_refining', population: 1700 },
    fern: { industry: 'pharmaceuticals', population: 1850 },
    thicket: { industry: 'bio_harvesting', population: 1550 },
    orchard: { industry: 'farming', population: 1900 },
    // Gold (central trade, refining, consumer goods, luxury)
    meridian: { industry: 'consumer_manufacturing', population: 3400 },
    aurum: { industry: 'luxury_manufacturing', population: 3100 },
    helios: { industry: 'farming', population: 2500 },
    bullion: { industry: 'smelting', population: 2200 },
    caravan: { industry: 'bio_harvesting', population: 1850 },
    bazaar: { industry: 'electronics_manufacturing', population: 2900 },
    mint: { industry: 'smelting', population: 2600 },
    ledger: { industry: 'consumer_manufacturing', population: 2400 },
    // Purple (chemicals, semiconductors, pharmaceuticals, electronics)
    aether: { industry: 'semiconductors', population: 2800 },
    nebula: { industry: 'pharmaceuticals', population: 2400 },
    umbra: { industry: 'chemical_refining', population: 2100 },
    shroud: { industry: 'electronics_manufacturing', population: 2250 },
    nyx: { industry: 'ice_harvesting', population: 1200 },
    void: { industry: 'silicate_mining', population: 1150 },
    wraith: { industry: 'chemical_refining', population: 1750 },
    veil: { industry: 'semiconductors', population: 1950 },
    eclipse: { industry: 'pharmaceuticals', population: 1600 },
    // Red (ore, smelting, heavy manufacturing, consumer assembly)
    ironhold: { industry: 'smelting', population: 2750 },
    valkyr: { industry: 'mining', population: 2050 },
    rampart: { industry: 'mining', population: 1900 },
    halberd: { industry: 'consumer_manufacturing', population: 2150 },
    talon: { industry: 'silicate_mining', population: 1550 },
    anvil: { industry: 'smelting', population: 2500 },
    glaive: { industry: 'heavy_manufacturing', population: 1950 },
    bulwark: { industry: 'mining', population: 1850 },
    // Pink (semiconductors, pharmaceuticals, luxury, electronics)
    solstice: { industry: 'semiconductors', population: 2600 },
    aurora: { industry: 'luxury_manufacturing', population: 2900 },
    zenith: { industry: 'pharmaceuticals', population: 2350 },
    kronos: { industry: 'ice_harvesting', population: 1300 },
    prism: { industry: 'crystal_mining', population: 1250 },
    opal: { industry: 'electronics_manufacturing', population: 2500 },
    lumina: { industry: 'electronics_manufacturing', population: 1950 },
    halo: { industry: 'luxury_manufacturing', population: 1750 },
    // Orange (crystals, ore, chemicals, frontier raiding)
    ember: { industry: 'crystal_mining', population: 1050 },
    cinder: { industry: 'mining', population: 1400 },
    ash: { industry: 'silicate_mining', population: 950 },
    furnace: { industry: 'chemical_refining', population: 1300 },
    abyss: { industry: 'crystal_mining', population: 850 },
    pyre: { industry: 'chemical_refining', population: 1050 },
    crucible: { industry: 'mining', population: 1150 },
  };

  // 70 settled star systems packed tightly in the core and spreading organically outward
  // across 8 contiguous faction territories (8–9 systems per faction):
  //   Cyan   (Outer Colonies, NW arc)          : 9
  //   Blue   (Cobalt Federation, West cluster) : 9
  //   Green  (Emerald Syndicate, SW reach)     : 9
  //   Gold   (Solaris Guild, Central nexus)    : 9
  //   Purple (Nebula Fleet, North arc)         : 9
  //   Red    (Crimson Vanguard, East-Center)   : 9
  //   Pink   (Nova Collective, Far-East spur)  : 8
  //   Orange (Corsair Raiders, SE badlands)    : 8
  //
  // Entry: [id, name, faction, x, y, planetName, imgKey, marketKey, fuelPrice]
  const SYSTEM_SPECS = [
    // === OUTER COLONIES (Cyan — 9 systems, Northwest curved frontier) ===
    ['glacier', 'Glacier', 'Cyan', -182, -110, 'Flint Ice', 'S', 'ice', 54],
    ['kestrel', 'Kestrel', 'Cyan', -248, -78, 'Perch', 'P', 'mining', 58],
    ['borealis', 'Borealis', 'Cyan', -472, -302, 'Tundra', 'P', 'mining', 56],
    ['frostgate', 'Frostgate', 'Cyan', -530, -165, 'Rime', 'S', 'ice', 55],
    ['veridian', 'Veridian', 'Cyan', -416, -180, 'Cairn', 'S', 'ice', 52],
    ['drift', 'Drift', 'Cyan', -604, -173, 'Sleet', 'S', 'ice', 56],
    ['permafrost', 'Permafrost', 'Cyan', -246, -424, 'Rimehold', 'S', 'ice', 58],
    ['whiteout', 'Whiteout', 'Cyan', -399, -275, 'Squall', 'P', 'mining', 60],
    ['icefall', 'Icefall', 'Cyan', -281, -318, 'Crevasse', 'S', 'ice', 62],

    // === COBALT FEDERATION (Blue — 9 systems, West-Central cluster) ===
    ['trident', 'Trident', 'Blue', -245, 1, 'Tine', 'P', 'industrial', 61],
    ['cobalt', 'Cobalt', 'Blue', -437, -79, 'Sentinel', 'P', 'industrial', 62],
    ['citadel', 'Citadel', 'Blue', -164, 79, 'Keep', 'P', 'industrial', 60],
    ['aegis', 'Aegis', 'Blue', -316, 22, 'Aegis I', 'S', 'hightech', 55],
    ['mariner', 'Mariner', 'Blue', -310, 101, 'Beacon', 'S', 'agri', 56],
    ['bastion', 'Bastion', 'Blue', -451, 6, 'Bulwark', 'P', 'mining', 58],
    ['harbor', 'Harbor', 'Blue', -662, -17, 'Anchorage', 'S', 'agri', 54],
    ['anchor', 'Anchor', 'Blue', -685, -96, 'Mooring', 'P', 'industrial', 59],
    ['pelagic', 'Pelagic', 'Blue', -739, 77, 'Shoal', 'S', 'agri', 57],

    // === EMERALD SYNDICATE (Green — 9 systems, Southwest curved reach) ===
    ['canopy', 'Canopy', 'Green', -98, 193, 'Arbor', 'P', 'agri', 54],
    ['briar', 'Briar', 'Green', -88, 364, 'Thorn', 'P', 'mining', 56],
    ['willow', 'Willow', 'Green', -297, 317, 'Grove', 'P', 'agri', 52],
    ['jade', 'Jade', 'Green', -246, 189, 'Jade Prime', 'S', 'agri', 50],
    ['clover', 'Clover', 'Green', -557, 314, 'Meadow', 'S', 'agri', 49],
    ['verdant', 'Verdant', 'Green', -594, 222, 'Bramble', 'S', 'agri', 48],
    ['fern', 'Fern', 'Green', -214, 401, 'Frond', 'S', 'hightech', 55],
    ['thicket', 'Thicket', 'Green', -595, 110, 'Bramblegate', 'P', 'agri', 53],
    ['orchard', 'Orchard', 'Green', -412, 284, 'Blossom', 'S', 'agri', 52],

    // === SOLARIS GUILD (Gold — 9 systems, Tight central trade core) ===
    ['spice', 'Spice', 'Gold', -6, 8, 'Sugar', 'S', 'hightech', 50],
    ['meridian', 'Meridian', 'Gold', -40, -120, 'Exchange', 'S', 'hightech', 64],
    ['aurum', 'Aurum', 'Gold', 111, -16, 'Gilded', 'P', 'hightech', 68],
    ['helios', 'Helios', 'Gold', -64, 99, 'Solaria', 'S', 'agri', 54],
    ['bullion', 'Bullion', 'Gold', 79, 81, 'Ingot', 'P', 'mining', 62],
    ['caravan', 'Caravan', 'Gold', -14, 196, 'Waystation', 'S', 'agri', 58],
    ['bazaar', 'Bazaar', 'Gold', -130, -2, 'Souk', 'P', 'hightech', 60],
    ['mint', 'Mint', 'Gold', 45, -117, 'Coined', 'P', 'industrial', 63],
    ['ledger', 'Ledger', 'Gold', 87, 169, 'Tally', 'S', 'industrial', 61],

    // === NEBULA FLEET (Purple — 9 systems, North-Central/Northeast arc) ===
    ['aether', 'Aether', 'Purple', -136, -194, 'Aether Prime', 'S', 'hightech', 68],
    ['nebula', 'Nebula', 'Purple', 4, -204, 'Wisp', 'S', 'hightech', 67],
    ['umbra', 'Umbra', 'Purple', -55, -317, 'Vesper', 'P', 'hightech', 66],
    ['shroud', 'Shroud', 'Purple', 105, -178, 'Mistral', 'P', 'hightech', 69],
    ['nyx', 'Nyx', 'Purple', 213, -395, 'Nocturne', 'S', 'ice', 70],
    ['void', 'Voidwatch', 'Purple', 296, -308, 'Nullpost', 'V', 'mining', 73],
    ['wraith', 'Wraith', 'Purple', -131, -378, 'Specter', 'P', 'hightech', 71],
    ['veil', 'Veil', 'Purple', 11, -419, 'Gossamer', 'S', 'hightech', 70],
    ['eclipse', 'Eclipse', 'Purple', 144, -368, 'Penumbra', 'S', 'hightech', 74],

    // === CRIMSON VANGUARD (Red — 9 systems, East-Central martial core) ===
    ['ironhold', 'Ironhold', 'Red', 132, -88, 'Anvil Rock', 'P', 'industrial', 62],
    ['valkyr', 'Valkyr', 'Red', 240, 13, 'Redoubt', 'P', 'mining', 66],
    ['talon', 'Talon', 'Red', 197, 90, 'Claw', 'V', 'mining', 68],
    ['crimson', 'Crimson', 'Red', 338, -12, 'Spire Prime', 'V', 'industrial', 64],
    ['halberd', 'Halberd', 'Red', 315, 125, 'Pike', 'V', 'mining', 67],
    ['rampart', 'Rampart', 'Red', 357, -83, 'Parapet', 'P', 'mining', 65],
    ['anvil', 'Anvil', 'Red', 229, -111, 'Forge', 'P', 'industrial', 63],
    ['glaive', 'Glaive', 'Red', 434, 101, 'Edge', 'V', 'industrial', 69],
    ['bulwark', 'Bulwark', 'Red', 486, -10, 'Redwall', 'P', 'mining', 67],

    // === NOVA COLLECTIVE (Pink — 8 systems, Far-East nebula spur) ===
    ['solstice', 'Solstice', 'Pink', 375, -257, 'Lumen', 'S', 'hightech', 72],
    ['zenith', 'Zenith', 'Pink', 523, -192, 'Crest', 'S', 'hightech', 70],
    ['prism', 'Prism', 'Pink', 681, 92, 'Refract', 'P', 'frontier', 76],
    ['aurora', 'Aurora', 'Pink', 491, -278, 'Gleam', 'S', 'hightech', 74],
    ['kronos', 'Kronos', 'Pink', 707, -8, 'Driftwood', 'S', 'ice', 76],
    ['opal', 'Opaline', 'Pink', 759, 79, 'Iridesce', 'S', 'hightech', 75],
    ['lumina', 'Lumina', 'Pink', 625, -176, 'Corona', 'S', 'hightech', 78],
    ['halo', 'Halo', 'Pink', 725, -128, 'Refraction', 'S', 'hightech', 79],

    // === CORSAIR RAIDERS (Orange — 8 systems, Southeast badlands) ===
    ['ember', 'Ember', 'Orange', 18, 367, 'Ashfall', 'V', 'frontier', 88],
    ['cinder', 'Cinder', 'Orange', 210, 208, 'Basalt', 'V', 'mining', 82],
    ['ash', 'Ashen', 'Orange', 225, 357, 'Soot', 'V', 'mining', 85],
    ['scorch', 'Scorch', 'Orange', 364, 305, 'Obsidian Outpost', 'V', 'frontier', 92],
    ['furnace', 'Furnace', 'Orange', 593, 202, 'Crucible', 'V', 'mining', 86],
    ['abyss', 'Abyssal', 'Orange', 509, 289, 'Riftrock', 'V', 'frontier', 95],
    ['pyre', 'Pyre', 'Orange', 113, 363, 'Brimstone', 'V', 'frontier', 90],
    ['crucible', 'Crucible', 'Orange', 296, 268, 'Dross', 'V', 'mining', 89],
  ];

  // 25 empty unclaimed star systems (no planets, no controlling faction):
  // 4 mid-ring rift gaps + 21 sparse, widely spaced outer-frontier systems.
  // Entry: [id, name, x, y, description]
  const EMPTY_SYSTEM_SPECS = [
    // Mid-ring unclaimed border rifts (4)
    ['rift_nw', 'Frost Rift', -201, -293, 'A silent binary star surrounded by shattered ice rings, unclaimed between Outer Colonies and Nebula Fleet space.'],
    ['rift_w', 'Quiet Reach', -502, 106, 'A dim orange dwarf hung in a barren border rift with no habitable planets.'],
    ['rift_s', 'Dust Bowl', -37, 276, 'A thin cloud of silicate dust orbiting an empty sun between Syndicate and Corsair territory.'],
    ['rift_ne', 'Silent Shoal', 225, -203, 'A cold blue-white star marking an uninhabited crossing along the northern rim.'],

    // Sparse outer frontier — Northwest (3)
    ['frontier_nw1', 'Bleak Star', -293, -171, 'An isolated frontier red dwarf far beyond the Outer Colonies ice lanes.'],
    ['frontier_nw2', 'Pale Drift', -214, -219, 'A lonely waypoint star hanging above the glacial rim with no settled worlds.'],
    ['frontier_nw3', 'Zero Point', -358, -99, 'An empty transit star threading between the core and the Outer Colonies glacial rim.'],

    // Sparse outer frontier — North (3)
    ['frontier_n1', 'Cold Margin', 60, -302, 'A faint uncharted beacon star bridging the long northern frontier gap.'],
    ['frontier_n2', 'Dim Crown', 185, -302, 'A quiet solitary star hanging high above Nebula Fleet territory.'],
    ['frontier_n3', 'Starless Gate', 285, -160, 'An empty star system where long-haul scouts occasionally cut across the northern void.'],

    // Sparse outer frontier — Northeast (3)
    ['frontier_ne1', 'Ghost Arc', 418, -175, 'A wispy nebula remnant with no planets, only distant wormhole eddies.'],
    ['frontier_ne2', 'Far Glint', 494, -86, 'A distant pinpoint sun marking the outer northeastern frontier corridor.'],
    ['frontier_ne3', 'Outer Spire', 641, -104, 'A dim frontier crossing linking Nova Collective outer colonies to the eastern void lanes.'],

    // Sparse outer frontier — East (3)
    ['frontier_e1', 'Glass Void', 572, -8, 'A crystalline debris field orbiting an uninhabited eastern rim star.'],
    ['frontier_e2', 'Hollow Verge', 576, 107, 'A barren frontier crossroads far east of Nova Collective space.'],
    ['frontier_e3', 'Ultima Drift', 485, 219, 'A quiet uninhabited crossroads separating Crimson Vanguard space from the southeastern rim.'],

    // Sparse outer frontier — Southeast (3)
    ['frontier_se1', 'Cinder Wake', 356, 186, 'A scorched flare star occasionally used by raiders to slip past border patrols.'],
    ['frontier_se2', 'Dead Ember', 175, 288, 'A dying ember of a star on the long southern badlands bypass.'],
    ['frontier_se3', 'Black Maw', 34, 295, 'A stark uninhabited waypoint bridging the central lanes to the southern badlands.'],

    // Sparse outer frontier — South (3)
    ['frontier_s1', 'Ash Horizon', -163, 310, 'An empty southern rim star ringed by drifting asteroid gravel.'],
    ['frontier_s2', 'Sunken Well', -371, 189, 'A deep gravity well with no planets, linking distant southern frontier lanes.'],
    ['frontier_s3', 'Fallow Reach', -508, 197, 'A quiet southern void star far below Emerald Syndicate space.'],

    // Sparse outer frontier — Southwest & West (3)
    ['frontier_sw1', 'Lone Bough', -426, 76, 'A solitary frontier star hanging beyond the Syndicate agricultural arc.'],
    ['frontier_w1', 'Gloom Shelf', -531, 5, 'A stark western rim system separated from the core by long empty jumps.'],
    ['frontier_w2', 'Still Expanse', -580, -69, 'An empty western frontier crossroads bathed in faint starlight.'],
  ];

  // Hand-curated planar hyperlanes: organically scattered near-equidistant
  // systems with a dense core and trimmed outer wormholes forming
  // counterclockwise spiral arms outward through inward empty transit lanes.
  const HYPERLANE_PAIRS = [
    ['aegis', 'bastion'],
    ['aegis', 'mariner'],
    ['aether', 'nebula'],
    ['anvil', 'crimson'],
    ['anvil', 'rampart'],
    ['aurum', 'ironhold'],
    ['aurum', 'valkyr'],
    ['bastion', 'frontier_sw1'],
    ['bazaar', 'citadel'],
    ['bazaar', 'helios'],
    ['bazaar', 'meridian'],
    ['bazaar', 'spice'],
    ['bazaar', 'trident'],
    ['briar', 'fern'],
    ['bullion', 'aurum'],
    ['bullion', 'ledger'],
    ['bullion', 'talon'],
    ['canopy', 'jade'],
    ['caravan', 'canopy'],
    ['caravan', 'ledger'],
    ['cinder', 'frontier_se1'],
    ['citadel', 'canopy'],
    ['cobalt', 'bastion'],
    ['cobalt', 'frontier_w2'],
    ['crimson', 'bulwark'],
    ['crucible', 'scorch'],
    ['eclipse', 'nyx'],
    ['frontier_e1', 'kronos'],
    ['frontier_e2', 'frontier_e1'],
    ['frontier_e2', 'prism'],
    ['frontier_e3', 'furnace'],
    ['frontier_n1', 'eclipse'],
    ['frontier_n1', 'frontier_n2'],
    ['frontier_n1', 'veil'],
    ['frontier_n2', 'void'],
    ['frontier_ne1', 'solstice'],
    ['frontier_ne2', 'frontier_e1'],
    ['frontier_ne2', 'frontier_ne1'],
    ['frontier_ne2', 'frontier_ne3'],
    ['frontier_ne3', 'zenith'],
    ['frontier_nw1', 'veridian'],
    ['frontier_nw2', 'aether'],
    ['frontier_nw2', 'frontier_nw1'],
    ['frontier_nw3', 'cobalt'],
    ['frontier_nw3', 'veridian'],
    ['frontier_s2', 'frontier_s3'],
    ['frontier_s2', 'willow'],
    ['frontier_s3', 'clover'],
    ['frontier_se1', 'frontier_e3'],
    ['frontier_se2', 'cinder'],
    ['frontier_se2', 'crucible'],
    ['frontier_se3', 'frontier_se2'],
    ['frontier_se3', 'pyre'],
    ['frontier_se3', 'rift_s'],
    ['frontier_sw1', 'rift_w'],
    ['frontier_w1', 'harbor'],
    ['frontier_w2', 'anchor'],
    ['frontier_w2', 'frontier_w1'],
    ['frostgate', 'drift'],
    ['glacier', 'kestrel'],
    ['glacier', 'meridian'],
    ['glaive', 'frontier_e2'],
    ['halberd', 'glaive'],
    ['halo', 'lumina'],
    ['harbor', 'pelagic'],
    ['helios', 'bullion'],
    ['helios', 'caravan'],
    ['helios', 'citadel'],
    ['helios', 'spice'],
    ['icefall', 'rift_nw'],
    ['icefall', 'whiteout'],
    ['ironhold', 'anvil'],
    ['ironhold', 'shroud'],
    ['ironhold', 'valkyr'],
    ['jade', 'frontier_s1'],
    ['jade', 'frontier_s2'],
    ['kestrel', 'frontier_nw3'],
    ['kronos', 'halo'],
    ['ledger', 'talon'],
    ['mariner', 'jade'],
    ['meridian', 'aether'],
    ['meridian', 'mint'],
    ['meridian', 'spice'],
    ['mint', 'aurum'],
    ['mint', 'nebula'],
    ['mint', 'shroud'],
    ['nebula', 'shroud'],
    ['nebula', 'umbra'],
    ['orchard', 'clover'],
    ['prism', 'opal'],
    ['pyre', 'ash'],
    ['rampart', 'bulwark'],
    ['rampart', 'frontier_n3'],
    ['rift_ne', 'frontier_n2'],
    ['rift_ne', 'frontier_n3'],
    ['rift_nw', 'permafrost'],
    ['rift_nw', 'umbra'],
    ['rift_s', 'ember'],
    ['rift_s', 'frontier_s1'],
    ['rift_w', 'frontier_s3'],
    ['rift_w', 'thicket'],
    ['scorch', 'abyss'],
    ['shroud', 'rift_ne'],
    ['spice', 'aurum'],
    ['spice', 'mint'],
    ['talon', 'halberd'],
    ['talon', 'valkyr'],
    ['thicket', 'verdant'],
    ['trident', 'aegis'],
    ['trident', 'citadel'],
    ['veridian', 'borealis'],
    ['veridian', 'frostgate'],
    ['whiteout', 'borealis'],
    ['willow', 'fern'],
    ['wraith', 'veil'],
    ['zenith', 'aurora'],
  ];

  const SYSTEMS_DATA = [];
  const byId = new Map();

  for (let i = 0; i < SYSTEM_SPECS.length; i++) {
    const [id, name, faction, x, y, planetName, imgKey, marketKey, fuelPrice] = SYSTEM_SPECS[i];
    const factionFlavor = FACTION_DESC_FLAVOR[faction] || 'a charted star system';
    const multiPlanets = MULTI_PLANET_OVERRIDES[id];
    const indOverride = SYSTEM_INDUSTRY_OVERRIDES[id] || null;
    const planets = multiPlanets
      ? multiPlanets
      : [
          makeCenterPlanet({
            name: planetName,
            img: IMG_BY_KEY[imgKey] || IMG_BY_KEY.P,
            description: `${planetName} anchors the ${name} system, ${factionFlavor}.`,
            settled: true,
            population: indOverride ? indOverride.population : 1500,
            industry: indOverride ? indOverride.industry : 'mining',
            fuelPrice,
            marketKey,
            seed: `${id}:${planetName}`,
          }),
        ];

    const sysObj = {
      id,
      name,
      faction,
      isEmpty: false,
      x,
      y,
      starColor: FACTION_HEX[faction] || '#fbbf24',
      description: id === 'spice'
        ? 'A bustling Solaris Guild trade hub anchored by the frozen port of Sugar and the rich mining worlds of Pepper.'
        : `${name} is ${factionFlavor}.`,
      connections: [],
      planets,
    };

    SYSTEMS_DATA.push(sysObj);
    byId.set(id, sysObj);
  }

  for (let i = 0; i < EMPTY_SYSTEM_SPECS.length; i++) {
    const [id, name, x, y, description] = EMPTY_SYSTEM_SPECS[i];
    const sysObj = {
      id,
      name,
      faction: null,
      isEmpty: true,
      x,
      y,
      starColor: EMPTY_STAR_COLOR,
      description,
      connections: [],
      planets: [],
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

  // Claim empty systems whose claimed wormhole neighbors all belong to a single faction
  // (ignoring unclaimed neighbors, propagating synchronously until convergence).
  let claimChanged = true;
  while (claimChanged) {
    claimChanged = false;
    const pendingClaims = [];
    for (let i = 0; i < SYSTEMS_DATA.length; i++) {
      const sys = SYSTEMS_DATA[i];
      if (!sys.isEmpty || sys.faction) continue;
      const claimedFactions = new Set();
      for (let j = 0; j < sys.connections.length; j++) {
        const nb = byId.get(sys.connections[j]);
        if (nb && nb.faction) {
          claimedFactions.add(nb.faction);
        }
      }
      if (claimedFactions.size === 1) {
        pendingClaims.push([sys, Array.from(claimedFactions)[0]]);
      }
    }
    for (let i = 0; i < pendingClaims.length; i++) {
      const [sys, fac] = pendingClaims[i];
      sys.faction = fac;
      sys.starColor = FACTION_HEX[fac] || EMPTY_STAR_COLOR;
      claimChanged = true;
    }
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
