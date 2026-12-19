import { useEffect, useRef } from 'react';
import { subscribeTick } from '../../utils/ticker.js';
import {
    PARTICLE_COLORS,
    createRng,
    hashString,
    pickColorIndex,
    resolveQuality,
    sampleTextPoints,
} from '../../utils/particleText.js';
import './ParticleText.css';

/** Alpha is quantised into buckets so draws can be batched under one globalAlpha. */
const ALPHA_BUCKETS = 6;

/** Sprite bitmap size. Drawn scaled down, so this only sets falloff smoothness. */
const SPRITE_SIZE = 32;

function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * A soft radial dust mote: faint white core bleeding into the particle colour,
 * then a long alpha falloff to nothing.
 *
 * Hard-edged rects with additive blending read as glinting crystals, not as
 * stellar dust. The long tail is what makes it look like something suspended in
 * space rather than a shard of glass.
 */
function makeSprite([r, g, b]) {
    const canvas = document.createElement('canvas');
    canvas.width = SPRITE_SIZE;
    canvas.height = SPRITE_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    const c = SPRITE_SIZE / 2;
    const gradient = ctx.createRadialGradient(c, c, 0, c, c, c);
    gradient.addColorStop(0.0, `rgba(255, 255, 255, 1)`);
    gradient.addColorStop(0.2, `rgba(255, 255, 255, 0.85)`);
    gradient.addColorStop(0.34, `rgba(${r}, ${g}, ${b}, 0.7)`);
    gradient.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.2)`);
    gradient.addColorStop(0.74, `rgba(${r}, ${g}, ${b}, 0.06)`);
    gradient.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
    return canvas;
}

/**
 * A heading rendered as converging particles.
 *
 * The word forms from scattered dust when it enters the viewport and smears back
 * out horizontally when it leaves, matching the spec's signature transition. The
 * real text is kept in the DOM for screen readers and search engines but hidden
 * visually.
 *
 * One canvas, one rAF, typed arrays only. No per-frame allocation, no DOM nodes
 * per particle.
 */
export default function ParticleText({
    text,
    /** Explicit line breaks. Defaults to splitting `text` on newlines. */
    lines,
    /** Font size in px at a 1440px-wide viewport; scaled by `clamp` bounds below. */
    size = 72,
    minSize = 30,
    maxSize = 110,
    fontWeight = 600,
    fontFamily = "'Poppins', 'Inter', sans-serif",
    letterSpacing = 0,
    lineHeight = 1.08,
    align = 'center',
    as: Tag = 'h2',
    className = '',
    /** Skip the scroll-triggered dissolve. Useful for a persistent hero heading. */
    holdVisible = false,
    /** Canvas covers the parent (absolute, inset 0) so particles can travel the whole screen. */
    fill = false,
    /** If > 0, play a one-off gather-from-the-edges intro of this many ms. */
    introMs = 0,
    /** Width of a space character as a multiple of font size. 0 = font default. */
    wordGap = 0,
    /** Override the quality tier's sampling grid / particle budget. */
    step: stepOverride,
    maxPoints: maxPointsOverride,
    /** Multiplies particle brightness (1 = default, up to ~1.6). */
    brightness = 1,
    ariaLabel,
}) {
    const wrapRef = useRef(null);
    const canvasRef = useRef(null);

    useEffect(() => {
        const wrap = wrapRef.current;
        const canvas = canvasRef.current;
        if (!wrap || !canvas) return undefined;

        const ctx = canvas.getContext('2d');
        if (!ctx) return undefined;

        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const sourceLines = (lines ?? text.split('\n')).map((line) => line.trim());
        const seed = hashString(text);

        // ── Mutable simulation state (rebuilt on resize) ──────────────────
        let quality = resolveQuality();
        let count = 0;
        let targetX = new Float32Array(0);
        let targetY = new Float32Array(0);
        let originX = new Float32Array(0);
        let originY = new Float32Array(0);
        let delay = new Float32Array(0);
        let phase = new Float32Array(0);
        let freq = new Float32Array(0);
        let radius = new Float32Array(0);
        let colorIdx = new Uint8Array(0);
        let noiseSeedX = new Float32Array(0);
        let noiseSeedY = new Float32Array(0);

        // Draw batches: one flat buffer per (colour, alpha bucket) pair, reused
        // across frames so the loop never allocates.
        const batchCount = PARTICLE_COLORS.length * ALPHA_BUCKETS;
        let batches = [];
        let batchLen = new Uint32Array(batchCount);
        let sprites = [];

        let cssWidth = 0;
        let cssHeight = 0;
        let visible = holdVisible;
        const hasIntro = introMs > 0 && !reduceMotion;
        let progress = holdVisible && !hasIntro ? 1 : 0;
        let introDone = !hasIntro;
        let introT0 = null;
        // With an intro, hold off until the display font is loaded so the dust
        // does not gather into fallback glyphs and then re-form.
        let ready = !hasIntro;
        let unsubscribe = null;
        // Visibility is tracked separately from `holdVisible`: a heading that is
        // pinned visible must still stop animating once it scrolls off screen.
        let onScreen = false;

        const buildSprites = () => {
            sprites = PARTICLE_COLORS.map(makeSprite);
        };

        const build = () => {
            const rect = wrap.getBoundingClientRect();
            cssWidth = Math.max(1, Math.round(rect.width));
            if (cssWidth <= 1) return;

            quality = resolveQuality();
            if (stepOverride) quality = { ...quality, step: stepOverride };
            if (maxPointsOverride) {
                quality = {
                    ...quality,
                    maxPoints:
                        window.innerWidth < 768
                            ? Math.round(maxPointsOverride * 0.5)
                            : maxPointsOverride,
                };
            }

            // Font size tracks viewport width, clamped, so long words never clip.
            const scaled = (size * cssWidth) / 1120;
            let fontSize = Math.max(minSize, Math.min(maxSize, scaled));

            // Shrink until the widest line fits the container, so mobile never
            // gets a cropped heading.
            const gapPx = (fs) => (wordGap > 0 ? wordGap * fs : 0);
            let sampled = sampleTextPoints({
                lines: sourceLines,
                fontSize,
                fontFamily,
                fontWeight,
                letterSpacing: letterSpacing * fontSize,
                lineHeight,
                step: quality.step,
                maxPoints: quality.maxPoints,
                seed,
                wordGap: gapPx(fontSize),
            });

            // When the heading has a deliberate word gap, centre on the gap (not on
            // the string), so whatever sits in the gap is truly in the middle.
            const effectiveWidth = (r) =>
                r.gapCenterX != null
                    ? 2 * Math.max(r.gapCenterX, r.width - r.gapCenterX)
                    : r.width;

            let guard = 0;
            while (effectiveWidth(sampled) > cssWidth * 0.96 && fontSize > 12 && guard < 12) {
                fontSize *= Math.max(0.72, (cssWidth * 0.94) / effectiveWidth(sampled));
                sampled = sampleTextPoints({
                    lines: sourceLines,
                    fontSize,
                    fontFamily,
                    fontWeight,
                    letterSpacing: letterSpacing * fontSize,
                    lineHeight,
                    step: quality.step,
                    maxPoints: quality.maxPoints,
                    seed,
                    wordGap: gapPx(fontSize),
                });
                guard += 1;
            }

            count = sampled.count;
            if (!count) return;

            if (fill) {
                cssHeight = Math.max(1, Math.round(rect.height));
                if (cssHeight <= 1) return;
            } else {
                cssHeight = Math.max(1, Math.round(sampled.height + fontSize * 0.5));
                wrap.style.setProperty('--particle-text-height', `${cssHeight}px`);
            }

            const dpr = quality.dpr;
            canvas.width = Math.round(cssWidth * dpr);
            canvas.height = Math.round(cssHeight * dpr);
            canvas.style.width = `${cssWidth}px`;
            canvas.style.height = `${cssHeight}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const offsetX =
                align === 'left'
                    ? 0
                    : align === 'right'
                        ? cssWidth - sampled.width
                        : sampled.gapCenterX != null
                            ? cssWidth / 2 - sampled.gapCenterX
                            : (cssWidth - sampled.width) / 2;
            if (sampled.gapCenterX != null) {
                // Lets siblings (e.g. a portrait) size themselves to the gap.
                wrap.parentElement?.style.setProperty('--particle-gap', `${gapPx(fontSize)}px`);
            }
            const offsetY = (cssHeight - sampled.height) / 2;

            targetX = new Float32Array(count);
            targetY = new Float32Array(count);
            originX = new Float32Array(count);
            originY = new Float32Array(count);
            delay = new Float32Array(count);
            phase = new Float32Array(count);
            freq = new Float32Array(count);
            radius = new Float32Array(count);
            colorIdx = new Uint8Array(count);
            noiseSeedX = new Float32Array(count);
            noiseSeedY = new Float32Array(count);

            const rng = createRng(seed);
            const cx = cssWidth / 2;
            const cy = cssHeight / 2;

            for (let i = 0; i < count; i += 1) {
                const tx = sampled.points[i * 2] + offsetX;
                const ty = sampled.points[i * 2 + 1] + offsetY;
                targetX[i] = tx;
                targetY[i] = ty;

                // Scatter origin: a wide, flat cloud around the word's centre, so
                // forming reads as dust condensing and exiting reads as a smear.
                const spreadAngle = rng() * Math.PI * 2;
                const spread = 0.35 + rng() * 0.9;
                if (hasIntro) {
                    // Intro: dust arrives from every direction, beyond the screen
                    // edges, so the name is gathered out of the surrounding sky.
                    const reach = Math.hypot(cssWidth, cssHeight) * (0.55 + rng() * 0.45);
                    originX[i] = cx + Math.cos(spreadAngle) * reach;
                    originY[i] = cy + Math.sin(spreadAngle) * reach * 0.8;
                } else {
                    originX[i] = cx + Math.cos(spreadAngle) * cssWidth * 0.62 * spread;
                    originY[i] = cy + Math.sin(spreadAngle) * cssHeight * 0.55 * spread;
                }

                // Stagger left-to-right with jitter, so letters resolve in a sweep.
                delay[i] = (tx / Math.max(1, cssWidth)) * 0.34 + rng() * 0.3;

                phase[i] = rng() * Math.PI * 2;
                freq[i] = 0.3 + rng() * 1.1;

                // Wide size spread. Uniform sizes are the main thing that makes a
                // particle field look synthetic. Most motes are tiny haze, a few
                // are distinctly larger and softer.
                const sizeRoll = rng();
                if (sizeRoll < 0.58) {
                    radius[i] = 0.75 + rng() * 0.5;
                } else if (sizeRoll < 0.90) {
                    radius[i] = 1.25 + rng() * 0.7;
                } else {
                    // A handful of bright anchor stars per word.
                    radius[i] = 2.0 + rng() * 1.2;
                }
                colorIdx[i] = pickColorIndex(rng);
                noiseSeedX[i] = rng() * 100;
                noiseSeedY[i] = rng() * 100;
            }

            batches = [];
            for (let b = 0; b < batchCount; b += 1) {
                // x, y, size per particle. Worst case all particles land in one
                // bucket, but buckets are sparse in practice; size generously once.
                batches.push(new Float32Array(Math.ceil(count * 0.6) * 3 + 96));
            }
            batchLen = new Uint32Array(batchCount);
        };

        const draw = (time, dt) => {
            const goal = visible ? 1 : 0;
            if (!ready) return;

            if (!introDone) {
                // Fixed-duration, time-based gather: the word always lands at
                // `introMs`, whatever the frame rate.
                if (introT0 === null) introT0 = time;
                const k = Math.min(1, (time - introT0) / introMs);
                progress = k;
                if (k >= 1) introDone = true;
            } else {
                // Forming is a touch slower than dissolving: the word should
                // settle in and then leave decisively.
                const rate = goal > progress ? 2.1 : 2.8;
                progress += (goal - progress) * Math.min(1, dt * rate);
                if (Math.abs(goal - progress) < 0.002) progress = goal;
            }

            ctx.clearRect(0, 0, cssWidth, cssHeight);

            if (!count || progress <= 0.002) {
                // Fully dissolved and not asked to re-form: stop consuming frames.
                if (progress === goal && goal === 0) setRunning(false);
                return;
            }

            const t = time / 1000;
            batchLen.fill(0);

            // Turbulence peaks mid-morph, giving a dusty breakup instead of points
            // sliding along straight lines.
            const turbulence = Math.sin(progress * Math.PI) * 14;
            const maxDelay = 0.64;

            for (let i = 0; i < count; i += 1) {
                const local = Math.max(
                    0,
                    Math.min(1, (progress * (1 + maxDelay) - delay[i]) / 1),
                );
                if (local <= 0) continue;

                const e = easeInOutCubic(local);
                const ox = originX[i];
                const oy = originY[i];

                // Idle drift keeps the settled word alive without looking like snow.
                const idle = e;
                const driftX = Math.sin(t * 0.34 + noiseSeedX[i]) * 0.9 * idle;
                const driftY = Math.cos(t * 0.29 + noiseSeedY[i]) * 0.7 * idle;

                const breakup = turbulence * (1 - e) * e * 4;
                const nx = Math.sin(noiseSeedX[i] * 7.3 + t * 0.6) * breakup;
                const ny = Math.cos(noiseSeedY[i] * 5.1 + t * 0.5) * breakup * 0.45;

                const x = ox + (targetX[i] - ox) * e + driftX + nx;
                const y = oy + (targetY[i] - oy) * e + driftY + ny;

                // Cull generously: sprites extend well past their centre point.
                if (x < -24 || x > cssWidth + 24 || y < -24 || y > cssHeight + 24) continue;

                // Twinkle: random phase and frequency per particle, so only a
                // minority visibly pulses at any moment.
                const twinkle = reduceMotion
                    ? 1
                    : 0.82 + 0.18 * Math.sin(t * freq[i] * 2 + phase[i]);
                // Intro dust stays visible in flight; other headings fade up as they form.
                const alpha = hasIntro
                    ? Math.min(1, (0.3 + e * 1.1) * twinkle)
                    : Math.min(1, e * twinkle) * (0.35 + 0.65 * e);

                let bucket = Math.floor(alpha * ALPHA_BUCKETS);
                if (bucket >= ALPHA_BUCKETS) bucket = ALPHA_BUCKETS - 1;
                if (bucket < 0) continue;

                const b = colorIdx[i] * ALPHA_BUCKETS + bucket;
                const buf = batches[b];
                const len = batchLen[b];
                if (len + 3 > buf.length) continue;
                buf[len] = x;
                buf[len + 1] = y;
                buf[len + 2] = radius[i];
                batchLen[b] = len + 3;
            }

            // Additive blending on soft sprites: overlapping haze accumulates into
            // a faint bloom instead of needing a postprocessing pass. Kept gentle,
            // because heavy additive stacking washes the letters into solid white.
            ctx.globalCompositeOperation = 'lighter';
            for (let b = 0; b < batchCount; b += 1) {
                const len = batchLen[b];
                if (!len) continue;

                const sprite = sprites[Math.floor(b / ALPHA_BUCKETS)];
                // One globalAlpha per batch rather than per particle.
                ctx.globalAlpha = Math.min(1, (((b % ALPHA_BUCKETS) + 1) / ALPHA_BUCKETS) * 0.62 * brightness);

                const buf = batches[b];
                for (let k = 0; k < len; k += 3) {
                    // Tight halo: enough falloff to glow, not so much that
                    // neighbouring points merge into fog.
                    const d = buf[k + 2] * 3.4;
                    ctx.drawImage(sprite, buf[k] - d * 0.5, buf[k + 1] - d * 0.5, d, d);
                }
            }
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = 'source-over';
        };

        const setRunning = (shouldRun) => {
            if (shouldRun && !unsubscribe) {
                unsubscribe = subscribeTick(draw);
            } else if (!shouldRun && unsubscribe) {
                unsubscribe();
                unsubscribe = null;
            }
        };

        const start = () => setRunning(onScreen);

        buildSprites();
        build();
        start();

        // Fonts load after first paint; a heading sampled with a fallback face
        // would keep the wrong glyph shapes forever. Canvas text never triggers a
        // webfont download by itself, so request the face explicitly.
        let disposed = false;
        const fontsApi = document.fonts;
        if (fontsApi?.load) {
            Promise.race([
                fontsApi.load(`${fontWeight} 64px ${fontFamily}`, sourceLines.join('')),
                new Promise((resolve) => window.setTimeout(resolve, 2500)),
            ])
                .catch(() => {})
                .then(() => fontsApi.ready)
                .catch(() => {})
                .then(() => {
                    if (disposed) return;
                    build();
                    ready = true;
                    start();
                });
        } else {
            ready = true;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                onScreen = entry.isIntersecting;
                if (!holdVisible) visible = onScreen;
                setRunning(onScreen);
            },
            { threshold: 0, rootMargin: '4% 0px 4% 0px' },
        );
        observer.observe(wrap);

        let resizeTimer = null;
        let lastWidth = window.innerWidth;
        const onResize = () => {
            // Mobile browsers fire resize on address-bar show/hide. Re-sampling
            // glyphs there is wasted work, so only react to width changes.
            if (window.innerWidth === lastWidth) return;
            lastWidth = window.innerWidth;
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(() => {
                build();
                start();
            }, 180);
        };
        window.addEventListener('resize', onResize);

        // Tab-hidden handling lives in the shared ticker, so there is no
        // per-component visibilitychange listener here.
        return () => {
            disposed = true;
            observer.disconnect();
            window.removeEventListener('resize', onResize);
            window.clearTimeout(resizeTimer);
            setRunning(false);
        };
    }, [
        text,
        lines,
        size,
        minSize,
        maxSize,
        fontWeight,
        fontFamily,
        letterSpacing,
        lineHeight,
        align,
        holdVisible,
        fill,
        introMs,
        wordGap,
        stepOverride,
        maxPointsOverride,
        brightness,
    ]);

    return (
        <div
            ref={wrapRef}
            className={`particle-text${fill ? ' particle-text--fill' : ''} ${className}`.trim()}
        >
            <Tag className="sr-only">{ariaLabel ?? text.replace(/\n/g, ' ')}</Tag>
            <canvas ref={canvasRef} className="particle-text__canvas" aria-hidden="true" />
        </div>
    );
}
