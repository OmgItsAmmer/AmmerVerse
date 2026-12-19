import { useLayoutEffect, useRef } from 'react';
import { useStore, themeKey, themeFor, runtime } from '../state/store.js';
import { ROLES } from '../data/roles.js';

const BLOB_FROM = '42% 58% 63% 37% / 41% 44% 56% 59%';
const BLOB_TO = '50% 50% 50% 50% / 50% 50% 50% 50%';

function setVars(root, theme, key, includeCanvas) {
  if (includeCanvas) root.style.setProperty('--canvas', theme.canvas);
  // Scenery mixes its tints with this one; it changes right away (the
  // --canvas background waits for the reveal), so nothing keeps the old hue.
  root.style.setProperty('--scene-canvas', theme.canvas);
  root.style.setProperty('--ink', theme.ink);
  root.style.setProperty('--resin', theme.resin);
  root.style.setProperty('--accent', theme.accent);
  root.style.setProperty('--decor', ROLES[key] || key === 'contact' || key.startsWith('hero') ? 'rgba(255,255,255,0.68)' : 'rgba(28,35,44,0.055)');
}

/**
 * Background + organic colour reveal. A blob of the next canvas colour grows
 * out of the jelly's current screen position, then the CSS variable commits.
 */
export default function ThemeLayer() {
  const key = useStore(themeKey);
  const reveal = useRef(null);
  const anim = useRef(null);
  const first = useRef(true);
  const prevKey = useRef(key);

  useLayoutEffect(() => {
    const theme = themeFor(key);
    const root = document.documentElement;
    if (first.current || runtime.reducedMotion || !reveal.current?.animate) {
      first.current = false;
      anim.current?.finish();
      setVars(root, theme, key, true);
      return;
    }
    // A newer change commits the previous one immediately: no stale colours.
    anim.current?.finish();
    // A screen's own colour cycle blooms slower and softer than a screen change.
    const family = (k) => k.split('-')[0];
    const cycling = (key.startsWith('hero-') || key.startsWith('work-')) && family(prevKey.current) === family(key);
    prevKey.current = key;
    const el = reveal.current;
    const { x, y } = runtime.jellyScreen;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) * 1.2;
    el.style.left = `${x - R}px`;
    el.style.top = `${y - R}px`;
    el.style.width = `${R * 2}px`;
    el.style.height = `${R * 2}px`;
    el.style.background = theme.canvas;
    el.style.display = 'block';
    if (cycling) {
      setVars(root, theme, key, false);
    } else {
      // New screen: its colours land at once, no fade from the last screen's.
      root.classList.add('jf-theme-snap');
      setVars(root, theme, key, false);
      requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('jf-theme-snap')));
    }
    const a = el.animate(
      [
        { transform: 'scale(0.02) rotate(-24deg)', borderRadius: BLOB_FROM },
        { transform: 'scale(1) rotate(0deg)', borderRadius: BLOB_TO },
      ],
      { duration: cycling ? 1500 : 760, easing: cycling ? 'cubic-bezier(.45,.05,.3,1)' : 'cubic-bezier(.62,.04,.26,1)', fill: 'forwards' },
    );
    anim.current = a;
    a.onfinish = () => {
      root.style.setProperty('--canvas', theme.canvas);
      el.style.display = 'none';
      a.cancel();
      if (anim.current === a) anim.current = null;
    };
  }, [key]);

  return (
    <>
      <div className="jf-bg" aria-hidden="true" />
      <div ref={reveal} className="jf-reveal" aria-hidden="true" />
    </>
  );
}
