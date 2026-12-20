import { PROFILE } from '../data/profile.js';
import { MOMENTS } from '../data/moments.js';
import { useAnchor, useZone } from '../scene/anchors.js';
import JellyControls from '../components/JellyControls.jsx';
import Fallback from '../components/Fallback.jsx';
import JellyName from '../components/JellyName.jsx';
import Peeker from '../components/Peeker.jsx';
import FloatField from '../components/FloatField.jsx';
import CityShadows from '../components/CityShadows.jsx';

/** One thing about me, as a small floating jelly; more of it up close. */
function Moment({ id, focused }) {
  const m = MOMENTS[id];
  if (!m) return null;
  if (m.photo) {
    return (
      <div className={`jf-mo jf-mo--photo ${m.big ? 'jf-mo--big' : ''}`}>
        <div className="jf-mo__img">
          <img src={m.photo} alt={m.alt} width="640" height="800" draggable="false" />
        </div>
        {focused && (
          <div className="jf-mo__text">
            <p className="jf-mo__title">{m.title}</p>
            {m.line && <p className="jf-mo__line">{m.line}</p>}
            {m.links?.length > 0 && (
              <p className="jf-pr__links">
                {m.links.map((l) => (
                  <a key={l.href} href={l.href} target="_blank" rel="noreferrer" onPointerDown={(e) => e.stopPropagation()}>
                    {l.label} ↗
                  </a>
                ))}
              </p>
            )}
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="jf-mo jf-mo--fact">
      <p className="jf-mo__title">{m.title}</p>
      {focused && m.line && <p className="jf-mo__line">{m.line}</p>}
    </div>
  );
}

export default function Hero() {
  const zoneRef = useZone('hero');
  const anchorRef = useAnchor('hero');

  return (
    <section id="top" ref={zoneRef} className="jf-hero" aria-labelledby="hero-title">
      <CityShadows />
      <JellyName id="hero-title" text={PROFILE.name} className="jf-hero__name" />
      <div className="jf-corner">
        <div ref={anchorRef} className="jf-anchor jf-anchor--corner jf-anchor--grab">
          <Fallback role="hero" />
        </div>
      </div>
      <Peeker />
      <FloatField
        zone="hero"
        render={(id, focused) => <Moment id={id} focused={focused} />}
        label={(id) => MOMENTS[id]?.title ?? id}
        empty={<p className="jf-pull-hint">Caught in the roots. Tap it, help is on the way.</p>}
      />
      <JellyControls />
    </section>
  );
}
