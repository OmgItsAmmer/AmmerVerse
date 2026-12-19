import { useEffect, useRef } from 'react';
import './SpaceTravelSection.css';

/**
 * One full-screen panel of the horizontal deck.
 *
 * Content is centred in the viewport. Content that would be taller than the
 * screen is scaled down to fit rather than scrolled, so every screen is always
 * seen whole. `fill` panels (hero, constellation) manage their own height.
 */
export default function SpaceTravelSection({
    id,
    className = '',
    fill = false,
    children,
}) {
    const panelRef = useRef(null);
    const innerRef = useRef(null);

    useEffect(() => {
        if (fill) return undefined;
        const panel = panelRef.current;
        const inner = innerRef.current;
        if (!panel || !inner) return undefined;

        const fit = () => {
            // offsetHeight ignores transforms, so this is the natural height.
            const natural = inner.offsetHeight;
            const available = panel.clientHeight;
            const scale = natural > available + 1 ? available / natural : 1;
            inner.style.setProperty('--deck-fit', String(Math.round(scale * 1000) / 1000));
        };

        fit();
        const observer = new ResizeObserver(fit);
        observer.observe(inner);
        observer.observe(panel);
        return () => observer.disconnect();
    }, [fill]);

    return (
        <div
            ref={panelRef}
            id={id}
            className={`deck-panel ${className}`.trim()}
            data-deck-panel=""
        >
            <div
                ref={innerRef}
                className={`deck-panel__inner${fill ? ' deck-panel__inner--fill' : ''}`}
            >
                {children}
            </div>
        </div>
    );
}
