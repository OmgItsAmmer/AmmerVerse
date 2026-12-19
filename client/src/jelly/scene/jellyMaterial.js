import * as THREE from 'three';

/**
 * The jelly is a unit sphere pushed around in the vertex shader:
 *   1. superellipsoid + scale + pinch + lobes + bands = role silhouette
 *   2. low-frequency wobble = the gel being alive
 *   3. a smooth tentacle along uDragDir = being pulled apart
 * Normals are rebuilt from the displaced surface so highlights follow the
 * deformation. All shape params are uniforms, so morphing between roles is a
 * CPU-side lerp with no geometry rebuilds.
 */

export function createJellyUniforms(seed = Math.random() * 10) {
  return {
    uTime: { value: 0 },
    uSeed: { value: seed },
    uWobble: { value: 0.03 },
    uScale: { value: new THREE.Vector3(1, 1, 1) },
    uPower: { value: 2 },
    uPinch: { value: 0 },
    uLobeAmp: { value: 0 },
    uLobeCount: { value: 3 },
    uBandAmp: { value: 0 },
    uBandFreq: { value: 3 },
    uSquash: { value: 0 },
    uDragDir: { value: new THREE.Vector3(1, 0, 0) },
    uDragLen: { value: 0 },
    uRim: { value: new THREE.Color('#ffffff') },
    uRimStrength: { value: 0.42 },
  };
}

const VERTEX_HEAD = /* glsl */ `
uniform float uTime, uSeed, uWobble, uPower, uPinch, uLobeAmp, uLobeCount, uBandAmp, uBandFreq, uSquash, uDragLen;
uniform vec3 uScale, uDragDir;

float jellyWob(vec3 d, float t) {
  return sin(d.x * 3.1 + t * 1.7 + uSeed) * sin(d.y * 2.7 + t * 1.3) * sin(d.z * 3.3 + t * 1.1 + uSeed * 0.5)
       + 0.5 * sin(d.x * 5.3 - t * 2.1) * sin(d.y * 4.7 + t * 1.9 + uSeed);
}

vec3 jellyShape(vec3 d) {
  vec3 ad = abs(d);
  float n = uPower;
  float s = pow(pow(ad.x, n) + pow(ad.y, n) + pow(ad.z, n), 1.0 / n);
  vec3 q = d / max(s, 1e-4);
  q *= uScale;
  q.y *= 1.0 - uPinch * ad.x * ad.x;
  q.z *= 1.0 - uPinch * 0.7 * ad.x * ad.x;
  float ang = atan(d.y, d.x + 1e-5);
  float ring = 1.0 - ad.z * ad.z;
  q += d * uLobeAmp * cos(ang * uLobeCount + uTime * 0.25) * ring;
  q += d * uBandAmp * cos(d.y * uBandFreq * 3.14159);
  q += d * uWobble * jellyWob(d, uTime);
  q.y *= 1.0 + uSquash;
  q.xz *= 1.0 - uSquash * 0.5;

  // Pull: vertices facing the pointer slide out along uDragDir and the
  // middle of that tentacle narrows into a neck with a bulb at the tip.
  float a = dot(d, uDragDir);
  float w = smoothstep(0.1, 1.0, a);
  w *= w;
  q += uDragDir * uDragLen * w;
  vec3 perp = q - uDragDir * dot(q, uDragDir);
  float thin = min(uDragLen * 0.42, 0.6);
  float neck = w * (1.0 - smoothstep(0.86, 1.0, a) * 0.8);
  q -= perp * thin * neck;
  return q;
}
`;

const NORMAL_CHUNK = /* glsl */ `
vec3 jd = normalize(position);
vec3 jt = normalize(abs(jd.y) < 0.99 ? cross(jd, vec3(0.0, 1.0, 0.0)) : cross(jd, vec3(1.0, 0.0, 0.0)));
vec3 jb = cross(jd, jt);
vec3 jp0 = jellyShape(jd);
vec3 jp1 = jellyShape(normalize(jd + jt * 0.015));
vec3 jp2 = jellyShape(normalize(jd + jb * 0.015));
vec3 objectNormal = normalize(cross(jp1 - jp0, jp2 - jp0));
#ifdef USE_TANGENT
vec3 objectTangent = vec3(tangent.xyz);
#endif
`;

const FRAGMENT_HEAD = /* glsl */ `
uniform vec3 uRim;
uniform float uRimStrength;
`;

const FRAGMENT_RIM = /* glsl */ `
float jfr = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.4);
outgoingLight = mix(outgoingLight, uRim, jfr * uRimStrength);
diffuseColor.a = clamp(diffuseColor.a + jfr * 0.45, 0.0, 1.0);
#include <opaque_fragment>
`;

function patch(material, uniforms) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = VERTEX_HEAD + shader.vertexShader
      .replace('#include <beginnormal_vertex>', NORMAL_CHUNK)
      .replace('#include <begin_vertex>', 'vec3 transformed = jp0;');
    shader.fragmentShader = FRAGMENT_HEAD + shader.fragmentShader.replace('#include <opaque_fragment>', FRAGMENT_RIM);
  };
  material.customProgramCacheKey = () => 'jelly-v1';
  return material;
}

/** Front shell (glossy gel) and back shell (darker inner volume). */
export function createJellyMaterials(uniforms, color = '#5B74F2', inner = '#2645C4') {
  const back = patch(
    new THREE.MeshPhysicalMaterial({
      color: inner,
      roughness: 0.35,
      transparent: true,
      opacity: 0.55,
      side: THREE.BackSide,
      depthWrite: false,
    }),
    uniforms,
  );
  const front = patch(
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.1,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      sheen: 0.6,
      sheenColor: new THREE.Color('#ffffff'),
      sheenRoughness: 0.4,
      envMapIntensity: 1.35,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    }),
    uniforms,
  );
  return { front, back };
}

/* ---------- bridge: a tapered, pinched tube between two blobs ---------- */

export function createBridgeUniforms() {
  return {
    uR0: { value: 0 },
    uR1: { value: 0 },
    uPinch: { value: 0.5 },
    uTime: { value: 0 },
  };
}

export function createBridgeMaterial(uniforms, color = '#5B74F2') {
  const m = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.3,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      'uniform float uR0, uR1, uPinch, uTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        /* glsl */ `
        float bt = position.y + 0.5;
        float br = mix(uR0, uR1, bt) * (1.0 - uPinch * sin(3.14159 * bt)) * (1.0 + 0.06 * sin(bt * 9.0 - uTime * 4.0));
        vec3 transformed = vec3(position.x * br, position.y, position.z * br);
        `,
      );
  };
  m.customProgramCacheKey = () => 'jelly-bridge-v1';
  return m;
}

/* ---------- small numeric helpers used across the scene ---------- */

/** Semi-implicit spring step. state = { x, v }. */
export function spring(state, target, k, c, dt) {
  state.v += (k * (target - state.x) - c * state.v) * dt;
  state.x += state.v * dt;
  return state.x;
}

export const damp = (current, target, lambda, dt) => current + (target - current) * (1 - Math.exp(-lambda * dt));
