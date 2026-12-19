import { useLayoutEffect, useRef } from 'react';
import { runtime, themeFor, useStore } from '../state/store.js';

const selectZone = (s) => s.zone;
const selectLeaving = (s) => s.leaving;
const selectSwap = (s) => s.swap;
const selectHeroTint = (s) => s.heroTint;
const selectWorkTint = (s) => s.workTint;

/** The screen's own palette key: it never follows the page to another screen. */
function ownKey(id, heroTint, workTint) {
  if (id === 'hero') return `hero-${heroTint}`;
  if (id === 'work') return `work-${workTint}`;
  return id;
}

/** Centre of `el` relative to `root`, ignoring transforms on the way. */
function centreWithin(el, root) {
  let x = el.offsetWidth / 2;
  let y = el.offsetHeight / 2;
  for (let n = el; n && n !== root; n = n.offsetParent) {
    x += n.offsetLeft;
    y += n.offsetTop;
  }
  return { x, y: y - root.scrollTop };
}

/**
 * One full-viewport screen. The leaving screen collapses into the jelly's
 * current position; the arriving one pops out of its own anchor, so the
 * content seems to come out of the jelly.
 */
export default function Screen({ id, children }) {
  const zone = useStore(selectZone);
  const leaving = useStore(selectLeaving);
  const swap = useStore(selectSwap);
  const heroTint = useStore(selectHeroTint);
  const workTint = useStore(selectWorkTint);
  const ref = useRef(null);
  const theme = themeFor(ownKey(id, heroTint, workTint));
  // Local copies of the theme vars, so a screen being swallowed keeps its own
  // colours instead of picking up the next screen's.
  const style = {
    '--canvas': theme.canvas,
    '--scene-canvas': theme.canvas,
    '--ink': theme.ink,
    '--resin': theme.resin,
    '--accent': theme.accent,
  };
  const active = zone === id;
  const isLeaving = !active && leaving === id;
  const entering = active && swap > 0;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !(isLeaving || entering)) return;
    let o;
    if (isLeaving) {
      const r = el.parentElement.getBoundingClientRect();
      o = { x: runtime.jellyScreen.x - r.left, y: runtime.jellyScreen.y - r.top };
    } else {
      const a = el.querySelector('.jf-anchor');
      o = a ? centreWithin(a, el) : { x: el.clientWidth / 2, y: el.clientHeight / 2 };
    }
    el.style.setProperty('--ox', `${Math.round(o.x)}px`);
    el.style.setProperty('--oy', `${Math.round(o.y)}px`);
  }, [isLeaving, entering, swap]);

  // Move focus with the screen, so keyboard and screen-reader users land on
  // the new heading (never on first load).
  useLayoutEffect(() => {
    if (!entering) return;
    const h = ref.current?.querySelector('h1, h2');
    if (!h) return;
    if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
  }, [entering, swap]);

  const cls = ['jf-screen', active && 'is-active', entering && 'is-entering', isLeaving && 'is-leaving']
    .filter(Boolean)
    .join(' ');

  return (
    <div ref={ref} className={cls} data-screen={id} style={style} inert={!active} aria-hidden={!active || undefined}>
      {children}
    </div>
  );
}
