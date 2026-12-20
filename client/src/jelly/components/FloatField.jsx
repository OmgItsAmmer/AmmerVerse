import { useEffect, useRef, useState } from 'react';
import { store, useStore, runtime, TRAP_KIND } from '../state/store.js';
import { CATEGORY_IDS, CATEGORY_PIECES, deckFor, pieceInfo } from '../data/roles.js';
import Buddy from './Buddy.jsx';
import { rootStrand } from './rootGeometry.js';

const selectModules = (s) => s.hero.modules;
const selectZone = (s) => s.zone;
const selectFocus = (s) => s.focusPiece;

/** Things the floating jellies keep clear of (name, big jelly, nav, buttons). */
const OBSTACLES = ['.jf-name', '.jf-anchor--corner', '.jf-guide.is-out', '.jf-merge-fab', '.jf-sorter.is-out'];

const rand = (a, b) => a + Math.random() * (b - a);
const NONE = [];

/** Tidy targets: staggered vertical columns down the middle, not a list. */
function sortedTargets(n, W, H) {
  const cols = n <= 3 ? 1 : n <= 6 ? 2 : 3;
  const rows = Math.ceil(n / cols);
  const top = Math.max(150, H * 0.2);
  const bottom = H - Math.max(110, H * 0.14);
  const cellH = (bottom - top) / rows;
  const colGap = Math.min(230, W * 0.15);
  const sway = Math.min(56, W * 0.035);
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    return {
      x: W * 0.5 + (col - (cols - 1) / 2) * colGap + (row % 2 ? sway : -sway),
      y: top + cellH * (row + 0.5),
    };
  });
}

/**
 * Pinned places for everything set free from a trap on Home: spread across
 * the screen (as wide as Work's columns), in the open space below the name
 * (or above it, if that is bigger), staggered a little. Never over the name.
 */
function pinSlots(n, W, H, cell, name) {
  const top0 = 96 + cell * 0.45;
  const bottom0 = H - 64 - cell * 0.5;
  const below = name ? { top: name.b + cell * 0.6, bottom: bottom0 } : { top: top0, bottom: bottom0 };
  const above = name ? { top: top0, bottom: name.t - cell * 0.6 } : below;
  const band = below.bottom - below.top >= above.bottom - above.top ? below : above;
  const bandH = Math.max(0, band.bottom - band.top);
  const narrow = W < 700;
  const spanW = W * (narrow ? 0.94 : 0.8);
  // As many rows as the band holds without crowding, at least enough to fit the width.
  let rows = Math.max(1, Math.ceil((n * cell) / spanW));
  while (rows < n && bandH / (rows + 1) >= cell * 0.95 && Math.ceil(n / (rows + 1)) * cell * 1.3 > spanW * 0.6) rows += 1;
  const cols = Math.ceil(n / rows);
  const rowH = rows > 1 ? Math.max(cell * 0.85, bandH / (rows - 1 || 1)) : 0;
  const usedH = rows > 1 ? Math.min(bandH, rowH * (rows - 1)) : 0;
  const cy = (band.top + band.bottom) / 2;
  const out = [];
  for (let r = 0; r < rows; r += 1) {
    const count = Math.min(cols, n - r * cols);
    const step = count > 1 ? spanW / (cols - 1 || 1) : 0;
    for (let c = 0; c < count; c += 1) {
      out.push({
        x: W / 2 + (c - (count - 1) / 2) * Math.min(step, spanW / Math.max(1, count - 1)),
        y: cy + (rows > 1 ? (r / (rows - 1) - 0.5) * usedH : 0) + (c % 2 ? 1 : -1) * cell * 0.12,
      });
    }
  }
  return out;
}

/**
 * Work's Easter egg: one column per category. The category sits at the
 * bottom, held to the floor by silk; its projects stack above it, each hung
 * on silk that comes up out of the one below, and the top one's silk runs
 * off the top of the screen. Columns keep clear of the big name if they can.
 * Returns piece id -> { x, y, below: [ids], top }.
 */
function workColumns(W, H, cell, name) {
  const out = new Map();
  const catY = H - Math.max(64, cell * 0.5);
  const topY = 64 + cell * 0.45;
  const span = Math.max(cell, catY - topY);
  const maxRows = Math.max(1, Math.floor(span / (cell * 0.84)));
  const step = cell * 0.86;
  const cols = CATEGORY_IDS.map((id) => {
    const list = CATEGORY_PIECES[id].projects;
    const wide = Math.min(3, Math.ceil(list.length / maxRows));
    return { id, list, wide, width: wide * step };
  });
  const gap = cell * 0.3;
  const widthOf = (group) => group.reduce((a, c) => a + c.width, 0) + gap * Math.max(0, group.length - 1);
  // Lay the columns out left to right, from x0, squeezed by k if they must.
  const place = (group, x0, k) => {
    let x = x0;
    group.forEach((c) => {
      c.cx = x + (c.width * k) / 2;
      c.k = k;
      x += (c.width + gap) * k;
    });
  };
  const half = Math.ceil(cols.length / 2);
  const left = cols.slice(0, half);
  const right = cols.slice(half);
  const roomL = name ? name.l - 24 - 12 : 0;
  const roomR = name ? W - 12 - (name.r + 24) : 0;
  if (name && W >= 700 && widthOf(left) <= roomL && widthOf(right) <= roomR) {
    place(left, name.l - 24 - widthOf(left), 1);
    place(right, name.r + 24, 1);
  } else {
    const total = widthOf(cols);
    const k = Math.min(1, (W * 0.96) / total);
    place(cols, (W - total * k) / 2, k);
  }
  cols.forEach((c) => {
    out.set(c.id, { x: c.cx, y: catY, below: [], top: false, cat: true });
    const rows = Math.ceil(c.list.length / c.wide);
    const rowH = Math.min(cell * 0.92, span / rows);
    let prev = [{ id: c.id, x: c.cx }];
    for (let r = 0; r < rows; r += 1) {
      const items = c.list.slice(r * c.wide, (r + 1) * c.wide);
      const row = items.map((id, j) => ({ id, x: c.cx + (j - (items.length - 1) / 2) * step * c.k + (r % 2 ? 8 : -8) }));
      row.forEach((it, j) => {
        // Hung from whatever is nearest below (both, if it sits between two).
        let below = prev.length > 1 && row.length === 1 ? prev.map((q) => q.id) : [prev.reduce((a, q) => (Math.abs(q.x - it.x) < Math.abs(a.x - it.x) ? q : a)).id];
        if (below.length > 2) below = below.slice(0, 2);
        out.set(it.id, { x: it.x, y: catY - (r + 1) * rowH + (j % 2 ? 6 : -6), below, top: r === rows - 1 });
      });
      prev = row;
    }
  });
  return out;
}

/** Phones are too narrow for every column of Work at once. */
const PHONE_W = 700;
const isPhoneWork = (zone, W) => zone === 'work' && W < PHONE_W;

/**
 * Work on a phone: the categories sit in two rows at the bottom, and only the
 * picked category's projects hang above them, two to a row.
 */
function workPhone(W, H, cell, name, cat) {
  const out = new Map();
  const row2Y = H - Math.max(42, cell * 0.3);
  const row1Y = row2Y - Math.max(58, cell * 0.42);
  const first = CATEGORY_IDS.slice(0, 3);
  const second = CATEGORY_IDS.slice(3);
  first.forEach((id, i) => out.set(id, { x: (W * (1 + 2 * i)) / (2 * first.length), y: row1Y, below: [], top: false, cat: true }));
  second.forEach((id, i) => out.set(id, { x: (W * (1 + 2 * i)) / (2 * second.length), y: row2Y, below: [], top: false, cat: true }));
  const list = CATEGORY_PIECES[cat]?.projects ?? [];
  const cols = list.length > 1 ? 2 : 1;
  const rows = Math.ceil(list.length / cols);
  // Kept above the Back / Next guides that stand in the lower corners.
  const lowest = Math.min(row1Y - cell * 0.85, H * 0.55);
  const highest = (name ? name.b : 60) + 20 + cell * 0.3;
  const rowH = rows > 1 ? Math.min(cell * 0.95, (lowest - highest) / (rows - 1)) : 0;
  const rowsOf = Array.from({ length: rows }, (_, r) => {
    const items = list.slice(r * cols, (r + 1) * cols);
    return items.map((id, j) => ({ id, x: items.length === 1 ? W / 2 : W * (j ? 0.68 : 0.32) }));
  });
  let prev = [{ id: cat, x: out.get(cat)?.x ?? W / 2 }];
  rowsOf.forEach((row, r) => {
    const above = rowsOf[r + 1] ?? [];
    row.forEach((it, j) => {
      const below = [prev.reduce((a, q) => (Math.abs(q.x - it.x) < Math.abs(a.x - it.x) ? q : a)).id];
      // Nothing hangs right above it: silk from the top of the screen holds it.
      const top = !above.some((q) => Math.abs(q.x - it.x) < W * 0.1);
      out.set(it.id, { x: it.x, y: lowest - r * rowH + (j % 2 ? 6 : -6), below, top });
    });
    prev = row;
  });
  return out;
}

/** Work's tethers for one piece, from its place in the columns. */
function columnTethers(info, i) {
  const list = [];
  if (info.cat) {
    [-1, 1].forEach((side, k) => list.push({ src: 'bottom', top: false, anchor: info.x + side * (30 + hash(i, k) * 30), ox: side * 0.26, delay: k * 70, phase: hash(i, k + 3) * 6 }));
    return list;
  }
  if (info.below.length === 1) {
    [-1, 1].forEach((side, k) => list.push({ src: info.below[0], top: false, sox: side * 0.2, ox: side * 0.22, delay: k * 70, phase: hash(i, k + 5) * 6 }));
  } else {
    info.below.forEach((id, k) => list.push({ src: id, top: false, sox: 0, ox: k ? 0.24 : -0.24, delay: k * 70, phase: hash(i, k + 7) * 6 }));
  }
  if (info.top) {
    [-1, 1].forEach((side, k) => list.push({ src: 'top', top: true, anchor: info.x + side * (24 + hash(i, k + 9) * 50), ox: side * 0.24, delay: 120 + k * 70, phase: hash(i, k + 11) * 6 }));
  }
  return list;
}

/**
 * Home: jelly #1 (the profile picture) sits in the middle, below the name;
 * the rest sit beside it, alternating right and left.
 */
function heroSlots(n, W, H, cell, name) {
  const mid = pinSlots(1, W, H, cell, name)[0];
  const narrow = W < 700;
  const out = [mid];
  for (let i = 1; i < n; i += 1) {
    const side = i % 2 ? 1 : -1;
    const rank = Math.ceil(i / 2);
    // Phones: tucked in under #1, clear of the guides on the edges.
    const dx = narrow ? W * 0.2 * rank : cell * 1.15 * rank;
    out.push({
      x: Math.min(W - 60, Math.max(60, mid.x + side * dx)),
      y: mid.y + (narrow ? cell * 0.92 : cell * 0.12 * (rank % 2 ? 1 : -1)),
    });
  }
  return out;
}

const SHOOT_MS = 320;
const SVG = 'http://www.w3.org/2000/svg';
// A small deterministic shuffle per slot, so the tethers look hand-placed.
const hash = (i, k) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** 2 or 3 tethers for the piece in slot i: some from the top, some from the bottom. */
function makeTethers(i) {
  const up = hash(i, 1) < 0.5 ? 1 : 2;
  const down = up === 2 ? 1 : 1 + (hash(i, 2) < 0.5 ? 1 : 0);
  const list = [];
  for (let k = 0; k < up; k += 1) {
    const spread = up === 1 ? 0 : k ? 1 : -1;
    list.push({ top: true, ox: spread * 0.28 + (hash(i, k + 3) - 0.5) * 0.1, ax: spread * (50 + hash(i, k + 5) * 90) + (hash(i, k + 7) - 0.5) * 60, delay: k * 70, phase: hash(i, k + 9) * 6 });
  }
  for (let k = 0; k < down; k += 1) {
    const spread = down === 1 ? 0 : k ? 1 : -1;
    list.push({ top: false, ox: spread * 0.26 + (hash(i, k + 11) - 0.5) * 0.1, ax: spread * (40 + hash(i, k + 13) * 80) + (hash(i, k + 15) - 0.5) * 50, delay: 90 + k * 70, phase: hash(i, k + 17) * 6 });
  }
  return list;
}

// One decimal, and never "-0.0": a sign flip on a settled value would
// count as a change and rebuild the shape every frame.
const f1 = (n) => (Math.abs(n) < 0.05 ? '0.0' : n.toFixed(1));

const ring = (x, y, r) => `M ${f1(x - r)} ${f1(y)} a ${r} ${r} 0 1 0 ${f1(r * 2)} 0 a ${r} ${r} 0 1 0 ${f1(-r * 2)} 0 `;

/**
 * A silk line, spider style: a main thread with finer strands that split
 * off and rejoin it, beads of dew along it, and a little patch of orb web
 * gluing it to the piece. Returns d for [main, fine, web, dew].
 */
function silkPaths(ax, ay, px, py, wob, seed) {
  const dx = px - ax;
  const dy = py - ay;
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L;
  const uy = dy / L;
  const nx = -uy;
  const ny = ux;
  const at = (t, off) => [ax + dx * t + nx * off, ay + dy * t + ny * off];
  const sag = wob * 1;
  const mid = at(0.5, sag);
  const main = `M ${f1(ax)} ${f1(ay)} Q ${f1(mid[0])} ${f1(mid[1])} ${f1(px)} ${f1(py)}`;
  // Finer strands bowing out to either side and back.
  let fine = '';
  [-1, 1].forEach((side, i) => {
    const bow = side * (4 + 3 * Math.sin(seed + i)) + sag * 0.8;
    const s0 = at(0.12 + 0.08 * i, 0);
    const c = at(0.45 + 0.1 * i, bow * 2);
    const e = at(0.85 - 0.05 * i, 0);
    fine += `M ${f1(s0[0])} ${f1(s0[1])} Q ${f1(c[0])} ${f1(c[1])} ${f1(e[0])} ${f1(e[1])} `;
  });
  // The orb-web patch: spokes fanning on through the anchor point, with
  // sticky spiral threads across them.
  let web = '';
  const spokes = 6;
  const R = 22;
  const ends = [];
  for (let k = 0; k < spokes; k += 1) {
    const a = Math.atan2(uy, ux) + (k / (spokes - 1) - 0.5) * 2.2;
    const len = R * (0.75 + 0.25 * Math.abs(Math.sin(seed * 3 + k)));
    ends.push([Math.cos(a), Math.sin(a), len]);
    web += `M ${f1(px)} ${f1(py)} L ${f1(px + Math.cos(a) * len)} ${f1(py + Math.sin(a) * len)} `;
  }
  [0.4, 0.7, 0.95].forEach((r) => {
    web += `M ${ends.map(([cx, cy, len]) => `${f1(px + cx * len * r)} ${f1(py + cy * len * r)}`).join(' L ')} `;
  });
  // Where it is anchored, a few strands splay out too.
  for (let k = -1; k <= 1; k += 1) {
    const e = [ax + (ux * 26 + nx * k * 12), ay + (uy * 26 + ny * k * 12)];
    web += `M ${f1(ax)} ${f1(ay)} L ${f1(e[0])} ${f1(e[1])} `;
  }
  // Dew drops.
  let dew = '';
  [0.22, 0.41, 0.63, 0.79].forEach((t, k) => {
    const w = sag * Math.sin(t * Math.PI);
    const [x, y] = at(t, w);
    dew += ring(x, y, 1.6 + ((k + Math.round(seed)) % 3) * 0.6);
  });
  return [main, fine, web, dew];
}

/** The trap's own root, stretched from its anchor to where it grips the piece. */
function rootPaths(ax, ay, px, py, top, wob, seed) {
  const dx = px - ax;
  const dy = py - ay;
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L;
  const ny = dx / L;
  const bend = (top ? 1 : -1) * Math.min(26, L * 0.08) + wob;
  const c1 = [ax + dx * 0.33 + nx * bend, ay + dy * 0.33 + ny * bend];
  const c2 = [ax + dx * 0.66 - nx * bend * 0.6, ay + dy * 0.66 - ny * bend * 0.6];
  // Curls round the piece where it grabs it.
  const s = top ? 1 : -1;
  const d = `M ${f1(ax)} ${f1(ay)} C ${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(px)} ${f1(py)} C ${f1(px + 18)} ${f1(py + s * 2)} ${f1(px + 24)} ${f1(py + s * 18)} ${f1(px + 10)} ${f1(py + s * 28)}`;
  // A bit slimmer than the trap's roots, with fewer thorns.
  // A bit slimmer than the trap's roots, with fewer thorns.
  const r = rootStrand(d, 13, 4, Math.round(seed * 10), { gap: 64, thorn: 0.85 });
  return [r.edge, r.core, r.fibB, r.fibA, r.hi, r.thorns.join(' ')];
}

/**
 * Whatever comes out of the jelly lives here as small jellies of its own:
 * they drift, shove each other aside, stretch when they move fast, and can
 * be flung, focused, or dropped back into the big jelly.
 */
export default function FloatField({ zone, render, label, empty }) {
  const modules = useStore(selectModules);
  const active = useStore(selectZone) === zone;
  const focus = useStore(selectFocus);
  const items = active ? modules : NONE;
  const [ghosts, setGhosts] = useState([]);
  const [sorted, setSorted] = useState(false);
  const [happy, setHappy] = useState(false);
  const field = useRef(null);
  const webs = useRef(null);
  const pinned = useStore((s) => s.zone === zone && Boolean(TRAP_KIND[s.zone]) && s.trapOpen);
  const workCat = useStore((s) => s.workCat) ?? CATEGORY_IDS[0];
  const layoutKey = useRef(null);
  const bodies = useRef(new Map());
  const buddy = useRef(null);
  const prev = useRef(items);
  const live = useRef({ sorted, focus, items, pinned, workCat });
  live.current = { sorted, focus, items, pinned, workCat };

  // New piece: the mess is back. Gone piece: let it fly home first.
  useEffect(() => {
    const before = prev.current;
    prev.current = items;
    if (items.length > before.length) setSorted(false);
    const gone = before.filter((m) => !items.some((n) => n.id === m.id));
    if (!gone.length) return undefined;
    gone.forEach((m) => {
      const b = bodies.current.get(m.id);
      if (b) {
        b.leaving = true;
      }
    });
    if (gone.some((m) => m.id === store.getState().focusPiece)) store.setState({ focusPiece: null });
    setGhosts((g) => [...g, ...gone.filter((m) => bodies.current.has(m.id))]);
    const t = setTimeout(() => {
      gone.forEach((m) => bodies.current.delete(m.id));
      setGhosts((g) => g.filter((x) => !gone.some((m) => m.id === x.id)));
    }, 650);
    return () => clearTimeout(t);
  }, [items]);

  // Esc lets go of a focused piece.
  useEffect(() => {
    if (!focus || !active) return undefined;
    const onKey = (e) => e.key === 'Escape' && store.setState({ focusPiece: null });
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focus, active]);

  // The physics loop, only while this screen is on.
  useEffect(() => {
    if (!active) return undefined;
    let raf = 0;
    let last = performance.now();
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const f = field.current;
      if (!f) return;
      if (!bodies.current.size) {
        webs.current?.replaceChildren();
        if (zone === 'hero') runtime.pfp = null;
        return;
      }
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      const t = now / 1000;
      const reduced = runtime.reducedMotion;
      const W = f.clientWidth;
      const H = f.clientHeight;
      const fr = f.getBoundingClientRect();
      const jx = runtime.jellyScreen.x - fr.left;
      const jy = runtime.jellyScreen.y - fr.top;
      const obstacles = [];
      for (const sel of OBSTACLES) {
        const el = f.parentElement.querySelector(sel) ?? document.querySelector(sel);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.width) obstacles.push({ l: r.left - fr.left - 14, t: r.top - fr.top - 14, r: r.right - fr.left + 14, b: r.bottom - fr.top + 14 });
      }
      const { sorted: isSorted, focus: focusId, items: order, pinned: isPinned, workCat: cat } = live.current;
      const all = [...bodies.current.values()];
      // Read sizes first, then write transforms: no layout thrash.
      all.forEach((b) => {
        if (!b.el) return;
        b.w = b.el.offsetWidth;
        b.h = b.el.offsetHeight;
        b.rad = Math.max(b.w, b.h) * 0.5;
        // Opening or closing swaps the content in one frame. Start from the
        // old size and let a spring carry it to the new one, so it grows
        // and settles instead of jumping.
        // (Only between two real sizes: a 0 would make NaN, and the browser
        // drops a transform with NaN in it, freezing the piece in place.)
        const sized = b.w > 0 && b.h > 0;
        if (sized && b.lastW > 0 && b.lastH > 0 && !b.leaving && !reduced && (Math.abs(b.w - b.lastW) > 8 || Math.abs(b.h - b.lastH) > 8)) {
          b.fsx = Math.min(4, Math.max(0.25, (b.fsx ?? 1) * (b.lastW / b.w)));
          b.fsy = Math.min(4, Math.max(0.25, (b.fsy ?? 1) * (b.lastH / b.h)));
        }
        if (sized) {
          b.lastW = b.w;
          b.lastH = b.h;
        }
        // Its everyday size, not the opened card (which takes a moment to
        // shrink back after closing): the pinned layout is spaced by this.
        if (b.id === focusId) b.unfocusAt = now;
        else if (!b.leaving && now - (b.unfocusAt ?? -1e9) > 900) {
          b.restW = b.w;
          b.restH = b.h;
        }
      });
      const resting = order.map((m) => bodies.current.get(m.id)).filter((b) => b && !b.leaving && b.id !== focusId);
      const targets = isSorted && !isPinned ? sortedTargets(resting.length, W, H) : null;
      const target = new Map();
      if (targets) resting.forEach((b, i) => target.set(b, targets[i]));
      // Set free from a trap: each piece has its own fixed slot in the pattern.
      if (isPinned) {
        const deck = deckFor(zone);
        const nameEl = f.parentElement.querySelector('.jf-name');
        const nr = nameEl?.getBoundingClientRect();
        const name = nr?.width ? { t: nr.top - fr.top, b: nr.bottom - fr.top, l: nr.left - fr.left, r: nr.right - fr.left } : null;
        // Spaced by every piece's closed size, the opened one too, so the
        // others stay put while one is open.
        const cell = Math.max(110, ...all.filter((b) => !b.leaving).map((b) => Math.max(b.restW ?? 0, b.restH ?? 0))) + 20;
        const phone = isPhoneWork(zone, W);
        // Picking another category on a phone (or turning it sideways) moves
        // pieces to new places: let go and catch them again, fresh silk.
        const key = phone ? `phone:${cat}` : 'wide';
        if (layoutKey.current !== null && layoutKey.current !== key) {
          all.forEach((b) => {
            b.pinAt = 0;
            b.tethers = null;
            b.restored = false;
            b.born = Math.min(b.born, now - 600);
          });
        }
        layoutKey.current = key;
        const shownIds = phone ? new Set([...CATEGORY_IDS, ...(CATEGORY_PIECES[cat]?.projects ?? [])]) : null;
        const columns = zone === 'work' ? (phone ? workPhone(W, H, cell, name, cat) : workColumns(W, H, cell, name)) : null;
        const slots = columns ? null : zone === 'hero' ? heroSlots(deck.length, W, H, cell, name) : pinSlots(deck.length, W, H, cell, name);
        resting.forEach((b) => {
          const i = Math.max(0, deck.indexOf(b.roleId));
          // On a phone, projects of other categories tuck away into their category.
          b.tucked = Boolean(shownIds && !shownIds.has(b.roleId));
          if (b.tucked) {
            const home = columns.get(CATEGORY_IDS.find((c) => CATEGORY_PIECES[c].projects.includes(b.roleId))) ?? { x: W / 2, y: H };
            target.set(b, home);
            b.tx = home.x;
            b.ty = home.y;
            b.pinAt = b.pinAt || now;
            b.tethers = null;
            return;
          }
          const info = columns?.get(b.roleId);
          const slot = info ?? slots?.[i] ?? { x: W / 2, y: H / 2 };
          b.slot = i;
          b.tx = slot.x;
          b.ty = slot.y;
          target.set(b, slot);
          const there = Math.hypot(b.x - slot.x, b.y - slot.y) < 40;
          if (b.restored && !b.pinAt) {
            // Already caught on an earlier visit: in place, tethers already set.
            b.x = slot.x;
            b.y = slot.y;
            b.vx = 0;
            b.vy = 0;
            b.g = 1;
            b.gv = 0;
          }
          if (!b.pinAt && (b.restored || (there && now - b.born > 600) || now - b.born > 1300 || reduced)) {
            b.pinAt = b.restored ? now - 5000 : now;
            const list = info
              ? columnTethers(info, i)
              : makeTethers(i).map((x) => ({ ...x, src: x.top ? 'top' : 'bottom', anchor: slot.x + x.ax }));
            // Screen anchors are kept relative to the piece's slot, so they
            // follow the layout (resizes, coming back to the screen) instead
            // of staying where they were first shot from.
            b.tethers = list.map((x) => ({
              ...x,
              rel: x.rel ?? (x.anchor !== undefined ? x.anchor - slot.x : 0),
              wob: 0,
              caught: b.restored || undefined,
            }));
          }
        });
      }

      for (const b of all) {
        let fx = 0;
        let fy = 0;
        let k = 0;
        let tx = 0;
        let ty = 0;
        if (b.leaving) {
          k = 70;
          tx = jx;
          ty = jy;
        } else if (b.id === focusId) {
          k = 60;
          tx = W / 2;
          ty = H / 2 + 10;
        } else if (target.has(b)) {
          // Pinned: flies to its slot, then the tethers hold it rigidly.
          // Just closed: glide home first, then lock back into place.
          const back = now - (b.unfocusAt ?? -1e9) < 900;
          k = isPinned ? (back ? 70 : b.pinAt ? 320 : 30) : 48;
          if (back) b.easeBack = true;
          tx = target.get(b).x;
          ty = target.get(b).y;
        } else {
          // Each piece has its own loose spot in the open space, so they
          // spread across the screen instead of huddling by the jelly.
          k = 1.6;
          tx = b.home.x * W;
          ty = b.home.y * H;
          if (!reduced) {
            fx += Math.sin(t * 0.37 + b.seed) * 26;
            fy += Math.cos(t * 0.31 + b.seed * 1.7) * 26;
          }
        }
        if (k) {
          fx += k * (tx - b.x);
          fy += k * (ty - b.y);
        }
        b.fx = fx;
        b.fy = fy;
        // Close to critically damped when opening or closing: one soft overshoot, no bouncing.
        const calm = b.id === focusId || b.easeBack;
        b.easeBack = false;
        b.damp = b.leaving ? 10 : calm ? 14 : k > 200 ? 22 : k > 2 ? 7.5 : 2.4;
        // Size rides its own spring: squeezes out with an overshoot, and
        // melts smoothly on the way home.
        const want = b.leaving || b.tucked ? 0 : 1;
        const gk = b.leaving ? 90 : 160;
        const gc = b.leaving ? 16 : 11;
        b.gv += (gk * (want - b.g) - gc * b.gv) * dt;
        b.g = Math.max(0, b.g + b.gv * dt);
        // The open/close size spring (see the size read above).
        if (b.fsx !== undefined) {
          b.fvx = (b.fvx ?? 0) + (170 * (1 - b.fsx) - 21 * b.fvx) * dt;
          b.fvy = (b.fvy ?? 0) + (150 * (1 - b.fsy) - 19 * b.fvy) * dt;
          b.fsx += b.fvx * dt;
          b.fsy += b.fvy * dt;
          const settled = Math.abs(1 - b.fsx) + Math.abs(1 - b.fsy) + Math.abs(b.fvx) * 0.01 + Math.abs(b.fvy) * 0.01 < 0.002;
          if (settled || !Number.isFinite(b.fsx + b.fsy + b.fvx + b.fvy)) {
            b.fsx = undefined;
            b.fsy = undefined;
            b.fvx = 0;
            b.fvy = 0;
          }
        }
      }

      // Soft bodies shove each other apart; a focused one barely moves.
      const solid = all.filter((b) => !b.leaving && !b.pinAt);
      for (let i = 0; i < solid.length; i += 1) {
        for (let j = i + 1; j < solid.length; j += 1) {
          const a = solid[i];
          const c = solid[j];
          let dx = c.x - a.x;
          let dy = c.y - a.y;
          let d = Math.hypot(dx, dy);
          const min = (a.rad + c.rad) * 0.86 + 10;
          if (d >= min) continue;
          if (d < 0.01) {
            dx = rand(-1, 1);
            dy = rand(-1, 1);
            d = Math.hypot(dx, dy);
          }
          const push = (min - d) * 34;
          const nx = dx / d;
          const ny = dy / d;
          const wa = a.id === focusId || a.drag ? 0.1 : 1;
          const wc = c.id === focusId || c.drag ? 0.1 : 1;
          a.fx -= nx * push * wa;
          a.fy -= ny * push * wa;
          c.fx += nx * push * wc;
          c.fy += ny * push * wc;
        }
      }

      for (const b of all) {
        if (!b.el) continue;
        const hw = b.w / 2;
        const hh = b.h / 2;
        if (!b.leaving && !b.drag) {
          // Walls.
          const pad = 10;
          if (b.x - hw < pad) b.fx += (pad - (b.x - hw)) * 60;
          if (b.x + hw > W - pad) b.fx -= (b.x + hw - (W - pad)) * 60;
          if (b.y - hh < pad) b.fy += (pad - (b.y - hh)) * 60;
          if (b.y + hh > H - pad) b.fy -= (b.y + hh - (H - pad)) * 60;
          // Obstacles (skipped while it is still squeezing out of the jelly).
          if (now - b.born > 450) {
            const rr = Math.min(hw, hh) * 0.9;
            for (const o of obstacles) {
              const px = Math.max(o.l, Math.min(b.x, o.r));
              const py = Math.max(o.t, Math.min(b.y, o.b));
              let dx = b.x - px;
              let dy = b.y - py;
              let d = Math.hypot(dx, dy);
              if (d >= rr) continue;
              if (d < 0.01) {
                // Centre inside the box: head for the nearest free side.
                dx = b.x < (o.l + o.r) / 2 ? -1 : 1;
                dy = b.y < (o.t + o.b) / 2 ? -1 : 1;
                d = 0;
              }
              const n = Math.hypot(dx, dy) || 1;
              b.fx += (dx / n) * (rr - d) * 40;
              b.fy += (dy / n) * (rr - d) * 40;
            }
          }
        }
        if (b.drag) {
          const nx = b.x + (b.drag.x - b.x) * Math.min(1, dt * 22);
          const ny = b.y + (b.drag.y - b.y) * Math.min(1, dt * 22);
          b.vx = (nx - b.x) / dt;
          b.vy = (ny - b.y) / dt;
          b.x = nx;
          b.y = ny;
        } else {
          b.vx += b.fx * dt;
          b.vy += b.fy * dt;
          const damp = Math.exp(-b.damp * dt);
          b.vx *= damp;
          b.vy *= damp;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
        }
        // Squash and stretch along the direction of travel.
        const speed = Math.hypot(b.vx, b.vy);
        const s = reduced ? 0 : Math.min(speed / 2400, 0.2);
        const ang = Math.atan2(b.vy, b.vx);
        const shrink = reduced ? (b.leaving ? 0 : 1) : b.g;
        b.el.style.opacity = b.leaving || b.tucked ? Math.min(1, b.g * 1.6).toFixed(3) : '';
        const picked = !b.tucked && b.roleId === cat && isPhoneWork(zone, W) && Boolean(CATEGORY_PIECES[b.roleId]);
        if (b.el.classList.contains('is-tucked') !== Boolean(b.tucked)) {
          b.el.classList.toggle('is-tucked', Boolean(b.tucked));
          b.el.inert = Boolean(b.tucked);
        }
        if (b.el.classList.contains('is-picked') !== picked) b.el.classList.toggle('is-picked', picked);
        b.el.style.transform =
          `translate3d(${(b.x - hw).toFixed(1)}px, ${(b.y - hh).toFixed(1)}px, 0) ` +
          `rotate(${ang}rad) scale(${((1 + s) * shrink).toFixed(3)}, ${((1 - s * 0.8) * shrink).toFixed(3)}) rotate(${-ang}rad)` +
          (b.fsx !== undefined ? ` scale(${b.fsx.toFixed(4)}, ${b.fsy.toFixed(4)})` : '');
      }

      // Home's #1 jelly: where it rests and where it is now, for the one
      // hiding behind it (see Peeker). Field coordinates.
      if (zone === 'hero') {
        const pb = all.find((b) => b.roleId === 'pfp' && !b.leaving);
        runtime.pfp = pb?.pinAt
          ? { sx: pb.tx ?? pb.x, sy: pb.ty ?? pb.y, x: pb.x, y: pb.y, w: pb.restW ?? pb.w, h: pb.restH ?? pb.h, drag: Boolean(pb.drag), focused: pb.id === focusId }
          : null;
      }

      // ---- tethers: silk threads on Work, roots on Home
      const svg = webs.current;
      if (svg) {
        const kind = TRAP_KIND[zone] === 'cage' ? 'silk' : 'roots';
        const seen = new Set();
        const byRole = new Map();
        for (const b of all) if (b.roleId) byRole.set(b.roleId, b);
        for (const b of all) {
          if (!b.tethers || !b.el) continue;
          if (b.leaving && !b.releaseAt) b.releaseAt = now;
          // Let go of while being dragged: every tether twangs.
          if (b.wasDragged && !b.drag) b.tethers.forEach((x) => (x.wob = 14));
          b.wasDragged = Boolean(b.drag);
          b.tethers.forEach((x, k) => {
            const key = `${b.id}:${k}`;
            seen.add(key);
            let g = svg.querySelector(`[data-t="${key}"]`);
            if (!g) {
              g = document.createElementNS(SVG, 'g');
              g.setAttribute('data-t', key);
              g.setAttribute('class', `jf-tether jf-tether--${kind} ${kind === 'roots' ? 'jf-roots' : ''}`);
              const layers =
                kind === 'silk'
                  ? ['jf-silk__glow', 'jf-silk__main', 'jf-silk__fine', 'jf-silk__web', 'jf-silk__dew']
                  : ['jf-root__shadow', 'jf-root__edge', 'jf-root__bark', 'jf-root__fibre jf-root__fibre--b', 'jf-root__fibre', 'jf-root__hi', 'jf-root__thorn'];
              layers.forEach((c) => {
                const path = document.createElementNS(SVG, 'path');
                path.setAttribute('class', c);
                g.appendChild(path);
              });
              svg.appendChild(g);
            }
            // Where it comes from: the top or bottom of the screen, or the
            // piece below it (the silk comes up out of it).
            const sx = b.tx ?? b.x;
            const sy = b.ty ?? b.y;
            let ax = sx + x.rel;
            let ay = H + 30;
            if (x.src === 'top') ay = -30;
            else if (x.src === 'left') [ax, ay] = [-30, sy];
            else if (x.src === 'right') [ax, ay] = [W + 30, sy];
            let start = b.pinAt;
            let gone = b.releaseAt;
            if (!['top', 'bottom', 'left', 'right'].includes(x.src)) {
              const o = byRole.get(x.src);
              if (o?.pinAt && o.el) {
                ax = o.x + (x.from ? x.from[0] : (x.sox ?? 0)) * o.w;
                ay = o.y + (x.from ? x.from[1] : -0.4) * o.h;
                start = Math.max(start, o.pinAt);
                if (o.releaseAt || o.leaving) gone = Math.min(gone ?? Infinity, o.releaseAt ?? now);
              } else {
                start = Infinity;
              }
            }
            let p = start === Infinity ? 0 : reduced ? 1 : Math.min(1, Math.max(0, (now - start - x.delay) / SHOOT_MS));
            p = 1 - (1 - p) ** 3;
            if (gone) p = Math.max(0, Math.min(p, 1 - (now - gone) / 220));
            // Just caught: a jolt down the line.
            if (p >= 1 && !x.caught) {
              x.caught = true;
              x.wob = 10;
              if (x.at && Math.abs(x.at[0]) > Math.abs(x.at[1])) b.vx += x.at[0] > 0 ? 140 : -140;
              else b.vy += x.top ? -140 : 140;
            }
            x.wob = Math.abs(x.wob) < 0.05 ? 0 : x.wob * Math.exp(-5 * dt);
            const wob = reduced || !x.wob ? 0 : x.wob * Math.sin(now / 28 + x.phase);
            const px = b.x + (x.at ? x.at[0] : x.ox) * b.w;
            const py = b.y + (x.at ? x.at[1] : (x.top ? -1 : 1) * 0.4) * b.h;
            const ex = ax + (px - ax) * p;
            const ey = ay + (py - ay) * p;
            // Only rebuild the shape when it actually moved.
            const sig = `${f1(ax)},${f1(ay)},${f1(ex)},${f1(ey)},${f1(wob)},${f1(p * 100)}`;
            if (sig !== x.sig) {
              x.sig = sig;
              const ds = p <= 0.001 ? [] : kind === 'silk' ? silkPaths(ax, ay, ex, ey, wob, x.phase) : rootPaths(ax, ay, ex, ey, x.top, wob, x.phase);
              // The first layer is a soft shadow (roots) or glow (silk) drawn
              // from the main shape: much cheaper than a CSS drop-shadow,
              // which re-filters the whole group on every change.
              [...g.children].forEach((path, i) => path.setAttribute('d', ds[Math.max(0, i - 1)] ?? ''));
            }
            const op = b.id === focusId ? '0.15' : '';
            if (g.style.opacity !== op) g.style.opacity = op;
          });
        }
        for (const g of [...svg.children]) if (!seen.has(g.getAttribute('data-t'))) g.remove();
      }

      // The helper keeps an eye on the crowd.
      const bd = buddy.current;
      if (bd && solid.length) {
        const br = bd.getBoundingClientRect();
        const cx = solid.reduce((a, b) => a + b.x, 0) / solid.length + fr.left - (br.left + br.width / 2);
        const cy = solid.reduce((a, b) => a + b.y, 0) / solid.length + fr.top - (br.top + br.height / 2);
        const n = Math.hypot(cx, cy) || 1;
        bd.style.setProperty('--lx', (cx / n).toFixed(3));
        bd.style.setProperty('--ly', (cy / n).toFixed(3));
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      if (zone === 'hero') runtime.pfp = null;
    };
  }, [active, zone]);

  const register = (m) => (el) => {
    if (!el) return;
    const existing = bodies.current.get(m.id);
    if (existing) {
      existing.el = el;
      return;
    }
    // Born inside the big jelly and thrown out towards the open space.
    const f = field.current;
    const fr = f?.getBoundingClientRect() ?? { left: 0, top: 0, width: 0, height: 0 };
    // Set free from a trap: born where its little jelly was.
    const from = runtime.captives.get(m.roleId) ?? runtime.jellyScreen;
    const x = from.x - fr.left;
    const y = from.y - fr.top;
    const base = Math.atan2(fr.height * 0.55 - y, fr.width * 0.5 - x);
    const a = base + rand(-0.6, 0.6);
    const v = rand(650, 950);
    // Coming back to this screen: it goes straight to its pinned place.
    const restored = runtime.restore?.zone === zone && performance.now() - runtime.restore.at < 2000;
    bodies.current.set(m.id, {
      restored,
      id: m.id,
      roleId: m.roleId,
      el,
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      w: 0,
      h: 0,
      rad: 60,
      seed: rand(0, 100),
      home: { x: rand(0.2, 0.78), y: rand(0.3, 0.8) },
      born: performance.now(),
      g: 0.12,
      gv: 0,
    });
    // Hidden until the physics loop has placed it: no flash in the corner.
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(0.12)`;
  };

  const onPointerDown = (m) => (e) => {
    if (e.button !== 0 || e.target.closest('a')) return;
    // An opened piece stays put so its card can scroll; tap outside to close.
    if (store.getState().focusPiece === m.id) return;
    const b = bodies.current.get(m.id);
    const f = field.current;
    if (!b || !f) return;
    e.preventDefault();
    const fr = f.getBoundingClientRect();
    const start = { x: e.clientX, y: e.clientY };
    let moved = false;
    const id = e.pointerId;
    const move = (ev) => {
      if (ev.pointerId !== id) return;
      if (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 6) moved = true;
      if (moved) b.drag = { x: ev.clientX - fr.left, y: ev.clientY - fr.top };
    };
    const up = (ev) => {
      if (ev.pointerId !== id) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      document.documentElement.classList.remove('jf-pulling');
      b.drag = null;
      if (ev.type === 'pointercancel') return;
      if (!moved) {
        tap(m);
        return;
      }
      // Dropped back on the big jelly: it merges.
      const jx = runtime.jellyScreen.x;
      const jy = runtime.jellyScreen.y;
      if (Math.hypot(ev.clientX - jx, ev.clientY - jy) < 130) store.dispatchHero({ type: 'RETURN_MODULE', id: m.id });
    };
    document.documentElement.classList.add('jf-pulling');
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  // A tap opens a piece. On a phone, tapping another category on Work
  // shows that category's projects instead; tap it again to open it.
  const tap = (m) => {
    const s = store.getState();
    const W = field.current?.clientWidth ?? 0;
    if (isPhoneWork(zone, W) && CATEGORY_PIECES[m.roleId] && (s.workCat ?? CATEGORY_IDS[0]) !== m.roleId) {
      store.setState({ workCat: m.roleId, focusPiece: null });
      return;
    }
    store.setState({ focusPiece: s.focusPiece === m.id ? null : m.id });
  };

  const onKeyDown = (m) => (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    tap(m);
  };

  const sort = () => {
    setSorted(true);
    setHappy(true);
    store.setState({ focusPiece: null });
    window.setTimeout(() => setHappy(false), 1900);
  };

  const shown = [...items.map((m) => ({ ...m, ghost: false })), ...ghosts.map((m) => ({ ...m, ghost: true }))];
  const messy = active && !sorted && !pinned && items.length >= 3;

  return (
    <>
    <svg ref={webs} className="jf-webs" aria-hidden="true" />
    <div ref={field} className={`jf-field ${focus && active ? 'has-focus' : ''}`}>
      {items.length === 0 && <div className="jf-field__empty">{empty}</div>}
      {focus && active && <div className="jf-field__backdrop" onClick={() => store.setState({ focusPiece: null })} aria-hidden="true" />}
      {shown.map((m) => {
        const info = pieceInfo(m.roleId);
        const focused = focus === m.id && !m.ghost;
        return (
          <div
            key={m.id}
            ref={register(m)}
            role="button"
            tabIndex={m.ghost ? -1 : 0}
            aria-pressed={focused}
            aria-label={label(m.roleId)}
            className={`jf-float ${focused ? 'is-focused' : ''} ${m.ghost ? 'is-leaving' : ''}`}
            style={{ '--c': info?.theme.resin, '--c2': info?.theme.accent }}
            onPointerDown={m.ghost ? undefined : onPointerDown(m)}
            onKeyDown={m.ghost ? undefined : onKeyDown(m)}
          >
            <div className="jf-blob">{render(m.roleId, focused)}</div>
          </div>
        );
      })}
      <Buddy innerRef={buddy} out={messy || happy} happy={happy} onSort={sort} />
    </div>
    </>
  );
}
