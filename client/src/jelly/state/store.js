/**
 * Tiny external store shared by the DOM sections and the R3F scene.
 * The scene reads it with getState() inside useFrame (no React re-render per
 * frame); DOM components subscribe through useStore(selector).
 */
import { useSyncExternalStore, useCallback } from 'react';
import { heroReducer, initialHeroState, capFor } from './heroReducer.js';
import { deckFor, HERO_TINTS, ROLES, WORK_TINTS, ZONE_THEMES } from '../data/roles.js';

let state = {
  hero: initialHeroState,
  zone: 'hero', // hero | expertise | work | approach | about | faq | contact
  expertiseIndex: 0,
  workIndex: 0,
  approachStep: 0,
  hint: 'idle', // idle | dragging | ready | full  (drag feedback, set only on change)
  webgl: 'pending', // pending | on | off
  leaving: null, // screen that is being swallowed by the jelly right now
  swap: 0, // bumps on every screen change
  swapAt: 0, // performance.now() of the last screen change
  focusPiece: null, // module id of the floating piece shown up close
  workCat: null, // phones: the Work category whose projects are shown (null = the first)
  heroTint: 0, // index into HERO_TINTS; the home screen keeps cycling
  workTint: 0, // index into WORK_TINTS; so does work, in darker colours
  trapHits: 0, // blows the trap around this screen's jelly has taken (3 breaks it)
  trapOpen: false, // the trap is broken and the jelly is free
  thanks: false, // the Hollow Knight appreciation card is open
  saved: {}, // per screen: its pieces, kept while its trap stays broken
};

const listeners = new Set();

export const store = {
  getState: () => state,
  setState(patch) {
    const next = typeof patch === 'function' ? patch(state) : patch;
    let changed = false;
    for (const k in next) {
      if (next[k] !== state[k]) {
        changed = true;
        break;
      }
    }
    if (!changed) return;
    state = { ...state, ...next };
    listeners.forEach((l) => l());
  },
  subscribe(l) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  dispatchHero(action) {
    // Each screen's jelly holds its own pieces.
    const a = (action.type === 'DETACH' || action.type === 'CYCLE') && !action.order ? { ...action, order: deckFor(state.zone) } : action;
    store.setState({ hero: heroReducer(state.hero, a) });
  },
};

/** Mutable, non-reactive values the scene writes every frame. */
export const runtime = {
  jellyScreen: { x: typeof window !== 'undefined' ? window.innerWidth * 0.7 : 0, y: 300 },
  reducedMotion: false,
  jellyR: 90, // the main jelly's radius on screen, px
  crush: 0, // bump to make the main jelly squash hard (the slicer's chop)
  trapShift: { x: 0, y: 0 }, // how far the trap (a swinging cage) carries the jelly, px
  captives: new Map(), // piece id -> screen position of its little jelly in the trap
  restore: null, // { zone, at }: pieces coming back to a screen go straight to their places
  pfp: null, // Home's #1 jelly: { sx, sy (resting spot), x, y, w, h, drag, focused }, field px
};

/** Open the Hollow Knight appreciation card (clicking the slicer does this). */
export const openThanks = () => store.setState({ thanks: true });

/** Screens whose jelly starts locked in a trap, and which trap. */
export const TRAP_KIND = { hero: 'roots', work: 'cage' };

/** The jelly is still locked in on this screen. */
export function trapped(s) {
  return Boolean(TRAP_KIND[s.zone]) && !s.trapOpen;
}

export function useStore(selector) {
  const get = useCallback(() => selector(store.getState()), [selector]);
  return useSyncExternalStore(store.subscribe, get, get);
}

/** The selected piece, or the newest one if none is selected. */
export function activePiece(s) {
  const { modules, activeModuleId } = s.hero;
  return (
    modules.find((m) => m.id === s.focusPiece) ??
    modules.find((m) => m.id === activeModuleId) ??
    modules[modules.length - 1] ??
    null
  );
}

/** No more room, or this screen's deck is all out. */
export function deckFull(s) {
  const order = deckFor(s.zone);
  return s.hero.modules.length >= capFor(order) || order.every((id) => s.hero.modules.some((m) => m.roleId === id));
}

/** Role the jelly embodies for a given zone. */
export function zoneRole(s) {
  switch (s.zone) {
    case 'hero':
    case 'work':
      return s.hero.mainRole;
    case 'expertise': {
      // The colour follows whichever discipline was pulled out last.
      const m = activePiece(s);
      return m && ROLES[m.roleId] ? m.roleId : null;
    }
    default:
      return null;
  }
}

/** Theme key (role id or zone theme) for the whole page right now. */
export function themeKey(s) {
  if (s.zone === 'hero') return `hero-${s.heroTint}`;
  // Work cycles too, through dark halls in gold light.
  if (s.zone === 'work') return `work-${s.workTint}`;
  const role = zoneRole(s);
  if (role) return role;
  return s.zone === 'contact' ? 'contact' : 'neutral';
}

export function themeFor(key) {
  if (key.startsWith('hero-')) return HERO_TINTS[Number(key.slice(5))] ?? ZONE_THEMES.hero;
  if (key.startsWith('work-')) return WORK_TINTS[Number(key.slice(5))] ?? ZONE_THEMES.work;
  return ROLES[key]?.theme ?? ZONE_THEMES[key] ?? ZONE_THEMES.neutral;
}
