import { useEffect, useRef, useState } from 'react';
import { store, runtime } from '../state/store.js';

/**
 * An easter egg: a moment after a trap breaks, Ammer himself swings across
 * the screen, Tarzan style, from the left on a root vine (Home) or a spider's
 * silk line (Work), and fades off into the background. About three seconds,
 * never in the way: it can't be clicked.
 */

const MODEL = `${import.meta.env.BASE_URL}ammer-model/full.svg`;
const DELAY_MS = 1700; // after the break, once the jellies have burst out
const SWING_MS = 3000;
const ZONES = { hero: 'vine', work: 'silk' };

const LINES = {
  vine: [
    'Can’t stop! A client’s launch is in two hours.',
    'Coffee in one hand, deadline in the other!',
    'Late for standup. Fixing prod. Both at once.',
  ],
  silk: [
    'Swinging past. Their app won’t ship itself!',
    'Client call in five. Borrowed the spider’s rope.',
    'Ship it, then swing it. That’s the rule.',
  ],
};

/** Where his hand grips the line, on the model's 400 x 500 canvas. */
const HAND = { x: 318 / 400, y: 185 / 500 };
/** Top of his head, for the speech cloud. */
const HEAD = { x: 195 / 400, y: 30 / 500 };

const easeInOut = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);
const rad = (d) => (d * Math.PI) / 180;

/** The swing as a function of p (0..1): hand position, lean, depth and the line. */
function swingAt(p, W, H) {
  const wide = W >= H;
  const L = wide ? 0.55 * H : 0.5 * H;
  const vines = wide
    ? [
        { px: 0.25 * W, py: -0.08 * H, a0: -75, a1: 48, t0: 0, t1: 0.46 },
        { px: 0.7 * W, py: -0.08 * H, a0: -46, a1: 46, t0: 0.54, t1: 1 },
      ]
    : [{ px: 0.5 * W, py: -0.06 * H, a0: -62, a1: 55, t0: 0, t1: 1 }];
  const at = (v, q) => {
    const a = v.a0 + (v.a1 - v.a0) * easeInOut(q);
    return { x: v.px + L * Math.sin(rad(a)), y: v.py + L * Math.cos(rad(a)), a };
  };
  let hand;
  let line = null;
  const v = vines.find((x) => p >= x.t0 && p <= x.t1);
  const next = vines.findIndex((x) => p < x.t0);
  if (v || next < 1) {
    const use = v ?? vines[vines.length - 1];
    hand = at(use, v ? (p - use.t0) / (use.t1 - use.t0) : 1);
    line = { x: use.px, y: use.py };
  } else {
    // Let go of one line and fly to the next, in a little arc.
    const i = next;
    const from = at(vines[i - 1], 1);
    const to = at(vines[i], 0);
    const q = (p - vines[i - 1].t1) / (vines[i].t0 - vines[i - 1].t1);
    hand = { x: from.x + (to.x - from.x) * q, y: from.y + (to.y - from.y) * q - Math.sin(Math.PI * q) * 40, a: from.a + (to.a - from.a) * q };
  }
  // The last stretch: off into the background, smaller and fainter.
  const fade = Math.max(0, (p - 0.62) / 0.38);
  return { hand, line, lean: -hand.a * 0.55, depth: 1 - 0.55 * easeInOut(fade), alpha: 1 - easeInOut(fade) };
}

export default function AmmerSwing() {
  const [run, setRun] = useState(null); // { kind, line, key }
  const guy = useRef(null);
  const art = useRef(null);
  const cloud = useRef(null);
  const rope = useRef(null);

  // Load the art ahead of time, so it never pops in half drawn.
  useEffect(() => {
    const img = new Image();
    img.src = MODEL;
  }, []);

  // A trap breaking on Home or Work (not just coming back to a broken one).
  useEffect(() => {
    let prev = store.getState();
    let timer = 0;
    let n = 0;
    const unsub = store.subscribe(() => {
      const s = store.getState();
      const broke = s.trapOpen && !prev.trapOpen && s.zone === prev.zone;
      if (s.zone !== prev.zone) {
        clearTimeout(timer);
        setRun(null);
      }
      prev = s;
      const kind = ZONES[s.zone];
      if (!broke || !kind || runtime.reducedMotion) return;
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (store.getState().zone !== s.zone) return;
        n += 1;
        const pool = LINES[kind];
        setRun({ kind, line: pool[(n - 1) % pool.length], key: n });
      }, DELAY_MS);
    });
    return () => {
      unsub();
      clearTimeout(timer);
    };
  }, []);

  // The swing itself: three seconds of animation, then gone.
  useEffect(() => {
    if (!run) return undefined;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / SWING_MS);
      const W = window.innerWidth;
      const H = window.innerHeight;
      const el = guy.current;
      if (!el) return;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const { hand, line, lean, depth, alpha } = swingAt(p, W, H);
      el.style.opacity = alpha.toFixed(3);
      el.style.transform = `translate3d(${(hand.x - HAND.x * w).toFixed(1)}px, ${(hand.y - HAND.y * h).toFixed(1)}px, 0)`;
      art.current.style.transform = `rotate(${lean.toFixed(2)}deg) scale(${depth.toFixed(3)})`;
      // The cloud follows the top of his head, but stays upright.
      const dx = (HEAD.x - HAND.x) * w * depth;
      const dy = (HEAD.y - HAND.y) * h * depth;
      const c = Math.cos(rad(lean));
      const sn = Math.sin(rad(lean));
      cloud.current.style.transform = `translate3d(${(HAND.x * w + dx * c - dy * sn).toFixed(1)}px, ${(HAND.y * h + dx * sn + dy * c).toFixed(1)}px, 0) translate(-50%, -100%)`;
      const r = rope.current;
      // A slight sag, so it reads as a vine or a thread, not a stick.
      const d = line
        ? `M${line.x.toFixed(1)} ${line.y.toFixed(1)}Q${((line.x + hand.x) / 2 + 10).toFixed(1)} ${((line.y + hand.y) / 2 + 14).toFixed(1)} ${hand.x.toFixed(1)} ${hand.y.toFixed(1)}`
        : '';
      for (const path of r.children) path.setAttribute('d', d);
      r.style.opacity = alpha.toFixed(3);
      if (p < 1) raf = requestAnimationFrame(tick);
      else setRun(null);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run]);

  if (!run) return null;
  return (
    <div key={run.key} className={`jf-swing jf-swing--${run.kind}`} aria-hidden="true">
      <svg className="jf-swing__lines">
        <g ref={rope}>
          <path className="jf-swing__rope jf-swing__rope--under" d="" />
          <path className="jf-swing__rope" d="" />
        </g>
      </svg>
      <div ref={guy} className="jf-swing__guy">
        <img ref={art} className="jf-swing__art" src={MODEL} alt="" draggable="false" />
        <span ref={cloud} className="jf-swing__cloud">
          {run.line}
        </span>
      </div>
    </div>
  );
}
