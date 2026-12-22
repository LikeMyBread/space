'use strict';

/**
 * Weapon definitions: damage, mount sizes, attachment points,
 * fire rates, and projectile characteristics.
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
  const HARDPOINT_RATINGS = {
    LIGHT: 'Light',
    LIGHT_TURRET: 'Light Turret',
  };

  const WEAPON_MOUNT_TYPES = {
    FIXED: 'fixed',
    TURRET: 'turret',
  };

  const light_blaster = {
    id: 'light_blaster',
    name: 'Light Blaster',
    rating: HARDPOINT_RATINGS.LIGHT, // Light class weapon
    mountType: WEAPON_MOUNT_TYPES.FIXED, // 'fixed' or 'turret'
    isTurret: false,
    mass: 50, // kg
    price: 1800, // credits
    damage: 4,
    img: 'img/weapons/Blaster.png',
    size: 0,
    attachmentPoint: { x: 2, y: 10 }, // down and to the right of top left corner (0-indexed)
    projectileOrigin: { x: 2, y: 2 }, // relative to weapon top-left
    fireRate: 2, // shots per second
    energyCost: 200, // Joules consumed per shot
    inaccuracy: 2, // degrees (+/- spread around aiming direction)
    durationVariability: 5, // percent (maximum random shortening applied to projectile lifetime on spawn)
    fadeStart: 0.5, // fraction of base lifetime remaining below which damage & opacity fade linearly to 0
    projectile: {
      damage: 4,
      img: 'img/weapons/Blaster Bolt.png',
      pivot: { x: 2, y: 2 },
      speed: 100, // px/s
      rotation: 0.1, // spin speed in rad/tick
      rotationSpeed: 0.1,
      lifetime: 0.875, // real seconds (actual range is 315px at speed 100 * 3.6 px/s)
    },
  };

  const light_blaster_turret = {
    ...light_blaster,
    id: 'light_blaster_turret',
    name: 'Light Blaster Turret',
    mountType: WEAPON_MOUNT_TYPES.TURRET,
    isTurret: true,
    mass: 150, // kg
    price: 4500, // credits
    img: 'img/weapons/Blaster Turret.png',
    attachmentPoint: { x: 9, y: 10 },
    projectileOrigin: { x: 9, y: 1 },
    projectile: { ...light_blaster.projectile },
  };

  const WEAPONS_DATA = {
    light_blaster,
    light_blaster_turret,
  };

  /**
   * Returns true if a weapon is compatible with a given hull hardpoint.
   * - 'Light' hardpoints can only mount Light fixed weapons.
   * - 'Light Turret' hardpoints can mount either Light fixed or Light turreted weapons.
   */
  function canMountWeaponOnHardpoint(weapon, hardpoint) {
    if (!weapon || !hardpoint) return false;
    const hpRating = hardpoint.rating || (hardpoint.allowsTurret ? HARDPOINT_RATINGS.LIGHT_TURRET : HARDPOINT_RATINGS.LIGHT);
    const weaponRating = weapon.rating || (weapon.size === 0 ? HARDPOINT_RATINGS.LIGHT : null);
    const isTurretWeapon = weapon.mountType === WEAPON_MOUNT_TYPES.TURRET || weapon.isTurret === true;

    if (hpRating === HARDPOINT_RATINGS.LIGHT_TURRET) {
      return weaponRating === HARDPOINT_RATINGS.LIGHT;
    }
    if (hpRating === HARDPOINT_RATINGS.LIGHT) {
      return weaponRating === HARDPOINT_RATINGS.LIGHT && !isTurretWeapon;
    }
    return false;
  }

  /**
   * Lists the weapon mount categories accepted by a hardpoint.
   */
  function getHardpointSupportedWeaponTypes(hardpoint) {
    if (!hardpoint) return [];
    const hpRating = hardpoint.rating || (hardpoint.allowsTurret ? HARDPOINT_RATINGS.LIGHT_TURRET : HARDPOINT_RATINGS.LIGHT);
    if (hpRating === HARDPOINT_RATINGS.LIGHT_TURRET) {
      return ['Light Fixed', 'Light Turret'];
    }
    if (hpRating === HARDPOINT_RATINGS.LIGHT) {
      return ['Light Fixed'];
    }
    return [];
  }

  return {
    HARDPOINT_RATINGS,
    WEAPON_MOUNT_TYPES,
    WEAPONS_DATA,
    canMountWeaponOnHardpoint,
    getHardpointSupportedWeaponTypes,
  };
});
