/**
 * Home backdrop: a faint, original gothic plaza at night. Big pillars and a
 * bridge on the left, a leaning jelly-drop monument left of centre, a group of
 * hooded statues holding a glowing orb right of centre, and tall iron gates
 * on the far right. Drawn in the page's ink colour at low opacity, so it
 * tints along with the colour cycle.
 */

const H = 900;

/** A spire with two small pinnacles at its shoulders. */
function spire(x, w, h) {
  const top = H - h;
  const shoulder = top + w * 1.6;
  const p = w * 0.32;
  return [
    `M${x - w / 2} ${H}V${shoulder}L${x} ${top}L${x + w / 2} ${shoulder}V${H}Z`,
    `M${x - w / 2 - p} ${H}V${shoulder + 70}L${x - w / 2 - p / 2} ${shoulder + 30}L${x - w / 2} ${shoulder + 70}V${H}Z`,
    `M${x + w / 2} ${H}V${shoulder + 70}L${x + w / 2 + p / 2} ${shoulder + 30}L${x + w / 2 + p} ${shoulder + 70}V${H}Z`,
  ].join('');
}

/** Distant spires, mostly behind the left half. */
const FAR = [
  [200, 40, 640],
  [290, 26, 470],
  [470, 54, 760],
  [560, 30, 520],
  [1090, 34, 560],
].map(([x, w, h]) => spire(x, w, h)).join('');

/* ---------- left: two big pillars joined by a bridge ---------- */
const PILLARS_FILL =
  // front pillar, running off the top of the screen
  'M26 900V0H128V900Z' +
  'M10 900V846H144V900Z' +
  'M16 846V826H138V846Z' +
  // back pillar with a flared capital
  'M318 900V182H396V900Z' +
  'M300 182L310 150H404L414 182Z' +
  'M306 900V860H408V900Z' +
  // the bridge between them
  'M128 392H318V414H128Z';
const PILLARS_LINE =
  // fluting
  'M52 0V820M77 0V820M102 0V820' +
  'M340 190V856M357 190V856M374 190V856' +
  // bands
  'M26 290H128M26 312H128M318 520H396' +
  // arch under the bridge, and its little balusters
  'M128 414Q223 520 318 414' +
  'M146 392V360M170 392V360M194 392V360M218 392V360M242 392V360M266 392V360M290 392V360M128 360H318';

/* ---------- left of centre: a leaning monument with a jelly-drop top ---------- */
const LEAN_FILL =
  'M600 900V300H684V900Z' +
  'M584 300H700L688 276H596Z' +
  // the jelly drop on top, with a hollow inside
  'M642 70C596 150 584 214 600 246C612 272 672 272 684 246C700 214 688 150 642 70Z' +
  'M642 150C624 184 622 212 630 226C636 236 648 236 654 226C662 212 660 184 642 150Z';
const LEAN_LINE = 'M600 420H684M600 444H684M600 610H684M600 790H684M622 470L640 520L630 560M662 650L650 700';

/* ---------- right of centre: hooded statues on a stepped plinth ---------- */
const STATUES_FILL =
  // plinth
  'M800 900V800H824V770H1076V800H1100V900Z' +
  'M846 770V744H1054V770Z' +
  // centre figure: robe and hood
  'M884 744Q892 610 918 540Q934 500 950 492Q966 500 982 540Q1008 610 1016 744Z' +
  'M950 404C922 408 916 452 930 478Q950 496 970 478C984 452 978 408 950 404Z' +
  // left and right figures, smaller, turned in
  'M836 770Q840 690 858 652Q868 632 880 640Q892 676 896 770Z' +
  'M862 594C844 598 842 626 852 642Q866 652 878 640C886 624 880 596 862 594Z' +
  'M1004 770Q1008 676 1020 640Q1032 632 1042 652Q1060 690 1064 770Z' +
  'M1038 594C1020 596 1014 624 1022 640Q1034 652 1048 642C1058 626 1056 598 1038 594Z';
const STATUES_LINE =
  'M918 560Q950 580 982 560M906 640Q950 664 994 640' +
  // arms cupping the orb
  'M924 560Q930 530 946 524M976 560Q970 530 954 524' +
  'M850 700Q866 712 884 700M1016 700Q1034 712 1050 700';

/* ---------- far right: tall iron gates ---------- */
const GATE_L = 1166;
const GATE_R = 1440;
const GATE_C = (GATE_L + GATE_R) / 2;
const GATE_SPRING = 430;
const GATE_RISE = 250;
const archY = (x) => GATE_SPRING - GATE_RISE * Math.sqrt(Math.max(0, 1 - ((x - GATE_C) / ((GATE_R - GATE_L) / 2)) ** 2));

const GATE_FILL =
  // stone posts either side
  `M${GATE_L - 34} 900V${GATE_SPRING - 30}H${GATE_L}V900Z` +
  `M${GATE_L - 44} ${GATE_SPRING - 30}L${GATE_L - 17} ${GATE_SPRING - 90}L${GATE_L + 10} ${GATE_SPRING - 30}Z`;
const GATE_LINE = (() => {
  // the arch frame
  let d = `M${GATE_L} 900V${GATE_SPRING}`;
  for (let x = GATE_L; x <= GATE_R; x += 6) d += `L${x} ${archY(x).toFixed(1)}`;
  d += `M${GATE_L + 14} 900V${GATE_SPRING}`;
  // bars with spear tips under the arch
  for (let x = GATE_L + 24; x < GATE_R - 6; x += 20) {
    const top = archY(x) + 22;
    d += `M${x} 900V${top.toFixed(1)}M${x - 5} ${(top + 12).toFixed(1)}L${x} ${(top - 6).toFixed(1)}L${x + 5} ${(top + 12).toFixed(1)}`;
  }
  // rails, the seam between the two leaves, and tracery rings
  d += `M${GATE_L} 560H${GATE_R}M${GATE_L} 578H${GATE_R}M${GATE_L} 760H${GATE_R}M${GATE_C} 900V${archY(GATE_C)}`;
  const ring = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0`;
  d += ring(GATE_C, 300, 44) + ring(GATE_C, 300, 24) + ring(GATE_C - 70, 380, 22) + ring(GATE_C + 70, 380, 22);
  d += ring(GATE_C - 70, 668, 30) + ring(GATE_C + 70, 668, 30);
  // spikes on the crown
  for (let k = -3; k <= 3; k += 1) {
    const x = GATE_C + k * 22;
    const y = archY(x);
    d += `M${x} ${y.toFixed(1)}V${(y - 26 + Math.abs(k) * 4).toFixed(1)}`;
  }
  return d;
})();

/* ---------- front: balcony railing and a lamp post ---------- */
const RAIL = (() => {
  let d = 'M0 772Q380 784 760 806M0 790Q380 802 760 824';
  for (let x = 14; x < 760; x += 34) {
    const y = 790 + (x / 760) * 18;
    d += `M${x} ${y}V${H}`;
  }
  for (let x = 31; x < 740; x += 68) {
    const y = 812 + (x / 760) * 18;
    d += `M${x - 9} ${y}a9 9 0 1 1 18 0a9 9 0 1 1 -18 0`;
  }
  return d;
})();

const LAMP =
  'M212 776V420M200 776H224M204 440H220' +
  'M212 470C190 470 170 486 166 512M212 470C234 470 254 486 258 512' +
  'M166 512C160 500 152 498 146 504M258 512C264 500 272 498 278 504' +
  'M212 420C204 404 220 396 212 380';

export default function CityShadows() {
  return (
    <div className="jf-city" aria-hidden="true">
      <svg viewBox={`0 0 1440 ${H}`} preserveAspectRatio="xMidYMax slice" focusable="false">
        <defs>
          <linearGradient id="jf-city-shaft" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="jf-city-glow">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.9" />
            <stop offset="35%" stopColor="#fff" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* a soft shaft of light from above, onto the statues */}
        <path className="jf-city__shaft" d="M640 0H980L1180 900H560Z" fill="url(#jf-city-shaft)" />

        <path className="jf-city__far" d={FAR} fill="currentColor" />

        {/* the big shapes, filled faintly, with their details drawn on top */}
        <g className="jf-city__mass" fill="currentColor">
          <path d={PILLARS_FILL} />
          <path d={LEAN_FILL} fillRule="evenodd" transform="rotate(22 642 900)" />
          <path d={STATUES_FILL} />
          <path d={GATE_FILL} />
        </g>
        <g className="jf-city__mid" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d={PILLARS_LINE} />
          <path d={LEAN_LINE} transform="rotate(22 642 900)" />
          <path d={STATUES_LINE} />
          <path d={GATE_LINE} />
        </g>

        <g className="jf-city__near" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d={RAIL} strokeWidth="4" />
          <path d={LAMP} strokeWidth="6" />
        </g>
        <g className="jf-city__lights">
          <circle cx="166" cy="524" r="44" fill="url(#jf-city-glow)" />
          <circle cx="258" cy="524" r="44" fill="url(#jf-city-glow)" />
          <circle cx="950" cy="536" r="70" fill="url(#jf-city-glow)" />
          <circle cx="166" cy="524" r="9" fill="#fff" />
          <circle cx="258" cy="524" r="9" fill="#fff" />
          <circle cx="950" cy="536" r="14" fill="#fff" />
        </g>
      </svg>
    </div>
  );
}
