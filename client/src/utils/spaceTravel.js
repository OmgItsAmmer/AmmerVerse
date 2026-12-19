/** Smoothstep easing for cinematic focus transitions */
export function smoothstep(t) {
    const x = Math.max(0, Math.min(1, t));
    return x * x * (3 - 2 * x);
}

/**
 * Focus factor for a section (1 = centered in viewport, 0 = far away).
 * `rect` may be a cached {top, height} snapshot rather than a live DOMRect.
 */
export function computeSectionFocus(rect, viewportHeight) {
    const viewCenter = viewportHeight * 0.5;
    const sectionCenter = rect.top + rect.height * 0.5;
    const dist = (sectionCenter - viewCenter) / viewportHeight;
    const absDist = Math.min(1.45, Math.abs(dist));
    return {
        focus: Math.max(0, 1 - absDist / 1.08),
        dist,
        absDist,
    };
}

/**
 * Scroll-linked depth transforms for a section panel.
 *
 * Compositor-only: scale / translateZ / translateY / opacity. No `filter: blur()`,
 * because blurring a full-viewport wrapper forces the whole subtree (including any
 * `backdrop-filter` descendants) to re-rasterize on every scroll frame.
 *
 * `intensity` scales the whole effect down on small or low-power devices.
 */
export function computeSectionTransform(
    { focus, dist },
    viewportHeight,
    { intensity = 1 } = {},
) {
    const eased = smoothstep(focus);
    const k = Math.max(0, Math.min(1, intensity));

    const scale = 1 - (1 - (0.82 + eased * 0.18)) * k;
    const opacity = 1 - (1 - (0.55 + eased * 0.45)) * k;
    const translateZ = (1 - eased) * -160 * k;
    const parallaxY = dist * viewportHeight * 0.08 * k;

    return { scale, opacity, translateZ, parallaxY };
}

/**
 * Navbar scroll duration — longer jumps take a little longer, but never crawl.
 */
export function computeScrollDuration(currentScroll, targetScroll, viewportHeight) {
    const sectionsAway = Math.abs(targetScroll - currentScroll) / Math.max(viewportHeight, 1);
    return Math.min(1.6, 0.75 + sectionsAway * 0.18);
}
