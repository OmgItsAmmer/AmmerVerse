/**
 * DOM <-> scene bridge. Each screen drops an empty "anchor" box where the
 * jelly should sit. The scene reads these rects every frame, so the one
 * persistent jelly is carried from screen to screen.
 */
import { useCallback } from 'react';
import { store, runtime } from '../state/store.js';
import { SWALLOW_MS } from '../state/nav.js';

export const ZONE_ORDER = ['hero', 'expertise', 'work', 'approach', 'about', 'faq', 'contact'];

const zones = new Map();
const anchors = new Map();

function registrar(map, key) {
  return (el) => {
    if (el) map.set(key, el);
    else map.delete(key);
  };
}

export function useZone(key) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useCallback(registrar(zones, key), [key]);
}

export function useAnchor(key) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useCallback(registrar(anchors, key), [key]);
}

const out = { x: 0, y: 0, r: 120, visible: true };

/** Screen-space target for the core jelly: centre and radius in CSS px. */
export function anchorTarget() {
  const s = store.getState();
  // While the old screen is being swallowed, the jelly stays with it and
  // shrinks along; then it travels to the new screen and pops with it.
  const key = s.leaving && performance.now() - s.swapAt < SWALLOW_MS ? s.leaving : s.zone;
  const el = anchors.get(key);
  // A screen with no anchor (contact) has no jelly: it shrinks away in place.
  if (!el) {
    out.r = 1;
    return out;
  }
  const r = el.getBoundingClientRect();
  const H = window.innerHeight;
  out.r = Math.max(36, Math.min(r.width, r.height) * 0.5 * 0.8);
  out.x = r.left + r.width / 2;
  // Keep the jelly on screen if a short viewport makes the screen scroll.
  const cy = r.top + r.height / 2;
  out.y = Math.min(Math.max(cy, out.r + 72), H - out.r - 16);
  runtime.jellyScreen.x = out.x;
  runtime.jellyScreen.y = out.y;
  return out;
}
