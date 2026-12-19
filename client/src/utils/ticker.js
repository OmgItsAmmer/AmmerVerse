/**
 * One requestAnimationFrame loop for the whole page.
 *
 * Every canvas effect used to own its own rAF. Six loops meant six separate
 * callbacks, six timestamp reads and six chances to miss a frame; the browser
 * also cannot batch their work. Subscribers here are called from a single frame
 * with a shared timestamp, and the loop stops entirely when nobody needs it.
 */

const subscribers = new Set();
let rafId = null;
let lastTime = 0;

function frame(time) {
    rafId = null;

    // Clamped delta: a long stall (tab switch, GC pause) must not teleport
    // animations forward.
    const dt = lastTime ? Math.min(0.05, (time - lastTime) / 1000) : 0.016;
    lastTime = time;

    // Copy before iterating: a callback may unsubscribe itself.
    for (const fn of Array.from(subscribers)) {
        try {
            fn(time, dt);
        } catch (error) {
            // One broken effect must not kill every other animation on the page.
            subscribers.delete(fn);
            console.error('ticker subscriber failed', error);
        }
    }

    if (subscribers.size > 0 && !document.hidden) {
        rafId = requestAnimationFrame(frame);
    }
}

function ensureRunning() {
    if (rafId === null && subscribers.size > 0 && !document.hidden) {
        lastTime = 0;
        rafId = requestAnimationFrame(frame);
    }
}

/** Subscribe a per-frame callback. Returns an unsubscribe function. */
export function subscribeTick(fn) {
    subscribers.add(fn);
    ensureRunning();
    return () => {
        subscribers.delete(fn);
        if (subscribers.size === 0 && rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
    };
}

if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            if (rafId !== null) cancelAnimationFrame(rafId);
            rafId = null;
        } else {
            ensureRunning();
        }
    });
}
