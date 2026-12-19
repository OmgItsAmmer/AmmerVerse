import { useEffect, useRef, useState } from 'react';
import { store, runtime, deckFull, trapped } from '../state/store.js';
import { deckFor } from '../data/roles.js';

/**
 * The slicer. When a screen's jelly has sat locked in its trap for a while
 * (or someone asks for help), it drops in on a silk line beside the trap,
 * swings in and strikes it three times. The third blow breaks the trap and
 * everything inside bursts out. Then it reels itself back up.
 */

const IDLE_MS = 9000;
const ENTER_MS = 900;
const WIND_MS = 420;
const STRIKE_MS = 340;
const BLOWS = 3;
const BURST_MS = 900;
const EXIT_MS = 850;
const TAGS = ['Let me break it open!', 'Again!', 'One more!'];

const ease = (t) => 1 - (1 - t) ** 3;
const easeIn = (t) => t * t;
const clamp01 = (t) => Math.max(0, Math.min(1, t));

/** The art: three layers on a 400 x 500 canvas, facing left, feet on y = 450. */
const ART = `${import.meta.env.BASE_URL}masked-striker/`;

function SlicerArt() {
  return (
    <span className="jf-slicer__art">
      <img className="jf-slicer__arm jf-slicer__arm--back" src={`${ART}arm-back.svg`} alt="" draggable="false" />
      <img className="jf-slicer__layer" src={`${ART}body.svg`} alt="" draggable="false" />
      <img className="jf-slicer__arm jf-slicer__arm--front" src={`${ART}arm-front.svg`} alt="" draggable="false" />
    </span>
  );
}

export default function Slicer() {
  const root = useRef(null);
  const bot = useRef(null);
  const rope = useRef(null);
  const [phase, setPhase] = useState('hidden'); // hidden | enter | wind | chop | cheer | exit
  const [blow, setBlow] = useState(0);
  const [slashAt, setSlashAt] = useState(null);

  useEffect(() => {
    let raf = 0;
    let run = null; // the current visit, while it plays
    let calm = performance.now();
    let zone = store.getState().zone;
    let fit = 1; // its scale right now

    const quiet = (s) => trapped(s) && s.webgl === 'on' && !s.leaving && s.hint === 'idle' && !s.focusPiece;

    // Any screen change or touch resets the clock.
    const unsub = store.subscribe(() => {
      const s = store.getState();
      if (s.zone !== zone) {
        zone = s.zone;
        calm = performance.now();
      }
      if (s.hint !== 'idle' || s.leaving) calm = performance.now();
    });

    // Hangs on its line just left of the trap, feet a little below its middle.
    const spot = () => {
      const full = bot.current.offsetHeight;
      const R = Math.max(40, runtime.jellyR);
      const jx = runtime.jellyScreen.x - runtime.trapShift.x;
      const jy = runtime.jellyScreen.y - runtime.trapShift.y;
      const fy = jy + R * 0.42;
      fit = Math.max(0.5, Math.min(1, (fy - 18) / (full * 0.82)));
      const h = full * fit;
      const w = bot.current.offsetWidth * fit;
      const reach = store.getState().zone === 'work' ? 1.12 : 1.04;
      return { fx: jx - R * reach - w * 0.28, fy, h, hx: jx - R * 0.98, hy: jy };
    };

    const place = (x, feetY, h, tilt = 0) => {
      const el = bot.current;
      // Drawn facing left: turn to face the trap.
      const face = runtime.jellyScreen.x - x > 0 ? -1 : 1;
      el.style.setProperty('--face', String(face));
      const w = el.offsetWidth;
      // Scaled about its feet, so (x, feetY) is where it stands.
      el.style.transform = `translate3d(${(x - w / 2).toFixed(1)}px, ${(feetY - el.offsetHeight * 0.9).toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg) scale(${fit.toFixed(3)})`;
      // The silk line runs from the top of the screen to its tummy.
      const r = rope.current;
      const tummy = feetY - h * (0.9 - 0.578);
      r.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) scaleY(${Math.max(0, tummy).toFixed(1)})`;
    };

    const go = (p) => {
      run.phase = p;
      run.t0 = performance.now();
      setPhase(p);
    };

    const start = (s) => {
      run = { t0: performance.now(), phase: 'enter', blows: 0, hit: false, burst: 0, total: 0, zone: s.zone };
      root.current.dataset.mode = 'rope';
      root.current.style.visibility = 'visible';
      setBlow(0);
      setSlashAt(null);
      setPhase('enter');
    };

    const finish = () => {
      run = null;
      calm = performance.now();
      root.current.style.visibility = 'hidden';
      setPhase('hidden');
      setSlashAt(null);
    };

    const burstAll = () => {
      while (!deckFull(store.getState())) store.dispatchHero({ type: 'DETACH' });
    };

    const strike = () => {
      const s = store.getState();
      const n = s.trapHits + 1;
      store.setState(n >= BLOWS ? { trapHits: n, trapOpen: true } : { trapHits: n });
    };

    // Someone asked for help (the guardian on Work, a tap on the trap): come now.
    let summoned = false;
    const onSummon = () => {
      summoned = true;
    };
    window.addEventListener('jf-summon-slicer', onSummon);

    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const s = store.getState();
      if (!run && summoned) {
        summoned = false;
        const ok = trapped(s) && s.webgl === 'on' && !s.leaving;
        if (ok && !runtime.reducedMotion) {
          start(s);
          return;
        }
        // No show without motion: just open it.
        if (ok) {
          store.setState({ trapHits: BLOWS, trapOpen: true });
          burstAll();
        }
      }
      if (!run) {
        if (runtime.reducedMotion || document.hidden || !quiet(s)) {
          calm = now;
          return;
        }
        if (now - calm > IDLE_MS) start(s);
        return;
      }
      // Left the screen mid-show: just vanish.
      if (s.zone !== run.zone || s.leaving) {
        finish();
        return;
      }
      const { fx, fy, h, hx, hy } = spot();
      const k = now - run.t0;

      if (run.phase === 'enter') {
        // Lowers down its line, overshoots a touch, settles.
        const p = clamp01(k / ENTER_MS);
        const over = Math.sin(p * Math.PI) * 18 * (1 - p);
        place(fx, -h + (fy + h) * ease(p) + over, h, Math.sin(p * 9) * 6 * (1 - p));
        if (p >= 1) go('wind');
      } else if (run.phase === 'wind') {
        // Swings back on its line, arms up.
        const p = ease(clamp01(k / WIND_MS));
        place(fx - 46 * p, fy - 6 * p, h, -12 * p);
        if (k >= WIND_MS) {
          run.hit = false;
          go('chop');
        }
      } else if (run.phase === 'chop') {
        // Swings in hard, lands the blow, bounces off.
        const p = clamp01(k / STRIKE_MS);
        const into = p < 0.38 ? -46 + 58 * easeIn(p / 0.38) : 12 - 18 * ease((p - 0.38) / 0.62);
        const tilt = p < 0.38 ? -12 + 22 * (p / 0.38) : 10 * (1 - ease((p - 0.38) / 0.62));
        place(fx + into, fy - 6 + 6 * Math.min(1, p * 2), h, tilt);
        if (!run.hit && p >= 0.38) {
          run.hit = true;
          run.blows += 1;
          setBlow(run.blows);
          setSlashAt({ x: hx, y: hy, n: run.blows });
          strike();
        }
        if (k >= STRIKE_MS) {
          if (run.blows < BLOWS) go('wind');
          else {
            run.total = Math.max(1, deckFor(s.zone).length - s.hero.modules.length);
            go('cheer');
          }
        }
      } else if (run.phase === 'cheer') {
        // The trap's broken: everything bursts out, it bounces with joy.
        place(fx, fy - Math.abs(Math.sin(clamp01(k / BURST_MS) * Math.PI * 2)) * 14, h);
        const want = Math.ceil(clamp01((k - 60) / (BURST_MS - 260)) * run.total);
        while (run.burst < want && !deckFull(store.getState())) {
          run.burst += 1;
          store.dispatchHero({ type: 'DETACH' });
        }
        if (k >= BURST_MS) {
          burstAll();
          go('exit');
        }
      } else if (run.phase === 'exit') {
        // Reels itself back up the line.
        const p = clamp01(k / EXIT_MS);
        place(fx, fy + (-h - 20 - fy) * easeIn(p), h, Math.sin(p * 12) * 4);
        if (p >= 1) finish();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('jf-summon-slicer', onSummon);
      cancelAnimationFrame(raf);
      unsub();
    };
  }, []);

  const tag = phase === 'cheer' || phase === 'exit' ? 'Ta-da! ✦' : TAGS[Math.min(blow, TAGS.length - 1)];

  return (
    <div ref={root} className={`jf-slicer is-${phase}`} style={{ visibility: 'hidden' }} aria-hidden="true">
      <span ref={rope} className="jf-slicer__rope" />
      <div ref={bot} className="jf-slicer__bot">
        <SlicerArt />
        <span className="jf-slicer__tag">{tag}</span>
      </div>
      {slashAt && (
        <span key={slashAt.n} className="jf-slicer__slash is-one" style={{ left: slashAt.x, top: slashAt.y }}>
          <i />
        </span>
      )}
    </div>
  );
}
