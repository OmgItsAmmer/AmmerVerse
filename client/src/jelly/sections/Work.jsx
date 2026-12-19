import { LATEST, FEATURED, MORE_WORK, projectById } from '../data/projects.js';
import { useAnchor, useZone } from '../scene/anchors.js';
import JellyControls from '../components/JellyControls.jsx';
import Fallback from '../components/Fallback.jsx';
import JellyName from '../components/JellyName.jsx';
import FloatField from '../components/FloatField.jsx';
import VaultShadows from '../components/VaultShadows.jsx';
import { CATEGORY_PIECES } from '../data/roles.js';

/** Every project, featured first; for screen readers and the no-3D fallback. */
const ALL = [...LATEST, ...FEATURED, ...MORE_WORK];

/** One project, as a small floating jelly; the full story up close. */
function Project({ id, focused }) {
  const p = projectById(id);
  if (!p) return null;
  const line = p.line ?? `${p.problem} ${p.result}`;
  const links = p.links ?? (p.href ? [{ label: 'Open', href: p.href }] : []);
  return (
    <div className={`jf-mo ${p.image ? 'jf-mo--photo' : 'jf-mo--fact'} jf-pr`}>
      {p.image && (
        <div className="jf-mo__img">
          <img src={p.image} alt={p.imageAlt ?? p.name} width="640" height="400" draggable="false" />
        </div>
      )}
      {(!p.image || focused) && <p className="jf-mo__title">{p.name}</p>}
      {focused && (
        <div className="jf-mo__text jf-pr__text">
          {p.when && <p className="jf-pr__when">{p.when}</p>}
          {line && <p className="jf-mo__line">{line}</p>}
          {p.stack?.length > 0 && (
            <ul className="jf-pr__stack">
              {p.stack.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          )}
          {links.length > 0 && (
            <p className="jf-pr__links">
              {links.map((l) => (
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

/** A category: just its name, holding its projects up on silk. */
function Category({ id, focused }) {
  const c = CATEGORY_PIECES[id];
  return (
    <div className="jf-mo jf-mo--fact jf-pr jf-cat">
      <p className="jf-mo__title">{c.short}</p>
      {focused && (
        <div className="jf-mo__text jf-pr__text">
          <p className="jf-mo__line">
            {c.projects.length === 1 ? 'One project hangs off this one' : `${c.projects.length} projects hang off this one`}:{' '}
            {c.projects.map((p) => projectById(p)?.name ?? p).join(', ')}.
          </p>
        </div>
      )}
    </div>
  );
}

const renderPiece = (id, focused) => (CATEGORY_PIECES[id] ? <Category id={id} focused={focused} /> : <Project id={id} focused={focused} />);
const labelPiece = (id) => CATEGORY_PIECES[id]?.short ?? projectById(id)?.name ?? id;

export default function Work() {
  const zoneRef = useZone('work');
  const anchorRef = useAnchor('work');

  return (
    <section id="work" ref={zoneRef} className="jf-hero jf-work-twin" aria-labelledby="work-title">
      <VaultShadows />
      <JellyName id="work-title" text="Work" className="jf-hero__name" />
      <div className="jf-corner">
        <div ref={anchorRef} className="jf-anchor jf-anchor--corner jf-anchor--grab">
          <Fallback role="hero" />
        </div>
      </div>
      <FloatField
        zone="work"
        render={renderPiece}
        label={labelPiece}
        empty={<p className="jf-pull-hint">Locked in the cage. Tap it, help is on the way.</p>}
      />
      <ul className="sr-only">
        {ALL.map((p) => (
          <li key={p.id}>
            {p.name}: {p.line ?? `${p.problem} ${p.result}`}
          </li>
        ))}
      </ul>
      <JellyControls />
    </section>
  );
}
