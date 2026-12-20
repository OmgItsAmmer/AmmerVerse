import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  createBridgeMaterial,
  createBridgeUniforms,
  createJellyMaterials,
  createJellyUniforms,
  damp,
  spring,
} from './jellyMaterial.js';
import { applyShape, core, jellyGeometry, newShape } from './shared.js';
import { ROLES, pieceInfo } from '../data/roles.js';
import { runtime } from '../state/store.js';

const UP = new THREE.Vector3(0, 1, 0);
const tmpV = new THREE.Vector3();
const tmpColor = new THREE.Color();
let bridgeGeo;
const bridgeGeometry = () => (bridgeGeo ??= new THREE.CylinderGeometry(1, 1, 1, 20, 24, true));
let ringGeo;
const ringGeometry = () => (ringGeo ??= new THREE.TorusGeometry(1.32, 0.05, 12, 64));

/**
 * A small jelly that lives near the core: used for split-off modules and for
 * the Approach section's work-stream satellites. Everything that changes per
 * frame comes from `drive(out, t, dt)`, which fills:
 *   x, y        target position (world px)
 *   size        target radius (px), 0 = tucked away
 *   role        role id for shape and colour
 *   bridge      0..1 thickness of the bridge to the core
 *   selected    show a selection ring
 *   label       show the floating label
 */
export default function MiniJelly({ drive, start, label, onPointerDown, onPointerOver, onPointerOut, seed = 3, posOut }) {
  const uniforms = useMemo(() => createJellyUniforms(seed), [seed]);
  const mats = useMemo(() => createJellyMaterials(uniforms), [uniforms]);
  const bUniforms = useMemo(() => createBridgeUniforms(), []);
  const bMat = useMemo(() => createBridgeMaterial(bUniforms), [bUniforms]);
  const ringMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false }), []);
  const group = useRef();
  const bridge = useRef();
  const ring = useRef();
  // The label is only mounted while it shows: drei's <Html> repositions its
  // DOM node every frame, even when hidden.
  const [labelOn, setLabelOn] = useState(false);
  const labelWant = useRef(false);
  const sim = useRef(null);
  // Html would otherwise attach to the event source (#root) and scroll away.
  const gl = useThree((st) => st.gl);
  const portal = useMemo(() => ({ current: gl.domElement.parentNode }), [gl]);
  const out = useRef({ x: 0, y: 0, size: 0, role: 'ai', bridge: 0, selected: false, label: false });

  if (sim.current === null) {
    sim.current = {
      px: { x: start?.x ?? core.x, v: 0 },
      py: { x: start?.y ?? core.y, v: 0 },
      size: { x: start?.size ?? 0, v: 0 },
      shape: newShape(),
      bridge: 0,
      wob: 0.12,
    };
  }

  useEffect(() => () => {
    mats.front.dispose();
    mats.back.dispose();
    bMat.dispose();
    ringMat.dispose();
  }, [mats, bMat, ringMat]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const t = state.clock.elapsedTime;
    const S = sim.current;
    const o = out.current;
    const reduced = runtime.reducedMotion;
    drive(o, t, dt);
    const role = pieceInfo(o.role) ?? ROLES.ai;

    const k = reduced ? 140 : 80;
    const c = reduced ? 2 * Math.sqrt(140) : 10;
    spring(S.px, o.x, k, c, dt);
    spring(S.py, o.y, k, c, dt);
    spring(S.size, o.size, 120, reduced ? 22 : 11, dt);
    const size = Math.max(S.size.x, 0.0001);

    applyShape(S.shape, role.shape, uniforms, dt, 8);
    S.wob = damp(S.wob, 0.035, 2, dt);
    uniforms.uWobble.value = reduced ? 0 : S.wob;
    uniforms.uTime.value = t;
    // Lag behind its own motion a little: squishy follow-through.
    const sp = Math.hypot(S.px.v, S.py.v);
    if (!reduced && sp > 20) {
      uniforms.uDragDir.value.set(-S.px.v / sp, -S.py.v / sp, 0);
      uniforms.uDragLen.value = Math.min(sp / 2500, 0.5);
    } else {
      uniforms.uDragLen.value = damp(uniforms.uDragLen.value, 0, 8, dt);
    }
    mats.front.color.lerp(tmpColor.set(role.theme.resin), 1 - Math.exp(-6 * dt));
    mats.back.color.lerp(tmpColor.set(role.theme.accent), 1 - Math.exp(-6 * dt));
    bMat.color.copy(mats.front.color);

    const bob = reduced ? 0 : Math.sin(t * 1.8 + seed) * size * 0.08;
    const g = group.current;
    g.position.set(S.px.x, S.py.x + bob, 20);
    g.scale.setScalar(size);
    g.visible = S.size.x > 0.5;
    if (posOut) {
      posOut.x = S.px.x;
      posOut.y = S.py.x;
    }

    // Selection ring.
    const rg = ring.current;
    rg.visible = o.selected && g.visible;
    if (rg.visible) rg.rotation.z = t * 0.6;

    // Bridge from core surface to this blob.
    S.bridge = damp(S.bridge, o.bridge, 10, dt);
    const bm = bridge.current;
    const ax = core.x;
    const ay = core.y;
    const bx = S.px.x;
    const by = S.py.x + bob;
    const dx = bx - ax;
    const dy = by - ay;
    const L = Math.hypot(dx, dy);
    bm.visible = S.bridge > 0.02 && L > 1 && g.visible;
    if (bm.visible) {
      bm.position.set((ax + bx) / 2, (ay + by) / 2, 10);
      tmpV.set(dx / L, dy / L, 0);
      bm.quaternion.setFromUnitVectors(UP, tmpV);
      bm.scale.set(1, L, 1);
      bUniforms.uR0.value = core.r * 0.34 * S.bridge;
      bUniforms.uR1.value = size * 0.6 * S.bridge;
      bUniforms.uPinch.value = 0.55 + (1 - S.bridge) * 0.3;
      bUniforms.uTime.value = t;
    }

    const want = Boolean(label && o.label && g.visible && S.size.x > 8);
    if (want !== labelWant.current) {
      labelWant.current = want;
      setLabelOn(want);
    }
  });

  return (
    <>
      <mesh ref={bridge} geometry={bridgeGeometry()} material={bMat} renderOrder={0} raycast={() => null} visible={false} />
      <group ref={group}>
        <mesh geometry={jellyGeometry()} material={mats.back} renderOrder={4} raycast={() => null} />
        <mesh
          geometry={jellyGeometry()}
          material={mats.front}
          renderOrder={5}
          onPointerDown={onPointerDown}
          onPointerOver={onPointerOver}
          onPointerOut={onPointerOut}
          {...(onPointerDown ? {} : { raycast: () => null })}
        />
        <mesh ref={ring} geometry={ringGeometry()} material={ringMat} renderOrder={6} raycast={() => null} visible={false} />
        {label && labelOn && (
          <Html portal={portal} center position={[0, -1.75, 0]} zIndexRange={[3, 3]} style={{ pointerEvents: 'none' }}>
            <span className="jf-blob-label is-on" aria-hidden="true">
              {label}
            </span>
          </Html>
        )}
      </group>
    </>
  );
}
