import { useEffect, useId, useRef } from 'react';
import { runtime } from '../state/store.js';

const rand = (a, b) => a + Math.random() * (b - a);
/** How far it wanders either side of where it came in. */
const RANGE = 240;

/** Deterministic wobble so the fur looks hand-drawn but never changes. */
const jit = (i, k = 1) => Math.sin(i * 12.9898 * k + 78.233) * 0.5 + 0.5;

/**
 * Scruffy egg outline: a smooth crown, then soft, uneven tufts of fur round
 * the sides and bottom (each tuft a little flame-shaped clump), flaring out
 * a bit more at the sides.
 */
const FUR = (() => {
  const cx = 85;
  const cy = 114;
  const rx = 56;
  const ry = 64;
  const P = (a, r = 1, extra = 0) => {
    const sin = Math.sin(a);
    const top = sin < 0 ? 0.86 + 0.14 * (1 + sin) : 1;
    return [cx + Math.cos(a) * (rx * top * r + extra), cy + sin * (ry * r + extra * 0.8)];
  };
  const f = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  // Crown: smooth, from the left shoulder over the top to the right shoulder.
  const a0 = Math.PI + 0.62;
  const a1 = Math.PI * 2 - 0.62;
  let d = `M ${f(P(a0))}`;
  for (let k = 1; k <= 16; k += 1) d += ` L ${f(P(a0 + ((a1 - a0) * k) / 16))}`;
  // Fur: from the right shoulder, down and round the bottom, back up the left.
  const tufts = 26;
  const span = Math.PI * 2 - (a1 - a0);
  for (let k = 0; k < tufts; k += 1) {
    const s0 = a1 + (span * k) / tufts;
    const s1 = a1 + (span * (k + 1)) / tufts;
    const mid = (s0 + s1) / 2 + (jit(k, 3) - 0.5) * 0.06;
    const side = Math.abs(Math.cos(mid)) > 0.55 ? 1.5 : 1;
    const amp = (2.5 + jit(k) * 6) * side;
    const lean = (jit(k, 5) - 0.5) * 0.12;
    const tip = P(mid + lean, 1, amp);
    const c0 = P(s0 + (mid - s0) * 0.55, 1, amp * 0.35);
    const c1 = P(mid + (s1 - mid) * 0.45, 1, amp * 0.25);
    d += ` Q ${f(c0)} ${f(tip)} Q ${f(c1)} ${f(P(s1, 0.985))}`;
  }
  return `${d} Z`;
})();

/** Short fur strokes inside the edge, for texture. */
const FUR_LINES = [
  'M36 140 l7 -3',
  'M40 156 l6 -5',
  'M56 170 l4 -7',
  'M112 171 l-4 -7',
  'M128 158 l-6 -5',
  'M134 142 l-7 -3',
  'M30 116 l7 1',
  'M140 118 l-7 1',
];

/** Facing left (as drawn); CSS mirrors it to face right. */
export function SorterArt() {
  const uid = useId().replace(/:/g, '');
  const fur = `jfs-fur-${uid}`;
  const ink = '#4A2A22';
  return (
    <svg className="jf-sorter__art" viewBox="0 0 170 200" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={fur} cx="44%" cy="40%" r="68%">
          <stop offset="0%" stopColor="#F3D9CA" />
          <stop offset="62%" stopColor="#E8BFAB" />
          <stop offset="100%" stopColor="#D6A48F" />
        </radialGradient>
      </defs>
      {/* ears: plain and smooth, set close together */}
      <g className="jf-sorter__ears" fill="#F5EBDD" stroke="#6B4A3A" strokeWidth="2.6">
        <ellipse cx="74" cy="32" rx="10" ry="22" transform="rotate(-18 74 32)" />
        <ellipse cx="98" cy="30" rx="12" ry="24" transform="rotate(16 98 30)" />
      </g>
      {/* thin little legs */}
      <g stroke={ink} strokeWidth="2.4" strokeLinecap="round" fill="none">
        <path className="jf-sorter__foot" d="M70 174 L66 190" />
        <path className="jf-sorter__foot jf-sorter__foot--b" d="M86 177 L86 192" />
        <path className="jf-sorter__foot" d="M101 174 L105 189" />
      </g>
      {/* body */}
      <path d={FUR} fill={`url(#${fur})`} stroke={ink} strokeWidth="2.8" strokeLinejoin="round" />
      <g stroke={ink} strokeWidth="1.6" strokeLinecap="round" opacity="0.35">
        {FUR_LINES.map((l) => (
          <path key={l} d={l} />
        ))}
      </g>
      {/* little hands, low on the sides */}
      <path className="jf-sorter__arm jf-sorter__arm--l" d="M40 132 q-9 1 -12 8 q6 -3 9 0 q-5 1 -6 6" fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path className="jf-sorter__arm jf-sorter__arm--r" d="M128 140 q9 0 12 7 q-6 -2 -9 1 q5 1 6 6" fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      {/* face: closed-eye arcs that run straight into the open mouth */}
      <g className="jf-sorter__mouth">
        <path d="M62 98.5 Q64 118 74 119 Q84 118 86 98.5 Q74 103 62 98.5 Z" fill="#C67A86" stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
        <ellipse cx="74" cy="113.5" rx="6" ry="3.4" fill="#A85C6A" />
      </g>
      <path d="M46 96 Q54 88 62 97 Q74 102 86 97 Q94 88 102 96" fill="none" stroke={ink} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * The sorting helper. When the pieces get messy it rises from the bottom
 * edge (or drops from the top), then drifts back and forth along that line,
 * always facing where it is going, humming (notes, no sound), with a tag:
 * need a hand? Click it and everything tidies up; then it ducks away.
 */
export default function Buddy({ innerRef, out, happy, onSort }) {
  const st = useRef({ mode: 'hidden', edge: 'bottom', x: 0, y: 0, vx: 0, vy: 0, x0: 0, tx: 0, ty: 0, next: 0, face: 1 });

  useEffect(() => {
    const el = innerRef.current;
    const field = el?.parentElement;
    if (!el || !field) return undefined;
    const s = st.current;
    const W = () => field.clientWidth;
    const H = () => field.clientHeight;
    const h = () => el.offsetHeight || 150;
    const lineY = () => (s.edge === 'top' ? h() * 0.5 + 18 : H() - h() * 0.5 - 14);

    if (out && s.mode !== 'in') {
      if (s.mode === 'hidden') {
        s.edge = Math.random() < 0.35 ? 'top' : 'bottom';
        el.dataset.edge = s.edge;
        s.x0 = W() * rand(0.34, 0.6);
        s.x = s.x0;
        s.tx = s.x0;
        s.y = s.edge === 'top' ? -h() : H() + h();
        s.vx = 0;
        s.vy = 0;
        s.face = Math.random() < 0.5 ? 1 : -1;
      }
      s.mode = 'in';
      s.next = performance.now() + 1400;
    } else if (!out && s.mode === 'in') {
      s.mode = 'leaving';
    }
    if (s.mode === 'hidden') {
      el.style.visibility = 'hidden';
      return undefined;
    }
    el.style.visibility = 'visible';

    let raf = 0;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      const w = el.offsetWidth;
      const hh = h();
      const reduced = runtime.reducedMotion;

      if (s.mode === 'in' && now > s.next && !reduced) {
        // Pick a spot along the line within its range; turn to face it first.
        const lo = Math.max(w, s.x0 - RANGE);
        const hi = Math.min(W() - w, s.x0 + RANGE);
        let tx = rand(lo, hi);
        if (Math.abs(tx - s.x) < 70) tx = s.x + (s.x < (lo + hi) / 2 ? 1 : -1) * rand(90, 180);
        s.tx = Math.max(lo, Math.min(hi, tx));
        s.face = s.tx >= s.x ? 1 : -1;
        s.next = now + rand(3000, 5200);
      }
      s.ty = s.mode === 'leaving' ? (s.edge === 'top' ? -hh - 40 : H() + hh + 40) : lineY();

      // Horizontal: a lazy glide. Vertical: only to come in and out.
      s.vx += (1.4 * (s.tx - s.x) - 2.1 * s.vx) * dt;
      s.vy += (9 * (s.ty - s.y) - 5.5 * s.vy) * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      const t = now / 1000;
      const bob = reduced ? 0 : Math.sin(t * 2.6) * 5;
      const lean = Math.max(-8, Math.min(8, s.vx * 0.06));
      el.style.transform = `translate3d(${(s.x - w / 2).toFixed(1)}px, ${(s.y - hh / 2 + bob).toFixed(1)}px, 0) rotate(${lean.toFixed(2)}deg)`;
      el.style.setProperty('--face', String(s.face));
      if (s.mode === 'leaving' && Math.abs(s.y - s.ty) < 8) {
        s.mode = 'hidden';
        el.style.visibility = 'hidden';
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [out, innerRef]);

  return (
    <button
      ref={innerRef}
      type="button"
      className={`jf-sorter ${out ? 'is-out' : ''} ${happy ? 'is-happy' : ''}`}
      onClick={happy ? undefined : onSort}
      tabIndex={out ? 0 : -1}
      aria-hidden={!out}
      aria-label="Sort the pieces"
      style={{ visibility: 'hidden' }}
    >
      <span className="jf-sorter__notes" aria-hidden="true">
        <span>♪</span>
        <span>♫</span>
        <span>♪</span>
      </span>
      <span className="jf-sorter__body">
        <SorterArt />
      </span>
      <span className="jf-sorter__tag" aria-hidden="true">
        {happy ? 'All tidy! ♪' : 'Need a hand? Click me, I’ll tidy up.'}
      </span>
    </button>
  );
}
