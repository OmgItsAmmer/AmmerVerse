import { useEffect, useRef, useState } from 'react';
import { store, runtime, useStore, TRAP_KIND } from '../state/store.js';
import { SWALLOW_MS } from '../state/nav.js';
import { rootStrand } from './rootGeometry.js';

/**
 * The jelly starts locked in: tangled roots on Home, a hanging brass cage on
 * Work. The slicer strikes it three times; each blow shakes it (the cage
 * swings on its chain, the roots shudder and crack), and the third breaks it
 * apart so everything inside bursts out.
 *
 * Two fixed layers follow the jelly every frame: one behind the WebGL canvas
 * (the far side of the trap) and one in front of it (the near side). Art is
 * drawn in units where the jelly's radius is 100, hanging from a pivot at
 * the top of the screen.
 */

const STRIKE_FROM = -1; // the slicer comes in from the left

/* ------------------------------------------------------------------ roots */

// [path, start width, end width, kind, grow delay]. 'anchor' pieces climb off
// the top of the screen and snap back up when the roots break; 'side' pieces
// reach out to the walls and whip away sideways; the rest fall.
const ROOTS_BACK = [
  ['M -60 -1400 C -62 -700 -72 -280 -68 -150', 40, 30, 'anchor', 0],
  ['M 68 -1400 C 68 -700 80 -270 72 -140', 38, 28, 'anchor', 0],
  // The middle one runs down into the crossing, where a knot ties all three.
  ['M 6 -1400 C 4 -700 2 -260 4 -150 C 5 -118 5 -94 5 -72', 26, 16, 'anchor', 0.05],
  // Out to the walls, like the red lines: two to the left, two to the right.
  ['M -104 -66 C -170 -76 -196 -40 -250 -58 C -296 -74 -304 -160 -336 -700', 22, 32, 'side', 0.1],
  ['M -112 22 C -196 34 -258 8 -322 22 C -382 36 -410 -100 -446 -700', 20, 30, 'side', 0.15],
  ['M 106 -62 C 176 -76 222 -46 300 -64 C 380 -82 460 -58 760 -72', 20, 28, 'side', 0.12],
  ['M 108 22 C 150 42 196 62 246 70 C 326 84 420 112 760 120', 18, 26, 'side', 0.18],
  ['M -68 -150 C -66 -110 -104 -80 -108 -20 C -112 40 -88 88 -40 106', 22, 14, 'piece', 0.25],
  ['M -40 106 C -10 118 30 114 60 98 C 74 90 84 80 88 66', 14, 5, 'piece', 0.5],
  ['M 72 -140 C 72 -100 108 -70 110 -10 C 112 40 98 72 76 92', 21, 12, 'piece', 0.3],
  ['M -64 -270 C -100 -256 -122 -226 -128 -186', 10, 4, 'piece', 0.2],
  ['M 72 -246 C 104 -232 122 -204 124 -172', 10, 4, 'piece', 0.22],
];

const ROOTS_FRONT = [
  ['M -68 -150 C -50 -110 -30 -96 -10 -80 C 30 -50 60 -10 74 30', 22, 16, 'piece', 0.3],
  ['M 74 30 C 82 58 78 84 60 102 C 48 114 36 116 26 110', 16, 5, 'piece', 0.6],
  ['M 72 -140 C 56 -104 40 -90 20 -74 C -14 -46 -54 -8 -78 34', 21, 15, 'piece', 0.35],
  ['M -78 34 C -90 56 -88 82 -72 98 C -62 108 -48 110 -36 104', 15, 5, 'piece', 0.64],
  ['M -108 -6 C -84 26 -44 42 -2 44 C 40 46 82 32 108 -2', 16, 13, 'piece', 0.55],
  ['M -24 108 C -28 130 -16 148 0 154 C 12 158 22 150 14 140', 9, 3, 'piece', 0.8],
  ['M 52 -14 C 74 -28 96 -26 114 -36 C 122 -42 124 -52 120 -60', 9, 3, 'piece', 0.6],
  ['M -96 54 C -116 62 -128 80 -126 100', 9, 3, 'piece', 0.7],
];

const KNOTS = [
  [-68, -150, 20],
  [72, -140, 19],
  [5, -70, 14],
  [-2, 44, 9],
  [-106, -64, 13],
  [106, -62, 12],
];

// Leaves: [x, y, angle, size].
const LEAVES = [
  [-128, -186, -60, 1.1],
  [124, -170, -120, 1],
  [118, -60, -100, 0.9],
  [-126, 98, 120, 0.9],
  [-252, -64, -150, 0.9],
  [298, -70, -30, 0.9],
];

// Cracks that appear with each blow, on the side the slicer strikes.
const CRACKS = [
  ['M -60 -8 L -52 0 L -57 7 L -49 15', 1],
  ['M -46 -118 L -39 -111 L -44 -104 L -37 -97', 1],
  ['M -110 -32 L -103 -23 L -110 -14 L -102 -5', 2],
  ['M -88 20 L -80 26 L -84 32 L -76 37', 2],
  ['M -20 -90 L -13 -83 L -17 -76', 2],
];

const build = (list) => list.map(([d, w0, w1, kind, delay], i) => ({ key: d, kind, delay, ...rootStrand(d, w0, w1, i + (kind === 'side' ? 3 : 0)) }));
const BACK_STRANDS = build(ROOTS_BACK);
const FRONT_STRANDS = build(ROOTS_FRONT);

function Strand({ s }) {
  return (
    <g className="jf-trap__piece jf-trap__pop" data-piece={s.kind} style={{ '--d': `${s.delay}s` }}>
      <path className="jf-root__edge" d={s.edge} />
      <path className="jf-root__bark" d={s.core} />
      <path className="jf-root__fibre jf-root__fibre--b" d={s.fibB} />
      <path className="jf-root__fibre" d={s.fibA} />
      <path className="jf-root__hi" d={s.hi} />
      {s.thorns.map((t) => (
        <path key={t} className="jf-root__thorn" d={t} />
      ))}
    </g>
  );
}

function RootsBack() {
  return (
    <g className="jf-trap__art jf-roots">
      {BACK_STRANDS.map((s) => (
        <Strand key={s.key} s={s} />
      ))}
    </g>
  );
}

function RootsFront() {
  return (
    <g className="jf-trap__art jf-roots">
      {FRONT_STRANDS.map((s) => (
        <Strand key={s.key} s={s} />
      ))}
      {KNOTS.map(([x, y, r]) => (
        <g key={`${x},${y}`} className="jf-trap__piece jf-trap__pop" data-piece="piece" style={{ '--d': '0.35s' }}>
          <ellipse className="jf-root__knot" cx={x} cy={y} rx={r} ry={r * 0.84} />
          <path className="jf-root__knot-ring" d={`M ${x - r * 0.55} ${y} A ${r * 0.55} ${r * 0.45} 0 1 1 ${x + r * 0.2} ${y + r * 0.35}`} />
          <ellipse className="jf-root__knot-hi" cx={x - r * 0.3} cy={y - r * 0.34} rx={r * 0.32} ry={r * 0.2} />
        </g>
      ))}
      {LEAVES.map(([x, y, a, sz]) => (
        <g key={`${x},${y}`} className="jf-trap__piece jf-trap__pop" data-piece="piece" style={{ '--d': '0.85s' }}>
          <g transform={`translate(${x} ${y}) rotate(${a}) scale(${sz})`}>
            <path className="jf-root__leaf" d="M 0 0 C 6 -9 18 -10 26 0 C 18 8 6 8 0 0 Z" />
            <path className="jf-root__vein" d="M 2 0 L 22 0" />
          </g>
        </g>
      ))}
      <g className="jf-trap__cracks">
        {CRACKS.map(([d, at]) => (
          <path key={d} className={`jf-root__crack jf-root__crack--${at}`} d={d} />
        ))}
      </g>
    </g>
  );
}

/* ------------------------------------------------------------------- cage */

const TOP = -70; // top band
const MID = 18;
const BASE = 108;
const RX_TOP = 102;
const RX_BASE = 112;
const TILT = 0.17; // how much of the rings' width shows as depth

const ring = (y, rx, front) => {
  const ry = rx * TILT;
  return `M ${-rx} ${y} A ${rx} ${ry} 0 0 ${front ? 0 : 1} ${rx} ${y}`;
};

const BARS = Array.from({ length: 16 }, (_, i) => {
  const a = ((i + 0.5) / 16) * Math.PI * 2;
  return { i, sin: Math.sin(a), cos: Math.cos(a) };
});

function barPath({ sin, cos }, bend = 0) {
  const t = [RX_TOP * sin, TOP + RX_TOP * TILT * cos];
  const b = [RX_BASE * sin, BASE + RX_BASE * TILT * cos];
  const c = [(RX_BASE + 8) * sin + bend, MID + (RX_BASE + 4) * TILT * cos];
  return `M ${t[0].toFixed(1)} ${t[1].toFixed(1)} Q ${c[0].toFixed(1)} ${c[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
}

function ribPath({ sin, cos }) {
  const t = [RX_TOP * sin, TOP + RX_TOP * TILT * cos];
  const c = [RX_TOP * 0.92 * sin, -150 + 10 * cos];
  return `M ${t[0].toFixed(1)} ${t[1].toFixed(1)} Q ${c[0].toFixed(1)} ${c[1].toFixed(1)} 0 -146`;
}

const CHAIN = Array.from({ length: 52 }, (_, i) => -186 - i * 24);

function Chain() {
  return (
    <g className="jf-trap__piece" data-piece="anchor">
      <path className="jf-cage__edge" d="M 0 -150 C -16 -150 -16 -176 0 -176 C 16 -176 16 -150 0 -150" strokeWidth="8" />
      <path className="jf-cage__brass" d="M 0 -150 C -16 -150 -16 -176 0 -176 C 16 -176 16 -150 0 -150" strokeWidth="4.5" />
      {CHAIN.map((y, i) =>
        i % 2 === 0 ? (
          <g key={y}>
            <ellipse className="jf-cage__edge" cx="0" cy={y} rx="7" ry="14" strokeWidth="6.5" />
            <ellipse className="jf-cage__link" cx="0" cy={y} rx="7" ry="14" strokeWidth="3.6" />
          </g>
        ) : (
          <g key={y}>
            <rect className="jf-cage__plate" x="-2.6" y={y - 14} width="5.2" height="28" rx="2.6" />
          </g>
        ),
      )}
    </g>
  );
}

function CageBack() {
  return (
    <g className="jf-trap__art jf-cage">
      <Chain />
      <ellipse className="jf-cage__floor" cx="0" cy={BASE} rx={RX_BASE} ry={RX_BASE * TILT} />
      {BARS.filter((b) => b.cos < 0).map((b) => (
        <g key={b.i} className="jf-trap__piece" data-piece="piece">
          <path className="jf-cage__bar jf-cage__bar--far" d={barPath(b)} />
        </g>
      ))}
      {BARS.filter((b) => b.cos < 0).map((b) => (
        <g key={`r${b.i}`} className="jf-trap__piece" data-piece="anchor">
          <path className="jf-cage__rib jf-cage__bar--far" d={ribPath(b)} />
        </g>
      ))}
      <g className="jf-trap__piece" data-piece="anchor">
        <path className="jf-cage__ring jf-cage__bar--far" d={ring(TOP, RX_TOP, false)} />
      </g>
      <g className="jf-trap__piece" data-piece="piece">
        <path className="jf-cage__ring jf-cage__bar--far" d={ring(MID, RX_BASE + 6, false)} />
      </g>
      <g className="jf-trap__piece" data-piece="piece">
        <path className="jf-cage__ring jf-cage__bar--far" d={ring(BASE, RX_BASE, false)} />
      </g>
    </g>
  );
}

function CageFront({ hits, lockRef, doorRef }) {
  // The bar nearest the blows bends in a little more with each one.
  const bent = Math.min(hits, 2) * -7;
  return (
    <g className="jf-trap__art jf-cage">
      <g className="jf-trap__piece" data-piece="anchor">
        <path className="jf-cage__ring" d={ring(TOP, RX_TOP, true)} />
        <path className="jf-cage__ring-hi" d={ring(TOP - 2, RX_TOP - 2, true)} />
      </g>
      {BARS.filter((b) => b.cos >= 0).map((b) => (
        <g key={`r${b.i}`} className="jf-trap__piece" data-piece="anchor">
          <path className="jf-cage__rib" d={ribPath(b)} />
        </g>
      ))}
      <g className="jf-trap__piece" data-piece="anchor">
        <circle className="jf-cage__knob" cx="0" cy="-146" r="10" />
        <circle className="jf-cage__knob-hi" cx="-3" cy="-149" r="3.4" />
      </g>
      {BARS.filter((b) => b.cos >= 0 && Math.abs(b.sin) > 0.3).map((b) => (
        <g key={b.i} className="jf-trap__piece" data-piece="piece">
          <path className="jf-cage__bar-edge" d={barPath(b, b.sin < -0.6 ? -bent : 0)} />
          <path className="jf-cage__bar" d={barPath(b, b.sin < -0.6 ? -bent : 0)} />
        </g>
      ))}
      <g className="jf-trap__piece" data-piece="piece">
        <path className="jf-cage__ring" d={ring(MID, RX_BASE + 6, true)} />
      </g>
      {/* The door, with a padlock on its latch side. */}
      <g className="jf-trap__piece" data-piece="piece">
        <g ref={doorRef} className="jf-cage__door">
          <path className="jf-cage__bar-edge" d="M -36 100 L -36 -40 Q 0 -66 36 -40 L 36 100" />
          <path className="jf-cage__door-frame" d="M -36 100 L -36 -40 Q 0 -66 36 -40 L 36 100" />
          <path className="jf-cage__bar" d="M -12 102 L -12 -50 M 12 102 L 12 -50" />
          <path className="jf-cage__bar-thin" d="M -36 30 L 36 30" />
          <circle className="jf-cage__hinge" cx="-36" cy="-24" r="4.5" />
          <circle className="jf-cage__hinge" cx="-36" cy="82" r="4.5" />
        </g>
      </g>
      <g className="jf-trap__piece" data-piece="piece">
        <g ref={lockRef} className="jf-cage__lock">
          <path className="jf-cage__shackle" d="M -7 0 L -7 -9 A 7 7 0 0 1 7 -9 L 7 0" />
          <rect className="jf-cage__lock-body" x="-11" y="0" width="22" height="19" rx="4" />
          <circle className="jf-cage__keyhole" cx="0" cy="8" r="2.6" />
          <path className="jf-cage__keyhole" d="M -1.3 9 L 1.3 9 L 1.8 14 L -1.8 14 Z" />
          {hits >= 1 && <path className="jf-cage__dent" d="M -8 4 L -3 9 L -6 13 L 0 17" />}
        </g>
      </g>
      <g className="jf-trap__piece" data-piece="piece">
        <path className="jf-cage__base" d={`${ring(BASE, RX_BASE, true)} L ${RX_BASE} ${BASE + 12} A ${RX_BASE} ${RX_BASE * TILT} 0 0 1 ${-RX_BASE} ${BASE + 12} Z`} />
        <path className="jf-cage__ring-hi" d={ring(BASE + 4, RX_BASE - 3, true)} />
      </g>
      <g className="jf-trap__piece" data-piece="piece">
        <path className="jf-cage__finial" d={`M -10 ${BASE + 26} Q 0 ${BASE + 52} 10 ${BASE + 26} Z`} />
      </g>
    </g>
  );
}

/* ---------------------------------------------------------------- physics */

const CHIP_COLORS = {
  roots: ['#6b4a2b', '#8a643c', '#4a321b', 'var(--resin)'],
  cage: ['#ffe9a8', '#ffd36a', '#fff6d8', '#e7b546'],
};

function layerFor(key) {
  return TRAP_KIND[key] ?? null;
}

export default function Trap() {
  const backRef = useRef(null);
  const frontRef = useRef(null);
  const chipsRef = useRef(null);
  const burstRef = useRef(null);
  const lockRef = useRef(null);
  const doorRef = useRef(null);
  const webgl = useStore((s) => s.webgl);
  const hits = useStore((s) => s.trapHits);
  const open = useStore((s) => s.trapOpen);
  const [kind, setKind] = useState(null);
  const [cycle, setCycle] = useState(0); // remounts the art each time it locks again
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (webgl !== 'on') return undefined;
    let raf = 0;
    let last = performance.now();
    let shown = null;
    const sim = {
      th: 0, // swing angle about the pivot at the top of the screen, rad
      w: 0,
      lift: 0, // the cage dropping in on its chain, px (negative: still above)
      liftV: 0,
      hold: 1, // 1 while locked: the jelly is carried by the trap
      jitter: 0, // high-frequency rattle after a blow
      lockTh: 0,
      lockW: 0,
      doorTh: 0,
      doorW: 0,
      debris: [],
      debrisT: 0,
      chips: [],
    };
    let hitsSeen = store.getState().trapHits;
    let openSeen = store.getState().trapOpen;
    let count = store.getState().hero.modules.length;

    const relock = (k) => {
      sim.th = 0;
      sim.w = 0;
      sim.debris = [];
      sim.hold = 1;
      sim.lift = k === 'cage' && !runtime.reducedMotion ? -(runtime.jellyScreen.y + 320) : 0;
      sim.liftV = 0;
      setGone(false);
      setCycle((c) => c + 1);
    };

    const spawnChips = (k, n, x, y) => {
      const g = chipsRef.current;
      if (!g || runtime.reducedMotion) return;
      const colors = CHIP_COLORS[k];
      for (let i = 0; i < n; i += 1) {
        const el = document.createElementNS('http://www.w3.org/2000/svg', k === 'cage' ? 'rect' : 'path');
        if (k === 'cage') {
          el.setAttribute('x', '-1.2');
          el.setAttribute('y', '-7');
          el.setAttribute('width', '2.4');
          el.setAttribute('height', String(8 + Math.random() * 8));
          el.setAttribute('rx', '1.2');
        } else {
          const s = 3 + Math.random() * 5;
          el.setAttribute('d', `M 0 ${-s} L ${s * 0.8} 0 L 0 ${s * 0.6} L ${-s * 0.7} ${-s * 0.1} Z`);
        }
        el.setAttribute('fill', colors[i % colors.length]);
        g.appendChild(el);
        const a = Math.PI + (Math.random() - 0.5) * 2.2; // spray back toward the striker
        const v = 260 + Math.random() * 420;
        sim.chips.push({ el, x, y, vx: Math.cos(a) * v * (Math.random() < 0.3 ? -0.6 : 1), vy: Math.sin(a) * v - 220, a: Math.random() * 360, va: (Math.random() - 0.5) * 900, t: 0, life: 0.6 + Math.random() * 0.5 });
      }
    };

    const shatter = (k) => {
      const pieces = [...(backRef.current?.querySelectorAll('[data-piece]') ?? []), ...(frontRef.current?.querySelectorAll('[data-piece]') ?? [])];
      sim.debris = pieces.map((el) => {
        let c = { x: 0, y: 0 };
        try {
          const b = el.getBBox();
          c = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
        } catch {
          /* not rendered */
        }
        const anchor = el.dataset.piece === 'anchor';
        const side = el.dataset.piece === 'side';
        const n = Math.hypot(c.x, c.y) || 1;
        const v = 340 + Math.random() * 420;
        return {
          el,
          cx: anchor ? 0 : c.x,
          cy: anchor ? 0 : c.y,
          x: 0,
          y: 0,
          vx: anchor || side ? 0 : (c.x / n) * v + (Math.random() - 0.5) * 160,
          vy: anchor ? -120 : side ? -60 : (c.y / n) * v - 300 - Math.random() * 200,
          a: 0,
          va: anchor || side ? 0 : (Math.random() - 0.5) * 720,
          anchor,
          side: side ? Math.sign(c.x) || 1 : 0,
        };
      });
      sim.debrisT = 0;
      spawnChips(k, 26, 0, 0);
      const b = burstRef.current;
      if (b) {
        b.classList.remove('is-on');
        void b.getBoundingClientRect();
        b.classList.add('is-on');
      }
    };

    const onHit = (k, n) => {
      const reduced = runtime.reducedMotion;
      runtime.crush += 1;
      if (!reduced) {
        // Struck from the left: knocked to the right (negative is right here).
        if (k === 'cage') {
          sim.w += -STRIKE_FROM * -1.35;
          sim.jitter = 1;
          sim.lockW += 9;
          sim.doorW += 3;
        } else {
          sim.w += -STRIKE_FROM * -0.75;
          sim.jitter = 1;
        }
        spawnChips(k, 12, -96, 4);
      }
      if (n >= 3) shatter(k);
    };

    const onPoke = () => {
      if (!shown || store.getState().trapOpen || runtime.reducedMotion) return;
      sim.w += shown === 'cage' ? -0.45 : -0.25;
      sim.jitter = Math.max(sim.jitter, 0.5);
      sim.lockW += 4;
    };
    window.addEventListener('jf-trap-poke', onPoke);

    const unsub = store.subscribe(() => {
      const s = store.getState();
      if (s.trapHits !== hitsSeen) {
        if (s.trapHits > hitsSeen && shown) onHit(shown, s.trapHits);
        hitsSeen = s.trapHits;
      }
      // Everything merged back: the trap closes around the jelly again.
      const n = s.hero.modules.length;
      if (s.trapOpen && n === 0 && count > 0 && !s.leaving) store.setState({ trapOpen: false, trapHits: 0 });
      count = n;
      if (s.trapOpen !== openSeen) {
        openSeen = s.trapOpen;
        if (!s.trapOpen && shown) relock(shown);
      }
    });

    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const s = store.getState();
      const swallowing = s.leaving && now - s.swapAt < SWALLOW_MS;
      const k = layerFor(swallowing ? s.leaving : s.zone);
      if (k !== shown) {
        shown = k;
        setKind(k);
        if (k && !s.trapOpen) relock(k);
        else if (k) {
          // Back on a screen whose trap is already broken: keep it broken.
          sim.debris = [];
          sim.hold = 0;
          sim.lift = 0;
          sim.liftV = 0;
          setGone(true);
        }
      }
      const back = backRef.current;
      const front = frontRef.current;
      if (!k || !back || !front) {
        runtime.trapShift.x = 0;
        runtime.trapShift.y = 0;
        return;
      }
      const reduced = runtime.reducedMotion;

      // ---- swing
      const bx = runtime.jellyScreen.x - runtime.trapShift.x;
      const by = runtime.jellyScreen.y - runtime.trapShift.y;
      const L = Math.max(80, by);
      if (k === 'cage') {
        // A pendulum on its chain.
        sim.w += (-(2600 / L) * Math.sin(sim.th) - 0.9 * sim.w) * dt;
      } else {
        // Springy roots: a stiff, quickly damped shudder.
        sim.w += (-150 * sim.th - 8 * sim.w) * dt;
      }
      sim.th += sim.w * dt;
      if (Math.abs(sim.th) < 1e-4 && Math.abs(sim.w) < 1e-3) {
        sim.th = 0;
        sim.w = 0;
      }
      if (reduced) {
        sim.th = 0;
        sim.w = 0;
      }
      // Dropping in: falls freely until the chain goes taut, then bounces.
      if (sim.lift < 0) sim.liftV += 2800 * dt;
      else sim.liftV += (-320 * sim.lift - 15 * sim.liftV) * dt;
      const wasAbove = sim.lift < 0;
      sim.lift += sim.liftV * dt;
      if (wasAbove && sim.lift >= 0) {
        runtime.crush += 1;
        sim.w += (Math.random() - 0.5) * 0.5;
      }
      if (Math.abs(sim.lift) < 0.05 && Math.abs(sim.liftV) < 0.5) {
        sim.lift = 0;
        sim.liftV = 0;
      }
      sim.jitter = sim.jitter < 0.002 ? 0 : sim.jitter * Math.exp(-7 * dt);
      const shake = reduced ? 0 : Math.sin(now / 16) * sim.jitter * (k === 'cage' ? 2.2 : 3.5);

      // ---- the jelly rides along while it is locked in
      sim.hold += ((s.trapOpen ? 0 : 1) - sim.hold) * (1 - Math.exp(-10 * dt));
      const hang = L + Math.max(0, sim.lift);
      runtime.trapShift.x = (-hang * Math.sin(sim.th) + shake) * sim.hold;
      runtime.trapShift.y = (hang * Math.cos(sim.th) - L + Math.max(0, sim.lift)) * sim.hold;

      const scale = Math.max(0.001, runtime.jellyR / 100);
      const tf = `translate3d(${bx.toFixed(1)}px, 0, 0) rotate(${sim.th.toFixed(4)}rad) translate3d(${shake.toFixed(2)}px, ${(L + sim.lift).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
      // Only touch the DOM when something changed: a fresh style write every
      // frame makes the browser redo the trap's layers even when it sits still.
      if (tf !== sim.lastTf) {
        sim.lastTf = tf;
        back.style.transform = tf;
        front.style.transform = tf;
      }
      const hide = swallowing || runtime.jellyR < 20 ? '0' : '1';
      if (hide !== sim.lastHide) {
        sim.lastHide = hide;
        back.style.opacity = hide;
        front.style.opacity = hide;
      }

      // ---- padlock and door rattle on their own little hinges
      sim.lockW += (-90 * sim.lockTh - 4 * sim.lockW - Math.sin(sim.th) * 30) * dt;
      sim.lockTh += sim.lockW * dt;
      sim.doorW += (-260 * sim.doorTh - 9 * sim.doorW) * dt;
      sim.doorTh += sim.doorW * dt;
      if (lockRef.current) lockRef.current.setAttribute('transform', `translate(40 18) rotate(${((sim.lockTh * 180) / Math.PI).toFixed(2)} 0 -9)`);
      if (doorRef.current) {
        const ajar = Math.min(hitsSeen, 2) * 2.5;
        doorRef.current.setAttribute('transform', `rotate(${(ajar + (sim.doorTh * 180) / Math.PI).toFixed(2)} -36 30)`);
      }

      // ---- flying debris
      if (sim.debris.length) {
        sim.debrisT += dt;
        const t = sim.debrisT;
        for (const p of sim.debris) {
          if (p.anchor) p.vy -= 2600 * dt; // snaps back up out of sight
          else if (p.side) p.vx += p.side * 3200 * dt; // whips back to the wall
          else p.vy += 2100 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.a += p.va * dt;
          p.el.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.a.toFixed(1)} ${p.cx.toFixed(1)} ${p.cy.toFixed(1)})`);
          p.el.style.opacity = String(Math.max(0, 1 - Math.max(0, t - 0.5) / 0.9));
        }
        if (t > 1.5) {
          sim.debris = [];
          setGone(true);
        }
      }

      // ---- chips and sparks
      for (let i = sim.chips.length - 1; i >= 0; i -= 1) {
        const c = sim.chips[i];
        c.t += dt;
        c.vy += 1500 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.a += c.va * dt;
        c.el.setAttribute('transform', `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${c.a.toFixed(0)})`);
        c.el.setAttribute('opacity', String(Math.max(0, 1 - c.t / c.life)));
        if (c.t > c.life) {
          c.el.remove();
          sim.chips.splice(i, 1);
        }
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      unsub();
      window.removeEventListener('jf-trap-poke', onPoke);
      sim.chips.forEach((c) => c.el.remove());
      runtime.trapShift.x = 0;
      runtime.trapShift.y = 0;
    };
  }, [webgl]);

  if (webgl !== 'on') return null;
  const showArt = kind && !(open && gone);
  const cls = `jf-trap jf-trap--${kind ?? 'none'} is-hit-${Math.min(hits, 2)}`;

  return (
    <>
      <div ref={backRef} className={`${cls} jf-trap--back`} aria-hidden="true">
        <svg className="jf-trap__svg" width="1" height="1" viewBox="0 0 1 1">
          {showArt && (
            <g key={`${kind}-${cycle}`} className="jf-trap__grow">
              {kind === 'roots' ? <RootsBack /> : <CageBack />}
            </g>
          )}
        </svg>
      </div>
      <div ref={frontRef} className={`${cls} jf-trap--front`} aria-hidden="true">
        <svg className="jf-trap__svg" width="1" height="1" viewBox="0 0 1 1">
          <defs>
            <linearGradient id="jf-brass" x1="-115" y1="0" x2="115" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#6a4c17" />
              <stop offset="0.3" stopColor="#e9c46a" />
              <stop offset="0.45" stopColor="#fff0bf" />
              <stop offset="0.62" stopColor="#c9993a" />
              <stop offset="1" stopColor="#5a3f12" />
            </linearGradient>
          </defs>
          {showArt && (
            <g key={`${kind}-${cycle}`} className="jf-trap__grow">
              {kind === 'roots' ? <RootsFront /> : <CageFront hits={hits} lockRef={lockRef} doorRef={doorRef} />}
            </g>
          )}
          <g ref={chipsRef} />
          <circle ref={burstRef} className="jf-trap__burst" cx="0" cy="0" r="100" />
        </svg>
      </div>
    </>
  );
}
