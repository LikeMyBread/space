'use strict';

/**
 * Faction & Player diplomacy definitions:
 * - Faction-vs-faction bilateral relations (-100 to 100) with statuses: war, peace, allies.
 * - Player-vs-faction bilateral relations (-100 to 100) with standings:
 *   Hero / Member (mutually exclusive) -> Respected -> Unknown -> Distrusted -> Wanted -> Hunted.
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

  const PLAYER_DIPLOMACY_ID = 'Player';
  const PLAYER_DIPLOMACY_ENTITY = {
    name: PLAYER_DIPLOMACY_ID,
    label: 'Player',
    hex: '#38bdf8',
    isPlayer: true,
  };

  const DIPLOMACY_STATUS = {
    WAR: 'war',
    PEACE: 'peace',
    ALLIES: 'allies',
  };

  const PLAYER_STANDING = {
    HERO: 'hero',
    MEMBER: 'member',
    RESPECTED: 'respected',
    UNKNOWN: 'unknown',
    DISTRUSTED: 'distrusted',
    WANTED: 'wanted',
    HUNTED: 'hunted',
  };

  const VALID_DIPLOMACY_STATUSES = new Set([
    DIPLOMACY_STATUS.WAR,
    DIPLOMACY_STATUS.PEACE,
    DIPLOMACY_STATUS.ALLIES,
  ]);

  const VALID_PLAYER_STANDINGS = new Set([
    PLAYER_STANDING.HERO,
    PLAYER_STANDING.MEMBER,
    PLAYER_STANDING.RESPECTED,
    PLAYER_STANDING.UNKNOWN,
    PLAYER_STANDING.DISTRUSTED,
    PLAYER_STANDING.WANTED,
    PLAYER_STANDING.HUNTED,
  ]);

  const REPUTATION_DELTAS = {
    ATTACK_PROVOKE: -1,
    DISABLE_SHIP: -2,
    BOARD_SHIP: -1,
    REPAIR_SHIP: 1,
    DESTROY_SHIP: -5,
  };
  const WAR_RIVAL_REPUTATION_MULTIPLIER = -0.5;

  function clampDiplomacyScore(score) {
    const num = Number(score);
    if (!Number.isFinite(num)) return 0;
    const rounded = Math.round(num * 100) / 100;
    return Math.max(DIPLOMACY_MIN_SCORE, Math.min(DIPLOMACY_MAX_SCORE, rounded));
  }

  function isPlayerPair(nameA, nameB) {
    return nameA === PLAYER_DIPLOMACY_ID || nameB === PLAYER_DIPLOMACY_ID;
  }

  function getDefaultStatusForScore(score) {
    const s = clampDiplomacyScore(score);
    if (s <= -40) return DIPLOMACY_STATUS.WAR;
    if (s >= 50) return DIPLOMACY_STATUS.ALLIES;
    return DIPLOMACY_STATUS.PEACE;
  }

  /**
   * Maps a player-faction relationship score (-100..100) to standing text.
   * 'hero' and 'member' are mutually exclusive top standings.
   */
  function getPlayerStandingForScore(score, isMember = false) {
    const s = clampDiplomacyScore(score);
    if (s <= -75) return PLAYER_STANDING.HUNTED;
    if (s <= -40) return PLAYER_STANDING.WANTED;
    if (s <= -15) return PLAYER_STANDING.DISTRUSTED;
    if (s < 20) return PLAYER_STANDING.UNKNOWN;
    if (s < 75) return PLAYER_STANDING.RESPECTED;
    return isMember ? PLAYER_STANDING.MEMBER : PLAYER_STANDING.HERO;
  }

  function formatDiplomacyStatusLabel(status) {
    switch (status) {
      case DIPLOMACY_STATUS.WAR: return 'War';
      case DIPLOMACY_STATUS.ALLIES: return 'Allies';
      case DIPLOMACY_STATUS.PEACE: return 'Peace';
      case PLAYER_STANDING.HERO: return 'Hero';
      case PLAYER_STANDING.MEMBER: return 'Member';
      case PLAYER_STANDING.RESPECTED: return 'Respected';
      case PLAYER_STANDING.UNKNOWN: return 'Unknown';
      case PLAYER_STANDING.DISTRUSTED: return 'Distrusted';
      case PLAYER_STANDING.WANTED: return 'Wanted';
      case PLAYER_STANDING.HUNTED: return 'Hunted';
      default: return 'Peace';
    }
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

  // Initial Player-vs-Faction standings (symmetric on Player row & Player column).
  const INITIAL_PLAYER_RELATIONS = [
    ['Red', -25, PLAYER_STANDING.DISTRUSTED],
    ['Blue', 0, PLAYER_STANDING.UNKNOWN],
    ['Green', 10, PLAYER_STANDING.UNKNOWN],
    ['Gold', 0, PLAYER_STANDING.UNKNOWN],
    ['Purple', 0, PLAYER_STANDING.UNKNOWN],
    ['Cyan', 30, PLAYER_STANDING.RESPECTED],
    ['Orange', -30, PLAYER_STANDING.DISTRUSTED],
    ['Pink', 0, PLAYER_STANDING.UNKNOWN],
  ];

  function getDiplomacyEntities(factions) {
    const list = Array.isArray(factions)
      ? factions
      : (typeof globalThis !== 'undefined' && Array.isArray(globalThis.FACTION_PAINTS) ? globalThis.FACTION_PAINTS : []);
    return [PLAYER_DIPLOMACY_ENTITY, ...list];
  }

  function createInitialDiplomacyState(factions) {
    const entities = getDiplomacyEntities(factions);
    const state = {};

    for (let i = 0; i < entities.length; i++) {
      const nameA = typeof entities[i] === 'string' ? entities[i] : entities[i].name;
      if (!nameA) continue;
      state[nameA] = {};
      for (let j = 0; j < entities.length; j++) {
        const nameB = typeof entities[j] === 'string' ? entities[j] : entities[j].name;
        if (!nameB) continue;
        if (nameA === nameB) {
          state[nameA][nameB] = { score: 100, status: 'self' };
        } else if (isPlayerPair(nameA, nameB)) {
          state[nameA][nameB] = { score: 0, status: PLAYER_STANDING.UNKNOWN, isMember: false };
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

    for (let k = 0; k < INITIAL_PLAYER_RELATIONS.length; k++) {
      const [factionName, score, standing] = INITIAL_PLAYER_RELATIONS[k];
      if (state[PLAYER_DIPLOMACY_ID] && state[factionName]) {
        const clampedScore = clampDiplomacyScore(score);
        const resolvedStanding = VALID_PLAYER_STANDINGS.has(standing)
          ? standing
          : getPlayerStandingForScore(clampedScore, false);
        const isMember = resolvedStanding === PLAYER_STANDING.MEMBER;
        state[PLAYER_DIPLOMACY_ID][factionName] = { score: clampedScore, status: resolvedStanding, isMember };
        state[factionName][PLAYER_DIPLOMACY_ID] = { score: clampedScore, status: resolvedStanding, isMember };
      }
    }

    return state;
  }

  function resolveEntityKey(state, factionOrName) {
    const raw = typeof factionOrName === 'string' ? factionOrName : (factionOrName && factionOrName.name);
    if (!raw) return null;
    if (state && state[raw]) return raw;
    const lower = raw.toLowerCase();
    if (lower === PLAYER_DIPLOMACY_ID.toLowerCase()) return PLAYER_DIPLOMACY_ID;
    if (state) {
      const keys = Object.keys(state);
      for (let i = 0; i < keys.length; i++) {
        if (keys[i].toLowerCase() === lower) return keys[i];
      }
    }
    return raw;
  }

  function getFactionRelation(state, factionA, factionB) {
    const nameA = resolveEntityKey(state, factionA);
    const nameB = resolveEntityKey(state, factionB);
    if (!nameA || !nameB) return { score: 0, status: DIPLOMACY_STATUS.PEACE };
    if (nameA === nameB) return { score: 100, status: 'self' };
    if (state && state[nameA] && state[nameA][nameB]) {
      const entry = state[nameA][nameB];
      if (isPlayerPair(nameA, nameB)) {
        return { score: entry.score, status: entry.status, isMember: !!entry.isMember };
      }
      return { score: entry.score, status: entry.status };
    }
    if (isPlayerPair(nameA, nameB)) {
      return { score: 0, status: PLAYER_STANDING.UNKNOWN, isMember: false };
    }
    return { score: 0, status: DIPLOMACY_STATUS.PEACE };
  }

  function getAlliedFactions(state, faction) {
    const name = resolveEntityKey(state, faction);
    if (!state || !name || !state[name] || name === PLAYER_DIPLOMACY_ID) return [];
    const allies = [];
    const others = Object.keys(state[name]);
    for (let i = 0; i < others.length; i++) {
      const other = others[i];
      if (other === name || other === PLAYER_DIPLOMACY_ID) continue;
      if (state[name][other] && state[name][other].status === DIPLOMACY_STATUS.ALLIES) {
        allies.push(other);
      }
    }
    return allies;
  }

  function getWarringFactions(state, faction) {
    const name = resolveEntityKey(state, faction);
    if (!state || !name || !state[name] || name === PLAYER_DIPLOMACY_ID) return [];
    const enemies = [];
    const others = Object.keys(state[name]);
    for (let i = 0; i < others.length; i++) {
      const other = others[i];
      if (other === name || other === PLAYER_DIPLOMACY_ID) continue;
      if (state[name][other] && state[name][other].status === DIPLOMACY_STATUS.WAR) {
        enemies.push(other);
      }
    }
    return enemies;
  }

  /**
   * Applies a player reputation delta against `targetFaction`, plus the opposite
   * effect at half magnitude (`-delta / 2`) against every faction currently at war
   * with `targetFaction`.
   */
  function applyPlayerReputationChange(state, targetFaction, delta) {
    if (!state || !targetFaction || !Number.isFinite(Number(delta))) return null;
    const numericDelta = Number(delta);
    if (numericDelta === 0) return null;
    const factionKey = resolveEntityKey(state, targetFaction);
    if (!factionKey || factionKey === PLAYER_DIPLOMACY_ID || !state[factionKey]) return null;

    const prevRel = getFactionRelation(state, PLAYER_DIPLOMACY_ID, factionKey);
    const prevScore = prevRel ? prevRel.score : 0;
    const newRelation = setFactionRelation(state, PLAYER_DIPLOMACY_ID, factionKey, prevScore + numericDelta);

    const warDelta = Math.round((numericDelta * WAR_RIVAL_REPUTATION_MULTIPLIER) * 100) / 100;
    const warringFactions = getWarringFactions(state, factionKey);
    const warSpillovers = [];
    for (let i = 0; i < warringFactions.length; i++) {
      const rival = warringFactions[i];
      const rivalPrev = getFactionRelation(state, PLAYER_DIPLOMACY_ID, rival);
      const rivalPrevScore = rivalPrev ? rivalPrev.score : 0;
      const rivalNew = setFactionRelation(state, PLAYER_DIPLOMACY_ID, rival, rivalPrevScore + warDelta);
      warSpillovers.push({
        faction: rival,
        delta: warDelta,
        previousScore: rivalPrevScore,
        newRelation: rivalNew,
      });
    }

    return {
      targetFaction: factionKey,
      delta: numericDelta,
      previousScore: prevScore,
      newRelation,
      warSpillovers,
    };
  }

  /**
   * Updates all of the Player's diplomatic relationships to match those of `factionName`:
   * - Sets ('Player', factionName) to 100 with 'member' standing.
   * - For every other faction, sets ('Player', other) score to match (factionName, other).score
   *   with the corresponding non-member player standing.
   */
  function syncPlayerDiplomacyWithFaction(state, factionName) {
    if (!state || !factionName) return null;
    const targetKey = resolveEntityKey(state, factionName);
    if (!targetKey || targetKey === PLAYER_DIPLOMACY_ID || !state[targetKey]) return null;

    const updated = {};
    updated[targetKey] = setFactionRelation(
      state,
      PLAYER_DIPLOMACY_ID,
      targetKey,
      DIPLOMACY_MAX_SCORE,
      PLAYER_STANDING.MEMBER
    );

    const keys = Object.keys(state);
    for (let i = 0; i < keys.length; i++) {
      const otherKey = keys[i];
      if (otherKey === PLAYER_DIPLOMACY_ID || otherKey === targetKey) continue;
      const factionRel = getFactionRelation(state, targetKey, otherKey);
      const copiedScore = factionRel ? factionRel.score : 0;
      const standing = getPlayerStandingForScore(copiedScore, false);
      updated[otherKey] = setFactionRelation(state, PLAYER_DIPLOMACY_ID, otherKey, copiedScore, standing);
    }

    return updated;
  }

  function setFactionRelation(state, factionA, factionB, score, status) {
    if (!state) return null;
    const nameA = resolveEntityKey(state, factionA);
    const nameB = resolveEntityKey(state, factionB);
    if (!nameA || !nameB || nameA === nameB) return null;

    const clampedScore = clampDiplomacyScore(score);

    if (!state[nameA]) state[nameA] = {};
    if (!state[nameB]) state[nameB] = {};

    if (isPlayerPair(nameA, nameB)) {
      const prev = state[nameA][nameB] || {};
      let resolvedStatus;
      let isMember;
      if (VALID_PLAYER_STANDINGS.has(status)) {
        resolvedStatus = status;
        // 'hero' and 'member' are strictly mutually exclusive
        isMember = status === PLAYER_STANDING.MEMBER;
      } else {
        const keepMember = !!prev.isMember && clampedScore >= 0;
        resolvedStatus = getPlayerStandingForScore(clampedScore, keepMember);
        isMember = resolvedStatus === PLAYER_STANDING.MEMBER;
      }
      state[nameA][nameB] = { score: clampedScore, status: resolvedStatus, isMember };
      state[nameB][nameA] = { score: clampedScore, status: resolvedStatus, isMember };
      return { score: clampedScore, status: resolvedStatus, isMember };
    }

    const resolvedStatus = VALID_DIPLOMACY_STATUSES.has(status)
      ? status
      : getDefaultStatusForScore(clampedScore);

    state[nameA][nameB] = { score: clampedScore, status: resolvedStatus };
    state[nameB][nameA] = { score: clampedScore, status: resolvedStatus };
    return { score: clampedScore, status: resolvedStatus };
  }

  return {
    DIPLOMACY_MIN_SCORE,
    DIPLOMACY_MAX_SCORE,
    REPUTATION_DELTAS,
    WAR_RIVAL_REPUTATION_MULTIPLIER,
    PLAYER_DIPLOMACY_ID,
    PLAYER_DIPLOMACY_ENTITY,
    DIPLOMACY_STATUS,
    PLAYER_STANDING,
    INITIAL_DIPLOMACY_PAIRS,
    INITIAL_PLAYER_RELATIONS,
    getDiplomacyEntities,
    clampDiplomacyScore,
    getDefaultStatusForScore,
    getPlayerStandingForScore,
    formatDiplomacyStatusLabel,
    createInitialDiplomacyState,
    getFactionRelation,
    getAlliedFactions,
    getWarringFactions,
    setFactionRelation,
    applyPlayerReputationChange,
    syncPlayerDiplomacyWithFaction,
  };
});
