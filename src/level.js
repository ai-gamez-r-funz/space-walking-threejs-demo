// The world, as data. Add a line, refresh, and it is in the game (and solid).
//
//   model  any file in Kenney_SpaceKit/ without .glb (pictures: docs/kit-models.png)
//   at     [x, z] in metres. Base is [0, 0]. -X is the nebula, +X the rainbow, -Z the dark side.
//   y      height above the ground at that spot (default 0; negative sinks it in)
//   alt    use instead of y: a fixed height above base level, for platforms
//          (platform tops are recessed: you stand 0.05 x scale above alt)
//   rot    degrees around the vertical axis
//   scale  number or [x, y, z] (default 4, which suits Snaut)
//   legs   true = add a pillar down to the ground
//   solid  false = Snaut can walk through it
//   seat   true = Snaut can sit on it

export const TERRAIN = {
  // Raised lumps. Climbable while height / radius stays under about 0.6.
  hills: [
    { x: 44, z: -46, radius: 34, height: 15 },
    { x: 26, z: 66, radius: 26, height: 9 },
    { x: -78, z: 44, radius: 26, height: 10 },
    { x: 86, z: 22, radius: 22, height: 8 },
  ],
  // The big named craters. Small ones are scattered from CONFIG.terrain.seed.
  craters: [
    { x: -66, z: -20, radius: 25, depth: 10, rim: 2.6 },  // the leap of faith lands here
    { x: -22, z: 50, radius: 17, depth: 6.5, rim: 1.8 },
    { x: 52, z: 24, radius: 14, depth: 5, rim: 1.4 },
    { x: 2, z: -58, radius: 15, depth: 6, rim: 1.6 },
  ],
  // Level ground for building on.
  flats: [
    { x: 0, z: 0, radius: 22, blend: 14 },
    { x: 44, z: -46, radius: 4, blend: 6 },
  ],
};

export const LEVEL = [
  // --- Base ---
  { model: 'hangar_largeA', at: [4, -15], rot: 0 },
  { model: 'hangar_roundGlass', at: [17, -9], rot: 20, scale: 3 },
  { model: 'corridor_window', at: [4, 16], rot: 90 },
  { model: 'corridor', at: [0, 16], rot: 90 },
  { model: 'corridor', at: [8, 16], rot: 90 },
  { model: 'machine_generatorLarge', at: [17, 4], rot: -60 },
  { model: 'machine_wireless', at: [13, 12], rot: 30 },
  { model: 'satelliteDish_large', at: [-7, 19], rot: 200, scale: 6 },
  { model: 'barrels', at: [-2.5, -9.5], rot: 15 },
  { model: 'barrel', at: [-4.5, -8.5] },
  { model: 'rover', at: [-9, 9], rot: 130, scale: 6 },

  // A rocket, stacked from parts
  { model: 'rocket_baseA', at: [22, -26], scale: 4 },
  { model: 'rocket_fuelA', at: [22, -26], y: 6.4, scale: 4 },
  { model: 'rocket_sidesA', at: [22, -26], y: 8.4, scale: 4 },
  { model: 'rocket_topB', at: [22, -26], y: 12.4, scale: 4 },

  // Front-row seats for the nebula
  { model: 'platform_large', at: [-13, 4], rot: 0, scale: 3 },
  { model: 'desk_chairArms', at: [-13, 2.6], y: 0.15, rot: -90, scale: 2.3, seat: true },
  { model: 'desk_chairArms', at: [-13, 5.4], y: 0.15, rot: -90, scale: 2.3, seat: true },

  // --- The climb: hop from ledge to ledge, then leap into the big crater ---
  { model: 'rock_largeA', at: [-14, -9], rot: 40, scale: 5 },
  { model: 'platform_large', at: [-19, -13], alt: 3.6, legs: true, scale: 2.6 },
  { model: 'platform_small', at: [-25, -10], alt: 5.8, legs: true, scale: 4 },
  { model: 'platform_small', at: [-29, -16], alt: 8, legs: true, scale: 4 },
  { model: 'platform_large', at: [-23, -21], alt: 10.2, legs: true, scale: 2.6 },
  { model: 'platform_small', at: [-29, -26], alt: 12.4, legs: true, scale: 4 },
  { model: 'platform_large', at: [-36, -21], alt: 14.8, legs: true, scale: 4 },
  { model: 'platform_long', at: [-43.4, -21], alt: 14.8, scale: [4, 4, 2] },     // diving board
  { model: 'desk_chairStool', at: [-34, -22.4], alt: 15, rot: -90, scale: 2.3, seat: true },

  // --- Out on the surface ---
  { model: 'satelliteDish_detailed', at: [46, -48], rot: 210, scale: 6 },          // hill summit
  { model: 'desk_chair', at: [41.5, -44], rot: -90, scale: 2.3, seat: true },
  { model: 'craft_miner', at: [-22, 50], rot: 35, scale: 4, y: -0.2 },            // crash site
  { model: 'barrel', at: [-17, 46], rot: 10 },
  { model: 'gate_complex', at: [2, -58], rot: 0, scale: 7 },
  { model: 'rock_crystalsLargeA', at: [53, 27], rot: 80, scale: 6, y: -0.2 },
  { model: 'rock_crystalsLargeB', at: [48, 21], rot: 10, scale: 4, y: -0.2 },
  { model: 'rock_crystals', at: [56, 20], rot: 200, scale: 4, y: -0.1 },
  { model: 'meteor_half', at: [-70, -14], rot: 20, scale: 6, y: -0.4 },
  { model: 'bones', at: [28, 68], rot: 60, scale: 6, y: -0.2 },
  { model: 'alien', at: [-84, 50], rot: 125, scale: 1.1, y: 0.42 },                // shh
];
