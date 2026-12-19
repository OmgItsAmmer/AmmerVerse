import { useEffect, useRef, useState } from 'react';
import { runtime, useStore } from '../state/store.js';
import { STORY } from '../data/story.js';
import { SorterArt } from './Buddy.jsx';

const rand = (a, b) => a + Math.random() * (b - a);
// Only once the roots are broken and the jellies are out on Home.
const selectFreed = (s) => s.zone === 'hero' && s.trapOpen;
/** Let the jellies fly out and settle before she strolls in. */
const ARRIVE_MS = 2200;

/** How long a line stays up: time to read it, then a breath. */
const readMs = (line) => 2600 + line.length * 55;

/**
 * The humming storyteller on Home. The sorter's critter, strolling back and
 * forth along the top of the screen (clear of the name), notes drifting out
 * of her mouth, telling the story one bubble at a time. Tap her to skip on.
 */
export default function Storyteller() {
  const freed = useStore(selectFreed);
  const [home, setHome] = useState(false);
  const ref = useRef(null);
  const [line, setLine] = useState(0);
  const st = useRef({ x: -1, vx: 0, tx: 0, next: 0, face: 1, y: -200 });

  // She comes in a moment after the break (straight away when coming back
  // to an already broken Home is fine too: the pieces are in place).
  useEffect(() => {
    if (!freed) {
      setHome(false);
      return undefined;
    }
    const id = setTimeout(() => {
      setLine(0);
      setHome(true);
    }, ARRIVE_MS);
    return () => clearTimeout(id);
  }, [freed]);

  // The story moves on by itself, at reading pace.
  useEffect(() => {
    if (!home) return undefined;
    const id = setTimeout(() => setLine((i) => (i + 1) % STORY.length), readMs(STORY[line]) + (line === STORY.length - 1 ? 4000 : 0));
    return () => clearTimeout(id);
  }, [home, line]);

  // Stroll along the top.
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const s = st.current;
    let raf = 0;
    let last = performance.now();
    // Where she may walk: right of the name, left of the screen edge.
    const lane = () => {
      const W = window.innerWidth;
      const w = el.offsetWidth || 130;
      const name = document.querySelector('.jf-name')?.getBoundingClientRect();
      const lo = Math.max(w * 0.6 + 12, (name?.width ? name.right : 0) + w * 0.6 + 16);
      const hi = W - w * 0.6 - 12;
      return hi > lo ? [lo, hi] : [W / 2, W / 2];
    };
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      const reduced = runtime.reducedMotion;
      const [lo, hi] = lane();
      const w = el.offsetWidth || 130;
      const h = el.offsetHeight || 150;
      if (s.x < 0) {
        s.x = lo + (hi - lo) * 0.35;
        s.tx = s.x;
      }
      if (now > s.next && !reduced) {
        // Pick a spot along the lane, a fair stroll away; turn to face it.
        let tx = rand(lo, hi);
        if (Math.abs(tx - s.x) < 120) tx = s.x + (s.x < (lo + hi) / 2 ? 1 : -1) * rand(140, 260);
        s.tx = Math.max(lo, Math.min(hi, tx));
        s.face = s.tx >= s.x ? 1 : -1;
        s.next = now + rand(3800, 6200);
      }
      s.tx = Math.max(lo, Math.min(hi, s.tx));
      const ty = home ? h * 0.5 + 14 : -h - 60;
      s.vx += (1.4 * (s.tx - s.x) - 2.1 * s.vx) * dt;
      s.x += s.vx * dt;
      s.y += (ty - s.y) * Math.min(1, dt * (home ? 3.2 : 5));
      const bob = reduced ? 0 : Math.sin(now / 1000 * 2.6) * 5;
      const lean = Math.max(-8, Math.min(8, s.vx * 0.06));
      el.style.transform = `translate3d(${(s.x - w / 2).toFixed(1)}px, ${(s.y - h / 2 + bob).toFixed(1)}px, 0) rotate(${lean.toFixed(2)}deg)`;
      el.style.setProperty('--face', String(s.face));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [home]);

  const text = STORY[line];
  return (
    <div className="jf-teller-lane" aria-hidden={!home}>
      <button
        ref={ref}
        type="button"
        className={`jf-sorter jf-teller ${home ? 'is-out' : ''}`}
        data-edge="top"
        onClick={() => setLine((i) => (i + 1) % STORY.length)}
        tabIndex={home ? 0 : -1}
        aria-label={`About Ammer: ${text} Tap for the next line.`}
      >
        <span className="jf-sorter__notes" aria-hidden="true">
          <span>♪</span>
          <span>♫</span>
          <span>♪</span>
        </span>
        <span className="jf-sorter__body">
          <SorterArt />
        </span>
        <span className="jf-sorter__tag jf-teller__tag" aria-hidden="true">
          <span key={line} className="jf-teller__line">
            {text}
          </span>
          <span className="jf-teller__count">
            {line + 1}/{STORY.length}
          </span>
        </span>
      </button>
    </div>
  );
}
