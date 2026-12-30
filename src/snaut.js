// Snaut himself: loads the model and turns its raw clips into game-ready ones.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CONFIG } from './config.js';

// game name -> clip in the GLB.
//   from/to  use only part of the clip (seconds)
//   once     play once and hold the last frame
//   pin      hold the hips at this height; physics does the moving in mid-air
//   speed    playback rate
const CLIPS = {
  idle:     { clip: 'Idle' },
  walk:     { clip: 'Walking' },
  run:      { clip: 'Running' },
  jump:     { clip: 'Jump_with_Arms_Open', from: 1.35, to: 1.75, once: true, pin: 0.64 },
  runJump:  { clip: 'Jump_Over_Obstacle_2', from: 0.06, to: 0.36, once: true, pin: 0.7, speed: 0.6 },
  land:     { clip: 'Jump_with_Arms_Open', from: 2.15, to: 3.2, once: true, speed: 1.5 },
  leap:     { clip: 'Leap_of_Faith', from: 2.6, to: 5.36, once: true, pin: 0.7 },
  fall:     { clip: 'Fall1', pin: 0.75 },
  sit:      { clip: 'Sit_Cheer_with_Left_Hand', from: 0.95, to: 1.6, pingpong: true, speed: 0.25 },
  sitCheer: { clip: 'Sit_Cheer_with_Left_Hand' },
  cheer:    { clip: 'Victory_Cheer', once: true },
  call:     { clip: 'Call_Gesture', once: true },
};

const FPS = 30;
const HIPS = 'mixamorigHips.position';

function prepareClip(clips, name, { clip, from, to, pin }) {
  const source = THREE.AnimationClip.findByName(clips, clip);
  if (!source) throw new Error(`Snaut has no animation called "${clip}"`);
  const result = from === undefined
    ? source.clone()
    : THREE.AnimationUtils.subclip(source, name, Math.round(from * FPS), Math.round(to * FPS), FPS);
  result.name = name;

  // Remove baked-in travel: Snaut animates on the spot and physics moves him.
  const hips = result.tracks.find((t) => t.name === HIPS);
  hips.values = hips.values.slice();
  for (let i = 0; i < hips.values.length; i += 3) {
    hips.values[i] = 0;
    if (pin !== undefined) hips.values[i + 1] = pin;
    hips.values[i + 2] = -0.05;
  }
  return result;
}

export async function loadSnaut() {
  const [{ scene, animations }, normalMap] = await Promise.all([
    new GLTFLoader().loadAsync(CONFIG.assets.snaut),
    new THREE.TextureLoader().loadAsync(CONFIG.assets.snautNormal),
  ]);
  normalMap.flipY = false;                                     // glTF texture convention

  scene.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;                                   // skinned bounds do not follow the pose
    o.material.normalMap = normalMap;
    o.material.normalScale.set(0.6, 0.6);
    o.material.roughness = 0.55;
  });

  const root = new THREE.Group();
  root.name = 'snaut';
  root.add(scene);

  const mixer = new THREE.AnimationMixer(scene);
  const actions = {};
  for (const [name, spec] of Object.entries(CLIPS)) {
    const action = mixer.clipAction(prepareClip(animations, name, spec));
    if (spec.once) { action.setLoop(THREE.LoopOnce); action.clampWhenFinished = true; }
    if (spec.pingpong) action.setLoop(THREE.LoopPingPong);
    actions[name] = action;
  }

  let current = null, playingFor = 0;
  const snaut = {
    root,
    get animation() { return current; },
    get finished() { return !!current && !actions[current].isRunning(); },
    playingTime: () => playingFor,                               // seconds since the current clip began
    duration: (name) => actions[name].getClip().duration,

    play(name, { fade = 0.2, speed = CLIPS[name].speed ?? 1, restart = false } = {}) {
      const next = actions[name];
      if (name === current && !restart) { next.setEffectiveTimeScale(speed); return; }
      const previous = actions[current];
      next.reset().setEffectiveWeight(1).setEffectiveTimeScale(speed);
      if (previous && previous !== next) { previous.fadeOut(fade); next.fadeIn(fade); }
      next.play();
      current = name;
      playingFor = 0;
    },
    update(dt) { playingFor += dt; mixer.update(dt); },
  };
  snaut.play('idle');
  return snaut;
}
