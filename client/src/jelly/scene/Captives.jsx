import { useMemo, useRef } from 'react';
import MiniJelly from './MiniJelly.jsx';
import { core } from './shared.js';
import { store, runtime, useStore, TRAP_KIND } from '../state/store.js';
import { deckFor } from '../data/roles.js';
import { SWALLOW_MS } from '../state/nav.js';

/**
 * The little jellies locked in a screen's trap: one per piece of that screen
 * (a moment on Home, a project on Work), each in its own colour. When the
 * trap breaks and a piece comes out, its jelly is the one that leaves: the
 * floating piece is born where it was.
 */

// Packed like seeds in a sunflower, inside the trap.
function cluster(n) {
  return Array.from({ length: n }, (_, i) => {
    const r = 0.6 * Math.sqrt((i + 0.6) / n);
    const a = i * 2.39996 + 0.4;
    return [Math.cos(a) * r, Math.sin(a) * r * 0.95 - 0.04];
  });
}

const tap = (e) => {
  e.stopPropagation();
  window.dispatchEvent(new Event('jf-trap-poke'));
  window.dispatchEvent(new Event('jf-summon-slicer'));
};
const over = () => {
  document.body.style.cursor = 'var(--cur-pointer)';
};
const out = () => {
  document.body.style.cursor = '';
};

function Captive({ id, spot, index, count }) {
  const crushSeen = useRef(runtime.crush);
  const kick = useRef({ x: 0, y: 0 });
  const drive = (o, t) => {
    const s = store.getState();
    o.role = id;
    o.bridge = 0;
    o.selected = false;
    o.label = false;
    const swallowing = s.leaving && performance.now() - s.swapAt < SWALLOW_MS;
    const free = s.hero.modules.some((m) => m.roleId === id);
    const R = Math.max(1, runtime.jellyR) * 0.82;
    // A blow to the trap knocks them about.
    if (runtime.crush !== crushSeen.current) {
      crushSeen.current = runtime.crush;
      if (!runtime.reducedMotion) {
        kick.current.x += (Math.random() * 0.5 + 0.1) * R * 0.35;
        kick.current.y += (Math.random() - 0.5) * R * 0.3;
      }
    }
    kick.current.x *= 0.9;
    kick.current.y *= 0.9;
    const jig = runtime.reducedMotion ? 0 : R * 0.04;
    o.x = core.x + spot[0] * R + Math.sin(t * 1.3 + index * 1.9) * jig + kick.current.x;
    o.y = core.y + spot[1] * R + Math.cos(t * 1.1 + index * 2.7) * jig + kick.current.y;
    o.size = swallowing || free || !TRAP_KIND[s.zone] ? 0 : R * (count > 16 ? 0.21 : count > 12 ? 0.25 : count > 8 ? 0.3 : count > 1 ? 0.34 : 0.5);
    // Where a piece set free should be born.
    runtime.captives.set(id, { x: o.x + window.innerWidth / 2, y: window.innerHeight / 2 - o.y });
  };
  return <MiniJelly drive={drive} seed={index * 1.7 + 2} onPointerDown={tap} onPointerOver={over} onPointerOut={out} />;
}

export default function Captives() {
  const zone = useStore((s) => s.zone);
  const ids = TRAP_KIND[zone] ? deckFor(zone) : [];
  const spots = useMemo(() => cluster(ids.length), [ids.length]);
  return ids.map((id, i) => <Captive key={`${zone}-${id}`} id={id} spot={spots[i]} index={i} count={ids.length} />);
}
