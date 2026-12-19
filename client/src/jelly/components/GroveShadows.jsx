import { useEffect, useRef } from 'react';

/**
 * Contact backdrop: a faint, original overgrown grove. A big mossy dome hut
 * with an arched door on the left, an iron pier walking out to the right
 * over glowing water, slanting light, round seed pods and drifting
 * fireflies. Same treatment as the home city: page ink at low opacity.
 *
 * `children` stand on the pier: they get --pier-x / --pier-y (px, inside this
 * box) for a good spot on the deck, kept on screen at any size.
 */

/** Where on the deck (in scene units) the guest stands, and the deck height. */
const STAND_X = 1150;
const DECK_Y = 770;

const H = 900;

const ring = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0`;

/** Round seed pods in the far background, each with a few holes. */
const PODS = [
  [1010, 300, 62],
  [1230, 210, 48],
  [1330, 420, 70],
  [820, 180, 40],
  [700, 380, 54],
]
  .map(([x, y, r]) => {
    let d = ring(x, y, r);
    const h = r * 0.24;
    [
      [-0.38, -0.3],
      [0.36, -0.26],
      [0, 0.12],
      [-0.34, 0.44],
      [0.36, 0.46],
    ].forEach(([dx, dy]) => {
      d += ring(x + dx * r, y + dy * r, h);
    });
    return d;
  })
  .join('');

/** Leafy canopy hanging along the top. */
const CANOPY = (() => {
  let d = 'M0 0H1440V60';
  for (let x = 1440; x >= 0; x -= 60) {
    const y = 70 + Math.round(Math.abs(Math.sin(x * 0.013)) * 70);
    d += `Q${x - 15} ${y + 40} ${x - 30} ${y}Q${x - 45} ${y + 30} ${x - 60} ${y - 10}`;
  }
  return `${d}V0Z`;
})();

/* ---------- left: the dome hut on its mossy mound ---------- */
const HUT_FILL =
  'M168 770C146 540 176 290 320 190C452 100 574 250 578 470C580 610 572 700 566 770Z' +
  // crooked chimney
  'M470 200L486 112H524L516 214Z' +
  // the mound
  'M0 760Q120 716 300 742Q520 730 660 772L660 900H0Z';
const HUT_LINE =
  // curved bands around the dome
  'M186 640Q370 610 570 650M176 520Q370 486 576 524M192 400Q370 364 572 404M236 290Q370 256 532 296' +
  // arched door and round window
  'M312 770V640Q312 584 344 560Q376 584 376 640V770M330 770V650Q330 612 344 596Q358 612 358 650V770' +
  `${ring(456, 470, 26)}M430 470H482M456 444V496` +
  // a crack, and vines hanging from the crown
  'M226 470L246 506L236 540' +
  'M300 200Q296 260 310 300Q320 330 306 360M400 160Q414 220 402 270M520 300Q534 350 524 400Q518 430 532 460' +
  // little fence posts on the mound
  'M40 760V690M36 690H44M86 752V676M82 676H90' +
  // grass blades
  'M590 780Q594 750 586 728M610 784Q606 752 618 730M630 786Q638 758 630 738M560 776Q552 752 562 734M150 748Q146 720 156 702M170 744Q176 716 168 700';
/** Moss clumps along the top of the dome. */
const MOSS = [
  [208, 420, 30],
  [226, 330, 34],
  [262, 254, 30],
  [318, 200, 36],
  [380, 168, 32],
  [440, 172, 30],
  [508, 220, 34],
  [548, 300, 30],
  [572, 390, 26],
]
  .map(([x, y, r]) => ring(x, y, r) + ring(x + r * 0.7, y + r * 0.3, r * 0.6) + ring(x - r * 0.7, y + r * 0.4, r * 0.55))
  .join('');

/* ---------- right: an iron pier over glowing water ---------- */
const PIER_LINE = (() => {
  let d = 'M600 770H1440M600 796H1440';
  for (let x = 640; x <= 1440; x += 130) d += `M${x} 770V${H}`;
  for (let x = 664; x < 1440; x += 26) d += ring(x, 783, 7);
  // a few short posts on the deck
  d += 'M700 770V742M1430 770V730';
  return d;
})();
const WATER = 'M0 858H1440';

/** Fireflies drifting about. */
const FLIES = [
  [120, 220],
  [240, 120],
  [610, 260],
  [760, 520],
  [880, 420],
  [960, 640],
  [1060, 120],
  [1120, 480],
  [1260, 600],
  [1380, 300],
  [1400, 700],
  [560, 600],
  [420, 90],
  [900, 220],
];

export default function GroveShadows({ children }) {
  const box = useRef(null);

  // The scene is scaled to cover the box (like background-size: cover,
  // pinned to the bottom); work out where the deck lands on screen.
  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const fit = () => {
      const W = el.clientWidth;
      const Hh = el.clientHeight;
      if (!W || !Hh) return;
      const s = Math.max(W / 1440, Hh / H);
      const ox = (W - 1440 * s) / 2;
      const oy = Hh - H * s;
      const deckStart = ox + 700 * s;
      const x = Math.max(deckStart, Math.min(ox + STAND_X * s, W - 80));
      el.style.setProperty('--pier-x', `${x.toFixed(1)}px`);
      el.style.setProperty('--pier-y', `${(oy + DECK_Y * s).toFixed(1)}px`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={box} className="jf-city jf-grove">
      <svg viewBox={`0 0 1440 ${H}`} preserveAspectRatio="xMidYMax slice" focusable="false" aria-hidden="true">
        <defs>
          <linearGradient id="jf-grove-shaft" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="jf-grove-glow">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.9" />
            <stop offset="40%" stopColor="#fff" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="jf-grove-water" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#fff" stopOpacity="0" />
            <stop offset="30%" stopColor="#fff" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0.4" />
          </linearGradient>
        </defs>

        {/* slanting light, from the top right */}
        <g className="jf-city__shaft" fill="url(#jf-grove-shaft)">
          <path d="M1180 0H1290L860 900H700Z" />
          <path d="M1360 0H1420L1060 900H960Z" />
          <path d="M960 0H1020L620 900H540Z" />
        </g>

        <path className="jf-city__far" d={PODS} fill="currentColor" fillRule="evenodd" />
        <path className="jf-city__far" d={CANOPY} fill="currentColor" />

        <g className="jf-city__mass" fill="currentColor">
          <path d={HUT_FILL} />
          <path d={MOSS} />
        </g>
        <g className="jf-city__mid" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d={HUT_LINE} />
        </g>

        <g className="jf-city__near" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d={PIER_LINE} strokeWidth="4" />
        </g>

        <path className="jf-grove__water" d={WATER} stroke="url(#jf-grove-water)" strokeWidth="3" />

        <g className="jf-city__lights">
          {/* the hut's door glows */}
          <path d="M330 770V650Q330 612 344 596Q358 612 358 650V770Z" fill="url(#jf-grove-glow)" />
        </g>
        <g className="jf-grove__flies">
          {FLIES.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 4 : 3} fill="#fff" style={{ animationDelay: `${(i * 0.37) % 3}s` }} />
          ))}
        </g>
      </svg>
      {children && <div className="jf-grove__stage">{children}</div>}
    </div>
  );
}
