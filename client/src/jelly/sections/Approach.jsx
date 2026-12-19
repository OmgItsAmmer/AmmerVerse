import { store, useStore } from '../state/store.js';
import { useAnchor, useZone } from '../scene/anchors.js';
import { STREAMS } from '../data/streams.js';
import Fallback from '../components/Fallback.jsx';

const STEPS = [
  { title: 'Name it', body: 'One sentence a test can check. For Sehat: no emergency waits in the queue.' },
  { title: 'Split it', body: 'Interface, data, services, evaluation. Each built and tested on its own.' },
  { title: 'Merge it', body: 'Join, validate, ship. Sehat shipped with a human override and an audit log.' },
];

const selectStep = (s) => s.approachStep;

export default function Approach() {
  const step = useStore(selectStep);
  const zoneRef = useZone('approach');
  const anchorRef = useAnchor('approach');
  return (
    <section id="approach" ref={zoneRef} className="jf-section jf-approach" aria-labelledby="approach-title">
      <div className="jf-approach__text">
        <p className="jf-kicker">Approach</p>
        <h2 id="approach-title" className="jf-title">Split it. Build it. Merge it.</h2>
        <ol className="jf-steps">
          {STEPS.map((s, i) => (
            <li key={s.title} className={i === step ? 'is-active' : ''}>
              <button
                type="button"
                aria-expanded={i === step}
                aria-controls={`step-${i}`}
                onClick={() => store.setState({ approachStep: i })}
              >
                <span className="jf-steps__num" aria-hidden="true">
                  {i + 1}
                </span>
                {s.title}
              </button>
              <div id={`step-${i}`} className="jf-steps__body" hidden={i !== step}>
                <p>{s.body}</p>
                {i === 2 && (
                  <a className="jf-textlink" href="#work-sehat">
                    See how Sehat turned out
                  </a>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className="jf-approach__stage">
        <span className="jf-decor jf-decor--approach" aria-hidden="true">
          {['ONE', 'PARTS', 'WHOLE'][step]}
        </span>
        <div ref={anchorRef} className="jf-anchor jf-anchor--approach">
          <Fallback role="neutral" />
        </div>
        <ul className={`jf-streams ${step === 1 ? 'is-split' : ''} ${step === 2 ? 'is-merged' : ''}`} aria-label="Work streams">
          {STREAMS.map((s) => (
            <li key={s.label}>{s.label}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
