import MiniJelly from './MiniJelly.jsx';
import { core, STREAMS } from './shared.js';
import { store } from '../state/store.js';

function Stream({ stream, index }) {
  const rad = (stream.angle * Math.PI) / 180;
  const drive = (o, t) => {
    const s = store.getState();
    const step = s.zone === 'approach' ? s.approachStep : -1;
    o.role = stream.role;
    o.selected = false;
    o.label = step === 1;
    if (step === 1) {
      const wob = Math.sin(t * 0.8 + index) * 0.08;
      o.x = core.x + Math.cos(rad + wob) * core.r * 2.15;
      o.y = core.y + Math.sin(rad + wob) * core.r * 1.75;
      o.size = core.r * 0.4;
      o.bridge = 1;
    } else if (step === 2) {
      // Integrated: pieces dock into the core as one assembled body.
      const a = rad + t * 0.35;
      o.x = core.x + Math.cos(a) * core.r * 0.92;
      o.y = core.y + Math.sin(a) * core.r * 0.92;
      o.size = core.r * 0.34;
      o.bridge = 0;
    } else {
      o.x = core.x;
      o.y = core.y;
      o.size = 0;
      o.bridge = 0;
    }
  };
  return <MiniJelly drive={drive} seed={index * 1.9 + 4} label={stream.label} />;
}

export default function ApproachRig() {
  return STREAMS.map((s, i) => <Stream key={s.label} stream={s} index={i} />);
}
