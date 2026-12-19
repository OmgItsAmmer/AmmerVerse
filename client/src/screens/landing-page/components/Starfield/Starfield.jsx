import { useEffect, useRef } from 'react';
import { subscribeTick } from '../../../../utils/ticker.js';
import { createRng } from '../../../../utils/particleText.js';
import { getPos, getVelocity } from '../../../../utils/deck.js';
import './Starfield.css';

/**
 * Canvas starfield.
 *
 * Previously this rendered one <div> per star and re-rendered the whole list from
 * React on every scroll frame, which meant ~100 elements reconciled and restyled
 * per frame for the global layer, plus 300 more animated divs across the three
 * scoped instances. That was the single largest source of scroll jank.
 *
 * Now: one canvas, one shared ticker subscription, no DOM per star, and the loop
 * only runs while the canvas is actually on screen.
 */

function starCountFor(width, variant) {
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    if (coarse || width < 768) return variant === 'scoped' ? 46 : 70;
    if (width < 1280) return variant === 'scoped' ? 70 : 110;
    return variant === 'scoped' ? 95 : 150;
}

export default function Starfield({ variant = 'global' }) {
    const hostRef = useRef(null);
    const canvasRef = useRef(null);

    useEffect(() => {
        const host = hostRef.current;
        const canvas = canvasRef.current;
        if (!host || !canvas) return undefined;

        const ctx = canvas.getContext('2d');
        if (!ctx) return undefined;

        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        let width = 0;
        let height = 0;
        let count = 0;
        let sx = new Float32Array(0);
        let sy = new Float32Array(0);
        let radius = new Float32Array(0);
        let baseAlpha = new Float32Array(0);
        let phase = new Float32Array(0);
        let freq = new Float32Array(0);
        let depth = new Float32Array(0);
        let twinkles = new Uint8Array(0);

        let inView = false;
        let unsubscribe = null;

        const resize = () => {
            const rect = host.getBoundingClientRect();
            width = Math.max(1, rect.width);
            height = Math.max(1, rect.height);

            const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            count = starCountFor(width, variant);

            // Seeded, so star positions are stable across resizes and reloads.
            const rng = createRng(variant === 'scoped' ? 0x57a12 : 0x57a11);
            sx = new Float32Array(count);
            sy = new Float32Array(count);
            radius = new Float32Array(count);
            baseAlpha = new Float32Array(count);
            phase = new Float32Array(count);
            freq = new Float32Array(count);
            depth = new Float32Array(count);
            twinkles = new Uint8Array(count);

            for (let i = 0; i < count; i += 1) {
                sx[i] = rng();
                sy[i] = rng();
                // Three depth bands: far stars are small, dim and nearly static.
                const band = rng();
                depth[i] = band;
                radius[i] = band > 0.9 ? 1.5 : band > 0.62 ? 1.05 : 0.7;
                baseAlpha[i] = 0.25 + rng() * 0.55;
                phase[i] = rng() * Math.PI * 2;
                freq[i] = 0.3 + rng() * 1.1;
                // Only a minority pulses visibly. Blinking everything at once
                // looks like static, not a sky.
                twinkles[i] = rng() < 0.35 ? 1 : 0;
            }
        };

        const travel = variant !== 'scoped';

        const draw = (time) => {
            const t = time / 1000;
            ctx.clearRect(0, 0, width, height);

            // Horizontal travel: each depth band slides at its own rate (parallax),
            // and fast hops smear the stars into streaks along the direction of
            // motion. `deckPos` is in screens, `deckVel` in screens per second.
            const deckPos = travel ? getPos() : 0;
            const deckVel = travel ? getVelocity() : 0;
            ctx.lineCap = 'round';

            for (let i = 0; i < count; i += 1) {
                let alpha = baseAlpha[i];
                if (twinkles[i] && !reduceMotion) {
                    alpha *= 0.55 + 0.45 * Math.sin(t * freq[i] + phase[i]);
                }
                if (alpha <= 0.015) continue;

                const r = radius[i];
                const y = sy[i] * height;
                let x = sx[i] * width;
                let streak = 0;

                if (travel) {
                    const factor = 0.1 + depth[i] * 0.75;
                    let u = (sx[i] - deckPos * factor) % 1;
                    if (u < 0) u += 1;
                    x = u * width;
                    streak = Math.max(-260, Math.min(260, deckVel * factor * width * 0.16));
                }

                if (Math.abs(streak) > 2) {
                    const grad = ctx.createLinearGradient(x, y, x + streak, y);
                    grad.addColorStop(0, `rgba(244, 247, 255, ${Math.min(1, alpha * 1.4).toFixed(3)})`);
                    grad.addColorStop(1, 'rgba(244, 247, 255, 0)');
                    ctx.strokeStyle = grad;
                    ctx.lineWidth = r * 1.5;
                    ctx.beginPath();
                    ctx.moveTo(x, y);
                    ctx.lineTo(x + streak, y);
                    ctx.stroke();
                    continue;
                }

                // Small halo on the nearest band only, so a few stars read as
                // brighter without fogging the whole field.
                if (depth[i] > 0.9) {
                    ctx.fillStyle = `rgba(200, 222, 255, ${(alpha * 0.16).toFixed(3)})`;
                    ctx.beginPath();
                    ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
                    ctx.fill();
                }

                ctx.fillStyle = `rgba(244, 247, 255, ${alpha.toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(x, y, r, 0, Math.PI * 2);
                ctx.fill();
            }
        };

        const setRunning = (shouldRun) => {
            if (shouldRun && !unsubscribe) {
                unsubscribe = subscribeTick(draw);
            } else if (!shouldRun && unsubscribe) {
                unsubscribe();
                unsubscribe = null;
            }
        };

        resize();
        draw(performance.now());

        const observer = new IntersectionObserver(
            ([entry]) => {
                inView = entry.isIntersecting;
                setRunning(inView);
            },
            { threshold: 0 },
        );
        observer.observe(host);

        let resizeTimer = null;
        const onResize = () => {
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(() => {
                resize();
                if (!inView) draw(performance.now());
            }, 160);
        };
        window.addEventListener('resize', onResize);

        return () => {
            observer.disconnect();
            window.removeEventListener('resize', onResize);
            window.clearTimeout(resizeTimer);
            setRunning(false);
        };
    }, [variant]);

    return (
        <div
            ref={hostRef}
            className={`starfield${variant === 'scoped' ? ' starfield--scoped' : ''}`}
            aria-hidden="true"
        >
            <canvas ref={canvasRef} className="starfield__canvas" />
        </div>
    );
}
