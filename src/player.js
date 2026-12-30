// Movement rules and the choice of animation. States: 'ground', 'air', 'sit'.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { clamp } from './noise.js';

const P = CONFIG.player;
const { damp, degToRad } = THREE.MathUtils;
const SUBSTEP = 1 / 90;
const COYOTE = 0.12;         // you can still jump just after leaving a ledge
const JUMP_BUFFER = 0.15;    // and a press just before landing still counts
const SEAT_REACH = 2.2;

export function createPlayer({ snaut, physics, terrain, seats, input, camera, effects, ui }) {
  const position = snaut.root.position;
  const velocity = new THREE.Vector3();
  const direction = new THREE.Vector3(), normal = new THREE.Vector3();
  let state = 'ground', yaw = 0, targetYaw = 0;
  let onTerrain = true, sinceGround = 0, jumpWanted = 0, jumping = false, slideTime = 0;
  let takeoffY = 0, airTime = 0;
  let emote = null, seat = null, stride = 0, foot = 1, edgeToast = 0;

  function teleport(x, z, facing = 0) {
    const y = physics.floorBelow(x, 200, z);
    position.set(x, y, z);
    velocity.set(0, 0, 0);
    yaw = targetYaw = degToRad(facing);
    state = 'ground';
    seat = emote = null;
    jumping = false;
    camera.snapBehind(position, yaw);
    snaut.play('idle');
  }

  function leaveGround(jumped) {
    state = 'air';
    jumping = jumped;
    airTime = 0;
    takeoffY = position.y;
    emote = null;
    const { time, drop } = physics.predictLanding(position, velocity);
    if (jumped && drop > CONFIG.leap.minDrop) {
      // Stretch the somersault to fill the flight.
      snaut.play('leap', { fade: 0.15, speed: clamp(snaut.duration('leap') / time, 0.45, 1.4) });
    } else if (jumped) {
      snaut.play(Math.hypot(velocity.x, velocity.z) > P.walkSpeed * 1.3 ? 'runJump' : 'jump', { fade: 0.1 });
    } else if (drop > CONFIG.leap.fallDrop) {
      snaut.play('fall', { fade: 0.7 });
    }
  }

  function land(speed) {
    state = 'ground';
    jumping = false;
    const drop = takeoffY - position.y;
    if (speed > 2 && onTerrain) effects.dust(position, clamp(Math.round(speed * 5), 8, 70), speed * 0.28);
    if (speed > 5) camera.shake(Math.min(speed * 0.02, 0.25));
    if (airTime > 0.5) snaut.play('land', { fade: 0.12 });
    if (drop > CONFIG.leap.minDrop) ui.toast(`Leap of faith! ${drop.toFixed(1)} m drop, ${airTime.toFixed(1)} s of air`);
  }

  function jump() {
    velocity.y = P.jumpSpeed;
    jumpWanted = 0;
    sinceGround = COYOTE;
    if (onTerrain) effects.dust(position, 14, 0.9);
    leaveGround(true);
  }

  function nearestSeat() {
    let best = null, bestDistance = SEAT_REACH;
    for (const s of seats) {
      const d = Math.hypot(s.position.x - position.x, s.position.z - position.z);
      if (d < bestDistance && Math.abs(s.floor - position.y) < 1) { best = s; bestDistance = d; }
    }
    return best;
  }

  function sitDown(target) {
    seat = target;
    state = 'sit';
    emote = null;
    velocity.set(0, 0, 0);
    targetYaw = seat.yaw;
    snaut.play('sit', { fade: 0.35 });
  }

  function standUp() {
    const x = seat.position.x + Math.sin(seat.yaw) * 0.95, z = seat.position.z + Math.cos(seat.yaw) * 0.95;
    position.set(x, physics.floorBelow(x, seat.position.y + 0.3, z), z);
    seat = emote = null;
    state = 'ground';
    snaut.play('idle', { fade: 0.3 });
  }

  function startEmote(name) {
    emote = name;
    snaut.play(name, { fade: 0.25, restart: true });
  }

  function step(dt, wishSpeed) {
    const grounded = state === 'ground';
    const grip = grounded ? P.groundGrip : wishSpeed > 0 ? P.airControl : 0;
    let speed = wishSpeed;

    if (grounded && onTerrain) {
      terrain.normalAt(position.x, position.z, normal);
      speed *= clamp(1 + (normal.x * direction.x + normal.z * direction.z) * 0.6, 0.45, 1.15);  // slower uphill
      if (normal.y < Math.cos(degToRad(P.maxSlope))) {
        slideTime += dt;
        velocity.x += normal.x * CONFIG.gravity * 6 * dt;
        velocity.z += normal.z * CONFIG.gravity * 6 * dt;
        speed *= 0.4;
      } else slideTime = 0;
    }
    velocity.x = damp(velocity.x, direction.x * speed, slideTime > 0 ? 1 : grip, dt);
    velocity.z = damp(velocity.z, direction.z * speed, slideTime > 0 ? 1 : grip, dt);
    velocity.y = grounded ? 0 : velocity.y - CONFIG.gravity * dt;

    const fallSpeed = -velocity.y;
    const result = physics.move(position, velocity, dt, grounded);
    if (result.grounded) onTerrain = result.terrain;

    // The edge of the map: slide along it.
    const r = Math.hypot(position.x, position.z);
    if (r > CONFIG.terrain.playRadius) {
      position.x *= CONFIG.terrain.playRadius / r;
      position.z *= CONFIG.terrain.playRadius / r;
      if (edgeToast <= 0) { ui.toast('That is as far as the survey goes'); edgeToast = 8; }
    }

    if (result.grounded) {
      sinceGround = 0;
      if (state === 'air') { velocity.y = 0; land(fallSpeed); }
    } else {
      sinceGround += dt;
      if (state === 'ground') leaveGround(false);
      airTime += dt;
    }
  }

  function animateGround(speed, dt) {
    if (speed > 0.25) {
      emote = null;
      const running = speed > (P.walkSpeed + P.runSpeed) * 0.4;
      snaut.play(running ? 'run' : 'walk', { speed: running ? speed / 5.2 : speed / 1.7 });
      stride += speed * dt;
      if (stride > (running ? 1.1 : 0.62)) {
        stride = 0;
        foot = -foot;
        if (onTerrain) {
          effects.footprint(position, yaw, foot);
          if (running) effects.dust(position, 3, 0.6);
        }
      }
    } else if (emote) {
      if (snaut.finished) emote = null;
    } else if (snaut.animation !== 'land' || snaut.finished) {
      snaut.play('idle', { fade: 0.3 });
    }
  }

  function update(dt) {
    edgeToast -= dt;
    if (input.pressed('reset')) return teleport(P.spawn.x, P.spawn.z, P.spawn.facing);

    const move = input.move();                                 // x right, y forward, length 0..1
    const amount = Math.min(1, Math.hypot(move.x, move.y));
    const sin = Math.sin(camera.yaw), cos = Math.cos(camera.yaw);
    direction.set(move.x * cos - move.y * sin, 0, -move.x * sin - move.y * cos);
    if (amount > 0) direction.normalize();

    if (input.pressed('jump')) jumpWanted = JUMP_BUFFER;
    jumpWanted -= dt;

    if (state === 'sit') {
      if (input.pressed('cheer')) startEmote('sitCheer');
      if (emote && !input.held('cheer') && snaut.playingTime() > snaut.duration('sitCheer') * 2) {
        emote = null;
        snaut.play('sit', { fade: 0.35 });
      }
      position.x = damp(position.x, seat.position.x, 10, dt);
      position.z = damp(position.z, seat.position.z, 10, dt);
      position.y = damp(position.y, seat.position.y - 0.32, 10, dt);  // his seat is 0.32 m above his feet
      if (amount > 0.3 || jumpWanted > 0 || input.pressed('interact')) { jumpWanted = 0; standUp(); }
    } else {
      const near = state === 'ground' ? nearestSeat() : null;
      ui.prompt(near ? ui.touch ? 'Tap <b>Sit</b> to take a seat' : '<b>E</b> Take a seat' : null);
      if (near && input.pressed('interact')) { sitDown(near); ui.prompt(ui.touch ? 'Tap <b>Cheer</b>, or walk to stand up' : '<b>F</b> Cheer &nbsp; <b>E</b> Stand up'); }
    }

    if (state !== 'sit') {
      if (jumpWanted > 0 && (state === 'ground' || (!jumping && sinceGround < COYOTE))) jump();
      if (jumping && velocity.y > 0 && !input.held('jump')) { velocity.y *= P.jumpCut; jumping = false; }

      const wishSpeed = amount * (input.running(amount) ? P.runSpeed : P.walkSpeed);
      const steps = Math.max(1, Math.ceil(dt / SUBSTEP));
      for (let i = 0; i < steps; i++) step(dt / steps, wishSpeed);

      if (state === 'ground') {
        if (amount === 0 && input.pressed('cheer')) startEmote('cheer');
        if (amount === 0 && input.pressed('call')) startEmote('call');
        animateGround(Math.hypot(velocity.x, velocity.z), dt);
      } else if (snaut.animation !== 'fall' && snaut.animation !== 'leap' && velocity.y < -2.5
        && position.y - physics.floorBelow(position.x, position.y + 0.5, position.z) > CONFIG.leap.fallDrop) {
        snaut.play('fall', { fade: 0.7 });
      }
      if (amount > 0) targetYaw = Math.atan2(direction.x, direction.z);
    }

    // Turn the short way round.
    const turn = Math.atan2(Math.sin(targetYaw - yaw), Math.cos(targetYaw - yaw));
    yaw += turn * (1 - Math.exp(-(state === 'air' ? 3 : 11) * dt));
    snaut.root.rotation.y = yaw;
    snaut.update(dt);
  }

  return {
    position, velocity, update, teleport,
    get state() { return state; },
    get yaw() { return yaw; },
    get diving() { return state === 'air' && (snaut.animation === 'leap' || snaut.animation === 'fall'); },
    get moving() { return Math.hypot(velocity.x, velocity.z) > 0.5; },
  };
}
