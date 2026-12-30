// Third-person camera: orbits Snaut, stays above ground and in front of walls.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { clamp } from './noise.js';

const C = CONFIG.camera;
const { damp, degToRad } = THREE.MathUtils;

export function createCamera(terrain, physics) {
  const lens = new THREE.PerspectiveCamera(C.fov, 1, 0.1, 1000);
  const target = new THREE.Vector3(), offset = new THREE.Vector3();
  let yaw = 0, pitch = degToRad(C.pitch), distance = C.distance, shown = C.distance;
  let idleLook = 0, shakeAmount = 0, tilt = 0;

  return {
    lens,
    get yaw() { return yaw; },
    shake(amount) { shakeAmount = Math.max(shakeAmount, amount); },
    snapBehind(position, facing) {
      yaw = facing + Math.PI;
      pitch = degToRad(C.pitch);
      target.copy(position);
      target.y += C.height;
    },
    update(dt, player, look) {
      yaw -= look.x * 0.005;
      pitch = clamp(pitch + look.y * 0.004, -0.35, 1.35);
      distance = clamp(distance * Math.exp(look.zoom * 0.001), C.min, C.max);

      // Drift round behind Snaut unless the player has just looked around.
      idleLook = look.x || look.y ? 0 : idleLook + dt;
      if (idleLook > 1.2 && player.moving && player.state === 'ground') {
        const behind = player.yaw + Math.PI;
        const turn = Math.atan2(Math.sin(behind - yaw), Math.cos(behind - yaw));
        if (Math.abs(turn) < 2.4) yaw += turn * (1 - Math.exp(-C.autoFollow * dt));
      }

      const p = player.position;
      target.set(damp(target.x, p.x, 14, dt), damp(target.y, p.y + C.height, 9, dt), damp(target.z, p.z, 14, dt));

      // On a big drop, rise up and pull back to show where he is heading.
      tilt = damp(tilt, player.diving ? 0.5 : 0, 1.6, dt);
      const angle = Math.min(pitch + tilt, 1.35);
      offset.set(Math.sin(yaw) * Math.cos(angle), Math.sin(angle), Math.cos(yaw) * Math.cos(angle));

      const clear = physics.rayDistance(target, offset) - 0.3;
      const wanted = Math.max(0.8, Math.min(distance * (1 + tilt * 0.6), clear));
      shown = wanted < shown ? damp(shown, wanted, 25, dt) : damp(shown, wanted, 2.5, dt);

      lens.position.copy(target).addScaledVector(offset, shown);
      lens.position.y = Math.max(lens.position.y, terrain.heightAt(lens.position.x, lens.position.z) + 0.4);
      shakeAmount = damp(shakeAmount, 0, 7, dt);
      lens.lookAt(target);
      lens.position.y += (Math.random() - 0.5) * shakeAmount;
    },
  };
}
