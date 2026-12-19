import { useId } from 'react';

/**
 * The little jelly creature: big dark eyes, a sprout, pink cheeks and one
 * nub of a hand. Pure art; the wrappers (Buddy, Guide) decide where it sits
 * and what it thinks. Pupils follow --lx / --ly set on any ancestor.
 */
/**
 * `beckon`: instead of the little nub, a proper arm with a palm-up hand
 * whose fingers curl in: "come here" (the guides use it).
 */
export default function Critter({ className = '', beckon = false }) {
  const uid = useId().replace(/:/g, '');
  const body = `jfc-body-${uid}`;
  const glow = `jfc-glow-${uid}`;
  return (
    <svg className={`jf-critter ${className}`} viewBox="0 0 160 170" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={body} cx="38%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="35%" style={{ stopColor: 'var(--buddy-1)' }} />
          <stop offset="100%" style={{ stopColor: 'var(--buddy-2)' }} />
        </radialGradient>
        <radialGradient id={glow} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopOpacity="0.55" style={{ stopColor: 'var(--buddy-1)' }} />
          <stop offset="100%" stopOpacity="0" style={{ stopColor: 'var(--buddy-1)' }} />
        </radialGradient>
      </defs>
      <ellipse cx="80" cy="96" rx="78" ry="70" fill={`url(#${glow})`} />
      <g className="jf-buddy__sprout">
        <path d="M80 44 C79 34 81 26 84 18" stroke="#3E6B3A" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M83 22 C92 12 104 14 106 20 C98 26 89 26 83 22 Z" fill="#7FB069" />
        <path d="M82 28 C72 20 62 23 61 29 C69 33 77 32 82 28 Z" fill="#9CCB86" />
      </g>
      <g className="jf-buddy__body">
        <path
          d="M80 42 C116 42 138 70 140 104 C142 138 116 156 80 156 C44 156 18 138 20 104 C22 70 44 42 80 42 Z"
          fill={`url(#${body})`}
          stroke="rgba(255,255,255,0.75)"
          strokeWidth="2"
        />
        <ellipse cx="58" cy="66" rx="16" ry="9" fill="#fff" opacity="0.7" transform="rotate(-24 58 66)" />
        <circle cx="44" cy="84" r="3.5" fill="#fff" opacity="0.8" />
        <g className="jf-buddy__eyes">
          <g className="jf-buddy__open">
            <ellipse cx="62" cy="100" rx="11" ry="15" fill="#191723" />
            <ellipse cx="98" cy="100" rx="11" ry="15" fill="#191723" />
            <circle cx="66" cy="94" r="4" fill="#fff" />
            <circle cx="102" cy="94" r="4" fill="#fff" />
            <circle cx="59" cy="106" r="1.8" fill="#fff" opacity="0.7" />
            <circle cx="95" cy="106" r="1.8" fill="#fff" opacity="0.7" />
          </g>
          <g className="jf-buddy__closed">
            <path d="M52 102 Q62 90 72 102" stroke="#191723" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M88 102 Q98 90 108 102" stroke="#191723" strokeWidth="4" fill="none" strokeLinecap="round" />
          </g>
        </g>
        <ellipse cx="48" cy="122" rx="8" ry="4.5" fill="#FF8FA3" opacity="0.45" />
        <ellipse cx="112" cy="122" rx="8" ry="4.5" fill="#FF8FA3" opacity="0.45" />
        <path className="jf-buddy__mouth" d="M74 124 Q80 129 86 124" stroke="#191723" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      </g>
      {beckon ? (
        <g className="jf-critter__arm">
          <path d="M132 118 C150 124 164 116 170 98" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="18" strokeLinecap="round" />
          <path d="M132 118 C150 124 164 116 170 98" fill="none" stroke={`url(#${body})`} strokeWidth="14" strokeLinecap="round" />
          <g className="jf-critter__hand">
            <g className="jf-critter__fingers">
              {[
                ['M164 88 L162 72', 7],
                ['M170 87 L171 69', 7.5],
                ['M176 89 L180 73', 7],
              ].map(([d, w]) => (
                <g key={d}>
                  <path d={d} fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={w + 3} strokeLinecap="round" />
                  <path d={d} fill="none" stroke={`url(#${body})`} strokeWidth={w} strokeLinecap="round" />
                </g>
              ))}
            </g>
            <ellipse cx="171" cy="94" rx="13" ry="10" fill={`url(#${body})`} stroke="rgba(255,255,255,0.85)" strokeWidth="1.6" transform="rotate(-12 171 94)" />
            <path d="M182 96 L190 90" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="9" strokeLinecap="round" />
            <path d="M182 96 L190 90" fill="none" stroke={`url(#${body})`} strokeWidth="6.5" strokeLinecap="round" />
            <ellipse cx="166" cy="91" rx="5" ry="2.6" fill="#fff" opacity="0.55" transform="rotate(-20 166 91)" />
          </g>
        </g>
      ) : (
        <g className="jf-buddy__hand">
          <ellipse cx="146" cy="112" rx="11" ry="9" fill={`url(#${body})`} stroke="rgba(255,255,255,0.75)" strokeWidth="1.5" />
        </g>
      )}
    </svg>
  );
}
