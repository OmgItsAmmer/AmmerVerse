/**
 * Glyph sampling + deterministic randomness for particle headings.
 *
 * Text is rasterised once to an offscreen canvas, then opaque pixels are sampled
 * on a grid to produce particle target positions. This is what makes the heading
 * read as actual particulate matter rather than a dotted font or a grain filter.
 */

/**
 * Mulberry32: small, fast, seeded PRNG.
 *
 * Seeding matters. Particle layout must be identical every time a heading forms,
 * otherwise scrolling back up rebuilds the word out of different dust and the
 * transition stops feeling reversible.
 */
export function createRng(seed) {
    let a = seed >>> 0;
    return function rng() {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Cheap 32-bit string hash, so a heading's seed is derived from its own text. */
export function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i += 1) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

/**
 * Per-character measuring/drawing rather than ctx.letterSpacing, which is not
 * available across all shipping browsers.
 */
function charAdvance(ctx, char, wordGap) {
    // A positive `wordGap` replaces the font's own space width, so a heading can
    // reserve a deliberate hole between two words.
    if (char === ' ' && wordGap > 0) return wordGap;
    return ctx.measureText(char).width;
}

function measureLine(ctx, line, letterSpacing, wordGap) {
    let width = 0;
    for (const char of line) {
        width += charAdvance(ctx, char, wordGap) + letterSpacing;
    }
    return Math.max(0, width - letterSpacing);
}

function drawLine(ctx, line, letterSpacing, startX, y, wordGap) {
    let x = startX;
    for (const char of line) {
        ctx.fillText(char, x, y);
        x += charAdvance(ctx, char, wordGap) + letterSpacing;
    }
}

/**
 * Rasterise `lines` and return sampled opaque-pixel positions.
 *
 * @returns {{ points: Float32Array, count: number, width: number, height: number }}
 *          `points` is [x0, y0, x1, y1, ...] in CSS pixels, origin at the
 *          top-left of the laid-out text block.
 */
export function sampleTextPoints({
    lines,
    fontSize,
    fontFamily = "'Poppins', 'Inter', sans-serif",
    fontWeight = 600,
    letterSpacing = 0,
    lineHeight = 1.05,
    step = 3,
    maxPoints = 6000,
    seed = 1,
    /** Fraction of particles nudged just outside the glyph mask, for dusty edges. */
    strayRatio = 0.05,
    strayRadius = 6,
    /** Width in px of a space character; 0 keeps the font's own. */
    wordGap = 0,
}) {
    const safeLines = lines.filter((line) => line.length > 0);
    if (!safeLines.length || fontSize <= 0) {
        return { points: new Float32Array(0), count: 0, width: 0, height: 0 };
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { points: new Float32Array(0), count: 0, width: 0, height: 0 };

    const font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    ctx.font = font;

    const lineWidths = safeLines.map((line) => measureLine(ctx, line, letterSpacing, wordGap));
    const blockWidth = Math.ceil(Math.max(...lineWidths));
    const lineStep = fontSize * lineHeight;
    const blockHeight = Math.ceil(lineStep * safeLines.length + fontSize * 0.4);

    const pad = Math.ceil(fontSize * 0.3);
    canvas.width = blockWidth + pad * 2;
    canvas.height = blockHeight + pad * 2;

    // Canvas resize resets context state, so re-apply the font.
    ctx.font = font;
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'alphabetic';

    // Centre of the first word gap on the first line, in block coordinates, so a
    // caller can centre the heading on the gap instead of on the whole string.
    let gapCenterX = null;
    if (wordGap > 0) {
        const idx = safeLines[0].indexOf(' ');
        if (idx > 0) {
            const before = measureLine(ctx, safeLines[0].slice(0, idx), letterSpacing, wordGap);
            gapCenterX = (blockWidth - lineWidths[0]) / 2 + before + letterSpacing + wordGap / 2;
        }
    }

    safeLines.forEach((line, i) => {
        const lineWidth = lineWidths[i];
        const x = pad + (blockWidth - lineWidth) / 2;
        const y = pad + lineStep * i + fontSize * 0.82;
        drawLine(ctx, line, letterSpacing, x, y, wordGap);
    });

    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const rng = createRng(seed);

    // Collect candidates first so we can thin evenly rather than truncating,
    // which would lop off whole letters at the end of the word.
    const candidates = [];
    for (let y = 0; y < canvas.height; y += step) {
        for (let x = 0; x < canvas.width; x += step) {
            const alpha = data[(y * canvas.width + x) * 4 + 3];
            if (alpha < 130) continue;
            // Sub-cell jitter breaks up the sampling grid so the result does not
            // look like a screen-door pattern.
            candidates.push(
                x - pad + (rng() - 0.5) * step * 0.9,
                y - pad + (rng() - 0.5) * step * 0.9,
            );
        }
    }

    let count = candidates.length / 2;
    let stride = 1;
    if (count > maxPoints) {
        stride = Math.ceil(count / maxPoints);
        count = Math.floor(count / stride);
    }

    const points = new Float32Array(count * 2);
    for (let i = 0; i < count; i += 1) {
        const src = i * stride * 2;
        let px = candidates[src];
        let py = candidates[src + 1];

        if (rng() < strayRatio) {
            const angle = rng() * Math.PI * 2;
            const radius = rng() * strayRadius;
            px += Math.cos(angle) * radius;
            py += Math.sin(angle) * radius;
        }

        points[i * 2] = px;
        points[i * 2 + 1] = py;
    }

    return { points, count, width: blockWidth, height: blockHeight, gapCenterX };
}

/**
 * Device-appropriate particle budget. Sampling density is what costs frames, so
 * this is tuned down aggressively rather than relying on the draw loop to cope.
 */
export function resolveQuality() {
    const width = window.innerWidth;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const cores = navigator.hardwareConcurrency || 4;
    const weak = cores <= 4;

    // `step` is the sampling grid in pixels. A larger step means fewer, further
    // apart points: the letters read as a scatter of stars rather than a solid
    // packed mass, and the draw cost drops proportionally.
    if (width < 768 || coarse) {
        return { maxPoints: weak ? 420 : 650, step: 8, dpr: Math.min(devicePixelRatio, 1.5) };
    }
    if (width < 1280) {
        return { maxPoints: weak ? 700 : 1000, step: 7, dpr: Math.min(devicePixelRatio, 1.5) };
    }
    return { maxPoints: weak ? 950 : 1400, step: 6, dpr: Math.min(devicePixelRatio, 1.5) };
}

/**
 * Particle colour buckets, following the icy distribution: mostly near-white,
 * a fifth pale blue, a tenth desaturated violet, a few bright highlights.
 * Rainbow hues would immediately break the art direction.
 */
export const PARTICLE_COLORS = [
    [243, 245, 247],
    [220, 236, 255],
    [170, 200, 255],
    [141, 123, 220],
    [255, 255, 255],
];

export function pickColorIndex(rng) {
    const r = rng();
    if (r < 0.6) return 0;
    if (r < 0.8) return 1;
    if (r < 0.9) return 2;
    if (r < 0.96) return 3;
    return 4;
}
