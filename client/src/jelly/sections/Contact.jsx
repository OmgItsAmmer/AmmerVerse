import { useId, useRef, useState } from 'react';
import { useZone } from '../scene/anchors.js';
import { PROFILE } from '../data/profile.js';
import { buildMailto } from '../utils/mailto.js';
import GroveShadows from '../components/GroveShadows.jsx';

/** A single cloud silhouette: puffy bumps all the way round. */
const CLOUD =
  'M62 172C22 174 6 136 28 112C8 84 34 46 76 54C90 22 146 10 174 38C198 8 258 6 276 38C302 12 364 20 370 58' +
  'C410 52 436 88 414 116C438 140 420 182 380 176C362 198 304 198 286 180C262 200 202 200 182 182C154 200 98 198 86 180C78 182 68 180 62 172Z';

/** Rolled maps sticking up out of the crate: [x1, y1, top x, top y]. */
const MAPS = [
  [92, 86, 86, 52],
  [100, 84, 100, 44],
  [108, 84, 114, 50],
  [116, 82, 128, 56],
  [104, 86, 94, 60],
  [112, 84, 122, 66],
];

/** A stone pillar with a pigeon on top, looking off to the right. */
function PillarArt() {
  const ink = '#1d1230';
  return (
    <svg className="jf-pillar__art" viewBox="0 0 100 380" aria-hidden="true" focusable="false">
      {/* pigeon: round and chubby, looking off to the right */}
      <g className="jf-pigeon">
        <path d="M26 46Q14 50 8 44Q12 38 26 40Z" fill="#9aa4b8" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
        <ellipse cx="46" cy="46" rx="26" ry="18" fill="#b9c2d3" stroke={ink} strokeWidth="2.4" />
        <ellipse cx="52" cy="52" rx="15" ry="7.5" fill="#dde3ee" />
        <path d="M28 44Q44 32 60 42Q50 56 28 44Z" fill="#a1abbf" stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M38 44Q44 42 48 45M42 48Q48 46 52 49" fill="none" stroke="#7f899d" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M44 63V67M52 63V67M41 67H47M49 67H55" stroke="#ee8f9c" strokeWidth="2.2" strokeLinecap="round" />
        <g className="jf-pigeon__head">
          <path d="M58 36Q64 30 70 34Q66 42 58 40Z" fill="#7cc4a6" opacity="0.7" />
          <circle cx="70" cy="27" r="14" fill="#c6cedd" stroke={ink} strokeWidth="2.4" />
          <path d="M58 34Q64 40 72 40" fill="none" stroke="#a98bd0" strokeWidth="2.6" strokeLinecap="round" opacity="0.75" />
          <g className="jf-pigeon__eye">
            <circle cx="75" cy="25" r="4.4" fill={ink} />
            <circle cx="76.6" cy="23.4" r="1.6" fill="#fff" />
            <circle cx="73.8" cy="26.8" r="0.8" fill="#fff" />
          </g>
          <ellipse cx="73" cy="33" rx="3.6" ry="2.2" fill="#f4a3b4" opacity="0.75" />
          <path d="M83 25Q90 26.5 84 30Q82 28 83 25Z" fill="#f2b36b" stroke={ink} strokeWidth="1.4" strokeLinejoin="round" />
        </g>
      </g>
      {/* capital */}
      <path d="M12 66H88L82 84H18Z" fill="#cbb8c7" stroke={ink} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M20 84H80V94H20Z" fill="#b7a2b3" stroke={ink} strokeWidth="2.4" />
      {/* shaft, with fluting and a crack */}
      <path d="M24 94H76V346H24Z" fill="#c2adbe" stroke={ink} strokeWidth="2.6" />
      <path d="M36 100V340M50 100V340M64 100V340" stroke="#a48fa2" strokeWidth="2.4" />
      <path d="M26 98H74" stroke="#e3d6e1" strokeWidth="2" />
      <path d="M70 160L62 186L68 206L60 232" fill="none" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
      {/* moss creeping up from the base */}
      <path d="M24 346Q26 318 34 312Q38 326 42 308Q48 324 52 316Q54 334 60 326Q64 340 76 330V346Z" fill="#7aa35e" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
      {/* base */}
      <path d="M14 346H86V362H14Z" fill="#b7a2b3" stroke={ink} strokeWidth="2.6" />
      <path d="M8 362H92V378H8Z" fill="#a8929f" stroke={ink} strokeWidth="2.6" />
    </svg>
  );
}

/** The wanderer: a small cloaked traveller with a jelly-drop head and a staff. Faces left. */
function WandererArt() {
  const uid = useId().replace(/:/g, '');
  const jelly = `jfw-jelly-${uid}`;
  const ink = '#1d1230';
  return (
    <svg className="jf-wanderer__art" viewBox="0 0 140 170" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={jelly} cx="38%" cy="34%" r="70%">
          <stop offset="0%" style={{ stopColor: '#fff' }} />
          <stop offset="28%" style={{ stopColor: 'var(--resin)' }} />
          <stop offset="100%" style={{ stopColor: 'var(--accent)' }} />
        </radialGradient>
      </defs>
      {/* staff, held out in front */}
      <path d="M18 166L40 28" stroke="#6b4a33" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="40" cy="26" r="6" fill="#fff8d6" stroke={ink} strokeWidth="2" className="jf-wanderer__lantern" />
      {/* feet */}
      <g fill={ink}>
        <ellipse cx="50" cy="164" rx="8" ry="4" />
        <ellipse cx="80" cy="164" rx="8" ry="4" />
      </g>
      {/* rolled-up maps poking out of the crate on its back */}
      <g className="jf-wanderer__maps" strokeLinecap="round">
        {MAPS.map(([x1, y1, x2, y2], i) => (
          <g key={i}>
            <path d={`M${x1} ${y1}L${x2} ${y2}`} stroke={ink} strokeWidth="11.5" />
            <path d={`M${x1} ${y1}L${x2} ${y2}`} stroke={i % 2 ? '#e9d6ae' : '#f4e6c4'} strokeWidth="7.5" />
            <circle cx={x2} cy={y2} r="4.6" fill="#f8ecd0" stroke={ink} strokeWidth="2" />
            <path d={`M${x2 - 1.6} ${y2}a1.6 1.6 0 1 1 1.6 1.6`} fill="none" stroke="#8a6a44" strokeWidth="1.2" />
            {i % 2 === 0 && <path d={`M${(x1 + x2) / 2 - 3} ${(y1 + y2) / 2 + 2}l6 -3`} stroke="#b0414e" strokeWidth="2.4" />}
          </g>
        ))}
      </g>
      {/* the crate */}
      <path d="M86 76L124 72L128 132L90 136Z" fill="#8a5a3a" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
      <path d="M88 96L126 92M89 116L127 112" fill="none" stroke="#5e3b25" strokeWidth="2" />
      <path d="M86 76L124 72L125 82L87 86Z" fill="#a8744c" stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
      <g fill="#c9a36a" stroke={ink} strokeWidth="1.4">
        <circle cx="92" cy="90" r="2" />
        <circle cx="120" cy="87" r="2" />
        <circle cx="94" cy="128" r="2" />
        <circle cx="123" cy="125" r="2" />
      </g>
      {/* cloak */}
      <path d="M30 162Q28 108 46 86Q58 72 70 72Q90 74 98 98Q110 132 106 162Z" fill="var(--ink)" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
      <path d="M44 160Q46 118 60 96" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="3" strokeLinecap="round" />
      {/* the crate's strap, across its chest */}
      <path d="M92 84Q66 104 46 128" fill="none" stroke="#5e3b25" strokeWidth="4.5" strokeLinecap="round" />
      {/* hand on the staff */}
      <ellipse cx="34" cy="96" rx="7" ry="6" fill="var(--ink)" stroke={ink} strokeWidth="2.5" />
      {/* scarf */}
      <path d="M40 78Q68 92 100 78L102 92Q68 106 38 92Z" fill="#f2a65a" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M90 92L112 128L102 132L84 98Z" fill="#f2a65a" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
      {/* jelly-drop head, its tip leaning back */}
      <g className="jf-wanderer__head">
        <path
          d="M62 10C82 24 98 30 108 30C98 40 96 52 96 62C96 82 82 94 64 94C44 94 30 82 30 64C30 44 44 30 62 10Z"
          fill={`url(#${jelly})`}
          stroke={ink}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <ellipse cx="50" cy="46" rx="9" ry="5" fill="#fff" opacity="0.7" transform="rotate(-30 50 46)" />
        <g className="jf-wanderer__eyes" fill={ink}>
          <ellipse cx="44" cy="66" rx="4" ry="5.5" />
          <ellipse cx="60" cy="67" rx="4" ry="5.5" />
        </g>
        <circle cx="45.4" cy="64" r="1.4" fill="#fff" />
        <circle cx="61.4" cy="65" r="1.4" fill="#fff" />
      </g>
    </svg>
  );
}

export default function Contact() {
  const zoneRef = useZone('contact');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState('');
  const box = useRef(null);
  const empty = !message.trim();

  const send = () => {
    if (empty) {
      box.current?.focus();
      return;
    }
    window.location.href = buildMailto(PROFILE.email, 'Portfolio', message);
    setSent('Opening your email app with your note…');
  };

  // Enter sends, Shift+Enter is a new line.
  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  return (
    <section id="contact" ref={zoneRef} className="jf-section jf-contact" aria-labelledby="contact-title">
      <h2 id="contact-title" className="sr-only">
        Contact
      </h2>
      <GroveShadows>
        <div className="jf-wanderer">
          <form
            className="jf-thought"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            {/* one puffy cloud outline; the text sits inside it */}
            <svg className="jf-thought__cloud" viewBox="0 0 440 200" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <path d={CLOUD} />
            </svg>
            <label htmlFor="jf-thought-text" className="sr-only">
              Your message to {PROFILE.name}
            </label>
            <textarea
              id="jf-thought-text"
              ref={box}
              className="jf-thought__text"
              rows={4}
              maxLength={1200}
              placeholder="What are you building? Tell me…"
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setSent('');
              }}
              onKeyDown={onKeyDown}
            />
            <button type="submit" className="jf-thought__send" aria-label="Send" disabled={empty}>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <span className="jf-thought__puff jf-thought__puff--1" aria-hidden="true" />
            <span className="jf-thought__puff jf-thought__puff--2" aria-hidden="true" />
            <span className="jf-thought__puff jf-thought__puff--3" aria-hidden="true" />
          </form>
          <p className="sr-only" aria-live="polite">
            {sent}
          </p>
          <div className="jf-pillar">
            <PillarArt />
          </div>
          <WandererArt />
        </div>
      </GroveShadows>
    </section>
  );
}
