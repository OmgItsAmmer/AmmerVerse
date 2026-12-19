import { useEffect } from 'react';
import { computeSectionFocus, computeSectionTransform } from '../utils/spaceTravel';

/**
 * Drives space-travel depth (scale, translateZ, parallax, opacity) on all
 * [data-space-travel] sections.
 *
 * Performance rules this hook follows:
 *  - Section list and document offsets are measured once (and on resize), never
 *    per scroll frame. Reading getBoundingClientRect() inside a scroll handler
 *    forces synchronous layout on every frame.
 *  - Writes are batched inside a single rAF and skipped when the value has not
 *    meaningfully changed, so the compositor is not handed redundant work.
 *  - Only compositor-friendly properties are written. No filter/blur.
 *  - Lenis input options are never mutated, so wheel/touch response stays 1:1
 *    with the user's gesture.
 */
export function useSpaceTravelScroll() {
    useEffect(() => {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduceMotion) return undefined;

        let rafId = null;
        let entries = [];
        let viewportHeight = window.innerHeight;

        /** Effect strength: full on desktop, softened on phones/tablets. */
        const intensityFor = (width) => {
            if (width < 768) return 0.35;
            if (width < 1024) return 0.6;
            return 1;
        };
        let intensity = intensityFor(window.innerWidth);

        /** Measure once: cache each section's document offset + height. */
        const measure = () => {
            viewportHeight = window.innerHeight;
            intensity = intensityFor(window.innerWidth);

            entries = Array.from(document.querySelectorAll('[data-space-travel]'))
                .map((outer) => {
                    const inner = outer.querySelector('.space-travel-section__inner');
                    if (!inner) return null;
                    const rect = outer.getBoundingClientRect();
                    return {
                        inner,
                        opacityOnly: (outer.dataset.spaceMode || 'depth') === 'opacity',
                        offsetTop: rect.top + window.scrollY,
                        height: rect.height,
                        last: { scale: -1, z: -1, y: -1, opacity: -1 },
                    };
                })
                .filter(Boolean);
        };

        const update = () => {
            const scrollY = window.scrollY;

            for (const entry of entries) {
                const { focus, dist } = computeSectionFocus(
                    { top: entry.offsetTop - scrollY, height: entry.height },
                    viewportHeight,
                );
                const t = computeSectionTransform({ focus, dist }, viewportHeight, { intensity });
                const { inner, last } = entry;

                // Round before comparing: sub-pixel churn is invisible but still costs a paint.
                const opacity = Math.round(t.opacity * 1000) / 1000;
                if (opacity !== last.opacity) {
                    inner.style.setProperty('--space-opacity', String(opacity));
                    last.opacity = opacity;
                }

                if (entry.opacityOnly) continue;

                const scale = Math.round(t.scale * 1000) / 1000;
                const z = Math.round(t.translateZ * 10) / 10;
                const y = Math.round(t.parallaxY * 10) / 10;

                if (scale !== last.scale) {
                    inner.style.setProperty('--space-scale', String(scale));
                    last.scale = scale;
                }
                if (z !== last.z) {
                    inner.style.setProperty('--space-translate-z', `${z}px`);
                    last.z = z;
                }
                if (y !== last.y) {
                    inner.style.setProperty('--space-parallax-y', `${y}px`);
                    last.y = y;
                }
            }
        };

        const schedule = () => {
            if (rafId !== null) return;
            rafId = requestAnimationFrame(() => {
                rafId = null;
                update();
            });
        };

        const remeasure = () => {
            measure();
            update();
        };

        measure();
        update();

        // Sections mount progressively (images, 3D canvases), so re-measure a few
        // times early instead of trusting the first layout pass.
        const settleTimers = [120, 400, 1200].map((ms) => window.setTimeout(remeasure, ms));

        let resizeTimer = null;
        const onResize = () => {
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(remeasure, 150);
        };

        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', onResize);

        const observer =
            typeof ResizeObserver !== 'undefined'
                ? new ResizeObserver(onResize)
                : null;
        observer?.observe(document.body);

        return () => {
            settleTimers.forEach((id) => window.clearTimeout(id));
            window.clearTimeout(resizeTimer);
            if (rafId !== null) cancelAnimationFrame(rafId);
            window.removeEventListener('scroll', schedule);
            window.removeEventListener('resize', onResize);
            observer?.disconnect();
        };
    }, []);
}
