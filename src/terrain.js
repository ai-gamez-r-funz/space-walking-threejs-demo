// The moon: shapes the ground from CONFIG.terrain and level.js TERRAIN.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { TERRAIN } from './level.js';
import { seededRandom, fbm, noise, clamp, smoothstep } from './noise.js';

const T = CONFIG.terrain;

// Craters: the big ones by hand, small ones scattered but kept off the flats.
function allCraters() {
  const rand = seededRandom(T.seed);
  const list = [...TERRAIN.craters];
  for (let tries = 0; list.length < TERRAIN.craters.length + T.smallCraters && tries < 2000; tries++) {
    const angle = rand() * Math.PI * 2, d = Math.sqrt(rand()) * T.fadeStart;
    const radius = 2 + rand() ** 2 * 6;
    const c = { x: Math.cos(angle) * d, z: Math.sin(angle) * d, radius, depth: radius * 0.3, rim: radius * 0.09 };
    const blocked = [...TERRAIN.flats.map((f) => ({ ...f, radius: f.radius + f.blend * 0.5 })), ...list]
      .some((o) => Math.hypot(o.x - c.x, o.z - c.z) < o.radius + radius);
    if (!blocked) list.push(c);
  }
  return list;
}

const craters = allCraters();

// Domed ground plus hills, before anything is flattened or dug out.
function baseShape(x, z) {
  let h = -(x * x + z * z) / (2 * T.curveRadius);
  h += fbm(x / 26, z / 26, T.seed, 4) * T.bumps * 2;
  for (const hill of TERRAIN.hills) {
    const d = Math.hypot(x - hill.x, z - hill.z) / hill.radius;
    if (d < 1) h += hill.height * (0.5 + 0.5 * Math.cos(d * Math.PI)) * (1 + 0.12 * noise(x / 7, z / 7, T.seed + 9));
  }
  return h;
}
const flats = TERRAIN.flats.map((f) => ({ ...f, y: baseShape(f.x, f.z) }));

function shape(x, z) {
  let h = baseShape(x, z);
  for (const c of craters) {
    let d = Math.hypot(x - c.x, z - c.z) / c.radius;
    if (d > 2) continue;
    d *= 1 + 0.07 * noise(x / 5, z / 5, T.seed + 3);          // wobble, so rims are not perfect circles
    if (d < 1) h += c.depth * (d * d - 1);
    h += c.rim * Math.exp(-(((d - 1) / 0.28) ** 2));
  }
  for (const f of flats) {
    const k = 1 - smoothstep(f.radius, f.radius + f.blend, Math.hypot(x - f.x, z - f.z));
    h += (f.y - h) * k;
  }
  return h;
}

export function createTerrain(skyTexture) {
  const n = Math.round(T.size / T.cell), row = n + 1, half = T.size / 2;
  const heights = new Float32Array(row * row);
  const positions = new Float32Array(row * row * 3);
  const uvs = new Float32Array(row * row * 2);
  const colors = new Float32Array(row * row * 3);
  const index = new Uint32Array(n * n * 6);

  for (let j = 0, i = 0; j < row; j++) {
    for (let k = 0; k < row; k++, i++) {
      const x = k * T.cell - half, z = j * T.cell - half, y = shape(x, z);
      heights[i] = y;
      positions.set([x, y, z], i * 3);
      uvs.set([x / 8, z / 8], i * 2);
      const tone = clamp(0.86 + fbm(x / 18, z / 18, T.seed + 20, 4) * 0.42, 0.5, 1.15);  // dusty patches
      colors.set([tone, tone, tone], i * 3);
    }
  }
  for (let j = 0, i = 0; j < n; j++) {
    for (let k = 0; k < n; k++, i += 6) {
      const a = j * row + k, b = a + 1, c = a + row, d = c + 1;
      index.set([a, c, b, b, c, d], i);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.computeVertexNormals();

  const mesh = new THREE.Mesh(geometry, regolithMaterial(skyTexture));
  mesh.receiveShadow = true;
  mesh.name = 'terrain';

  // Exact height of the triangle under (x, z), so feet touch what you see.
  function heightAt(x, z) {
    const gx = clamp((x + half) / T.cell, 0, n - 1e-4), gz = clamp((z + half) / T.cell, 0, n - 1e-4);
    const k = Math.floor(gx), j = Math.floor(gz), u = gx - k, v = gz - j, i = j * row + k;
    const a = heights[i], b = heights[i + 1], c = heights[i + row], d = heights[i + row + 1];
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  function normalAt(x, z, target = new THREE.Vector3()) {
    const e = 0.6;
    return target.set(
      heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e),
    ).normalize();
  }

  return { mesh, heightAt, normalAt, craters, baseLevel: heightAt(0, 0) };
}

// Grey dust with a procedural, tiling bump of tiny craters. It dissolves into
// the skybox near the edge of the world, so there is no visible border.
function regolithMaterial(skyTexture) {
  const { map, normalMap } = regolithTextures();
  const material = new THREE.MeshStandardMaterial({
    map, normalMap, vertexColors: true, color: 0xf3f6ff, roughness: 1, metalness: 0, envMapIntensity: 0.6,
    normalScale: new THREE.Vector2(0.9, 0.9),
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.skyMap = { value: skyTexture };
    shader.uniforms.fade = { value: new THREE.Vector2(T.fadeStart, T.fadeEnd) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGround;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xyz;');
    // Blend two scales of the texture, and flatten the bumps far away, to hide the tiling.
    const bumps = THREE.ShaderChunk.normal_fragment_maps
      .replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * (1.0 - smoothstep(12.0, 70.0, length(vViewPosition)));');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_fragment>', `
        vec2 wide = mat2(0.8, -0.6, 0.6, 0.8) * vMapUv * 0.17;
        diffuseColor.rgb *= mix(texture2D(map, vMapUv).rgb, texture2D(map, wide).rgb, 0.55);`)
      .replace('#include <normal_fragment_maps>', bumps)
      .replace('#include <common>', '#include <common>\nvarying vec3 vGround;\nuniform samplerCube skyMap;\nuniform vec2 fade;')
      // After tone mapping, because three.js draws an sRGB skybox without it.
      .replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>
        vec3 ray = normalize(vGround - cameraPosition);
        vec3 sky = textureCube(skyMap, vec3(-ray.x, ray.yz)).rgb;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, sky, smoothstep(fade.x, fade.y, length(vGround.xz)));`);
  };
  return material;
}

function regolithTextures(size = 512) {
  const rand = seededRandom(T.seed + 100);
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) h[y * size + x] = fbm((x / size) * 8, (y / size) * 8, 50, 6, 8) * 13;
  }
  for (let c = 0; c < 70; c++) {
    const cx = rand() * size, cy = rand() * size, r = 1.5 + rand() ** 5 * 22, reach = Math.ceil(r * 1.6);
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const d = Math.hypot(dx, dy) / r;
        if (d > 1.6) continue;
        const i = ((Math.floor(cy + dy) + size) % size) * size + ((Math.floor(cx + dx) + size) % size);
        h[i] += r * 0.13 * ((d < 1 ? d * d - 1 : 0) + 0.35 * Math.exp(-(((d - 1) / 0.25) ** 2)));
      }
    }
  }
  const albedo = new Uint8Array(size * size * 4), normal = new Uint8Array(size * size * 4);
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  const v = new THREE.Vector3();
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i += 4) {
      const g = clamp(132 + at(x, y) * 4 + (rand() - 0.5) * 20, 60, 235);
      albedo.set([g, g, g, 255], i);
      v.set(at(x - 1, y) - at(x + 1, y), at(x, y - 1) - at(x, y + 1), 2.2).normalize();
      normal.set([v.x * 127 + 128, v.y * 127 + 128, v.z * 127 + 128, 255], i);
    }
  }
  const texture = (data, colorSpace) => {
    const t = new THREE.DataTexture(data, size, size);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.colorSpace = colorSpace;
    t.needsUpdate = true;
    return t;
  };
  return { map: texture(albedo, THREE.SRGBColorSpace), normalMap: texture(normal, THREE.NoColorSpace) };
}
