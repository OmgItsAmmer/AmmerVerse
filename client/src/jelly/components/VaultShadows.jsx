import { useEffect, useRef, useState } from 'react';
import { openMe, openThanks } from '../state/store.js';


/**
 * Work backdrop: an original treasure hall with real depth. A strong glow at
 * the top throws thin streaks of light down; far shapes are blurred away,
 * things dangle on bright threads at three depths, and a dense, dark heap of
 * treasure fills the floor, each coin and gem caught by the light on top.
 * Drawn in the page's ink colour, so it follows the colour cycle.
 */

const H = 900;
const W = 1440;

/** Deterministic noise, so nothing reshuffles between renders. */
const rnd = (i, k = 1) => {
  const x = Math.sin(i * 127.1 * k + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Top of the heap at x: a broad hill, highest just right of centre. */
const heapTop = (x) => 700 - 60 * Math.exp(-(((x - 760) / 380) ** 2)) - 12 * Math.sin(x / 70);

/* ---------- far: soft tiers of the hall, and big light blurs ---------- */
const TIERS = Array.from({ length: 14 }, (_, i) => {
  const x = (i + 0.5) * (W / 14);
  const w = 60 + rnd(i, 2) * 50;
  const top = 160 + Math.abs(x - 720) * 0.25 + rnd(i, 3) * 120;
  return `M${x - w / 2} ${H}V${top + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${top + w / 2}V${H}Z`;
}).join('');
const BLURS = Array.from({ length: 22 }, (_, i) => ({
  x: Math.round(rnd(i, 4) * W),
  y: Math.round(120 + rnd(i, 5) * 560),
  r: Math.round(14 + rnd(i, 6) * 40),
}));

/* ---------- dangling things, at three depths ---------- */
const DANGLE = [
  // far (blurred, small)
  { x: 210, y: 90, s: 0.55, d: 0, kind: 'bundle' },
  { x: 470, y: 60, s: 0.5, d: 0, kind: 'lamp' },
  { x: 990, y: 70, s: 0.55, d: 0, kind: 'bundle' },
  { x: 1240, y: 150, s: 0.5, d: 0, kind: 'lamp' },
  { x: 650, y: 130, s: 0.45, d: 0, kind: 'bundle' },
  // middle
  { x: 120, y: 200, s: 0.85, d: 1, kind: 'bundle' },
  { x: 330, y: 260, s: 0.8, d: 1, kind: 'lamp' },
  { x: 1090, y: 230, s: 0.85, d: 1, kind: 'bundle' },
  { x: 1350, y: 300, s: 0.8, d: 1, kind: 'lamp' },
  // near (sharp, big)
  { x: 250, y: 330, s: 1.2, d: 2, kind: 'bundle' },
  { x: 1180, y: 380, s: 1.15, d: 2, kind: 'bundle' },
];

/** A dangling bundle (a fat wrapped sack) or a small hanging lamp, top at 0,0. */
function DangleShape({ kind }) {
  if (kind === 'lamp') {
    return (
      <>
        <path d="M-12 0H12L18 14H-18Z" className="jf-vault__fill" />
        <path d="M-15 14H15V48H-15Z" className="jf-vault__fill jf-vault__fill--soft" />
        <path d="M-18 48H18L11 60H-11Z" className="jf-vault__fill" />
        <circle cx="0" cy="31" r="30" fill="url(#jf-vault-glow)" />
        <circle cx="0" cy="31" r="5.5" fill="#fff" />
      </>
    );
  }
  return (
    <>
      <path d="M-28 14Q-34 62 0 78Q34 62 28 14Q0 -2 -28 14Z" className="jf-vault__fill" />
      <path d="M-30 30Q0 40 30 30M-29 50Q0 60 29 50M-24 66Q0 74 24 66" className="jf-vault__rim" />
      <path d="M-18 18Q-24 40 -14 62" className="jf-vault__shine" />
    </>
  );
}

/* ---------- the treasure heap ---------- */
/** Where the sunbeam lands on the heap. */
const LIGHT_X = 740;
const LIGHT_Y = Math.round(heapTop(LIGHT_X));

/** The sunbeam: narrow at the top, wide where it lands on the heap. */
const SPOT_TOP = [690, 790];
const SPOT_BOTTOM = [LIGHT_X - 290, LIGHT_X + 290];
const SPOT_Y = LIGHT_Y + 30;
const SPOT = `M${SPOT_TOP[0]} 0H${SPOT_TOP[1]}L${SPOT_BOTTOM[1]} ${SPOT_Y}H${SPOT_BOTTOM[0]}Z`;

/** Thin rays fanning out inside the sunbeam, never outside it. */
const SPOT_RAYS = Array.from({ length: 9 }, (_, i) => {
  const t = (i + 0.5) / 9 + (rnd(i, 13) - 0.5) * 0.05;
  const top = SPOT_TOP[0] + (SPOT_TOP[1] - SPOT_TOP[0]) * t;
  const bottom = SPOT_BOTTOM[0] + (SPOT_BOTTOM[1] - SPOT_BOTTOM[0]) * t;
  const wt = 1.5 + rnd(i, 14) * 2.5;
  const wb = 8 + rnd(i, 15) * 14;
  return `M${(top - wt).toFixed(1)} 0H${(top + wt).toFixed(1)}L${(bottom + wb).toFixed(1)} ${SPOT_Y}H${(bottom - wb).toFixed(1)}Z`;
}).join('');

/** Round treasures (coins, mostly), packed from the back rows forward. */
const PILE = (() => {
  const out = [];
  let i = 0;
  for (let row = 0; row < 12; row += 1) {
    const r0 = 9 + row * 1.6;
    for (let x = -30; x < W + 30; x += r0 * 1.5) {
      i += 1;
      const cx = x + (rnd(i, 9) - 0.5) * r0;
      const cy = heapTop(cx) + row * r0 * 1.05 + (rnd(i, 10) - 0.5) * r0 * 0.6;
      if (cy - r0 > H) continue;
      const r = r0 * (0.75 + rnd(i, 11) * 0.5);
      // Light falls from the glow at the top centre: bright on the crest
      // under it, fading out to the sides and down into the pile.
      // A pool of light on the crest: wider side to side than before, but
      // it still fades out after the top few rows.
      const light = Math.exp(-(((cx - LIGHT_X) / (230 + row * 8)) ** 2)) * Math.max(0, 1 - row * 0.2);
      const tone = light > 0.45 ? 'lit' : light > 0.16 ? 'warm' : 'dim';
      out.push({ cx: Math.round(cx), cy: Math.round(cy), r: Math.round(r * 10) / 10, gem: rnd(i, 12) > 0.94, row, tone });
    }
  }
  return out;
})();

/** A few bigger pieces poking out of the heap. */
const PIECES = (() => {
  const crownX = 560;
  const cy = Math.round(heapTop(crownX)) + 8;
  const chestX = 300;
  const chY = Math.round(heapTop(chestX)) + 18;
  const gobX = 1060;
  const gY = Math.round(heapTop(gobX)) + 12;
  return {
    crown: `M${crownX - 44} ${cy}L${crownX - 52} ${cy - 44}L${crownX - 24} ${cy - 20}L${crownX} ${cy - 56}L${crownX + 24} ${cy - 20}L${crownX + 52} ${cy - 44}L${crownX + 44} ${cy}Z`,
    crownRim: `M${crownX - 46} ${cy - 10}H${crownX + 46}`,
    chest: `M${chestX - 64} ${chY}V${chY - 60}H${chestX + 64}V${chY}Z`,
    chestLid: `M${chestX - 64} ${chY - 60}L${chestX - 56} ${chY - 122}Q${chestX} ${chY - 140} ${chestX + 70} ${chY - 118}L${chestX + 64} ${chY - 60}Z`,
    chestRim: `M${chestX - 64} ${chY - 60}H${chestX + 64}M${chestX - 40} ${chY}V${chY - 60}M${chestX + 40} ${chY}V${chY - 60}`,
    chestGlow: { x: chestX, y: chY - 64 },
    goblet: `M${gobX - 22} ${gY - 74}H${gobX + 22}Q${gobX + 22} ${gY - 36} ${gobX + 4} ${gY - 30}V${gY - 10}H${gobX + 18}V${gY}H${gobX - 18}V${gY - 10}H${gobX - 4}V${gY - 30}Q${gobX - 22} ${gY - 36} ${gobX - 22} ${gY - 74}Z`,
  };
})();

/** Where the wanderer stands on the heap (scene units), left of the chest. */
const STAND_X = 190;
const STAND_Y = Math.round(heapTop(STAND_X)) + 14;

/** Where Ammer stands, on the right of the hall. */
const AMMER_X = 1240;
const AMMER_Y = Math.round(heapTop(AMMER_X)) + 14;
const AMMER_ART = `${import.meta.env.BASE_URL}ammer-model/full.svg`;

/** Your own art for this spot, if you add it; otherwise the Keeper is drawn. */
const CUSTOM_ART = `${import.meta.env.BASE_URL}vault-npc/npc.svg`;

/**
 * The Keeper: a tall, slender guardian of the hoard, seen from behind and
 * looking into the hall (facing right). Jelly-bulb head with a sprout curl,
 * a layered teal petal cloak with a gold collar, long thin legs, and a long
 * star-tipped rod held across. Feet at 0,0.
 */
function KeeperBack() {
  const ink = '#14212a';
  return (
    <svg className="jf-vault__who-art" viewBox="-120 -250 240 260" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="jfk-head" cx="38%" cy="28%" r="80%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#f6ead2" />
          <stop offset="100%" stopColor="#cdb48a" />
        </radialGradient>
        <linearGradient id="jfk-cloak" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2b8f86" />
          <stop offset="100%" stopColor="#14514c" />
        </linearGradient>
        <radialGradient id="jfw-halo">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse className="jf-vault__halo" cx="0" cy="-120" rx="104" ry="136" fill="url(#jfw-halo)" />
      <g transform="scale(-1 1)">
        {/* the long rod, held across, its star tip high */}
        <path d="M-104 -4L92 -150" stroke="#3a2a1c" strokeWidth="5" strokeLinecap="round" />
        <path d="M92 -150L96 -162L100 -150L112 -146L100 -142L96 -130L92 -142L80 -146Z" fill="#ffe28a" stroke={ink} strokeWidth="1.8" strokeLinejoin="round" className="jf-vault__lantern" />
        {/* long thin legs */}
        <path d="M-9 -72L-17 -3M9 -72L19 -3" stroke={ink} strokeWidth="5" strokeLinecap="round" />
        <path d="M-22 -2H-12M14 -2H24" stroke={ink} strokeWidth="5" strokeLinecap="round" />
        {/* cloak: two layers of petals */}
        <path d="M-44 -70Q-50 -128 -22 -160Q0 -172 22 -160Q50 -128 44 -70Q30 -60 16 -70Q0 -58 -16 -70Q-30 -60 -44 -70Z" fill="url(#jfk-cloak)" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <path d="M-32 -104Q-30 -140 -12 -160Q0 -166 12 -160Q30 -140 32 -104Q20 -96 10 -104Q0 -94 -10 -104Q-20 -96 -32 -104Z" fill="#3aa79c" stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M-16 -72Q-20 -110 -8 -150M16 -72Q20 -110 8 -150" fill="none" stroke="#0e3d39" strokeWidth="2" strokeLinecap="round" />
        {/* arm reaching to the rod */}
        <path d="M30 -128Q48 -122 52 -112" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />
        <circle cx="54" cy="-110" r="6" fill="#2b8f86" stroke={ink} strokeWidth="2.4" />
        {/* gold collar */}
        <path d="M-24 -164Q0 -152 24 -164L22 -154Q0 -142 -22 -154Z" fill="#e0b44a" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
        {/* jelly-bulb head from behind, with a sprout curl on top */}
        <path d="M0 -244C24 -226 32 -200 30 -182C28 -164 16 -156 0 -156C-16 -156 -28 -164 -30 -182C-32 -200 -24 -226 0 -244Z" fill="url(#jfk-head)" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <path d="M-12 -220Q-18 -200 -14 -182" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
        <path d="M0 -244Q4 -258 18 -256Q8 -252 8 -244" fill="#7cc46a" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** Shows your art from public/vault-npc/npc.svg if it's there, else the Keeper. */
function Guardian() {
  const [custom, setCustom] = useState(false);
  useEffect(() => {
    const img = new Image();
    img.onload = () => setCustom(true);
    img.src = CUSTOM_ART;
  }, []);
  return custom ? <img className="jf-vault__who-art jf-vault__who-img" src={CUSTOM_ART} alt="" draggable="false" /> : <KeeperBack />;
}

export default function VaultShadows() {
  const box = useRef(null);

  // The scene covers the box (pinned to the bottom): find where the spot on
  // the heap lands on screen, and how big one scene unit is.
  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const fit = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      const s = Math.max(w / W, h / H);
      const ox = (w - W * s) / 2;
      const oy = h - H * s;
      // Phones: just right of the Back sign, opposite Ammer.
      el.style.setProperty('--who-x', `${(w < 700 ? w * 0.27 : Math.max(90, ox + STAND_X * s)).toFixed(1)}px`);
      // Ammer, on the right; on phones just left of the Next sign.
      const mx = w < 700 ? w * 0.6 : Math.min(w - 80, ox + AMMER_X * s);
      el.style.setProperty('--me-x', `${mx.toFixed(1)}px`);
      el.style.setProperty('--me-y', `${(oy + AMMER_Y * s).toFixed(1)}px`);
      el.style.setProperty('--who-y', `${(oy + STAND_Y * s).toFixed(1)}px`);
      el.style.setProperty('--who-s', s.toFixed(4));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={box} className="jf-city jf-vault">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" focusable="false" aria-hidden="true">
        <defs>
          <filter id="jf-vault-far" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <filter id="jf-vault-mid" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.2" />
          </filter>
          <radialGradient id="jf-vault-sun">
            <stop offset="0%" stopColor="#fff" stopOpacity="1" />
            <stop offset="22%" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="jf-vault-glow">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.95" />
            <stop offset="40%" stopColor="#fff" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="jf-vault-blur">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="jf-vault-gold" x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0%" stopColor="#FFE28A" />
            <stop offset="45%" stopColor="#F2B83B" />
            <stop offset="100%" stopColor="#A86E14" />
          </linearGradient>
          <linearGradient id="jf-vault-gold-deep" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C88A22" />
            <stop offset="100%" stopColor="#6E4508" />
          </linearGradient>
          <linearGradient id="jf-vault-spot" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF3C8" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#FFD873" stopOpacity="0.35" />
          </linearGradient>
          <clipPath id="jf-vault-spot-clip">
            <path d={SPOT} />
          </clipPath>
          <linearGradient id="jf-vault-spot-ray" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF6D8" stopOpacity="0.9" />
            <stop offset="70%" stopColor="#FFE08A" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#FFD873" stopOpacity="0.05" />
          </linearGradient>
          <radialGradient id="jf-vault-pool">
            <stop offset="0%" stopColor="#FFE9A8" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#F2B83B" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#F2B83B" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="jf-vault-gold-warm" x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0%" stopColor="#D9A447" />
            <stop offset="100%" stopColor="#7A5218" />
          </linearGradient>
          <linearGradient id="jf-vault-gold-dim" x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0%" stopColor="#8A6C3E" />
            <stop offset="100%" stopColor="#3E2C14" />
          </linearGradient>
          <linearGradient id="jf-vault-gem" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFD3E2" />
            <stop offset="50%" stopColor="#E2497A" />
            <stop offset="100%" stopColor="#8E1C45" />
          </linearGradient>
          <linearGradient id="jf-vault-floor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.5" />
          </linearGradient>
        </defs>

        {/* far: the hall, blurred into the distance */}
        <g className="jf-vault__far" filter="url(#jf-vault-far)">
          <path d={TIERS} fill="currentColor" />
        </g>
        <g className="jf-vault__blurs">
          {BLURS.map((b, i) => (
            <circle key={i} cx={b.x} cy={b.y} r={b.r} fill="url(#jf-vault-blur)" />
          ))}
        </g>

        {/* the light */}
        <circle className="jf-vault__sun" cx="720" cy="30" r="300" fill="url(#jf-vault-sun)" />

        {/* dangling things, far to near */}
        {[0, 1, 2].map((depth) => (
          <g
            key={depth}
            className={`jf-vault__layer jf-vault__layer--${depth}`}
            filter={depth === 0 ? 'url(#jf-vault-far)' : depth === 1 ? 'url(#jf-vault-mid)' : undefined}
          >
            {DANGLE.filter((d) => d.d === depth).map((d, i) => (
              <g key={i} className="jf-vault__hang" style={{ transformOrigin: `${d.x}px 0px`, animationDelay: `${-(i + depth) * 1.3}s` }}>
                <path d={`M${d.x} 0V${d.y}`} className="jf-vault__thread" />
                <g transform={`translate(${d.x} ${d.y}) scale(${d.s})`}>
                  <DangleShape kind={d.kind} />
                </g>
              </g>
            ))}
          </g>
        ))}

        {/* the sunbeam that lands right on the crest of the heap */}
        <path className="jf-vault__spot" d={SPOT} fill="url(#jf-vault-spot)" />
        <g clipPath="url(#jf-vault-spot-clip)">
          <path className="jf-vault__spot-rays" d={SPOT_RAYS} fill="url(#jf-vault-spot-ray)" />
        </g>
        <ellipse className="jf-vault__pool" cx={LIGHT_X} cy={LIGHT_Y + 26} rx="380" ry="90" fill="url(#jf-vault-pool)" />

        {/* the treasure heap */}
        <rect className="jf-vault__floor" x="0" y="560" width={W} height={H - 560} fill="url(#jf-vault-floor)" />
        <g className="jf-vault__heap">
          <path d={PIECES.chestLid} className="jf-vault__wood" />
          <circle cx={PIECES.chestGlow.x} cy={PIECES.chestGlow.y} r="80" fill="url(#jf-vault-glow)" />
          <path d={PIECES.chest} className="jf-vault__wood" />
          <path d={PIECES.chestRim} className="jf-vault__rim" />
          <path d={PIECES.goblet} className="jf-vault__gold jf-vault__gold--dim" />
          <path d={PIECES.crown} className="jf-vault__gold jf-vault__gold--warm" />
          <path d={PIECES.crownRim} className="jf-vault__rim" />
          {PILE.map((p, i) =>
            p.gem ? (
              <g key={i}>
                <path d={`M${p.cx} ${p.cy - p.r}L${p.cx + p.r * 0.8} ${p.cy - p.r * 0.2}L${p.cx} ${p.cy + p.r}L${p.cx - p.r * 0.8} ${p.cy - p.r * 0.2}Z`} className={`jf-vault__gem jf-vault__gem--${p.tone}`} />
                <path d={`M${p.cx - p.r * 0.5} ${p.cy - p.r * 0.45}L${p.cx} ${p.cy - p.r * 0.85}L${p.cx + p.r * 0.5} ${p.cy - p.r * 0.45}`} className="jf-vault__shine" />
              </g>
            ) : (
              <g key={i}>
                <ellipse cx={p.cx} cy={p.cy} rx={p.r} ry={p.r * 0.82} className={`jf-vault__gold jf-vault__gold--${p.tone}`} />
                <ellipse cx={p.cx} cy={p.cy + p.r * 0.05} rx={p.r * 0.55} ry={p.r * 0.42} className="jf-vault__rim" />
                {/* the light catches the top edge */}
                <path
                  d={`M${p.cx - p.r * 0.7} ${p.cy - p.r * 0.35}Q${p.cx} ${p.cy - p.r * 1.05} ${p.cx + p.r * 0.7} ${p.cy - p.r * 0.35}`}
                  className={`jf-vault__shine is-${p.tone}`}
                />
              </g>
            ),
          )}
        </g>
        <g className="jf-vault__glints" fill="#fff">
          {PILE.filter((p, i) => p.tone === 'lit' && i % 4 === 0).map((p, i) => (
            <path
              key={i}
              d={`M${p.cx} ${p.cy - p.r - 8}l2 7l7 2l-7 2l-2 7l-2 -7l-7 -2l7 -2Z`}
              style={{ animationDelay: `${(i * 0.61) % 4}s` }}
            />
          ))}
        </g>
      </svg>
      <button
        type="button"
        className="jf-vault__who"
        onClick={openThanks}
        aria-label="About the art: inspired by Hollow Knight"
      >
        <Guardian />
      </button>
      <button type="button" className="jf-vault__me" onClick={openMe} aria-label="Who's this? Say hi to Ammer">
        <img className="jf-vault__me-art" src={AMMER_ART} alt="" draggable="false" />
      </button>
    </div>
  );
}
