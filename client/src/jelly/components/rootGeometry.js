/**
 * Turns a simple path ("M x y C ... C ...", cubic segments only) into a
 * tapered, twisted root: a filled core ribbon with two fibres winding round
 * it, a highlight, and backswept thorns along its sides.
 */

const f = (n) => n.toFixed(1);

function parse(d) {
  const n = d.match(/-?\d*\.?\d+/g).map(Number);
  const segs = [];
  let x = n[0];
  let y = n[1];
  for (let i = 2; i + 5 < n.length; i += 6) {
    segs.push([x, y, n[i], n[i + 1], n[i + 2], n[i + 3], n[i + 4], n[i + 5]]);
    x = n[i + 4];
    y = n[i + 5];
  }
  return segs;
}

function bez([x0, y0, x1, y1, x2, y2, x3, y3], t) {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const e = t * t * t;
  return [a * x0 + b * x1 + c * x2 + e * x3, a * y0 + b * y1 + c * y2 + e * y3];
}

/** Points along the path with unit normals and arc length, t from 0 to 1. */
function sample(d, per = 28) {
  const segs = parse(d);
  const pts = [];
  segs.forEach((s, si) => {
    for (let i = si === 0 ? 0 : 1; i <= per; i += 1) {
      const [x, y] = bez(s, i / per);
      pts.push({ x, y });
    }
  });
  let len = 0;
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const n = Math.hypot(dx, dy) || 1;
    p.tx = dx / n;
    p.ty = dy / n;
    p.nx = -dy / n;
    p.ny = dx / n;
    if (i > 0) len += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y);
    p.s = len;
  });
  pts.forEach((p) => {
    p.t = len ? p.s / len : 0;
  });
  return { pts, len };
}

function ribbon(pts, width, offset = () => 0) {
  const L = [];
  const R = [];
  pts.forEach((p) => {
    const w = width(p) / 2;
    const o = offset(p);
    L.push(`${f(p.x + p.nx * (o + w))} ${f(p.y + p.ny * (o + w))}`);
    R.push(`${f(p.x + p.nx * (o - w))} ${f(p.y + p.ny * (o - w))}`);
  });
  return `M ${L.join(' L ')} L ${R.reverse().join(' L ')} Z`;
}

/**
 * @param d     the path
 * @param w0    width at the start
 * @param w1    width at the end
 * @param seed  varies the knots, twist and thorns
 * @param opts  { gap: px between thorns, thorn: thorn size multiplier }
 */
export function rootStrand(d, w0, w1, seed = 0, opts = {}) {
  const { pts, len } = sample(d);
  const turns = Math.max(1.2, len / 95);
  const knob = (p) => 1 + 0.13 * Math.sin(p.t * Math.PI * 6 + seed * 1.7) + 0.06 * Math.sin(p.t * Math.PI * 17 + seed);
  const W = (p) => (w1 + (w0 - w1) * (1 - p.t) ** 0.8) * knob(p);
  const ph = (p) => p.t * Math.PI * 2 * turns + seed;
  const off = (p) => W(p) * 0.2 * Math.sin(ph(p));

  const out = {
    edge: ribbon(pts, (p) => W(p) + 5),
    core: ribbon(pts, W),
    fibB: ribbon(pts, (p) => W(p) * (0.46 - 0.12 * Math.cos(ph(p))), (p) => -off(p)),
    fibA: ribbon(pts, (p) => W(p) * (0.46 + 0.12 * Math.cos(ph(p))), off),
    hi: ribbon(pts, (p) => Math.max(1, W(p) * 0.1), (p) => off(p) + W(p) * 0.16),
    thorns: [],
  };

  // Thorns every so often, alternating sides, swept back along the root.
  const gap = opts.gap ?? 34;
  let next = gap * (0.5 + ((seed * 7) % 5) / 10);
  let side = seed % 2 ? 1 : -1;
  pts.forEach((p) => {
    if (p.s < next || p.t > 0.94) return;
    next += gap * (0.8 + 0.4 * Math.abs(Math.sin(p.s + seed)));
    side = -side;
    const w = W(p) / 2;
    const bx = p.x + p.nx * w * side;
    const by = p.y + p.ny * w * side;
    const sz = opts.thorn ?? 1;
    const len2 = (7 + W(p) * 0.55) * sz;
    const base = Math.max(2.5 * sz, W(p) * 0.22);
    // Tip points out and back (against the direction the root grows).
    const tx = bx + p.nx * side * len2 - p.tx * len2 * 0.55;
    const ty = by + p.ny * side * len2 - p.ty * len2 * 0.55;
    const ax = bx + p.tx * base;
    const ay = by + p.ty * base;
    const cx = bx - p.tx * base;
    const cy = by - p.ty * base;
    const qx = (ax + tx) / 2 + p.nx * side * 2;
    const qy = (ay + ty) / 2 + p.ny * side * 2;
    out.thorns.push(`M ${f(ax)} ${f(ay)} Q ${f(qx)} ${f(qy)} ${f(tx)} ${f(ty)} L ${f(cx)} ${f(cy)} Z`);
  });
  return out;
}
