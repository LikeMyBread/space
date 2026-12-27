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

  // Single-industry & population assignment for single-planet systems so every one of the
  // 14 supply-chain industries is well represented across faction territories and near Spice.
  const SYSTEM_INDUSTRY_OVERRIDES = {
    // Cyan (ice & extraction)
    borealis: { industry: 'silicate_mining', population: 1350 },
    glacier: { industry: 'ice_harvesting', population: 1100 },
    frostgate: { industry: 'ice_harvesting', population: 1450 },
    drift: { industry: 'ice_harvesting', population: 850 },
    kestrel: { industry: 'mining', population: 1600 },
    // Blue (balanced industrial/tech/agri federation)
    cobalt: { industry: 'smelting', population: 2400 },
    harbor: { industry: 'farming', population: 2100 },
    bastion: { industry: 'silicate_mining', population: 1750 },
    citadel: { industry: 'heavy_manufacturing', population: 2600 },
    trident: { industry: 'consumer_manufacturing', population: 2300 },
    mariner: { industry: 'bio_harvesting', population: 1650 },
    // Green (agriculture, bio-polymers, & pharmaceuticals)
    verdant: { industry: 'farming', population: 2700 },
    clover: { industry: 'farming', population: 2200 },
    willow: { industry: 'bio_harvesting', population: 1950 },
    canopy: { industry: 'bio_harvesting', population: 2100 },
    briar: { industry: 'chemical_refining', population: 1700 },
    // Gold (central trade, refining, consumer goods, luxury)
    meridian: { industry: 'consumer_manufacturing', population: 3400 },
    aurum: { industry: 'luxury_manufacturing', population: 3100 },
    helios: { industry: 'farming', population: 2500 },
    bullion: { industry: 'smelting', population: 2200 },
    caravan: { industry: 'bio_harvesting', population: 1850 },
    bazaar: { industry: 'electronics_manufacturing', population: 2900 },
    // Purple (chemicals, semiconductors, pharmaceuticals, electronics)
    aether: { industry: 'semiconductors', population: 2800 },
    nebula: { industry: 'pharmaceuticals', population: 2400 },
    umbra: { industry: 'chemical_refining', population: 2100 },
    shroud: { industry: 'electronics_manufacturing', population: 2250 },
    nyx: { industry: 'ice_harvesting', population: 1200 },
    void: { industry: 'silicate_mining', population: 1150 },
    // Red (ore, smelting, heavy manufacturing, consumer assembly)
    ironhold: { industry: 'smelting', population: 2750 },
    valkyr: { industry: 'mining', population: 2050 },
    rampart: { industry: 'mining', population: 1900 },
    halberd: { industry: 'consumer_manufacturing', population: 2150 },
    talon: { industry: 'silicate_mining', population: 1550 },
    // Pink (semiconductors, pharmaceuticals, luxury, electronics)
    solstice: { industry: 'semiconductors', population: 2600 },
    aurora: { industry: 'luxury_manufacturing', population: 2900 },
    zenith: { industry: 'pharmaceuticals', population: 2350 },
    kronos: { industry: 'ice_harvesting', population: 1300 },
    prism: { industry: 'crystal_mining', population: 1250 },
    opal: { industry: 'electronics_manufacturing', population: 2500 },
    // Orange (crystals, ore, chemicals, frontier raiding)
    ember: { industry: 'crystal_mining', population: 1050 },
    cinder: { industry: 'mining', population: 1400 },
    ash: { industry: 'silicate_mining', population: 950 },
    furnace: { industry: 'chemical_refining', population: 1300 },
    abyss: { industry: 'crystal_mining', population: 850 },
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
