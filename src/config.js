// Every number that changes how the game FEELS lives here.
// Distances are metres, times are seconds, angles are degrees. Snaut is 1.9 m tall.

export const CONFIG = {
  gravity: 2.4,             // Real moon: 1.62. Earth: 9.81. A touch over lunar keeps jumps snappy.

  player: {
    spawn: { x: 9, z: 1, facing: -90 }, // facing: 0 = +Z, 90 = +X, -90 = -X (towards the nebula)
    walkSpeed: 2.4,
    runSpeed: 6,
    jumpSpeed: 4.6,         // peak height = jumpSpeed² / (2 × gravity), so about 4.4 m
    jumpCut: 0.45,          // let go of jump early and keep this much of the upward speed
    groundGrip: 9,          // how quickly he reaches the speed you ask for
    airControl: 1.1,        // the same, in mid-air
    maxSlope: 50,           // steeper than this and he slides
    stepHeight: 0.45,       // stairs and kerbs he walks straight up
    radius: 0.4,
    height: 1.8,
  },

  leap: {
    minDrop: 7,             // jump somewhere that lands this far below = somersault
    fallDrop: 5,            // walk off something this high = freefall pose
  },

  camera: { distance: 7, min: 2.5, max: 18, pitch: 14, height: 1.5, fov: 55, autoFollow: 0.9 },

  terrain: {
    seed: 7,                // change this for a new scatter of small craters, bumps and rocks
    size: 300,              // width of the terrain mesh
    cell: 1,                // metres between vertices: smaller = smoother and slower
    curveRadius: 420,       // smaller = tighter little planet, very large = flat
    playRadius: 112,        // Snaut is stopped here
    fadeStart: 114,         // the ground melts into the skybox between these two radii
    fadeEnd: 148,
    bumps: 1.5,             // height of the gentle rolling noise
    smallCraters: 46,
    rocks: 60,
  },

  light: { sun: [0.55, 0.62, 0.55], sunColor: 0xfffaf2, sunIntensity: 3, sky: 1.1 },

  effects: { dust: 260, footprints: 180 },

  assets: {
    snaut: 'Snaut/Character/Meshy_AI_Standing_in_a_T_Pose_an_astronaut_20261230_animate.glb',
    snautNormal: 'Snaut/Textures/texture_normal.png',
    kit: 'Kenney_SpaceKit/',
    skybox: 'Skybox_Cubemap/',
    // three.js wants +X, -X, +Y, -Y, +Z, -Z. Images from panoramagenerator.com need
    // left before right, otherwise the four walls do not join up.
    skyboxFaces: ['left.png', 'right.png', 'up.png', 'down.png', 'front.png', 'back.png'],
  },
};
