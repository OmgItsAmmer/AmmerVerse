import { useEffect, useRef, useState } from 'react';
import { runtime, useStore } from '../state/store.js';

/**
 * Ammer hides behind his own #1 jelly on Home. Once the jellies settle he
 * peeks out from its corner, twice, like he's up to something, and ducks back.
 * Drag the jelly off him and he's caught: hands up, screaming. Then he
 * collects himself, hands behind his back, and explains.
 */

const ART = `${import.meta.env.BASE_URL}ammer-model/`;
const FIRST_PEEK_MS = 2200; // after the jelly settles
const PEEK_MS = 1500; // out, look around, back in
const PEEK_GAP_MS = 1300;
const PEEKS = 2;
const SHOCK_MS = 1300; // screaming, before he composes himself
const LINGER_MS = 2600; // his line stays up a moment after he's covered again

const LINES = {
  shock: 'AAAH! Who moved my jelly?!',
  calm: 'Caught. I usually hide behind the screen and let my work do the talking.',
};

const ease = (t) => 1 - (1 - t) ** 3;

/** How far out he is during a peek (0 hidden, 1 fully out), from its start. */
function peekOut(k) {
  if (k < 0 || k > PEEK_MS) return 0;
  if (k < 450) return ease(k / 450);
  if (k < 1050) return 1;
  return 1 - ease((k - 1050) / 450);
}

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

export default function Peeker() {
  const onHome = useStore((s) => s.zone === 'hero' && s.trapOpen);
  const guy = useRef(null);
  const bubble = useRef(null);
  const [mode, setMode] = useState('hidden'); // hidden | peek | shock | calm
  const [line, setLine] = useState('');

  useEffect(() => {
    if (!onHome) return undefined;
    let raf = 0;
    let settledAt = 0; // when the #1 jelly first sat still in its spot
    let caughtAt = 0; // when it was dragged off him
    let lingerUntil = 0;
    let shown = 'hidden';
    let said = '';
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
      const p = runtime.pfp;
      const el = guy.current;
      if (!el) return;
      if (!p || p.focused || runtime.reducedMotion) {
        show('hidden');
        if (now > lingerUntil) say('');
        return;
      }
      if (!settledAt) settledAt = now;
      const w = Math.min(p.w * 0.7, 200);
      const h = w * 1.25;
      const size = Math.max(p.w, p.h);
      const off = Math.hypot(p.x - p.sx, p.y - p.sy);

      // Caught: the jelly's been pulled off him.
      if (caughtAt ? off > size * 0.32 : off > size * 0.5) {
        if (!caughtAt) caughtAt = now;
        const calm = now - caughtAt > SHOCK_MS;
        show(calm ? 'calm' : 'shock');
        say(calm ? LINES.calm : LINES.shock);
        lingerUntil = now + LINGER_MS;
        el.style.transform = `translate3d(${(p.sx - w / 2).toFixed(1)}px, ${(p.sy - h * 0.48).toFixed(1)}px, 0)`;
        el.style.width = `${w.toFixed(1)}px`;
        // His line floats over his head, above the jelly too.
        if (bubble.current) bubble.current.style.transform = `translate3d(${p.sx.toFixed(1)}px, ${(p.sy - h * 0.48 + h * 0.04).toFixed(1)}px, 0) translate(-50%, -100%)`;
        return;
      }
      if (caughtAt) {
        // Covered again: back into hiding. His line hangs on a moment.
        caughtAt = 0;
        settledAt = now - FIRST_PEEK_MS - PEEKS * (PEEK_MS + PEEK_GAP_MS); // no more peeking
      }
      if (now > lingerUntil) say('');

      // The two peeks, out from the jelly's top-right corner.
      const k = now - settledAt - FIRST_PEEK_MS;
      let out = 0;
      for (let i = 0; i < PEEKS; i += 1) out = Math.max(out, peekOut(k - i * (PEEK_MS + PEEK_GAP_MS)));
      show(out > 0.01 ? 'peek' : 'hidden');
      if (out <= 0.01) return;
      // Body stays behind the jelly; he leans so only his head and a shoulder clear its edge.
      const dx = out * p.w * 0.26;
      const dy = -out * p.h * 0.06;
      el.style.width = `${w.toFixed(1)}px`;
      el.style.transform = `translate3d(${(p.sx - w / 2 + dx).toFixed(1)}px, ${(p.sy - h * 0.48 + dy).toFixed(1)}px, 0) rotate(${(out * 24).toFixed(2)}deg)`;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      setMode('hidden');
      setLine('');
    };
  }, [onHome]);

  if (!onHome) return null;
  return (
    <>
    <div ref={guy} className={`jf-peek is-${mode}`} aria-hidden="true">
      <span className="jf-peek__art">
        <img className="jf-peek__part" src={`${ART}body.svg`} alt="" draggable="false" />
        <img className="jf-peek__part jf-peek__arm-l" src={`${ART}arm-left.svg`} alt="" draggable="false" />
        <img className="jf-peek__part jf-peek__arm-r" src={`${ART}arm-right.svg`} alt="" draggable="false" />
        <img className="jf-peek__part jf-peek__arm-up" src={`${ART}arm-right.svg`} alt="" draggable="false" />
        <img className="jf-peek__part" src={`${ART}head.svg`} alt="" draggable="false" />
        <img className="jf-peek__part jf-peek__eyes" src={`${ART}eyes.svg`} alt="" draggable="false" />
        <img className="jf-peek__part" src={`${ART}glasses.svg`} alt="" draggable="false" />
        <img className="jf-peek__part" src={`${ART}hair.svg`} alt="" draggable="false" />
        <Scream />
      </span>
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
