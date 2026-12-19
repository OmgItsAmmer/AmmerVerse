import { useEffect, useRef } from 'react';
import { useStore } from '../state/store.js';
import { peek, step } from '../state/nav.js';
import Scribe from './Scribe.jsx';

const selectBack = (s) => peek(s, -1)?.label ?? null;
const selectNext = (s) => peek(s, 1)?.label ?? null;
const selectZone = (s) => s.zone;

function Guide({ side, label, zone }) {
  const ref = useRef(null);
  const next = side === 'right';

  // Its head turns towards the pointer.
  useEffect(() => {
    let raf = 0;
    const onMove = (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const n = Math.hypot(dx, dy) || 1;
        // The right one is drawn mirrored, so its x flips.
        el.style.setProperty('--lx', ((next ? -dx : dx) / n).toFixed(3));
        el.style.setProperty('--ly', (dy / n).toFixed(3));
      });
    };
    window.addEventListener('pointermove', onMove);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
    };
  }, [next]);

  return (
    <button
      ref={ref}
      type="button"
      className={`jf-guide jf-guide--${side} ${label ? 'is-out' : ''}`}
      onClick={() => step(next ? 1 : -1)}
      tabIndex={label ? 0 : -1}
      aria-hidden={!label}
      aria-label={label ? `${next ? 'Next' : 'Back'}: ${label}` : undefined}
    >
      {label && (
        <span key={`${zone}-${label}`} className="jf-guide__thought" aria-hidden="true">
          {next ? 'Next →' : '← Back'}
        </span>
      )}
      <Scribe className="jf-guide__art" />
    </button>
  );
}

/** Two little guides on the screen edges: back on the left, onward on the right. */
export default function Guides() {
  const back = useStore(selectBack);
  const next = useStore(selectNext);
  const zone = useStore(selectZone);
  return (
    <nav className="jf-guides" aria-label="Screens">
      <Guide side="left" label={back} zone={zone} />
      <Guide side="right" label={next} zone={zone} />
    </nav>
  );
}
