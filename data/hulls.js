'use strict';

/**
 * Ship Hull definitions: mass, massLimit, crew, armor, pivot offsets, engine mounts,
 * hitbox radii, shield radii, and weapon hardpoints.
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
  const HULLS_DATA = [
    {
      name: 'Anvil',
      hullClass: 'Fighter',
      price: 28000, // base hull credits
      mass: 1416, // kg
      massLimit: 4646, // kg (hull + stock outfits/weapons/engines + 200 kg cargo)
      crew: 1,
      armor: 10,
      defaultOutfits: {
        jump_drive: 1,
        jump_fuel_cell: 2,
        small_reactor: 1,
        medium_shield_generator: 1,
      },
      pivot: { x: 15.5, y: 16.5 },
      engine_mounts: [
        { x: 15, y: 24 },
      ],
      engine_mount: { x: 15, y: 24 },
      img: 'img/ships/Anvil.png',
      hullRadius: 7,
      shieldRadius: 20,
      hardpoints: [
        {
          size: 0,
          rating: 'Light',
          allowsTurret: false,
          allowedWeaponTypes: ['fixed'],
          onTop: false,
          location: { x: 15, y: 17 },
        },
      ],
    },
    {
      name: 'Avocado',
      hullClass: 'Utility',
      price: 45000, // base hull credits
      mass: 3804, // kg
      massLimit: 11614, // kg (hull + stock outfits/weapons/engines + 4500 kg cargo)
      crew: 1,
      armor: 10,
      defaultOutfits: {
        jump_drive: 1,
        jump_fuel_cell: 6,
        small_reactor: 1,
        small_shield_generator: 1,
      },
      pivot: { x: 15.5, y: 20 },
      engine_mounts: [
        { x: 15, y: 28 },
      ],
      engine_mount: { x: 15, y: 28 },
      img: 'img/ships/Avocado.png',
      hullRadius: 7,
      shieldRadius: 20,
      hardpoints: [
        {
          size: 0,
          rating: 'Light Turret',
          allowsTurret: true,
          allowedWeaponTypes: ['fixed', 'turret'],
          onTop: true,
          location: { x: 15, y: 20 },
        },
      ],
    },
    {
      name: 'Boat',
      hullClass: 'Light Freighter',
      price: 110000, // base hull credits
      mass: 8977, // kg
      massLimit: 27627, // kg (hull + stock outfits/weapons/engines + 13000 kg cargo)
      crew: 3,
      armor: 40,
      defaultOutfits: {
        jump_drive: 1,
        jump_fuel_cell: 8,
        medium_reactor: 1,
        medium_shield_generator: 1,
      },
      pivot: { x: 14, y: 16 },
      engine_mounts: [
        { x: 9, y: 30 },
        { x: 19, y: 30 },
      ],
      engine_mount: { x: 9, y: 30 },
      img: 'img/ships/Boat.png',
      hullRadius: 10,
      shieldRadius: 20,
      hardpoints: [
        {
          size: 0,
          rating: 'Light Turret',
          allowsTurret: true,
          allowedWeaponTypes: ['fixed', 'turret'],
          onTop: true,
          location: { x: 14, y: 6 },
        },
      ],
    },
    {
      name: 'Crab',
      hullClass: 'Utility',
      price: 32000, // base hull credits
      mass: 2119, // kg
      massLimit: 7999, // kg (hull + stock outfits/weapons/engines + 2400 kg cargo)
      crew: 1,
      armor: 10,
      defaultOutfits: {
        jump_drive: 1,
        jump_fuel_cell: 4,
        medium_reactor: 1,
        small_shield_generator: 1,
      },
      pivot: { x: 16.5, y: 18 },
      engine_mounts: [
        { x: 15, y: 25 },
      ],
      engine_mount: { x: 15, y: 25 },
      img: 'img/ships/Crab.png',
      hullRadius: 7,
      shieldRadius: 20,
      hardpoints: [
        {
          size: 0,
          rating: 'Light',
          allowsTurret: false,
          allowedWeaponTypes: ['fixed'],
          onTop: false,
          location: { x: 4, y: 11 },
        },
        {
          size: 0,
          rating: 'Light',
          allowsTurret: false,
          allowedWeaponTypes: ['fixed'],
          onTop: false,
          location: { x: 27, y: 11 },
        },
      ],
    },
    {
      name: 'Delta',
      hullClass: 'Interceptor',
      price: 12000, // base hull credits
      mass: 906, // kg
      massLimit: 2916, // kg (hull + stock outfits/weapons/engines + 200 kg cargo)
      crew: 1,
      armor: 10,
      defaultOutfits: {
        small_reactor: 1,
        small_shield_generator: 1,
      },
      pivot: { x: 15.5, y: 18 },
      engine_mounts: [
        { x: 14, y: 25 },
      ],
      engine_mount: { x: 14, y: 25 },
      img: 'img/ships/Delta.png',
      hullRadius: 6,
      shieldRadius: 20,
      hardpoints: [
        {
          size: 0,
          rating: 'Light',
          allowsTurret: false,
          allowedWeaponTypes: ['fixed'],
          onTop: false,
          location: { x: 14, y: 16 },
        },
      ],
    },
    {
      name: 'Hammer',
      hullClass: 'Heavy Fighter',
      price: 85000, // base hull credits
      mass: 1743, // kg
      massLimit: 5123, // kg (hull + stock outfits/weapons/engines + 100 kg cargo)
      crew: 1,
      armor: 100,
      defaultOutfits: {
        jump_drive: 1,
        jump_fuel_cell: 3,
        small_reactor: 1,
        medium_shield_generator: 1,
      },
      pivot: { x: 16.5, y: 15 },
      engine_mounts: [
        { x: 15, y: 24 },
      ],
      engine_mount: { x: 15, y: 24 },
      img: 'img/ships/Hammer.png',
      hullRadius: 8,
      shieldRadius: 20,
      hardpoints: [
        {
          size: 0,
          rating: 'Light',
          allowsTurret: false,
          allowedWeaponTypes: ['fixed'],
          onTop: false,
          location: { x: 6, y: 9 },
        },
        {
          size: 0,
          rating: 'Light',
          allowsTurret: false,
          allowedWeaponTypes: ['fixed'],
          onTop: false,
          location: { x: 11, y: 8 },
        },
        {
          size: 0,
          rating: 'Light',
          allowsTurret: false,
          allowedWeaponTypes: ['fixed'],
          onTop: false,
          location: { x: 20, y: 8 },
        },
        {
          size: 0,
          rating: 'Light',
          allowsTurret: false,
          allowedWeaponTypes: ['fixed'],
          onTop: false,
          location: { x: 25, y: 9 },
        },
      ],
    },
    {
      name: 'Protogon',
      hullClass: 'Courier',
      price: 52000, // base hull credits
      mass: 3643, // kg
      massLimit: 9493, // kg (hull + stock outfits/weapons/engines + 2000 kg cargo)
      crew: 1,
      armor: 10,
      defaultOutfits: {
        jump_drive: 1,
        jump_fuel_cell: 6,
        medium_reactor: 1,
        medium_shield_generator: 1,
      },
      pivot: { x: 11, y: 13 },
      engine_mounts: [
        { x: 9, y: 20 },
      ],
      engine_mount: { x: 9, y: 20 },
      img: 'img/ships/Protogon.png',
      hullRadius: 7,
      shieldRadius: 20,
      hardpoints: [
        {
          size: 0,
          rating: 'Light',
          allowsTurret: false,
          allowedWeaponTypes: ['fixed'],
          onTop: false,
          location: { x: 9, y: 12 },
        },
      ],
    },
    {
      name: 'Shadow',
      hullClass: 'Heavy Interceptor',
      price: 68000, // base hull credits
      mass: 2767, // kg
      massLimit: 8167, // kg (hull + stock outfits/weapons/engines + 200 kg cargo)
      crew: 2,
      armor: 10,
      defaultOutfits: {
        jump_drive: 1,
        jump_fuel_cell: 4,
        medium_reactor: 1,
        medium_shield_generator: 1,
      },
      pivot: { x: 15.5, y: 17 },
      engine_mounts: [
        { x: 13, y: 27 },
        { x: 18, y: 27 },
      ],
      engine_mount: { x: 13, y: 27 },
      img: 'img/ships/Shadow.png',
      hullRadius: 10,
      shieldRadius: 20,
      hardpoints: [
        {
          size: 0,
          rating: 'Light',
          allowsTurret: false,
          allowedWeaponTypes: ['fixed'],
          onTop: false,
          location: { x: 14, y: 8 },
        },
        {
          size: 0,
          rating: 'Light',
          allowsTurret: false,
          allowedWeaponTypes: ['fixed'],
          onTop: false,
          location: { x: 17, y: 8 },
        },
      ],
    },
    {
      name: 'Shuttle',
      hullClass: 'Light Shuttle',
      price: 16000, // base hull credits
      mass: 2050, // kg
      massLimit: 6560, // kg (hull + stock outfits/weapons/engines + 1500 kg cargo)
      crew: 1,
      armor: 10,
      defaultOutfits: {
        jump_drive: 1,
        jump_fuel_cell: 4,
        small_reactor: 1,
        small_shield_generator: 1,
      },
      pivot: { x: 14.5, y: 16 },
      engine_mounts: [
        { x: 14, y: 26 },
      ],
      engine_mount: { x: 14, y: 26 },
      img: 'img/ships/Shuttle.png',
      hullRadius: 6,
      shieldRadius: 20,
      hardpoints: [
        {
          size: 0,
          rating: 'Light',
          allowsTurret: false,
          allowedWeaponTypes: ['fixed'],
          onTop: false,
          location: { x: 8, y: 15 },
        },
      ],
    },
    {
      name: 'Skate',
      hullClass: 'Light Fighter',
      price: 22000, // base hull credits
      mass: 1865, // kg
      massLimit: 4925, // kg (hull + stock outfits/weapons/engines + 150 kg cargo)
      crew: 1,
      armor: 10,
      defaultOutfits: {
        jump_drive: 1,
        jump_fuel_cell: 3,
        small_reactor: 1,
        small_shield_generator: 1,
      },
      pivot: { x: 15.5, y: 14 },
      engine_mounts: [
        { x: 15, y: 23 },
      ],
      engine_mount: { x: 15, y: 23 },
      img: 'img/ships/Skate.png',
      hullRadius: 7,
      shieldRadius: 20,
      hardpoints: [
        {
          size: 0,
          rating: 'Light',
          allowsTurret: false,
          allowedWeaponTypes: ['fixed'],
          onTop: false,
          location: { x: 15, y: 14 },
        },
      ],
    },
  ];

  return {
    HULLS_DATA,
  };
});
