import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * The glowing core suspended inside the gel. Its form is the readable hint of
 * which discipline the jelly has turned into.
 */
const WHITE = new THREE.Color('#ffffff');
const GEOMS = {};
function geometriesFor(kind) {
  if (GEOMS[kind]) return GEOMS[kind];
  let parts;
  switch (kind) {
    case 'ai':
      parts = [{ g: new THREE.IcosahedronGeometry(0.95, 0) }];
      break;
    case 'vision':
      parts = [
        { g: new THREE.TorusGeometry(0.85, 0.2, 20, 56) },
        { g: new THREE.SphereGeometry(0.42, 32, 24) },
      ];
      break;
    case 'iot':
      parts = [{ g: new RoundedBoxGeometry(1.35, 1.35, 0.5, 4, 0.16) }];
      break;
    case 'fullstack':
      parts = [-0.5, 0, 0.5].map((y) => ({ g: new THREE.CylinderGeometry(0.85, 0.85, 0.2, 40), y }));
      break;
    case 'apps':
      parts = [{ g: new RoundedBoxGeometry(0.95, 1.6, 0.32, 4, 0.18) }];
      break;
    case 'systems':
      parts = [{ g: new THREE.OctahedronGeometry(1.05, 0) }];
      break;
    default:
      parts = [{ g: new THREE.SphereGeometry(0.75, 32, 24) }];
  }
  GEOMS[kind] = parts;
  return parts;
}

export default function Nucleus({ kindRef, colorRef, reducedRef }) {
  const group = useRef();
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#ffffff',
        emissiveIntensity: 0.55,
        roughness: 0.25,
        metalness: 0.1,
      }),
    [],
  );
  const meshes = useRef([]);
  const st = useRef({ shown: null, scale: 0, pulse: 0, nextPulse: 2 });
  const tmp = useMemo(() => new THREE.Color(), []);

  useFrame((state, dt) => {
    const s = st.current;
    const want = kindRef.current;
    const t = state.clock.elapsedTime;
    // Swap: shrink the old form, then grow the new one.
    if (s.shown !== want) {
      s.scale = Math.max(0, s.scale - dt * 7);
      if (s.scale === 0 || s.shown === null) {
        s.shown = want;
        const parts = geometriesFor(want);
        meshes.current.forEach((m, i) => {
          const p = parts[i];
          m.visible = !!p;
          if (p) {
            m.geometry = p.g;
            m.position.y = p.y ?? 0;
          }
        });
      }
    } else {
      s.scale = Math.min(1, s.scale + dt * 4);
    }
    // Occasional aperture contraction: a quick breath instead of a blink.
    if (!reducedRef.current && t > s.nextPulse) {
      s.pulse = 1;
      s.nextPulse = t + 3 + Math.random() * 3;
    }
    s.pulse = Math.max(0, s.pulse - dt * 3.5);
    const breathe = 1 - Math.sin(s.pulse * Math.PI) * 0.22;
    const ease = 1 - Math.pow(1 - s.scale, 3);
    const g = group.current;
    g.scale.setScalar(0.34 * ease * breathe);
    if (!reducedRef.current) {
      g.rotation.y += dt * 0.5;
      g.rotation.x = Math.sin(t * 0.6) * 0.3;
    }
    tmp.set(colorRef.current);
    material.color.copy(tmp).lerp(WHITE, 0.55);
    material.emissive.copy(tmp).lerp(WHITE, 0.35);
  });

  return (
    <group ref={group}>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          ref={(m) => {
            if (m) meshes.current[i] = m;
          }}
          material={material}
          visible={false}
          raycast={() => null}
        />
      ))}
    </group>
  );
}
