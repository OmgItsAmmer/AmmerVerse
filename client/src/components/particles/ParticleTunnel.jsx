import { useEffect, useRef } from 'react';
import { createRng } from '../../utils/particleText.js';
import { subscribeTick } from '../../utils/ticker.js';
import './ParticleTunnel.css';

/**
 * Edge particle tunnel.
 *
 * Dense blue-white motes stream toward the camera along the left and right walls
 * and the corners, while a clear central corridor keeps the content readable.
 * Particles grow as their z approaches the camera, then recycle to the far plane,
 * which produces endless forward motion without accumulating state.
 *
 * Content sits above this in the stacking order and the canvas never takes
 * pointer events.
 */
export default function ParticleTunnel({ className = '', density = 1 }) {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;
        const ctx = canvas.getContext('2d');
        if (!ctx) return undefined;

        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const coarse = window.matchMedia('(pointer: coarse)').matches;

        const SPRITE = 48;
        const COLORS = [
            [220, 236, 255],
            [170, 200, 255],
            [141, 123, 220],
            [255, 255, 255],
        ];

        // Soft bokeh disc: brighter rim than centre so large near-camera motes
        // read as defocused circles rather than solid dots.
        const sprites = COLORS.map(([r, g, b]) => {
            const c = document.createElement('canvas');
            c.width = SPRITE;
            c.height = SPRITE;
            const sctx = c.getContext('2d');
            if (!sctx) return c;
            const mid = SPRITE / 2;
            const grad = sctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
            grad.addColorStop(0.0, `rgba(255,255,255,0.55)`);
            grad.addColorStop(0.45, `rgba(${r},${g},${b},0.34)`);
            grad.addColorStop(0.80, `rgba(${r},${g},${b},0.12)`);
            grad.addColorStop(1.0, `rgba(${r},${g},${b},0)`);
            sctx.fillStyle = grad;
            sctx.fillRect(0, 0, SPRITE, SPRITE);
            return c;
        });

        let width = 0;
        let height = 0;
        let count = 0;
        let px = new Float32Array(0);
        let py = new Float32Array(0);
        let pz = new Float32Array(0);
        let speed = new Float32Array(0);
        let scale = new Float32Array(0);
        let colorOf = new Uint8Array(0);

        let unsubscribe = null;
        let inView = false;
        let reveal = reduceMotion ? 1 : 0;

        /** Places a particle outside the central corridor, biased to the walls. */
        const seedParticle = (i, rng, freshZ) => {
            const side = rng() < 0.5 ? -1 : 1;
            // |x| from 0.42 outward: the middle ~45% of the frame stays clear.
            const magnitude = 0.42 + Math.pow(rng(), 0.55) * 0.75;
            px[i] = side * magnitude;
            py[i] = (rng() - 0.5) * 2.3;
            pz[i] = freshZ ? 0.06 + rng() * 0.94 : rng();
            speed[i] = 0.055 + rng() * 0.14;
            scale[i] = 0.4 + Math.pow(rng(), 2) * 2.4;
            colorOf[i] = Math.floor(rng() * COLORS.length);
        };

        const resize = () => {
            const rect = canvas.parentElement?.getBoundingClientRect();
            width = Math.max(1, rect?.width ?? window.innerWidth);
            height = Math.max(1, rect?.height ?? window.innerHeight);

            const dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.25 : 1.5);
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            // Cut hard from the original budget: these are large, soft,
            // heavily overlapping sprites, so fill rate is the limit, not count.
            const base = coarse || width < 768 ? 90 : width < 1280 ? 150 : 220;
            count = Math.round(base * density);

            px = new Float32Array(count);
            py = new Float32Array(count);
            pz = new Float32Array(count);
            speed = new Float32Array(count);
            scale = new Float32Array(count);
            colorOf = new Uint8Array(count);

            const rng = createRng(0xc0ffee);
            for (let i = 0; i < count; i += 1) seedParticle(i, rng, false);
        };

        // Reused for recycling so particles keep varying without allocating.
        const recycleRng = createRng(0xbeef);

        const draw = (time, dt) => {
            const goal = inView ? 1 : 0;
            reveal += (goal - reveal) * 0.05;

            ctx.clearRect(0, 0, width, height);

            const cx = width / 2;
            const cy = height / 2;
            // Perspective spread: how far off-centre a particle projects as it
            // nears the camera.
            const spread = Math.max(width, height) * 0.62;

            ctx.globalCompositeOperation = 'lighter';

            for (let i = 0; i < count; i += 1) {
                if (!reduceMotion) {
                    // Frame-rate independent: uses real elapsed time, so the
                    // tunnel travels at the same speed at 30fps and 120fps.
                    pz[i] -= speed[i] * dt;
                    if (pz[i] <= 0.04) {
                        seedParticle(i, recycleRng, true);
                        pz[i] = 1;
                    }
                }

                const z = pz[i];
                // 1/z projection: motes rush outward and swell as they approach.
                const persp = 1 / (z + 0.22);
                const sx = cx + px[i] * spread * persp * 0.42;
                const sy = cy + py[i] * spread * persp * 0.34;

                const size = scale[i] * persp * 7;
                if (size < 0.4) continue;
                if (sx < -size || sx > width + size || sy < -size || sy > height + size) continue;

                // Fade in from the far plane, then out again very close to the
                // camera, so nothing pops into or out of existence.
                const near = Math.min(1, (1 - z) / 0.18);
                const far = Math.min(1, z / 0.25);
                const alpha = Math.min(1, near * 0.35 + 0.65) * far * reveal * 0.85;
                if (alpha <= 0.01) continue;

                ctx.globalAlpha = alpha;
                ctx.drawImage(sprites[colorOf[i]], sx - size, sy - size, size * 2, size * 2);
            }

            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = 'source-over';

            if (!inView && reveal < 0.004) setRunning(false);
        };

        const setRunning = (shouldRun) => {
            if (shouldRun && !unsubscribe) {
                unsubscribe = subscribeTick(draw);
            } else if (!shouldRun && unsubscribe) {
                unsubscribe();
                unsubscribe = null;
            }
        };

        const start = () => setRunning(true);

        resize();
        start();

        const host = canvas.parentElement ?? canvas;
        const observer = new IntersectionObserver(
            ([entry]) => {
                inView = entry.isIntersecting;
                start();
            },
            { threshold: 0.02 },
        );
        observer.observe(host);

        let resizeTimer = null;
        const onResize = () => {
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(() => {
                resize();
                start();
            }, 160);
        };
        window.addEventListener('resize', onResize);

        return () => {
            observer.disconnect();
            window.removeEventListener('resize', onResize);
            window.clearTimeout(resizeTimer);
            setRunning(false);
        };
    }, [density]);

    return (
        <canvas
            ref={canvasRef}
            className={`particle-tunnel ${className}`.trim()}
            aria-hidden="true"
        />
    );
}
