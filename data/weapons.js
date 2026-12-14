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
  const WEAPONS_DATA = {
    light_blaster: {
      name: 'Light Blaster',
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
        pivot: { x: 1, y: 1 },
        speed: 100, // px/s
        rotation: 0.1, // spin speed in rad/tick
        rotationSpeed: 0.1,
        lifetime: 0.875, // real seconds (actual range is 315px at speed 100 * 3.6 px/s)
      },
    },
  };

  return {
    WEAPONS_DATA,
  };
});
