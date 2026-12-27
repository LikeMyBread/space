'use strict';

/**
 * Tradable commodity definitions, daily per-person consumer consumption (kg),
 * raw material flags, and multi-step planetary industrial supply chains.
 *
 * All supply chains ultimately feed into the 6 core consumer goods:
 *   1. food             (Agriculture -> Food Rations)
 *   2. water_ice        (Ice Harvesting -> Water Ice)
 *   3. household_goods  (Mining -> Ore -> Smelting -> Refined Metals + Bio-Polymers -> Consumer Mfg -> Household Goods)
 *   4. medical          (Ice + Bio-Polymers -> Chem Refining -> Chemicals + Bio-Polymers -> Pharmaceuticals -> Medical Supplies)
 *   5. electronics      (Silicon + Chemicals -> Semiconductors -> Microchips + Refined Metals -> Electronics Mfg -> Electronics)
 *   6. luxury_goods     (Refined Metals + Microchips -> Heavy Mfg -> Machinery + Exotic Crystals -> Luxury Artisans -> Luxury Goods)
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
    // === CORE CONSUMER GOODS (6) ===
    {
      id: 'water_ice',
      name: 'Water Ice',
      unitMass: 50, // kg per unit
      basePrice: 40, // credits
      category: 'consumer',
      isConsumerGood: true,
      isRawMaterial: true, // Also harvested directly on ice worlds and used by chemical refineries
      dailyConsumptionKgPerPerson: 0.5, // Net replacement water (kg/person/day) after habitat recycling
    },
    {
      id: 'food',
      name: 'Food Rations',
      unitMass: 25,
      basePrice: 65,
      category: 'consumer',
      isConsumerGood: true,
      isRawMaterial: true, // Produced directly by agricultural worlds
      dailyConsumptionKgPerPerson: 0.75, // Packed food rations (kg/person/day)
    },
    {
      id: 'household_goods',
      name: 'Household Goods',
      unitMass: 20,
      basePrice: 150,
      category: 'consumer',
      isConsumerGood: true,
      isRawMaterial: false,
      dailyConsumptionKgPerPerson: 0.2, // Everyday textiles, utensils, habitat consumables (kg/person/day)
    },
    {
      id: 'electronics',
      name: 'Electronics',
      unitMass: 20,
      basePrice: 260,
      category: 'consumer',
      isConsumerGood: true,
      isRawMaterial: false,
      dailyConsumptionKgPerPerson: 0.08, // Consumer & habitat electronics (kg/person/day)
    },
    {
      id: 'medical',
      name: 'Medical Supplies',
      unitMass: 15,
      basePrice: 220,
      category: 'consumer',
      isConsumerGood: true,
      isRawMaterial: false,
      dailyConsumptionKgPerPerson: 0.06, // Pharmaceuticals & medkits (kg/person/day)
    },
    {
      id: 'luxury_goods',
      name: 'Luxury Goods',
      unitMass: 25,
      basePrice: 420,
      category: 'consumer',
      isConsumerGood: true,
      isRawMaterial: false,
      dailyConsumptionKgPerPerson: 0.05, // Fine crafts, art, & luxuries (kg/person/day)
    },

    // === PURE RAW MATERIALS (4) ===
    {
      id: 'ore',
      name: 'Raw Ore',
      unitMass: 100,
      basePrice: 90,
      category: 'raw',
      isConsumerGood: false,
      isRawMaterial: true,
      dailyConsumptionKgPerPerson: 0,
    },
    {
      id: 'bio_polymers',
      name: 'Bio-Polymers',
      unitMass: 40,
      basePrice: 75,
      category: 'raw',
      isConsumerGood: false,
      isRawMaterial: true,
      dailyConsumptionKgPerPerson: 0,
    },
    {
      id: 'silicon',
      name: 'Raw Silicon',
      unitMass: 60,
      basePrice: 85,
      category: 'raw',
      isConsumerGood: false,
      isRawMaterial: true,
      dailyConsumptionKgPerPerson: 0,
    },
    {
      id: 'exotic_crystals',
      name: 'Exotic Crystals',
      unitMass: 50,
      basePrice: 650,
      category: 'raw',
      isConsumerGood: false,
      isRawMaterial: true,
      dailyConsumptionKgPerPerson: 0,
    },

    // === INTERMEDIATE MANUFACTURED GOODS (4) ===
    {
      id: 'refined_metals',
      name: 'Refined Metals',
      unitMass: 80,
      basePrice: 180,
      category: 'intermediate',
      isConsumerGood: false,
      isRawMaterial: false,
      dailyConsumptionKgPerPerson: 0,
    },
    {
      id: 'chemicals',
      name: 'Industrial Chemicals',
      unitMass: 35,
      basePrice: 130,
      category: 'intermediate',
      isConsumerGood: false,
      isRawMaterial: false,
      dailyConsumptionKgPerPerson: 0,
    },
    {
      id: 'microchips',
      name: 'Microchips',
      unitMass: 10,
      basePrice: 210,
      category: 'intermediate',
      isConsumerGood: false,
      isRawMaterial: false,
      dailyConsumptionKgPerPerson: 0,
    },
    {
      id: 'machinery',
      name: 'Industrial Machinery',
      unitMass: 100,
      basePrice: 320,
      category: 'intermediate',
      isConsumerGood: false,
      isRawMaterial: false,
      dailyConsumptionKgPerPerson: 0,
    },
  ];

  const GOODS_BY_ID = {};
  for (const good of GOODS_DATA) {
    GOODS_BY_ID[good.id] = good;
  }

  const CONSUMER_GOOD_IDS = GOODS_DATA.filter((g) => g.isConsumerGood).map((g) => g.id);
  const RAW_MATERIAL_IDS = GOODS_DATA.filter((g) => g.isRawMaterial).map((g) => g.id);
  const INTERMEDIATE_GOOD_IDS = GOODS_DATA.filter((g) => g.category === 'intermediate').map((g) => g.id);

  /**
   * Planetary single-industry definitions.
   * - Primary industries extract raw materials (or primary consumer staples) in proportion to population.
   * - Secondary industries convert raw/intermediate inputs into higher-tier intermediates or consumer products.
   */
  const INDUSTRIES_DATA = [
    // === PRIMARY EXTRACTION / AGRICULTURE (6) ===
    {
      id: 'ice_harvesting',
      name: 'Ice Harvesting',
      tier: 'primary',
      inputs: [],
      outputGoodId: 'water_ice',
      outputQuantity: 1,
      batchesPer1000Pop: 65, // ~65 units of water_ice per 1,000 pop/day (strong surplus over 10 u/1k local consumption)
    },
    {
      id: 'farming',
      name: 'Agriculture',
      tier: 'primary',
      inputs: [],
      outputGoodId: 'food',
      outputQuantity: 1,
      batchesPer1000Pop: 90, // ~90 units of food per 1,000 pop/day (strong surplus over 30 u/1k local consumption)
    },
    {
      id: 'mining',
      name: 'Ore Mining',
      tier: 'primary',
      inputs: [],
      outputGoodId: 'ore',
      outputQuantity: 1,
      batchesPer1000Pop: 40,
    },
    {
      id: 'bio_harvesting',
      name: 'Bio-Polymer Harvesting',
      tier: 'primary',
      inputs: [],
      outputGoodId: 'bio_polymers',
      outputQuantity: 1,
      batchesPer1000Pop: 45,
    },
    {
      id: 'silicate_mining',
      name: 'Silicate Extraction',
      tier: 'primary',
      inputs: [],
      outputGoodId: 'silicon',
      outputQuantity: 1,
      batchesPer1000Pop: 35,
    },
    {
      id: 'crystal_mining',
      name: 'Exotic Crystal Mining',
      tier: 'primary',
      inputs: [],
      outputGoodId: 'exotic_crystals',
      outputQuantity: 1,
      batchesPer1000Pop: 14,
    },

    // === INTERMEDIATE SECONDARY MANUFACTURING (4) ===
    {
      id: 'smelting',
      name: 'Orbital Smelting',
      tier: 'secondary',
      inputs: [
        { goodId: 'ore', quantity: 2 },
      ],
      outputGoodId: 'refined_metals',
      outputQuantity: 2,
      batchesPer1000Pop: 16,
    },
    {
      id: 'chemical_refining',
      name: 'Chemical Refining',
      tier: 'secondary',
      inputs: [
        { goodId: 'water_ice', quantity: 1 },
        { goodId: 'bio_polymers', quantity: 1 },
      ],
      outputGoodId: 'chemicals',
      outputQuantity: 2,
      batchesPer1000Pop: 16,
    },
    {
      id: 'semiconductors',
      name: 'Semiconductor Fabrication',
      tier: 'secondary',
      inputs: [
        { goodId: 'silicon', quantity: 1 },
        { goodId: 'chemicals', quantity: 1 },
      ],
      outputGoodId: 'microchips',
      outputQuantity: 2,
      batchesPer1000Pop: 12,
    },
    {
      id: 'heavy_manufacturing',
      name: 'Heavy Manufacturing',
      tier: 'secondary',
      inputs: [
        { goodId: 'refined_metals', quantity: 1 },
        { goodId: 'microchips', quantity: 1 },
      ],
      outputGoodId: 'machinery',
      outputQuantity: 2,
      batchesPer1000Pop: 10,
    },

    // === FINAL CONSUMER GOODS MANUFACTURING (4) ===
    {
      id: 'consumer_manufacturing',
      name: 'Consumer Goods Assembly',
      tier: 'secondary',
      inputs: [
        { goodId: 'refined_metals', quantity: 1 },
        { goodId: 'bio_polymers', quantity: 1 },
      ],
      outputGoodId: 'household_goods',
      outputQuantity: 3,
      batchesPer1000Pop: 14,
    },
    {
      id: 'pharmaceuticals',
      name: 'Pharmaceutical Synthesis',
      tier: 'secondary',
      inputs: [
        { goodId: 'chemicals', quantity: 1 },
        { goodId: 'bio_polymers', quantity: 1 },
      ],
      outputGoodId: 'medical',
      outputQuantity: 2,
      batchesPer1000Pop: 12,
    },
    {
      id: 'electronics_manufacturing',
      name: 'Electronics Assembly',
      tier: 'secondary',
      inputs: [
        { goodId: 'microchips', quantity: 1 },
        { goodId: 'refined_metals', quantity: 1 },
      ],
      outputGoodId: 'electronics',
      outputQuantity: 2,
      batchesPer1000Pop: 12,
    },
    {
      id: 'luxury_manufacturing',
      name: 'Luxury Artisanship',
      tier: 'secondary',
      inputs: [
        { goodId: 'exotic_crystals', quantity: 1 },
        { goodId: 'machinery', quantity: 1 },
      ],
      outputGoodId: 'luxury_goods',
      outputQuantity: 3,
      batchesPer1000Pop: 6,
    },
  ];

  const INDUSTRIES_BY_ID = {};
  for (const ind of INDUSTRIES_DATA) {
    INDUSTRIES_BY_ID[ind.id] = ind;
  }

  function getIndustryById(id) {
    return INDUSTRIES_BY_ID[id] || null;
  }

  const PRICE_TIER_LOW_RATIO = 0.9;
  const PRICE_TIER_HIGH_RATIO = 1.15;
  const PLANET_PRICE_MIN = 0; // Uncapped prices above a 0 cr lower bound
  const PLANET_DAILY_PRICE_STEP = 0.025; // 2.5% daily shift on met/unmet supply & demand
  const PLANET_PRODUCER_STOCKPILE_DAYS = 5; // Non-consumer producers aim to maintain 5 days of output stock

  function getGoodById(id) {
    return GOODS_BY_ID[id] || null;
  }

  /**
   * Rates a planet's price for a good against galactic standards (basePrice):
   * - 'low' ("Low"): < 90% of galactic basePrice
   * - 'medium' ("Medium"): 90% to <115% of galactic basePrice
   * - 'high' ("High"): >= 115% of galactic basePrice
   */
  function getGalacticPriceRating(goodOrId, price) {
    const good = typeof goodOrId === 'string' ? getGoodById(goodOrId) : goodOrId;
    if (!good || !good.basePrice || good.basePrice <= 0 || price == null) {
      return { tier: 'medium', label: 'Medium', ratio: 1 };
    }
    const ratio = price / good.basePrice;
    if (ratio < PRICE_TIER_LOW_RATIO) {
      return { tier: 'low', label: 'Low', ratio };
    }
    if (ratio >= PRICE_TIER_HIGH_RATIO) {
      return { tier: 'high', label: 'High', ratio };
    }
    return { tier: 'medium', label: 'Medium', ratio };
  }

  return {
    GOODS_DATA,
    GOODS_BY_ID,
    CONSUMER_GOOD_IDS,
    RAW_MATERIAL_IDS,
    INTERMEDIATE_GOOD_IDS,
    INDUSTRIES_DATA,
    INDUSTRIES_BY_ID,
    getIndustryById,
    PRICE_TIER_LOW_RATIO,
    PRICE_TIER_HIGH_RATIO,
    PLANET_PRICE_MIN,
    PLANET_DAILY_PRICE_STEP,
    PLANET_PRODUCER_STOCKPILE_DAYS,
    getGoodById,
    getGalacticPriceRating,
  };
});
