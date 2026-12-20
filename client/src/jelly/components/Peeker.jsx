import { useEffect, useRef, useState } from 'react';
import { runtime, useStore } from '../state/store.js';

/**
 * Ammer hangs on a vine behind his own #1 jelly on Home. Once the jellies
 * settle he swings out from behind it, twice, takes a shifty look, and swings
 * back. Drag the jelly off him and he's caught dangling: free hand flung up,
 * screaming. Then he collects himself and explains.
 *
 * The motion is a real pendulum: the vine swings from the canopy, his body
 * dangles from his hand on it, and a jelly brushing past knocks him about.
 */

const ART = `${import.meta.env.BASE_URL}ammer-model/`;
const GRIP = { x: 0.795, y: 0.37 }; // his right hand in the art, as a fraction of its box
const HEAD = { x: 0.49, y: 0.06 }; // top of his head
const BODY = { x: 0.5, y: 0.58 }; // middle of his body

const G = 2600; // gravity, px/s²
const FIRST_PEEK_MS = 2200; // after the jelly settles
const PUSH_MS = 700; // how long he pushes off to swing out
const PEEK_GAP_MS = 2300; // from one swing out to the next
const PEEKS = 2;
const SHOCK_MS = 1300; // screaming, before he composes himself
const LINGER_MS = 2600; // his line stays up a moment after he's covered again

const LINES = {
  shock: 'AAAH! Who moved my jelly?!',
  calm: 'Caught. I usually hide behind the screen and let my work do the talking.',
};

/** The scream: open mouth, a furrowed forehead and a bead of sweat (400 x 500 canvas). */
function Scream() {
  return (
    <svg className="jf-peek__scream" viewBox="0 0 400 500" aria-hidden="true" focusable="false">
      <path d="M170 98Q185 92 200 98T230 98M176 106Q190 101 202 106T226 106" fill="none" stroke="#9c5f48" strokeWidth="2.6" strokeLinecap="round" />
      <ellipse cx="201" cy="189" rx="14" ry="17" fill="#3b0f1c" stroke="#201925" strokeWidth="3" />
      <path d="M189 177Q201 172 213 177L211 181Q201 178 191 181Z" fill="#fff4dd" />
      <ellipse cx="201" cy="199" rx="8" ry="5" fill="#c65354" />
      <path d="M266 96Q271 106 266 110Q261 106 266 96Z" fill="#9fd3f0" stroke="#201925" strokeWidth="1.6" />
    </svg>
  );
}

const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const LEAF = 'M0 0q7-9 17-3q-7 9-17 3z';

export default function Peeker() {
  const onHome = useStore((s) => s.zone === 'hero' && s.trapOpen);
  const guy = useRef(null);
  const vine = useRef(null);
  const leaves = useRef(null);
  const bubble = useRef(null);
  const [mode, setMode] = useState('off'); // off | idle | peek | shock | calm
  const [line, setLine] = useState('');

  useEffect(() => {
    if (!onHome) return undefined;
    let raf = 0;
    let last = 0;
    let settledAt = 0; // when the #1 jelly first sat still in its spot
    let caughtAt = 0; // when it was dragged off him
    let lingerUntil = 0;
    let shown = 'off';
    let said = '';
    let drawn = '';
    let lastJelly = null;
    // vine angle and speed, his body's angle and speed, the vine's stretch
    const s = { th: 0, om: 0, ph: 0, pw: 0, bob: 0, bv: 0 };
    const show = (m) => {
      if (m !== shown) {
        shown = m;
        setMode(m);
      }
    };
    const say = (t) => {
      if (t !== said) {
        said = t;
        setLine(t);
      }
    };

    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.033, last ? (now - last) / 1000 : 0.016);
      last = now;
      const p = runtime.pfp;
      if (!p || p.focused || runtime.reducedMotion || !guy.current) {
        show('off');
        if (now > lingerUntil) say('');
        lastJelly = null;
        return;
      }
      if (!settledAt) settledAt = now;

      // Where he hangs: body behind the jelly's middle, hand up on a vine that
      // drops straight from above the top of the screen.
      const w = Math.min(p.w * 0.62, 190);
      const h = w * 1.25;
      const ax = p.sx + (GRIP.x - BODY.x) * w;
      const ay = -40;
      const L = Math.max(120, p.sy - (BODY.y - GRIP.y) * h - ay);
      const l2 = (BODY.y - GRIP.y) * h; // hand to his middle

      // Caught: the jelly's been pulled off him.
      const size = Math.max(p.w, p.h);
      const off = Math.hypot(p.x - p.sx, p.y - p.sy);
      const caught = caughtAt ? off > size * 0.32 : off > size * 0.5;
      if (caught && !caughtAt) {
        caughtAt = now;
        s.bv -= 260; // a startled jolt on the vine
      }
      if (!caught && caughtAt) {
        // Covered again: back into hiding, no more peeking.
        caughtAt = 0;
        settledAt = now - FIRST_PEEK_MS - PEEKS * PEEK_GAP_MS;
      }

      // Swinging out to peek: he pushes off, gravity brings him back.
      const k = now - settledAt - FIRST_PEEK_MS;
      let push = false;
      let peeking = false;
      if (!caughtAt) {
        for (let i = 0; i < PEEKS; i += 1) {
          const t = k - i * PEEK_GAP_MS;
          if (t > 0 && t < PUSH_MS) push = true;
          if (t > 0 && t < PUSH_MS + 900) peeking = true;
        }
      }
      const thOut = Math.asin(Math.min(0.85, (p.w * 0.5) / L));
      const wn = Math.sqrt(G / L);

      // A jelly sweeping past knocks him: borrow some of its speed.
      if (lastJelly !== null && off < size * 0.75) {
        const vx = (p.x - lastJelly) / Math.max(dt, 0.008);
        s.om += Math.max(-0.12, Math.min(0.12, (vx / L) * 0.012));
      }
      lastJelly = p.x;

      // Two small steps keep the double pendulum steady.
      const h2 = dt / 2;
      const w2 = Math.sqrt(G / l2);
      for (let i = 0; i < 2; i += 1) {
        const drive = push ? wn * wn * Math.sin(thOut) : 0;
        const al = -wn * wn * Math.sin(s.th) + drive - 2 * 0.28 * wn * s.om;
        s.om = Math.max(-1.6, Math.min(1.6, s.om + al * h2));
        s.th = Math.max(-0.6, Math.min(0.6, s.th + s.om * h2));
        // His body hangs from a moving hand: gravity plus the hand's sideways pull.
        const hx = L * (al * Math.cos(s.th) - s.om * s.om * Math.sin(s.th));
        const be = -(G * Math.sin(s.ph) + hx * Math.cos(s.ph)) / l2 - 2 * 0.22 * w2 * s.pw;
        s.pw += be * h2;
        s.ph = Math.max(-1.2, Math.min(1.2, s.ph + s.pw * h2));
        // The vine gives a little under him.
        s.bv += (-260 * s.bob - 14 * s.bv) * h2;
        s.bob += s.bv * h2;
      }

      const len = L + s.bob;
      const hxp = ax + Math.sin(s.th) * len;
      const hyp = ay + Math.cos(s.th) * len;

      if (caughtAt) {
        const calm = now - caughtAt > SHOCK_MS;
        show(calm ? 'calm' : 'shock');
        say(calm ? LINES.calm : LINES.shock);
        lingerUntil = now + LINGER_MS;
      } else {
        show(peeking ? 'peek' : 'idle');
        if (now > lingerUntil) say('');
      }

      // Draw: the vine (with a little sag), its leaves, him and his line.
      const mx = (ax + hxp) / 2 + Math.cos(s.th) * 10;
      const my = (ay + hyp) / 2 - Math.sin(s.th) * 10;
      const tx = hxp + Math.sin(s.th) * 26;
      const ty = hyp + Math.cos(s.th) * 26;
      const d = `M${ax.toFixed(1)} ${ay}Q${mx.toFixed(1)} ${my.toFixed(1)} ${hxp.toFixed(1)} ${hyp.toFixed(1)}L${tx.toFixed(1)} ${ty.toFixed(1)}`;
      const at = `${d}|${s.ph.toFixed(4)}|${w.toFixed(1)}`;
      if (at === drawn) return;
      drawn = at;
      for (const path of vine.current.children) path.setAttribute('d', d);
      const deg = (-s.th * 180) / Math.PI;
      [0.38, 0.6, 0.8].forEach((f, i) => {
        const u = 1 - f;
        const lx = u * u * ax + 2 * u * f * mx + f * f * hxp;
        const ly = u * u * ay + 2 * u * f * my + f * f * hyp;
        leaves.current.children[i].setAttribute('transform', `translate(${lx.toFixed(1)} ${ly.toFixed(1)}) rotate(${(deg + (i % 2 ? 150 : 30)).toFixed(1)})`);
      });
      guy.current.style.width = `${w.toFixed(1)}px`;
      guy.current.style.transform = `translate3d(${(hxp - GRIP.x * w).toFixed(1)}px, ${(hyp - GRIP.y * h).toFixed(1)}px, 0) rotate(${s.ph.toFixed(4)}rad)`;
      if (bubble.current) {
        const [bx, by] = rot((HEAD.x - GRIP.x) * w, (HEAD.y - GRIP.y) * h, s.ph);
        bubble.current.style.transform = `translate3d(${(hxp + bx).toFixed(1)}px, ${(hyp + by - 8).toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      setMode('off');
      setLine('');
    };
  }, [onHome]);

  if (!onHome) return null;
  return (
    <>
      <div className={`jf-peek is-${mode}`} aria-hidden="true">
        <svg className="jf-peek__vine">
          <g ref={vine}>
            <path className="jf-peek__edge" />
            <path className="jf-peek__bark" />
            <path className="jf-peek__hi" />
          </g>
          <g ref={leaves}>
            <path className="jf-peek__leaf" d={LEAF} />
            <path className="jf-peek__leaf" d={LEAF} />
            <path className="jf-peek__leaf" d={LEAF} />
          </g>
        </svg>
        <div ref={guy} className="jf-peek__guy">
          <span className="jf-peek__art">
            <img className="jf-peek__part" src={`${ART}body.svg`} alt="" draggable="false" />
            <img className="jf-peek__part jf-peek__arm-l" src={`${ART}arm-left.svg`} alt="" draggable="false" />
            <img className="jf-peek__part jf-peek__arm-up" src={`${ART}arm-right.svg`} alt="" draggable="false" />
            <img className="jf-peek__part" src={`${ART}arm-right.svg`} alt="" draggable="false" />
            <img className="jf-peek__part" src={`${ART}head.svg`} alt="" draggable="false" />
            <img className="jf-peek__part jf-peek__eyes" src={`${ART}eyes.svg`} alt="" draggable="false" />
            <img className="jf-peek__part" src={`${ART}glasses.svg`} alt="" draggable="false" />
            <img className="jf-peek__part" src={`${ART}hair.svg`} alt="" draggable="false" />
            <Scream />
          </span>
        </div>
      </div>
      <div ref={bubble} className="jf-peek__bubble" aria-live="polite">
        {line && (
          <span key={line} className="jf-peek__say">
            {line}
          </span>
        )}
      </div>
    </>
  );
}
