// Loads Kenney Space Kit models and places everything listed in level.js.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CONFIG } from './config.js';
import { LEVEL, TERRAIN } from './level.js';
import { seededRandom } from './noise.js';

// Recolour the kit by its material names. Mars-red rocks become moon rocks.
const PALETTE = {
  rock: { color: 0x8d8b88 },
  rockTrack: { color: 0x9d9b97 },
  rockDark: { color: 0x5f5e5d },
  metal: { metalness: 0.25, roughness: 0.5 },
  metalDark: { metalness: 0.25, roughness: 0.5 },
  metalRed: { color: 0xff9a2e, roughness: 0.55 },
  crystal: { color: 0x2fe39a, emissive: 0x18c77e, emissiveIntensity: 0.9, roughness: 0.25 },
};

const loader = new GLTFLoader();
const templates = new Map();
const materials = new Map();

function kitMaterial(source) {
  if (!materials.has(source.name)) {
    // The kit ships unlit and fully metallic, so rebuild each material to react to our sun.
    const m = new THREE.MeshStandardMaterial({ name: source.name, color: source.color, roughness: 0.8, metalness: 0, flatShading: true });
    m.setValues(PALETTE[source.name] ?? {});
    materials.set(source.name, m);
  }
  return materials.get(source.name);
}

// Returns a fresh copy of a kit model, centred on its own origin.
export async function loadModel(name) {
  if (!templates.has(name)) {
    templates.set(name, loader.loadAsync(`${CONFIG.assets.kit}${name}.glb`).then(({ scene }) => {
      scene.children[0].position.set(0, 0, 0);                 // every kit export sits at (2, 0, 1.5)
      scene.traverse((o) => {
        if (!o.isMesh) return;
        o.material = kitMaterial(o.material);
        o.castShadow = o.receiveShadow = true;
      });
      return scene;
    }));
  }
  return (await templates.get(name)).clone();
}

// Loose rocks. Small ones are decoration, big ones you can stand on.
function scatterRocks(terrain) {
  const rand = seededRandom(CONFIG.terrain.seed + 1);
  const items = [];
  for (let tries = 0; items.length < CONFIG.terrain.rocks && tries < 2000; tries++) {
    const x = (rand() * 2 - 1) * 105, z = (rand() * 2 - 1) * 105, big = rand() < 0.25, rot = rand() * 360;
    if (Math.hypot(x, z) > 105 || TERRAIN.flats.some((f) => Math.hypot(x - f.x, z - f.z) < f.radius + 2)) continue;
    if (LEVEL.some(({ at }) => Math.hypot(x - at[0], z - at[1]) < 7)) continue;
    if (terrain.normalAt(x, z).y < 0.9) continue;
    const choices = big ? ['rock_largeA', 'rock_largeB', 'rock'] : ['rocks_smallA', 'rocks_smallB'];
    items.push({
      model: choices[Math.floor(rand() * choices.length)], at: [x, z], rot,
      y: big ? -0.4 : -0.05, scale: big ? 3 + rand() * 4 : 1.5 + rand() * 2.5, solid: big,
    });
  }
  return items;
}

export async function buildLevel(terrain) {
  const solids = new THREE.Group(), decor = new THREE.Group();
  solids.name = 'solids';
  decor.name = 'decor';
  const seats = [];

  await Promise.all([...LEVEL, ...scatterRocks(terrain)].map(async (item) => {
    const [x, z] = item.at;
    const ground = terrain.heightAt(x, z);
    const y = item.alt !== undefined ? terrain.baseLevel + item.alt : ground + (item.y ?? 0);
    const scale = [item.scale ?? 4].flat();
    const object = await loadModel(item.model);
    object.position.set(x, y, z);
    object.rotation.y = THREE.MathUtils.degToRad(item.rot ?? 0);
    object.scale.set(scale[0], scale[1] ?? scale[0], scale[2] ?? scale[0]);
    (item.solid === false ? decor : solids).add(object);

    if (item.legs) {
      const pillar = await loadModel('pipe_supportHigh');       // 1 unit tall, so scale = height
      pillar.position.set(x, ground - 0.4, z);
      pillar.scale.set(3, y - ground + 0.4, 3);
      solids.add(pillar);
    }
    // Kenney's seats are 0.169 units high.
    if (item.seat) seats.push({ position: new THREE.Vector3(x, y + 0.169 * object.scale.y, z), floor: y, yaw: object.rotation.y });
  }));

  return { solids, decor, seats };
}
