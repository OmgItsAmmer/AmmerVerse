import * as THREE from 'three';
import { damp } from './jellyMaterial.js';
import { ZONE_SHAPES } from '../data/roles.js';

/** Live core position in world px (y up), read by modules and satellites. */
export const core = { x: 0, y: 0, r: 120, ready: false };
/** Where a freshly split module should appear (world px), keyed by module id. */
export const spawnHints = new Map();

export { INTERACTIVE_ZONES } from './zones.js';

export function isInteractiveTarget(el) {
  return !!(el && el.closest && el.closest('a,button,input,textarea,select,summary,label,[data-no-jelly]'));
}

export function copyShape(dst, src) {
  dst.scale[0] = src.scale[0];
  dst.scale[1] = src.scale[1];
  dst.scale[2] = src.scale[2];
  dst.power = src.power;
  dst.pinch = src.pinch;
  dst.lobeAmp = src.lobeAmp;
  dst.lobeCount = src.lobeCount;
  dst.bandAmp = src.bandAmp;
  dst.bandFreq = src.bandFreq;
  return dst;
}

/** Ease shape params towards a target and push them into the uniforms. */
export function applyShape(cur, target, u, dt, lambda = 6) {
  for (let i = 0; i < 3; i += 1) cur.scale[i] = damp(cur.scale[i], target.scale[i], lambda, dt);
  cur.power = damp(cur.power, target.power, lambda, dt);
  cur.pinch = damp(cur.pinch, target.pinch, lambda, dt);
  cur.lobeAmp = damp(cur.lobeAmp, target.lobeAmp, lambda, dt);
  cur.bandAmp = damp(cur.bandAmp, target.bandAmp, lambda, dt);
  // Integer-ish params snap while their amplitude is near zero.
  if (cur.lobeAmp < 0.01) cur.lobeCount = target.lobeCount;
  if (cur.bandAmp < 0.01) cur.bandFreq = target.bandFreq;
  u.uScale.value.set(cur.scale[0], cur.scale[1], cur.scale[2]);
  u.uPower.value = cur.power;
  u.uPinch.value = cur.pinch;
  u.uLobeAmp.value = cur.lobeAmp;
  u.uLobeCount.value = cur.lobeCount;
  u.uBandAmp.value = cur.bandAmp;
  u.uBandFreq.value = cur.bandFreq;
}

export const newShape = () => copyShape({ scale: [1, 1, 1] }, ZONE_SHAPES.contact);

let sharedGeo;
export function jellyGeometry() {
  if (!sharedGeo) sharedGeo = new THREE.IcosahedronGeometry(1, 20);
  return sharedGeo;
}


export { STREAMS } from '../data/streams.js';

/*
 * While a jelly is being pulled, the page must not move: block wheel and
 * touch scrolling and text selection, then release everything on drop.
 */
let locks = 0;
const block = (e) => {
  if (e.cancelable) e.preventDefault();
};
export function lockScroll(on) {
  locks = Math.max(0, locks + (on ? 1 : -1));
  const root = document.documentElement;
  if (locks > 0 && !root.classList.contains('jf-pulling')) {
    root.classList.add('jf-pulling');
    window.addEventListener('wheel', block, { passive: false });
    window.addEventListener('touchmove', block, { passive: false });
    window.addEventListener('selectstart', block);
  } else if (locks === 0 && root.classList.contains('jf-pulling')) {
    root.classList.remove('jf-pulling');
    window.removeEventListener('wheel', block);
    window.removeEventListener('touchmove', block);
    window.removeEventListener('selectstart', block);
  }
}
