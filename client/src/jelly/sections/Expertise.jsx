import { useStore } from '../state/store.js';
import { ROLES, STACKS, TOOLBOX, pieceInfo } from '../data/roles.js';
import { useAnchor, useZone } from '../scene/anchors.js';
import JellyControls, { ProofLinks } from '../components/JellyControls.jsx';
import Fallback from '../components/Fallback.jsx';
import JellyName from '../components/JellyName.jsx';
import FloatField from '../components/FloatField.jsx';

// Everything else I reach for, taken from the stacks I've shipped with.
const TOOLS = [
  ...Object.values(STACKS).map((s) => s.label),
  'React',
  'Supabase',
  'Docker',
  'Kubernetes',
  'GCP',
  'Three.js',
];

// The big word follows the piece held up close.
const selectWord = (s) => {
  const id = s.hero.modules.find((m) => m.id === s.focusPiece)?.roleId;
  if (id === 'toolbox') return TOOLBOX.label;
  return ROLES[id]?.label ?? 'Expertise';
};

function Discipline({ id, focused }) {
  const title = id === 'toolbox' ? TOOLBOX.label : ROLES[id]?.label;
  if (!focused) return <p className="jf-skill__name">{title}</p>;
  const role = ROLES[id];
  return (
    <div className="jf-skill">
      <p className="jf-skill__name">{title}</p>
      <p className="jf-skill__lead">{role ? role.description : 'Everything else I reach for.'}</p>
      <ul className="jf-chips jf-chips--sm" aria-label="Tools">
        {(role ? role.skills : TOOLS).map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      {role && (
        <p className="jf-skill__proof">
          Built with it: <ProofLinks roleId={role.id} />
        </p>
      )}
    </div>
  );
}

export default function Expertise() {
  const zoneRef = useZone('expertise');
  const anchorRef = useAnchor('expertise');
  const word = useStore(selectWord);

  return (
    <section id="expertise" ref={zoneRef} className="jf-section jf-expertise" aria-labelledby="expertise-title">
      <JellyName key={word} id="expertise-title" as="h2" text={word} className="jf-hero__name" />
      <div className="jf-corner">
        <div ref={anchorRef} className="jf-anchor jf-anchor--corner jf-anchor--grab">
          <Fallback role="neutral" />
        </div>
      </div>
      <FloatField
        zone="expertise"
        render={(id, focused) => <Discipline id={id} focused={focused} />}
        label={(id) => pieceInfo(id)?.label ?? id}
        empty={<p className="jf-pull-hint">One core. Pull it apart to see what’s inside.</p>}
      />
      <JellyControls />
    </section>
  );
}
