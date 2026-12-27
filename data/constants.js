'use strict';

/**
 * Universal game constants and balance parameters.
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
  // Viewport & screen dimensions
  const GAME_WIDTH = 1000;
  const GAME_HEIGHT = 600;
  const OFFSCREEN = 100;
  const CULL_MARGIN = 80;
  const PLANET_CULL_MARGIN = 150;

  // Physics & Flight
  const PIXELS_PER_METER = 1;
  // Engine integrates positions by `v * delta * (60 / 1000)` per frame (at 60 FPS, delta = 1),
  // so 1 velocity unit travels 60 * (60 / 1000) = 3.6 pixels per real wall-clock second.
  const SIM_TIME_PER_REAL_SEC = (60 * 60) / 1000; // 3.6
  const TURN_RATE = 0.04; // rad/frame (~2.4 rad/s at 60fps)
  const ACCEL_LIMIT = 5; // seconds to reach max speed from standstill
  const FORMATION_DISTANCE = 100; // px spacing between ships in formation
  const DISABLED_ARMOR_THRESHOLD = 0.2; // 20% armor threshold before ship is disabled
  const DEFAULT_MAX_SHIELD = 100; // default maximum shield capacity
  const DEFAULT_SHIELD_REGEN_RATE = 1; // points per second
  const LANDING_SPEED_LIMIT = 10; // m/s (px/s) maximum speed to land on planets

  // Wormholes & interstellar travel
  const WORMHOLE_DISTANCE = 10000; // meters (px) average distance from system center
  const WORMHOLE_DISTANCE_SCATTER = 800; // +/- meters scatter around WORMHOLE_DISTANCE
  const WORMHOLE_ANGLE_SCATTER = 0.06; // +/- radians scatter around galaxy map bearing
  const WORMHOLE_RADIUS = 100; // px (~same size as a planet)
  const WORMHOLE_FUEL_COST = 1; // units of jump fuel consumed per wormhole transit
  const WORMHOLE_CULL_MARGIN = 160; // px offscreen culling margin for wormholes

  // Economy & trading
  const STARTING_CREDITS = 2000; // starting player credit balance
  const DEFAULT_FUEL_PRICE = 60; // default credits per jump fuel unit on settled planets
  const DEFAULT_PLAYER_SHIP_NAME = 'SS Wanderer'; // default player ship name
  const CREW_DAILY_WAGE = 100; // credits per day per crew member beyond the lead captain
  const ESCORT_HIRE_FEE_RATIO = 0.05; // 5% of stock purchase price upfront to hire an escort
  const ESCORT_DAILY_FEE_RATIO = 0.005; // 0.5% of stock purchase price per day plus crew wages
  const MAX_NPC_FLEET_ESCORTS = 4; // cap on escorts hired by a single NPC trade leader

  // Galactic Date (starts on GD 2943-Mar-30)
  const GALACTIC_START_YEAR = 2943;
  const GALACTIC_START_MONTH = 3; // March (1-indexed)
  const GALACTIC_START_DAY = 30;
  const GALACTIC_MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // System spatial wraparound (159^2 = 25,281 m radius around player; checked via squared distance)
  const WRAPAROUND_RADIUS = 159 * 159; // 25,281 meters
  const WRAPAROUND_RADIUS_SQ = WRAPAROUND_RADIUS * WRAPAROUND_RADIUS; // 639,128,961 m^2

  // Visual debugging overlays
  const PIVOT_SIZE = 3; // px size of pivot highlight
  const PIVOT_HALF = Math.floor(PIVOT_SIZE / 2);

  // Radar display & logarithmic distance scaling
  const RADAR_MAX_DIST = 4000; // meters
  const RADAR_LOG_K = 500;
  const RADAR_LOG_NORM = 1 / Math.log1p(RADAR_MAX_DIST / RADAR_LOG_K);
  const RADAR_RINGS = [500, 1000, 2000, 4000];
  const RADAR_RADIUS = 86; // Scope circle outer radius
  const RADAR_MAX_R = 83; // Scope radius minus margin

  // Combat Strategy parameters
  const MAX_TURN_FIGHT_APPROACH_SPEED = 25; // px/s relative approach speed
  const JOUST_ATTACK_RANGE_MULT = 1.05;
  const STANDOFF_RANGE_MULT = 1.05;
  const COMBAT_RETARGET_AVG_INTERVAL_SEC = 60; // expected average interval (once per minute) for random nearest-hostile retarget check
  const PLAYER_PROVOCATION_SHIELD_FRACTION = 0.1; // 10% max shield damage from player provokes ship, faction, and allies

  // Hexagonal Grid & Formation directions
  const HEX_DIRECTIONS = [
    { q: 1, r: 0, s: -1 },
    { q: 1, r: -1, s: 0 },
    { q: 0, r: -1, s: 1 },
    { q: -1, r: 0, s: 1 },
    { q: -1, r: 1, s: 0 },
    { q: 0, r: 1, s: -1 },
  ];

  const CONSTANTS = {
    GAME_WIDTH,
    GAME_HEIGHT,
    OFFSCREEN,
    CULL_MARGIN,
    PLANET_CULL_MARGIN,
    PIXELS_PER_METER,
    SIM_TIME_PER_REAL_SEC,
    TURN_RATE,
    ACCEL_LIMIT,
    FORMATION_DISTANCE,
    DISABLED_ARMOR_THRESHOLD,
    DEFAULT_MAX_SHIELD,
    DEFAULT_SHIELD_REGEN_RATE,
    LANDING_SPEED_LIMIT,
    WORMHOLE_DISTANCE,
    WORMHOLE_DISTANCE_SCATTER,
    WORMHOLE_ANGLE_SCATTER,
    WORMHOLE_RADIUS,
    WORMHOLE_FUEL_COST,
    WORMHOLE_CULL_MARGIN,
    STARTING_CREDITS,
    DEFAULT_FUEL_PRICE,
    DEFAULT_PLAYER_SHIP_NAME,
    CREW_DAILY_WAGE,
    ESCORT_HIRE_FEE_RATIO,
    ESCORT_DAILY_FEE_RATIO,
    MAX_NPC_FLEET_ESCORTS,
    GALACTIC_START_YEAR,
    GALACTIC_START_MONTH,
    GALACTIC_START_DAY,
    GALACTIC_MONTH_NAMES,
    WRAPAROUND_RADIUS,
    WRAPAROUND_RADIUS_SQ,
    PIVOT_SIZE,
    PIVOT_HALF,
    RADAR_MAX_DIST,
    RADAR_LOG_K,
    RADAR_LOG_NORM,
    RADAR_RINGS,
    RADAR_RADIUS,
    RADAR_MAX_R,
    MAX_TURN_FIGHT_APPROACH_SPEED,
    JOUST_ATTACK_RANGE_MULT,
    STANDOFF_RANGE_MULT,
    COMBAT_RETARGET_AVG_INTERVAL_SEC,
    PLAYER_PROVOCATION_SHIELD_FRACTION,
    HEX_DIRECTIONS,
  };

  return {
    ...CONSTANTS,
    CONSTANTS,
  };
});
