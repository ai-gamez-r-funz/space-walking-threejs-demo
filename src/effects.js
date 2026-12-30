// Moon dust and boot prints. Both reuse fixed pools, so they never slow down.
import * as THREE from 'three';
import { CONFIG } from './config.js';

export function createEffects(scene, terrain) {
  // --- Dust: with no air, every grain flies in a clean arc and drops straight down. ---
  const count = CONFIG.effects.dust;
  const positions = new Float32Array(count * 3), colors = new Float32Array(count * 4);
  const grains = Array.from({ length: count }, () => ({ v: new THREE.Vector3(), life: 0 }));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 4));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    size: 0.16, map: softDot(), vertexColors: true, transparent: true, depthWrite: false,
  }));
  points.frustumCulled = false;
  scene.add(points);
  let nextGrain = 0;

  // --- Footprints ---
  const prints = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.24, 0.42).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: bootPrint(), color: 0x1c1b1b, transparent: true, opacity: 0.55, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    }),
    CONFIG.effects.footprints,
  );
  prints.frustumCulled = false;
  prints.count = 0;
  scene.add(prints);
  let nextPrint = 0;
  const matrix = new THREE.Matrix4(), tilt = new THREE.Quaternion(), turn = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0), normal = new THREE.Vector3(), place = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);

  return {
    dust(origin, amount, speed) {
      for (let i = 0; i < amount; i++) {
        const k = nextGrain = (nextGrain + 1) % count;
        const angle = Math.random() * Math.PI * 2, out = speed * (0.4 + Math.random() * 0.8);
        grains[k].v.set(Math.cos(angle) * out, speed * (0.3 + Math.random() * 0.7), Math.sin(angle) * out);
        grains[k].life = 1;
        positions.set([origin.x + Math.cos(angle) * 0.3, origin.y + 0.06, origin.z + Math.sin(angle) * 0.3], k * 3);
      }
    },

    footprint(origin, yaw, side) {
      const x = origin.x + Math.cos(yaw) * 0.16 * side, z = origin.z - Math.sin(yaw) * 0.16 * side;
      place.set(x, terrain.heightAt(x, z) + 0.015, z);
      tilt.setFromUnitVectors(up, terrain.normalAt(x, z, normal));
      matrix.compose(place, tilt.multiply(turn.setFromAxisAngle(up, yaw)), one);
      prints.setMatrixAt(nextPrint, matrix);
      prints.instanceMatrix.needsUpdate = true;
      nextPrint = (nextPrint + 1) % CONFIG.effects.footprints;
      prints.count = Math.max(prints.count, nextPrint);
    },

    update(dt) {
      for (let k = 0; k < count; k++) {
        const g = grains[k], i = k * 3;
        if (g.life > 0) {
          g.life -= dt * 0.5;
          g.v.y -= CONFIG.gravity * dt;
          positions[i] += g.v.x * dt;
          positions[i + 1] += g.v.y * dt;
          positions[i + 2] += g.v.z * dt;
          if (positions[i + 1] < terrain.heightAt(positions[i], positions[i + 2])) g.life = 0;
        }
        colors.set([0.62, 0.61, 0.59, Math.max(0, g.life) * 0.8], k * 4);
      }
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.color.needsUpdate = true;
    },
  };
}

function paint(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  return new THREE.CanvasTexture(canvas);
}

const softDot = () => paint(32, 32, (c) => {
  const g = c.createRadialGradient(16, 16, 2, 16, 16, 16);
  g.addColorStop(0, '#fff');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 32, 32);
});

// Ridged sole, after that famous photograph.
const bootPrint = () => paint(64, 112, (c) => {
  c.beginPath();
  c.roundRect(8, 4, 48, 104, 24);
  c.clip();
  c.fillStyle = 'rgba(255,255,255,.55)';
  c.fillRect(0, 0, 64, 112);
  c.fillStyle = '#fff';
  for (let y = 8; y < 112; y += 13) c.fillRect(0, y, 64, 7);
});
