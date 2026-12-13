'use strict';

/**
 * Faction diplomacy definitions: initial bilateral relations (-100 to 100)
 * and diplomatic statuses (war, peace, allies), plus symmetric state helpers.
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
  const DIPLOMACY_MIN_SCORE = -100;
  const DIPLOMACY_MAX_SCORE = 100;

  const DIPLOMACY_STATUS = {
    WAR: 'war',
    PEACE: 'peace',
    ALLIES: 'allies',
  };

  const VALID_DIPLOMACY_STATUSES = new Set([
    DIPLOMACY_STATUS.WAR,
    DIPLOMACY_STATUS.PEACE,
    DIPLOMACY_STATUS.ALLIES,
  ]);

  function clampDiplomacyScore(score) {
    const num = Number(score);
    if (!Number.isFinite(num)) return 0;
    return Math.max(DIPLOMACY_MIN_SCORE, Math.min(DIPLOMACY_MAX_SCORE, Math.round(num)));
  }

  function getDefaultStatusForScore(score) {
    const s = clampDiplomacyScore(score);
    if (s <= -40) return DIPLOMACY_STATUS.WAR;
    if (s >= 50) return DIPLOMACY_STATUS.ALLIES;
    return DIPLOMACY_STATUS.PEACE;
  }

  function formatDiplomacyStatusLabel(status) {
    if (status === DIPLOMACY_STATUS.WAR) return 'War';
    if (status === DIPLOMACY_STATUS.ALLIES) return 'Allies';
    if (status === DIPLOMACY_STATUS.PEACE) return 'Peace';
    return 'Peace';
  }

  // Initial pairwise faction relationships (symmetric: key order does not matter).
  // Faction keys match FACTION_PAINTS[i].name.
  const INITIAL_DIPLOMACY_PAIRS = [
    // Crimson Vanguard (Red)
    ['Red', 'Blue', -75, DIPLOMACY_STATUS.WAR],
    ['Red', 'Green', -15, DIPLOMACY_STATUS.PEACE],
    ['Red', 'Gold', 10, DIPLOMACY_STATUS.PEACE],
    ['Red', 'Purple', 65, DIPLOMACY_STATUS.ALLIES],
    ['Red', 'Cyan', -30, DIPLOMACY_STATUS.PEACE],
    ['Red', 'Orange', -45, DIPLOMACY_STATUS.WAR],
    ['Red', 'Pink', 25, DIPLOMACY_STATUS.PEACE],

    // Cobalt Federation (Blue)
    ['Blue', 'Green', 20, DIPLOMACY_STATUS.PEACE],
    ['Blue', 'Gold', 55, DIPLOMACY_STATUS.ALLIES],
    ['Blue', 'Purple', -25, DIPLOMACY_STATUS.PEACE],
    ['Blue', 'Cyan', 80, DIPLOMACY_STATUS.ALLIES],
    ['Blue', 'Orange', -85, DIPLOMACY_STATUS.WAR],
    ['Blue', 'Pink', 5, DIPLOMACY_STATUS.PEACE],

    // Emerald Syndicate (Green)
    ['Green', 'Gold', 60, DIPLOMACY_STATUS.ALLIES],
    ['Green', 'Purple', 0, DIPLOMACY_STATUS.PEACE],
    ['Green', 'Cyan', 15, DIPLOMACY_STATUS.PEACE],
    ['Green', 'Orange', -50, DIPLOMACY_STATUS.WAR],
    ['Green', 'Pink', 30, DIPLOMACY_STATUS.PEACE],

    // Solaris Guild (Gold)
    ['Gold', 'Purple', -10, DIPLOMACY_STATUS.PEACE],
    ['Gold', 'Cyan', 35, DIPLOMACY_STATUS.PEACE],
    ['Gold', 'Orange', -70, DIPLOMACY_STATUS.WAR],
    ['Gold', 'Pink', 15, DIPLOMACY_STATUS.PEACE],

    // Nebula Fleet (Purple)
    ['Purple', 'Cyan', -55, DIPLOMACY_STATUS.WAR],
    ['Purple', 'Orange', -20, DIPLOMACY_STATUS.PEACE],
    ['Purple', 'Pink', 70, DIPLOMACY_STATUS.ALLIES],

    // Outer Colonies (Cyan)
    ['Cyan', 'Orange', -90, DIPLOMACY_STATUS.WAR],
    ['Cyan', 'Pink', 10, DIPLOMACY_STATUS.PEACE],

    // Corsair Raiders (Orange)
    ['Orange', 'Pink', -60, DIPLOMACY_STATUS.WAR],
  ];

  function createInitialDiplomacyState(factions) {
    const list = Array.isArray(factions)
      ? factions
      : (typeof globalThis !== 'undefined' && Array.isArray(globalThis.FACTION_PAINTS) ? globalThis.FACTION_PAINTS : []);
    const state = {};

    for (let i = 0; i < list.length; i++) {
      const nameA = typeof list[i] === 'string' ? list[i] : list[i].name;
      if (!nameA) continue;
      state[nameA] = {};
      for (let j = 0; j < list.length; j++) {
        const nameB = typeof list[j] === 'string' ? list[j] : list[j].name;
        if (!nameB) continue;
        if (nameA === nameB) {
          state[nameA][nameB] = { score: 100, status: 'self' };
        } else {
          state[nameA][nameB] = { score: 0, status: DIPLOMACY_STATUS.PEACE };
        }
      }
    }

    for (let k = 0; k < INITIAL_DIPLOMACY_PAIRS.length; k++) {
      const [a, b, score, status] = INITIAL_DIPLOMACY_PAIRS[k];
      if (state[a] && state[b] && a !== b) {
        const clampedScore = clampDiplomacyScore(score);
        const resolvedStatus = VALID_DIPLOMACY_STATUSES.has(status) ? status : getDefaultStatusForScore(clampedScore);
        state[a][b] = { score: clampedScore, status: resolvedStatus };
        state[b][a] = { score: clampedScore, status: resolvedStatus };
      }
    }

    return state;
  }

  function getFactionRelation(state, factionA, factionB) {
    const nameA = typeof factionA === 'string' ? factionA : (factionA && factionA.name);
    const nameB = typeof factionB === 'string' ? factionB : (factionB && factionB.name);
    if (!nameA || !nameB) return { score: 0, status: DIPLOMACY_STATUS.PEACE };
    if (nameA === nameB) return { score: 100, status: 'self' };
    if (state && state[nameA] && state[nameA][nameB]) {
      return { score: state[nameA][nameB].score, status: state[nameA][nameB].status };
    }
    return { score: 0, status: DIPLOMACY_STATUS.PEACE };
  }

  function setFactionRelation(state, factionA, factionB, score, status) {
    if (!state) return null;
    const nameA = typeof factionA === 'string' ? factionA : (factionA && factionA.name);
    const nameB = typeof factionB === 'string' ? factionB : (factionB && factionB.name);
    if (!nameA || !nameB || nameA === nameB) return null;

    const clampedScore = clampDiplomacyScore(score);
    const resolvedStatus = VALID_DIPLOMACY_STATUSES.has(status)
      ? status
      : getDefaultStatusForScore(clampedScore);

    if (!state[nameA]) state[nameA] = {};
    if (!state[nameB]) state[nameB] = {};
    state[nameA][nameB] = { score: clampedScore, status: resolvedStatus };
    state[nameB][nameA] = { score: clampedScore, status: resolvedStatus };
    return { score: clampedScore, status: resolvedStatus };
  }

  return {
    DIPLOMACY_MIN_SCORE,
    DIPLOMACY_MAX_SCORE,
    DIPLOMACY_STATUS,
    INITIAL_DIPLOMACY_PAIRS,
    clampDiplomacyScore,
    getDefaultStatusForScore,
    formatDiplomacyStatusLabel,
    createInitialDiplomacyState,
    getFactionRelation,
    setFactionRelation,
  };
});
