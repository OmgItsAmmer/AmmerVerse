/**
 * Horizontal deck state: which panel is active, and the animated position
 * between panels.
 *
 * A tiny external store rather than React state, because `pos` changes every
 * frame during a transition and must reach the track transform and the starfield
 * without re-rendering anything.
 */
import { subscribeTick } from './ticker.js';

export const DECK_IDS = ['hero', 'my-projects', 'stackurn', 'achievements', 'contact'];

let pos = 0;
let vel = 0;
let target = 0;

let from = 0;
let t0 = null;
let duration = 1;
let unsubscribe = null;

const posListeners = new Set();
const targetListeners = new Set();

function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function emitPos() {
    posListeners.forEach((fn) => fn(pos, vel));
}

function step(time) {
    if (t0 === null) t0 = time;
    const k = Math.min(1, (time - t0) / 1000 / duration);
    const dist = target - from;

    pos = from + dist * easeInOutCubic(k);

    // d(pos)/dt in screens per second; the starfield turns this into streaks.
    const slope =
        k < 0.5 ? 12 * k * k : 3 * Math.pow(-2 * k + 2, 2);
    vel = k >= 1 ? 0 : (dist * slope) / duration;

    if (k >= 1) {
        pos = target;
        unsubscribe?.();
        unsubscribe = null;
    }
    emitPos();
}

export function getPos() {
    return pos;
}

export function getVelocity() {
    return vel;
}

export function getTarget() {
    return target;
}

export function goTo(index) {
    const next = Math.max(0, Math.min(DECK_IDS.length - 1, Math.round(index)));
    if (next === target) return;

    target = next;
    targetListeners.forEach((fn) => fn());

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
        pos = target;
        vel = 0;
        unsubscribe?.();
        unsubscribe = null;
        emitPos();
        return;
    }

    from = pos;
    t0 = null;
    // Longer hops take a little longer, but never crawl.
    duration = Math.min(1.7, 0.95 + Math.abs(target - from) * 0.16);
    if (!unsubscribe) unsubscribe = subscribeTick(step);
}

export function goToId(id) {
    const index = DECK_IDS.indexOf(id);
    if (index >= 0) goTo(index);
}

export function goBy(delta) {
    goTo(target + delta);
}

export function subscribePos(fn) {
    posListeners.add(fn);
    return () => posListeners.delete(fn);
}

export function subscribeTarget(fn) {
    targetListeners.add(fn);
    return () => targetListeners.delete(fn);
}
