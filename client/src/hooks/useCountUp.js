import { useEffect, useRef, useState } from 'react';

/**
 * Counts from 0 up to `target` once the element scrolls into view.
 *
 * Returns [ref, value]. Attach the ref to the element that should trigger it.
 * Respects prefers-reduced-motion by snapping straight to the final value.
 */
export function useCountUp(target, { duration = 1100 } = {}) {
    const ref = useRef(null);
    const [value, setValue] = useState(0);

    useEffect(() => {
        const el = ref.current;
        if (!el) return undefined;

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setValue(target);
            return undefined;
        }

        let rafId = null;
        let startTime = 0;
        let done = false;

        const tick = (time) => {
            if (!startTime) startTime = time;
            const p = Math.min(1, (time - startTime) / duration);
            // Ease out: fast start, settles onto the final number.
            const eased = 1 - Math.pow(1 - p, 3);
            setValue(Math.round(target * eased));
            if (p < 1) rafId = requestAnimationFrame(tick);
        };

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting && !done) {
                    done = true;
                    rafId = requestAnimationFrame(tick);
                }
            },
            { threshold: 0.4 },
        );
        observer.observe(el);

        return () => {
            observer.disconnect();
            if (rafId !== null) cancelAnimationFrame(rafId);
        };
    }, [target, duration]);

    return [ref, value];
}
