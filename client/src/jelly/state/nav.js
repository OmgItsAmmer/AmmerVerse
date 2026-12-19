/**
 * Screen navigation. The page never scrolls: it is a row of full-viewport
 * screens. Changing screen does not slide; the jelly swallows the old screen
 * and the new one pops out of it (CSS in styles/jelly.css, "v5").
 */
import { store, runtime } from './store.js';
import { heroReducer } from './heroReducer.js';

// Expertise, Approach, About and FAQ are hidden for now (their sections
// still exist in sections/; add them back here and in JellyPortfolio).
export const SCREENS = ['hero', 'work', 'contact'];
export const SCREEN_LABELS = {
  hero: 'Home',
  work: 'Work',
  contact: 'Contact',
};
/** How long the old screen takes to be swallowed (matches jf-screen-out). */
export const SWALLOW_MS = 380;
const LEAVE_MS = 560;

export function parseHash(hash) {
  const h = decodeURIComponent(String(hash || '').replace(/^#/, ''));
  if (!h || h === 'top' || h === 'hero') return { zone: 'hero' };
  if (SCREENS.includes(h)) return { zone: h };
  // Old links to a single project, or to a hidden screen.
  if (h.startsWith('work-') || h.startsWith('more-')) return { zone: 'work' };
  if (['expertise', 'approach', 'about', 'faq'].includes(h)) return { zone: 'hero' };
  return null;
}

export function hashFor(s) {
  if (s.zone === 'hero') return '#top';
  return `#${s.zone}`;
}

let leaveTimer = 0;

/** Go to a screen (and optionally a page inside it). */
export function go(target, { push = true } = {}) {
  const s = store.getState();
  if (!target.zone || target.zone === s.zone) {
    store.setState(target);
  } else {
    clearTimeout(leaveTimer);
    // Pieces belong to the screen they came out of. A screen whose trap is
    // broken keeps them, pinned where they are, for when you come back.
    const saved = { ...s.saved, [s.zone]: s.trapOpen && s.hero.modules.length ? s.hero : null };
    const back = saved[target.zone];
    if (back) runtime.restore = { zone: target.zone, at: performance.now() };
    const hero = back ?? (s.hero.modules.length ? heroReducer(s.hero, { type: 'REASSEMBLE' }) : s.hero);
    store.setState({
      ...target,
      hero: back ? hero : { ...hero, modules: [], activeModuleId: null },
      saved,
      focusPiece: null,
      trapHits: 0,
      trapOpen: Boolean(back),
      leaving: s.zone,
      swap: s.swap + 1,
      swapAt: performance.now(),
      hint: 'idle',
    });
    leaveTimer = setTimeout(() => store.setState({ leaving: null }), runtime.reducedMotion ? 0 : LEAVE_MS);
  }
  if (push && typeof history !== 'undefined') {
    const url = hashFor(store.getState());
    if (url !== window.location.hash) history.pushState(null, '', url);
  }
}

/** Where one step that way lands, or null at the ends of the row. */
export function peek(s, dir) {
  const zone = SCREENS[SCREENS.indexOf(s.zone) + dir];
  return zone ? { zone, label: SCREEN_LABELS[zone] } : null;
}

/** One step along the row. */
export function step(dir) {
  const s = store.getState();
  const i = SCREENS.indexOf(s.zone) + dir;
  if (i < 0 || i >= SCREENS.length) return false;
  go({ zone: SCREENS[i] });
  return true;
}

const isTyping = (el) => el?.closest?.('input, textarea, select, [contenteditable="true"]');
const pulling = () => document.documentElement.classList.contains('jf-pulling');

/** Can an element between `el` and the page scroll further along `dy`/`dx`? */
function canScroll(el, dx, dy) {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    const cs = getComputedStyle(n);
    if (dy && /(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 1) {
      if (dy < 0 ? n.scrollTop > 0 : n.scrollTop + n.clientHeight < n.scrollHeight - 1) return true;
    }
    if (dx && /(auto|scroll)/.test(cs.overflowX) && n.scrollWidth > n.clientWidth + 1) {
      if (dx < 0 ? n.scrollLeft > 0 : n.scrollLeft + n.clientWidth < n.scrollWidth - 1) return true;
    }
  }
  return false;
}

/** Wire links, keys, wheel and swipes to the screen row. Returns cleanup. */
export function installNav() {
  const first = parseHash(window.location.hash);
  if (first) store.setState(first);

  const onPop = () => {
    const t = parseHash(window.location.hash);
    if (t) go(t, { push: false });
  };

  const onClick = (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href^="#"]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (href === '#main') {
      e.preventDefault();
      document.querySelector('.jf-screen.is-active h1, .jf-screen.is-active h2')?.focus({ preventScroll: true });
      return;
    }
    const t = parseHash(href);
    if (!t) return;
    e.preventDefault();
    go(t);
  };

  const onKey = (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || isTyping(e.target)) return;
    if (e.target.closest?.('[role="tablist"], [role="slider"], summary')) return;
    let dir = 0;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') dir = 1;
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') dir = -1;
    if (!dir) return;
    if (step(dir)) e.preventDefault();
  };

  // A wheel or trackpad flick moves one screen, unless something inside the
  // screen can still scroll that way (short viewports only).
  let acc = 0;
  let lockUntil = 0;
  let lastWheel = 0;
  const onWheel = (e) => {
    if (pulling() || e.ctrlKey) return;
    const now = performance.now();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const horizontal = d === e.deltaX && e.deltaX !== 0;
    if (canScroll(e.target, horizontal ? d : 0, horizontal ? 0 : d)) return;
    if (now - lastWheel > 220) acc = 0;
    lastWheel = now;
    if (now < lockUntil) return;
    acc += e.deltaMode === 1 ? d * 30 : d;
    if (Math.abs(acc) < 70) return;
    const dir = Math.sign(acc);
    acc = 0;
    lockUntil = now + 950;
    step(dir);
  };

  // Horizontal swipe on touch screens. The jelly and the expertise stage own
  // their own gestures.
  let touch = null;
  const onTouchStart = (e) => {
    const t = e.touches[0];
    const skip = e.touches.length > 1 || e.target.closest?.('.jf-anchor--grab, .jf-explorer__stage, .jf-timeline, .jf-float, .jf-sorter, textarea');
    touch = skip ? null : { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e) => {
    const s = touch;
    touch = null;
    if (!s || pulling()) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  };

  window.addEventListener('popstate', onPop);
  document.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);
  window.addEventListener('wheel', onWheel, { passive: true });
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchend', onTouchEnd, { passive: true });
  return () => {
    clearTimeout(leaveTimer);
    window.removeEventListener('popstate', onPop);
    document.removeEventListener('click', onClick);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('touchstart', onTouchStart);
    window.removeEventListener('touchend', onTouchEnd);
  };
}
