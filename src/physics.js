// Collision: a capsule (Snaut) against the terrain and every solid model.
import * as THREE from 'three';
import { Octree } from 'three/addons/math/Octree.js';
import { Capsule } from 'three/addons/math/Capsule.js';
import { CONFIG } from './config.js';

const { radius, height, stepHeight, maxSlope } = CONFIG.player;
const FLOOR = Math.cos(THREE.MathUtils.degToRad(maxSlope));

export function createPhysics(terrain, solids) {
  solids.updateMatrixWorld(true);
  const octree = new Octree();
  octree.fromGraphNode(solids);

  const capsule = new Capsule(new THREE.Vector3(), new THREE.Vector3(), radius);
  const before = new THREE.Vector3(), raised = new THREE.Vector3();
  const ray = new THREE.Ray();

  const placeCapsule = (p) => {
    capsule.start.set(p.x, p.y + radius, p.z);
    capsule.end.set(p.x, p.y + height - radius, p.z);
  };

  // Push `p` (feet position) out of anything it overlaps. Triangles are handled one
  // at a time so that a floor and a wall never blend into a fake climbable slope.
  function resolve(p, velocity) {
    const hit = { floor: false, wall: false, terrain: false };
    const triangles = [];
    placeCapsule(p);
    octree.getCapsuleTriangles(capsule, triangles);
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const triangle of triangles) {
        placeCapsule(p);
        const contact = octree.triangleCapsuleIntersect(capsule, triangle);
        if (!contact || contact.depth < 1e-5) continue;
        const { normal, depth } = contact;
        moved = true;
        if (normal.y > FLOOR) {
          p.y += depth / normal.y;                             // straight up, so he never creeps sideways
          hit.floor = true;
        } else {
          p.addScaledVector(normal, depth);
          if (Math.abs(normal.y) < 0.9) hit.wall = true;
          const into = velocity ? velocity.dot(normal) : 0;
          if (into < 0) velocity.addScaledVector(normal, -into);
        }
      }
      if (!moved) break;
    }
    const ground = terrain.heightAt(p.x, p.z);
    if (p.y <= ground) { p.y = ground; hit.terrain = true; hit.floor = true; }
    return hit;
  }

  // Advance `p` by velocity * dt. Returns { grounded, terrain }.
  function move(p, velocity, dt, wasGrounded) {
    before.copy(p);
    p.addScaledVector(velocity, dt);
    const travel = Math.hypot(p.x - before.x, p.z - before.z);
    const wanted = velocity.clone();
    let hit = resolve(p, velocity);

    // Blocked while walking? If it is only a step, glide up it like a short ramp.
    if (hit.wall && wasGrounded && travel > 0) {
      const reach = (radius + 0.1) / Math.max(Math.hypot(wanted.x, wanted.z), 0.01);
      const x = before.x + wanted.x * reach, z = before.z + wanted.z * reach;
      const rise = floorBelow(x, before.y + stepHeight + 0.05, z) - before.y;
      raised.copy(before);
      raised.y += stepHeight;
      raised.x += wanted.x * dt;
      raised.z += wanted.z * dt;
      if (rise > 0.02 && rise <= stepHeight && !resolve(raised, null).wall) {
        p.set(before.x + wanted.x * dt, before.y + Math.min(rise, travel * 1.6), before.z + wanted.z * dt);
        resolve(p, null);
        velocity.set(wanted.x, 0, wanted.z);
        return { grounded: true, terrain: false };
      }
    }
    if (hit.floor && velocity.y <= 0.01) return { grounded: true, terrain: hit.terrain };

    // Glide down slopes and small steps too, rather than floating off each one.
    if (wasGrounded && velocity.y <= 0) {
      const gap = p.y - floorBelow(p.x, p.y + 0.1, p.z);
      if (gap <= stepHeight) {
        p.y -= Math.min(Math.max(gap, 0), 0.02 + travel * 1.6);
        hit = resolve(p, null);
        return { grounded: true, terrain: hit.terrain };
      }
    }
    return { grounded: false, terrain: false };
  }

  // Distance along a ray to the nearest solid, or Infinity.
  function rayDistance(origin, direction) {
    ray.origin.copy(origin);
    ray.direction.copy(direction);
    const result = octree.rayIntersect(ray);
    return result ? result.distance : Infinity;
  }

  const DOWN = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
  function floorBelow(x, y, z) {
    return Math.max(terrain.heightAt(x, z), y - rayDistance(from.set(x, y, z), DOWN));
  }

  // Follow a jump to where it will land: { time, drop }.
  function predictLanding(position, velocity) {
    const p = position.clone(), v = velocity.clone(), next = new THREE.Vector3(), dir = new THREE.Vector3();
    const dt = 0.08;
    p.y += 0.3;
    for (let time = 0; time < 14; time += dt) {
      v.y -= CONFIG.gravity * dt;
      next.copy(p).addScaledVector(v, dt);
      const length = dir.subVectors(next, p).length();
      const blocked = rayDistance(p, dir.divideScalar(length)) < length;
      if (blocked || next.y < terrain.heightAt(next.x, next.z)) return { time, drop: position.y - next.y };
      p.copy(next);
    }
    return { time: 14, drop: position.y - p.y };
  }

  return { move, rayDistance, floorBelow, predictLanding };
}
