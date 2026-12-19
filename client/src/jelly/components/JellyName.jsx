import { useRef } from 'react';

/**
 * The name, pressed into the background like a mould. Hovering a letter makes
 * it pop out as glossy jelly and sends a wobble rippling to its neighbours.
 */
export default function JellyName({ text, as: Tag = 'h1', id, className = '' }) {
  const letters = useRef([]);
  const words = text.toUpperCase().split(' ');

  const ripple = (from) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    letters.current.forEach((el, i) => {
      if (!el) return;
      const dist = Math.abs(i - from);
      if (dist > 4) return;
      window.setTimeout(() => {
        el.classList.remove('is-wobbling');
        // Force a reflow so the animation restarts when re-triggered.
        void el.offsetWidth;
        el.style.setProperty('--wobble', String(1 - dist * 0.18));
        el.classList.add('is-wobbling');
      }, dist * 55);
    });
  };

  let index = -1;
  return (
    <Tag id={id} className={`jf-name ${className}`} aria-label={text}>
      {words.map((word, w) => (
        <span key={word + w} className="jf-name__word" aria-hidden="true">
          {[...word].map((ch) => {
            index += 1;
            const i = index;
            return (
              <span
                key={i}
                ref={(el) => (letters.current[i] = el)}
                className="jf-name__letter"
                onPointerEnter={() => ripple(i)}
                onAnimationEnd={(e) => e.currentTarget.classList.remove('is-wobbling')}
              >
                {ch}
              </span>
            );
          })}
        </span>
      ))}
    </Tag>
  );
}
