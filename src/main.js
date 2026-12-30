// Start here: loads everything, wires it together, runs the loop.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { createTerrain } from './terrain.js';
import { buildLevel } from './kit.js';
import { createPhysics } from './physics.js';
import { loadSnaut } from './snaut.js';
import { createPlayer } from './player.js';
import { createCamera } from './camera.js';
import { createInput } from './input.js';
import { createEffects } from './effects.js';
import { createUI } from './ui.js';

const ui = createUI();

function createSun(scene) {
  const { sun, sunColor, sunIntensity } = CONFIG.light;
  const light = new THREE.DirectionalLight(sunColor, sunIntensity);
  const direction = new THREE.Vector3(...sun).normalize();
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  Object.assign(light.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 160 });
  light.shadow.normalBias = 0.05;
  scene.add(light, light.target);
  // Keep the shadowed area centred on Snaut, moving in whole metres to avoid shimmer.
  return (focus) => {
    light.target.position.copy(focus).round();
    light.position.copy(light.target.position).addScaledVector(direction, 80);
  };
}

async function start() {
  const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('view'), antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  THREE.DefaultLoadingManager.onProgress = (_, loaded, total) => ui.progress(loaded / total);
  const scene = new THREE.Scene();
  const sky = await new THREE.CubeTextureLoader().setPath(CONFIG.assets.skybox).loadAsync(CONFIG.assets.skyboxFaces);
  scene.background = sky;
  scene.environment = sky;                                     // nebula colours in the shadows and visor
  scene.environmentIntensity = CONFIG.light.sky;

  const terrain = createTerrain(sky);
  const [level, snaut] = await Promise.all([buildLevel(terrain), loadSnaut()]);
  scene.add(terrain.mesh, level.solids, level.decor, snaut.root);

  const physics = createPhysics(terrain, level.solids);
  const camera = createCamera(terrain, physics);
  const input = createInput(renderer.domElement);
  const effects = createEffects(scene, terrain);
  const aimSun = createSun(scene);
  const player = createPlayer({ snaut, physics, terrain, seats: level.seats, input, camera, effects, ui });

  const { x, z, facing } = CONFIG.player.spawn;
  player.teleport(x, z, facing);

  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight);
    camera.lens.aspect = innerWidth / innerHeight;
    camera.lens.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  function tick(dt) {
    player.update(dt);
    camera.update(dt, player, input.look);
    effects.update(dt);
    aimSun(player.position);
    input.endFrame();
  }

  // Handy from the browser console and for AI tools, e.g. game.player.teleport(44, -46)
  window.game = { CONFIG, scene, renderer, terrain, level, physics, player, camera, snaut, effects, input, ui, tick, paused: false };

  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const dt = THREE.MathUtils.clamp((now - last) / 1000, 0, 0.1);   // no giant step after a hidden tab
    last = now;
    if (!window.game.paused) tick(dt);
    renderer.render(scene, camera.lens);
  });
  ui.ready();
}

start().catch((error) => {
  console.error(error);
  ui.fail(`Something went wrong: ${error.message ?? 'a file could not be loaded'}. The browser console has details.`);
});
