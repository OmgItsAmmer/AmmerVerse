import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ParticleText from '../../../../components/particles/ParticleText.jsx';
import ProjectPreviewFrame from './ProjectPreviewFrame.jsx';
import { useMediaQuery } from '../../../../hooks/useMediaQuery.js';
import {
    CONSTELLATIONS,
    CONSTELLATION_NODES,
    projectTags,
    shortDescription,
} from '../../data/constellations.js';
import { createRng } from '../../../../utils/particleText.js';
import { subscribeTick } from '../../../../utils/ticker.js';
import './ProjectConstellation.css';

const DUST_COUNT_DESKTOP = 130;
const DUST_COUNT_MOBILE = 55;

/**
 * Projects browser: each project is a star, related projects are linked into a
 * constellation, and selecting a star swaps the detail card.
 *
 * Rendering split:
 *  - canvas draws dust, edges, node glows and the selection pulse (cheap, no DOM)
 *  - absolutely positioned <button>s sit over the nodes for hit area, hover,
 *    focus and keyboard access
 *
 * Both use the same normalised coordinates, so they cannot drift apart on resize.
 */
export default function ProjectConstellation() {
    const isMobile = useMediaQuery('(max-width: 767px)');
    const stageRef = useRef(null);
    const canvasRef = useRef(null);

    const [selectedKey, setSelectedKey] = useState(CONSTELLATION_NODES[0]?.key ?? null);
    const [hoveredKey, setHoveredKey] = useState(null);
    const [hasSelected, setHasSelected] = useState(false);

    // Read by the draw loop without re-running the effect on every hover.
    const interactionRef = useRef({ selectedKey, hoveredKey, selectedAt: 0 });

    const selected = useMemo(
        () => CONSTELLATION_NODES.find((n) => n.key === selectedKey) ?? null,
        [selectedKey],
    );

    useEffect(() => {
        interactionRef.current.hoveredKey = hoveredKey;
    }, [hoveredKey]);

    useEffect(() => {
        interactionRef.current.selectedKey = selectedKey;
        interactionRef.current.selectedAt = performance.now();
    }, [selectedKey]);

    const handleSelect = useCallback((key) => {
        setSelectedKey(key);
        setHasSelected(true);
    }, []);

    /** Position accessor: mobile and desktop layouts use different coordinates. */
    const posOf = useCallback((n) => (isMobile ? n.m : n.d), [isMobile]);

    // ── Canvas: dust, edges, nodes, pulse ────────────────────────────────
    useEffect(() => {
        const canvas = canvasRef.current;
        const stage = stageRef.current;
        if (!canvas || !stage) return undefined;

        const ctx = canvas.getContext('2d');
        if (!ctx) return undefined;

        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const mobile = isMobile;

        let width = 0;
        let height = 0;
        let dust = new Float32Array(0);
        let dustCount = 0;
        let unsubscribe = null;
        let inView = false;
        // Scroll-linked in spirit: lines draw in once the stage is on screen and
        // rewind when it leaves, so scrolling back up replays the reveal.
        let reveal = reduceMotion ? 1 : 0;
        const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

        const resize = () => {
            const rect = stage.getBoundingClientRect();
            width = Math.max(1, rect.width);
            height = Math.max(1, rect.height);
            const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75);
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            // Seeded so the dust field is identical across resizes and reloads.
            const rng = createRng(0x5eed1);
            dustCount = mobile ? DUST_COUNT_MOBILE : DUST_COUNT_DESKTOP;
            dust = new Float32Array(dustCount * 5);
            for (let i = 0; i < dustCount; i += 1) {
                dust[i * 5] = rng();
                dust[i * 5 + 1] = rng();
                dust[i * 5 + 2] = 0.35 + rng() * 0.9;
                dust[i * 5 + 3] = rng() * Math.PI * 2;
                dust[i * 5 + 4] = 0.2 + rng() * 1.0;
            }
        };

        const draw = (time) => {
            const t = time / 1000;
            const { selectedKey: selKey, hoveredKey: hovKey, selectedAt } = interactionRef.current;

            const goal = inView ? 1 : 0;
            reveal += (goal - reveal) * 0.045;

            pointer.x += (pointer.tx - pointer.x) * 0.06;
            pointer.y += (pointer.ty - pointer.y) * 0.06;

            ctx.clearRect(0, 0, width, height);

            // ── Dust ──
            const dustShiftX = pointer.x * (mobile ? 0 : 3);
            const dustShiftY = pointer.y * (mobile ? 0 : 2);
            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < dustCount; i += 1) {
                const twinkle = reduceMotion
                    ? 0.5
                    : 0.32 + 0.28 * Math.sin(t * dust[i * 5 + 4] + dust[i * 5 + 3]);
                const r = dust[i * 5 + 2];
                ctx.fillStyle = `rgba(214, 230, 255, ${(twinkle * reveal).toFixed(3)})`;
                ctx.fillRect(
                    dust[i * 5] * width + dustShiftX - r,
                    dust[i * 5 + 1] * height + dustShiftY - r,
                    r * 2,
                    r * 2,
                );
            }

            // Group parallax is slightly stronger than the dust, which sells depth.
            const groupShiftX = pointer.x * (mobile ? 0 : 7);
            const groupShiftY = pointer.y * (mobile ? 0 : 5);

            const px = (n) => (mobile ? n.m.x : n.d.x) * width + groupShiftX;
            const py = (n) => (mobile ? n.m.y : n.d.y) * height + groupShiftY;

            // ── Edges ──
            ctx.lineCap = 'round';
            CONSTELLATIONS.forEach((group, groupIndex) => {
                group.edges.forEach(([a, b], edgeIndex) => {
                    const from = group.nodes[a];
                    const to = group.nodes[b];
                    if (!from || !to) return;

                    // Staggered draw-in: each edge starts a little after the last.
                    const order = groupIndex * group.edges.length + edgeIndex;
                    const total = CONSTELLATIONS.length * 5;
                    const start = (order / total) * 0.55;
                    const p = Math.max(0, Math.min(1, (reveal - start) / 0.45));
                    if (p <= 0.001) return;

                    const x1 = px(from);
                    const y1 = py(from);
                    const x2 = px(to);
                    const y2 = py(to);

                    const touchesActive =
                        from.key === selKey ||
                        to.key === selKey ||
                        from.key === hovKey ||
                        to.key === hovKey;

                    // Very subtle luminosity breathing, plus a lift for the lines
                    // connected to the active star.
                    const breathe = reduceMotion ? 1 : 0.88 + 0.12 * Math.sin(t * 0.5 + order);
                    const alpha = (touchesActive ? 0.42 : 0.2) * breathe * reveal;

                    ctx.strokeStyle = `rgba(155, 176, 225, ${alpha.toFixed(3)})`;
                    ctx.lineWidth = touchesActive ? 1.1 : 0.8;
                    ctx.beginPath();
                    ctx.moveTo(x1, y1);
                    ctx.lineTo(x1 + (x2 - x1) * p, y1 + (y2 - y1) * p);
                    ctx.stroke();
                });
            });

            // ── Nodes ──
            CONSTELLATION_NODES.forEach((n, i) => {
                const appear = Math.max(0, Math.min(1, (reveal - 0.08 - i * 0.02) / 0.3));
                if (appear <= 0.001) return;

                const x = px(n);
                const y = py(n);
                const isSelected = n.key === selKey;
                const isHovered = n.key === hovKey;

                const twinkle = reduceMotion ? 1 : 0.88 + 0.12 * Math.sin(t * 1.1 + i);
                const haloRadius = (isSelected ? 17 : isHovered ? 12 : 7) * appear;
                const core = (isSelected ? 2.6 : isHovered ? 2.0 : 1.5) * appear;

                const halo = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, haloRadius));
                const haloAlpha = (isSelected ? 0.5 : isHovered ? 0.34 : 0.2) * appear * twinkle;
                halo.addColorStop(0, `rgba(206, 226, 255, ${haloAlpha.toFixed(3)})`);
                halo.addColorStop(1, 'rgba(206, 226, 255, 0)');
                ctx.fillStyle = halo;
                ctx.beginPath();
                ctx.arc(x, y, Math.max(1, haloRadius), 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = `rgba(255, 255, 255, ${(0.85 * appear * twinkle).toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(x, y, Math.max(0.6, core), 0, Math.PI * 2);
                ctx.fill();

                // Transient expanding ring on selection, decaying over ~700ms.
                if (isSelected && !reduceMotion) {
                    const age = (time - selectedAt) / 700;
                    if (age >= 0 && age <= 1) {
                        const ringRadius = 8 + age * 22;
                        ctx.strokeStyle = `rgba(190, 214, 255, ${(0.4 * (1 - age)).toFixed(3)})`;
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.arc(x, y, ringRadius, 0, Math.PI * 2);
                        ctx.stroke();
                    }
                }
            });

            ctx.globalCompositeOperation = 'source-over';

            // Settle to a stop when off screen and fully rewound, instead of
            // burning frames on an invisible canvas.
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

        const observer = new IntersectionObserver(
            ([entry]) => {
                inView = entry.isIntersecting;
                start();
            },
            { threshold: 0.05 },
        );
        observer.observe(stage);

        let resizeTimer = null;
        const onResize = () => {
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(() => {
                resize();
                start();
            }, 150);
        };
        window.addEventListener('resize', onResize);

        const onPointerMove = (event) => {
            const rect = stage.getBoundingClientRect();
            pointer.tx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            pointer.ty = ((event.clientY - rect.top) / rect.height) * 2 - 1;
        };
        if (!mobile) stage.addEventListener('pointermove', onPointerMove);

        return () => {
            observer.disconnect();
            window.removeEventListener('resize', onResize);
            stage.removeEventListener('pointermove', onPointerMove);
            window.clearTimeout(resizeTimer);
            setRunning(false);
        };
    }, [isMobile]);

    const tags = selected ? projectTags(selected.project) : [];
    const thumb = selected?.project?.images?.[0] ?? null;

    return (
        <section className="constellation">
          <div className="constellation__inner">
            <header className="constellation__head">
                <ParticleText
                    text="PROJECTS"
                    as="h2"
                    size={88}
                    minSize={36}
                    maxSize={120}
                    fontWeight={700}
                    letterSpacing={0.07}
                    className="constellation__title"
                    ariaLabel="Projects"
                />
                <p className="constellation__hint">
                    {hasSelected
                        ? 'Select another star to explore'
                        : 'Select a project star to learn more'}
                </p>
            </header>

            <div className="constellation__stage" ref={stageRef}>
                <canvas ref={canvasRef} className="constellation__canvas" aria-hidden="true" />

                {/* Real buttons over each star: generous hit area, focusable,
                    keyboard operable, and announced to screen readers. */}
                <div className="constellation__nodes" role="list">
                    {CONSTELLATION_NODES.map((n) => {
                        const p = posOf(n);
                        const isSelected = n.key === selectedKey;
                        return (
                            <div
                                key={n.key}
                                role="listitem"
                                className="constellation__node-wrap"
                                style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
                            >
                                <button
                                    type="button"
                                    className={`constellation__node${isSelected ? ' is-selected' : ''}`}
                                    aria-pressed={isSelected}
                                    aria-label={`${n.displayName}, ${n.groupLabel} project`}
                                    onClick={() => handleSelect(n.key)}
                                    onFocus={() => setHoveredKey(n.key)}
                                    onBlur={() => setHoveredKey(null)}
                                    onPointerEnter={() => setHoveredKey(n.key)}
                                    onPointerLeave={() => setHoveredKey(null)}
                                />
                                <span
                                    className={`constellation__node-label${isSelected ? ' is-selected' : ''}`}
                                    aria-hidden="true"
                                >
                                    {n.label}
                                </span>
                            </div>
                        );
                    })}
                </div>

                {!isMobile &&
                    CONSTELLATIONS.map((group) => {
                        const xs = group.nodes.map((n) => n.d.x);
                        const centerX = xs.reduce((a, b) => a + b, 0) / xs.length;
                        return (
                            <span
                                key={group.key}
                                className="constellation__group-label"
                                style={{ left: `${centerX * 100}%` }}
                                aria-hidden="true"
                            >
                                {group.label}
                            </span>
                        );
                    })}
            </div>

            {/* Detail panel sits centred beneath the constellation rather than
                floating over the right-hand stars, so nothing overlaps and the
                whole composition stays balanced. */}
            {selected && (
                <div className="constellation__detail" key={selected.key}>
                    <ProjectPreviewFrame
                        project={selected.project}
                        image={thumb}
                    />

                    <article className="constellation__info liquid-glass">
                        <p className="constellation__info-category">{selected.groupLabel}</p>
                        <h3 className="constellation__info-title">{selected.displayName}</h3>
                        <p className="constellation__info-desc">
                            {shortDescription(selected.project)}
                        </p>

                        {tags.length > 0 && (
                            <ul className="constellation__tags">
                                {tags.map((tag) => (
                                    <li key={tag} className="constellation__tag">
                                        {tag}
                                    </li>
                                ))}
                            </ul>
                        )}

                        {selected.project.github && (
                            <a
                                className="constellation__info-link"
                                href={selected.project.github}
                                target="_blank"
                                rel="noreferrer noopener"
                            >
                                View source
                                <span aria-hidden="true">&rarr;</span>
                            </a>
                        )}
                    </article>
                </div>
            )}
          </div>
        </section>
    );
}
