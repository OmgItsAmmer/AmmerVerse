import { useEffect, useMemo, useRef, useState } from 'react';
import MiniJelly from './MiniJelly.jsx';
import { core, spawnHints, isInteractiveTarget, lockScroll } from './shared.js';
import { MINI_ZONES } from './zones.js';
import { store, useStore } from '../state/store.js';
import { pieceInfo } from '../data/roles.js';

/** Last rendered position of every module, so a merging ghost starts there. */
const modulePos = new Map();

// Eight slots on an ellipse around the core, filled alternately left/right.
const SLOT_ANGLES = [160, 20, 200, 340, 120, 60, 240, 300];
// A jelly parked in the top-right corner fans its pieces out down and left
// instead, in two rings, so nothing gets squashed against the screen edge.
const FAN = [
  [200, 2.5],
  [245, 2.5],
  [160, 2.6],
  [285, 2.6],
  [222, 3.75],
  [262, 3.75],
  [185, 3.9],
  [300, 3.9],
];
function slotOffset(slot) {
  const narrow = window.innerWidth < 768;
  if (core.x > window.innerWidth * 0.12) {
    const [deg, ring] = FAN[slot] ?? FAN[0];
    const a = (deg * Math.PI) / 180;
    const k = narrow ? 0.8 : 1;
    return [Math.cos(a) * ring * k, Math.sin(a) * ring * k];
  }
  const a = ((SLOT_ANGLES[slot] ?? 0) * Math.PI) / 180;
  return narrow ? [Math.cos(a) * 1.62, Math.sin(a) * 1.8] : [Math.cos(a) * 2.45, Math.sin(a) * 1.55];
}

/** Keep a piece (and its label) inside the viewport, below the header. */
function clampToView(o) {
  const hw = window.innerWidth / 2 - o.size - 10;
  const top = window.innerHeight / 2 - o.size - 84;
  const bottom = -(window.innerHeight / 2 - o.size * 1.9 - 12);
  o.x = Math.max(-hw, Math.min(hw, o.x));
  o.y = Math.max(bottom, Math.min(top, o.y));
}

const toWorld = (cx, cy) => ({ x: cx - window.innerWidth / 2, y: window.innerHeight / 2 - cy });

function HeroModule({ id, initialRole, slot, merging = false, onDone }) {
  const born = useRef(performance.now());
  const doneRef = useRef(false);
  const pos = useMemo(() => {
    const p = { x: core.x, y: core.y };
    modulePos.set(merging ? `ghost-${id}` : id, p);
    return p;
  }, [id, merging]);
  const hint = useMemo(() => (merging ? null : spawnHints.get(id)), [id, merging]);
  const start = useMemo(() => {
    if (merging) {
      const last = modulePos.get(id);
      return { x: last?.x ?? core.x, y: last?.y ?? core.y, size: core.r * 0.36 };
    }
    if (hint) return { x: hint.x, y: hint.y, size: core.r * 0.55 };
    return { x: core.x, y: core.y, size: 0 };
  }, [hint, id, merging]);
  const drag = useRef({ active: false, id: null, x: 0, y: 0, moved: false, ox: 0, oy: 0 });

  useEffect(
    () => () => {
      spawnHints.delete(id);
      // A live module's last position is kept for its merge ghost, which
      // cleans both entries up when it finishes.
      if (merging) {
        modulePos.delete(id);
        modulePos.delete(`ghost-${id}`);
      }
    },
    [id, merging],
  );

  const drive = (o, t) => {
    const s = store.getState();
    const live = s.hero.modules.find((m) => m.id === id);
    o.role = live?.roleId ?? initialRole;
    const visible = MINI_ZONES.includes(s.zone);
    const age = (performance.now() - born.current) / 1000;
    o.selected = !merging && s.hero.activeModuleId === id;
    o.label = visible && !merging;

    if (merging) {
      o.x = core.x;
      o.y = core.y;
      o.size = age < 0.25 && visible ? core.r * 0.3 : 0;
      o.bridge = age < 0.3 ? 1 : 0;
      if (age > 0.85 && !doneRef.current) {
        doneRef.current = true;
        onDone?.();
      }
      return;
    }
    if (!visible) {
      o.x = core.x;
      o.y = core.y;
      o.size = 0;
      o.bridge = 0;
      return;
    }
    const d = drag.current;
    const [sx, sy] = slotOffset(slot);
    o.size = core.r * 0.33;
    if (d.active && d.moved) {
      const w = toWorld(d.x, d.y);
      o.x = w.x;
      o.y = w.y;
      const near = Math.hypot(w.x - core.x, w.y - core.y) < core.r * 1.7;
      o.bridge = near ? 1 : 0;
      if (near) o.size = core.r * 0.3;
    } else {
      o.x = core.x + sx * core.r;
      o.y = core.y + sy * core.r + Math.sin(t * 0.9 + slot * 2) * core.r * 0.05;
      clampToView(o);
      o.bridge = hint?.fromDrag && age < 0.55 ? 1 - age / 0.55 : 0;
    }
  };

  const onPointerDown = (e) => {
    if (merging || !MINI_ZONES.includes(store.getState().zone)) return;
    if (isInteractiveTarget(e.nativeEvent?.target)) return;
    e.stopPropagation();
    e.nativeEvent?.preventDefault?.(); // no text selection while pulling
    window.getSelection?.()?.removeAllRanges();
    const d = drag.current;
    d.active = true;
    d.id = e.pointerId;
    d.ox = e.clientX;
    d.oy = e.clientY;
    d.x = e.clientX;
    d.y = e.clientY;
    d.moved = false;
    document.body.style.cursor = 'var(--cur-grabbing)';
    lockScroll(true);
    const move = (ev) => {
      if (ev.pointerId !== d.id) return;
      d.x = ev.clientX;
      d.y = ev.clientY;
      if (Math.hypot(d.x - d.ox, d.y - d.oy) > 6) d.moved = true;
    };
    const up = (ev) => {
      if (ev.pointerId !== d.id) return;
      cleanup();
      document.body.style.cursor = '';
      if (ev.type === 'pointercancel') {
        d.active = false;
        return;
      }
      if (!d.moved) {
        const active = store.getState().hero.activeModuleId;
        store.dispatchHero({ type: 'SELECT_MODULE', id: active === id ? null : id });
      } else {
        const w = toWorld(d.x, d.y);
        if (Math.hypot(w.x - core.x, w.y - core.y) < core.r * 1.35) {
          store.dispatchHero({ type: 'RETURN_MODULE', id });
        }
      }
      d.active = false;
    };
    const cleanup = () => {
      lockScroll(false);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  return (
    <MiniJelly
      drive={drive}
      start={start}
      seed={slot * 2.3 + 1}
      posOut={pos}
      label={merging ? null : pieceInfo(initialRole)?.short}
      onPointerDown={merging ? undefined : onPointerDown}
      onPointerOver={() => {
        if (!drag.current.active && MINI_ZONES.includes(store.getState().zone)) document.body.style.cursor = 'var(--cur-grab)';
      }}
      onPointerOut={() => {
        if (!drag.current.active) document.body.style.cursor = '';
      }}
    />
  );
}

export default function Modules() {
  const modules = useStore((s) => s.hero.modules);
  const prev = useRef(modules);
  const [ghosts, setGhosts] = useState([]);

  useEffect(() => {
    const gone = prev.current.filter((m) => !modules.some((n) => n.id === m.id));
    prev.current = modules;
    if (gone.length) setGhosts((g) => [...g, ...gone]);
  }, [modules]);

  return (
    <>
      {modules.map((m) => (
        <HeroModule key={m.id} id={m.id} initialRole={m.roleId} slot={m.slot} />
      ))}
      {ghosts.map((g) => (
        <HeroModule
          key={`ghost-${g.id}`}
          id={g.id}
          initialRole={g.roleId}
          slot={g.slot}
          merging
          onDone={() => setGhosts((list) => list.filter((x) => x.id !== g.id))}
        />
      ))}
    </>
  );
}
