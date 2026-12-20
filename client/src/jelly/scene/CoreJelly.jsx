import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createJellyMaterials, createJellyUniforms, damp, spring } from './jellyMaterial.js';
import { applyShape, core, INTERACTIVE_ZONES, isInteractiveTarget, jellyGeometry, lockScroll, newShape, spawnHints } from './shared.js';
import { anchorTarget } from './anchors.js';
import { store, runtime, themeKey, themeFor, zoneRole, deckFull, trapped, TRAP_KIND } from '../state/store.js';
import { SWALLOW_MS } from '../state/nav.js';
import { ROLES, ZONE_SHAPES } from '../data/roles.js';
import Nucleus from './Nucleus.jsx';

const READY_AT = 1.0; // tentacle length (in core radii) that commits a split
const tmpColor = new THREE.Color();
const WHITE = new THREE.Color('#ffffff');

export default function CoreJelly() {
  const size = useThree((s) => s.size);
  const uniforms = useMemo(() => createJellyUniforms(1.7), []);
  const mats = useMemo(() => createJellyMaterials(uniforms, '#7DC23B', '#3E7A12'), [uniforms]);
  const group = useRef();
  const droplets = useRef();
  const kindRef = useRef('ai');
  const colorRef = useRef('#7DC23B');
  const reducedRef = useRef(false);
  const hoverRef = useRef(false);

  const sim = useRef({
    px: { x: 0, v: 0 },
    py: { x: 0, v: 0 },
    r: { x: 0, v: 0 },
    sx: { x: 0, v: 0 },
    sy: { x: 0, v: 0 },
    squash: { x: 0, v: 0 },
    hov: { x: 0, v: 0 },
    show: { x: 1, v: 0 }, // 0 on trap screens: the little jellies stand in for it
    impulse: 0,
    shape: newShape(),
    init: false,
    prevKey: null,
    prevModules: 0,
    crush: 0,
  });
  const drag = useRef({ active: false, id: null, x: 0, y: 0, ready: false, L: 0, dx: 1, dy: 0 });

  // Window-level listeners so a drag survives leaving the mesh.
  useEffect(() => {
    const d = drag.current;
    const setHint = (hint) => store.getState().hint !== hint && store.setState({ hint });
    const end = (commit) => {
      if (!d.active) return;
      d.active = false;
      lockScroll(false);
      document.body.style.cursor = '';
      const s = store.getState();
      // Measure the pull from the final pointer position too, so a quick
      // flick that ends between animation frames still counts.
      if (commit && !d.ready && core.r > 0) {
        const vx = d.x - (core.x + window.innerWidth / 2);
        const vy = -(d.y - (window.innerHeight / 2 - core.y));
        const dist = Math.hypot(vx, vy) || 1;
        const raw = Math.max(0, (dist - core.r * 0.5) / core.r);
        d.L = 1.9 * (1 - Math.exp(-raw / 1.9));
        d.dx = vx / dist;
        d.dy = vy / dist;
        d.ready = d.L > READY_AT;
      }
      if (commit && d.ready && !deckFull(s)) {
        const reach = core.r * (1 + d.L);
        store.dispatchHero({ type: 'DETACH' });
        const id = store.getState().hero.activeModuleId;
        spawnHints.set(id, { x: core.x + d.dx * reach, y: core.y + d.dy * reach, fromDrag: true });
        sim.current.impulse = 0.14;
      }
      d.ready = false;
      setHint('idle');
    };
    const onMove = (e) => {
      if (!d.active || e.pointerId !== d.id) return;
      d.x = e.clientX;
      d.y = e.clientY;
    };
    const onUp = (e) => e.pointerId === d.id && end(true);
    const onCancel = (e) => e.pointerId === d.id && end(false);
    const onBlur = () => end(false);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('blur', onBlur);
    d.cancel = () => end(false);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const set = () => {
      reducedRef.current = mq.matches;
      runtime.reducedMotion = mq.matches;
    };
    set();
    mq.addEventListener('change', set);
    return () => mq.removeEventListener('change', set);
  }, []);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const t = state.clock.elapsedTime;
    const S = sim.current;
    const d = drag.current;
    const reduced = reducedRef.current;
    const s = store.getState();
    const target = anchorTarget();
    const W = size.width;
    const H = size.height;

    // Leaving an interactive zone mid-gesture cancels it cleanly.
    if (d.active && !INTERACTIVE_ZONES.includes(s.zone)) d.cancel?.();

    // ---- where the jelly should be
    let tx = target.x - W / 2;
    let ty = H / 2 - target.y;
    const coreSX = S.px.x + W / 2;
    const coreSY = H / 2 - S.py.x;
    let wantL = 0;
    let wdx = 0;
    let wdy = 0;
    if (d.active) {
      const vx = d.x - coreSX;
      const vy = -(d.y - coreSY);
      const dist = Math.hypot(vx, vy) || 1;
      d.dx = vx / dist;
      d.dy = vy / dist;
      const raw = Math.max(0, (dist - S.r.x * 0.5) / S.r.x);
      d.L = 1.9 * (1 - Math.exp(-raw / 1.9)); // soft clamp so it never explodes
      wantL = d.L;
      wdx = d.dx;
      wdy = d.dy;
      const lean = Math.min(dist * 0.1, S.r.x * 0.22);
      tx += d.dx * lean;
      ty += d.dy * lean;
      const ready = d.L > READY_AT;
      if (ready !== d.ready) {
        d.ready = ready;
        const full = deckFull(s);
        store.setState({ hint: ready ? (full ? 'full' : 'ready') : 'dragging' });
      }
    } else if (!reduced) {
      // Trail behind while being carried between sections.
      const speed = Math.hypot(S.px.v, S.py.v);
      if (speed > 30) {
        wantL = Math.min(speed / 5000, 0.32);
        wdx = -S.px.v / speed;
        wdy = -S.py.v / speed;
      }
    }

    if (!S.init) {
      S.px.x = tx;
      S.py.x = ty;
      S.r.x = target.r;
      S.init = true;
    }
    const kPos = reduced ? 120 : 60;
    const cPos = reduced ? 2 * Math.sqrt(120) : 11;
    spring(S.px, tx, kPos, cPos, dt);
    spring(S.py, ty, kPos, cPos, dt);
    spring(S.r, target.r, 90, reduced ? 19 : 13, dt);

    // Stretch vector springs; overshoot on release is the jelly rebound.
    const kS = d.active ? 420 : 170;
    const cS = d.active ? 40 : reduced ? 26 : 8;
    spring(S.sx, wdx * wantL, kS, cS, dt);
    spring(S.sy, wdy * wantL, kS, cS, dt);
    const len = Math.hypot(S.sx.x, S.sy.x);
    if (len > 1e-4) uniforms.uDragDir.value.set(S.sx.x / len, S.sy.x / len, 0);
    uniforms.uDragLen.value = len;

    // ---- role / theme
    const key = themeKey(s);
    const role = zoneRole(s);
    const theme = themeFor(key);
    if (S.prevKey !== key) {
      if (S.prevKey !== null && !reduced) {
        S.squash.v += 2.6;
        S.impulse = Math.max(S.impulse, 0.08);
      }
      S.prevKey = key;
    }
    const nModules = s.hero.modules.length;
    if (nModules !== S.prevModules) {
      if (!reduced) S.impulse = Math.max(S.impulse, 0.1);
      S.prevModules = nModules;
    }
    // Chopped by the slicer: a hard squash and a big wobble.
    if (runtime.crush !== S.crush) {
      S.crush = runtime.crush;
      if (!reduced) {
        S.squash.v -= 7;
        S.impulse = Math.max(S.impulse, 0.22);
      }
    }
    applyShape(S.shape, (role && ROLES[role].shape) || ZONE_SHAPES[key] || ZONE_SHAPES.neutral, uniforms, dt);
    spring(S.squash, 0, 140, reduced ? 24 : 7, dt);
    uniforms.uSquash.value = reduced ? 0 : S.squash.x * 0.12 + Math.sin(t * 1.4) * 0.015;
    S.impulse *= Math.exp(-2.4 * dt);
    uniforms.uWobble.value = reduced ? 0 : 0.028 + S.impulse;
    uniforms.uTime.value = t;

    mats.front.color.lerp(tmpColor.set(theme.resin), 1 - Math.exp(-5 * dt));
    mats.back.color.lerp(tmpColor.set(theme.accent), 1 - Math.exp(-5 * dt));
    uniforms.uRim.value.copy(WHITE).lerp(mats.front.color, 0.45);
    kindRef.current = key;
    colorRef.current = theme.resin;

    // ---- commit transforms
    const bob = reduced ? 0 : Math.sin(t * 1.5) * S.r.x * 0.035;
    const g = group.current;
    // Locked in a trap, it rides along when the trap swings or shakes.
    const shx = runtime.trapShift.x;
    const shy = -runtime.trapShift.y;
    g.position.set(S.px.x + shx, S.py.x + bob + shy, 0);
    // Hovering makes the jelly swell a little, with a springy overshoot.
    spring(S.hov, hoverRef.current && !d.active && !reduced ? 1 : 0, 200, 9, dt);
    // Screens with a trap hold little jellies instead of the big one, before
    // and after it breaks.
    const here = s.leaving && performance.now() - s.swapAt < SWALLOW_MS ? s.leaving : s.zone;
    spring(S.show, TRAP_KIND[here] ? 0 : 1, 160, 18, dt);
    const show = Math.max(0, S.show.x);
    g.scale.setScalar(Math.max(S.r.x * show, 0.001) * (1 + 0.07 * S.hov.x));
    g.visible = show > 0.01;
    if (!reduced) {
      g.rotation.z = Math.sin(t * 0.7) * 0.03 + S.px.v * -0.00004;
    }
    core.x = S.px.x + shx;
    core.y = S.py.x + bob + shy;
    core.r = S.r.x;
    core.ready = true;
    runtime.jellyScreen.x = S.px.x + shx + W / 2;
    runtime.jellyScreen.y = H / 2 - S.py.x - shy;
    runtime.jellyR = S.r.x;

    // ---- droplets orbiting the core
    const dg = droplets.current;
    if (dg) {
      const hide = s.zone === 'approach' && s.approachStep > 0;
      dg.children.forEach((m, i) => {
        const a = i * 1.37 + (reduced ? 0 : t * (0.18 + i * 0.03));
        const rr = S.r.x * (1.45 + 0.18 * Math.sin(i * 2.1 + t * 0.5));
        m.position.set(S.px.x + Math.cos(a) * rr, S.py.x + Math.sin(a) * rr * 0.72 + (reduced ? 0 : Math.sin(t * 1.3 + i) * 6), -S.r.x * 0.3);
        const want = hide ? 0 : S.r.x * show * (0.045 + (i % 3) * 0.02);
        m.scale.setScalar(damp(m.scale.x, want, 6, dt));
        m.material.color.copy(mats.front.color);
      });
    }
  });

  const onPointerDown = (e) => {
    const s = store.getState();
    if (!INTERACTIVE_ZONES.includes(s.zone)) return;
    if (isInteractiveTarget(e.nativeEvent?.target)) return;
    if (e.button !== undefined && e.button !== 0) return;
    e.stopPropagation();
    // Locked in: it can't be pulled. A tap rattles the trap and calls for help.
    if (trapped(s)) {
      sim.current.squash.v -= 2.4;
      sim.current.impulse = Math.max(sim.current.impulse, 0.1);
      window.dispatchEvent(new Event('jf-trap-poke'));
      window.dispatchEvent(new Event('jf-summon-slicer'));
      return;
    }
    e.nativeEvent?.preventDefault?.(); // no text selection while pulling
    window.getSelection?.()?.removeAllRanges();
    const d = drag.current;
    d.active = true;
    d.id = e.pointerId;
    d.x = e.clientX;
    d.y = e.clientY;
    d.ready = false;
    d.L = 0;
    document.body.style.cursor = 'var(--cur-grabbing)';
    lockScroll(true);
    sim.current.squash.v -= 2.4;
    store.setState({ hint: 'dragging' });
  };
  const onOver = () => {
    if (!INTERACTIVE_ZONES.includes(store.getState().zone)) return;
    if (!hoverRef.current) sim.current.impulse = Math.max(sim.current.impulse, 0.09);
    hoverRef.current = true;
    if (!drag.current.active) document.body.style.cursor = trapped(store.getState()) ? 'var(--cur-pointer)' : 'var(--cur-grab)';
  };
  const onOut = () => {
    hoverRef.current = false;
    if (!drag.current.active) document.body.style.cursor = '';
  };

  const geo = jellyGeometry();
  const dropletMat = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: '#5B74F2', roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.85 }),
    [],
  );
  const dropletGeo = useMemo(() => new THREE.SphereGeometry(1, 24, 16), []);

  return (
    <>
      <group ref={group}>
        <Nucleus kindRef={kindRef} colorRef={colorRef} reducedRef={reducedRef} />
        <mesh geometry={geo} material={mats.back} renderOrder={1} raycast={() => null} />
        <mesh
          geometry={geo}
          material={mats.front}
          renderOrder={2}
          onPointerDown={onPointerDown}
          onPointerOver={onOver}
          onPointerOut={onOut}
        />
      </group>
      <group ref={droplets}>
        {Array.from({ length: 5 }, (_, i) => (
          <mesh key={i} geometry={dropletGeo} material={dropletMat} raycast={() => null} renderOrder={3} />
        ))}
      </group>
    </>
  );
}
