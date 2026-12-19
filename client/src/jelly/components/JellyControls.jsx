import { store, useStore, deckFull, trapped, openThanks } from '../state/store.js';
import { ROLES, pieceInfo } from '../data/roles.js';
import { projectById, projectHref } from '../data/projects.js';
import { INTERACTIVE_ZONES } from '../scene/zones.js';

const HINTS = {
  dragging: 'Keep pulling…',
  ready: 'Let go!',
  full: 'That’s everything. Drop one back in.',
};

const selectHero = (s) => s.hero;
const selectHint = (s) => s.hint;
const selectWebgl = (s) => s.webgl;

export function ProofLinks({ roleId }) {
  const ids = ROLES[roleId].projectIds;
  return (
    <span className="jf-proof">
      {ids.map((id, i) => {
        const p = projectById(id);
        return (
          <span key={id}>
            <a href={projectHref(id)}>{p?.name ?? id}</a>
            {i < ids.length - 1 ? ', ' : ''}
          </span>
        );
      })}
    </span>
  );
}

/**
 * The split is an Easter egg: nothing on screen advertises it. Keyboard and
 * screen-reader users still get every action through a control group that
 * stays hidden until something inside it receives focus.
 */
export default function JellyControls() {
  const hero = useStore(selectHero);
  const webgl = useStore(selectWebgl);
  const d = store.dispatchHero;
  const full = useStore(deckFull);
  const locked = useStore(trapped);

  if (webgl === 'off') return null;

  return (
    <div className="jf-secret" role="group" aria-label="Jelly toy (optional)">
        {locked ? (
          <button type="button" className="jf-btn jf-btn--light jf-btn--sm" onClick={() => window.dispatchEvent(new Event('jf-summon-slicer'))}>
            Free the jelly
          </button>
        ) : (
          <button type="button" className="jf-btn jf-btn--light jf-btn--sm" onClick={() => d({ type: 'DETACH' })} disabled={full}>
            Split off a piece
          </button>
        )}
        <button type="button" className="jf-btn jf-btn--light jf-btn--sm" onClick={() => d({ type: 'CYCLE', step: 1 })}>
          {hero.activeModuleId ? 'Reshape the selected piece' : 'Reshape the jelly'}
        </button>
        <button type="button" className="jf-btn jf-btn--light jf-btn--sm" onClick={openThanks}>
          About the art
        </button>
        {hero.modules.map((m) => {
          const p = pieceInfo(m.roleId);
          const active = m.id === hero.activeModuleId;
          return (
            <span key={m.id} className="jf-secret__piece">
              <button type="button" className="jf-btn jf-btn--light jf-btn--sm" aria-pressed={active} onClick={() => d({ type: 'SELECT_MODULE', id: active ? null : m.id })}>
                {p.short}
              </button>
              <button type="button" className="jf-btn jf-btn--light jf-btn--sm" aria-label={`Merge ${p.short} back`} onClick={() => d({ type: 'RETURN_MODULE', id: m.id })}>
                ×
              </button>
            </span>
          );
        })}
    </div>
  );
}

/** Fixed, page-level feedback for the toy: the drag hint. Mounted once. */
export function JellyOverlay() {
  const hint = useStore(selectHint);
  const full = useStore(deckFull);
  return (
    <>
      {hint !== 'idle' && (
        <p className="jf-drag-hint" aria-hidden="true">
          {full && hint !== 'dragging' ? HINTS.full : HINTS[hint]}
        </p>
      )}
    </>
  );
}
