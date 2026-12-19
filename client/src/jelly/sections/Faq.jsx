import { useAnchor, useZone } from '../scene/anchors.js';
import { PROFILE } from '../data/profile.js';
import Fallback from '../components/Fallback.jsx';

const QA = [
  {
    q: 'Why a jelly?',
    a: 'Solid core, flexible edges. I stretch into whatever the project needs, then pull back into one thing that ships. (Go Home and pull it. It stretches.)',
  },
  {
    q: 'What do you build?',
    a: 'AI agents, vision models, edge deployments, and the apps wrapped around them.',
  },
  {
    q: 'How fast do you learn?',
    a: 'A new stack every couple of months since late 2023. The About timeline shows each one, shipped.',
  },
  {
    q: 'Is your code public?',
    a: (
      <>
        Most of it, on{' '}
        <a href={PROFILE.links.github} target="_blank" rel="noreferrer">
          GitHub
        </a>
        . Client work stays private.
      </>
    ),
  },
  {
    q: 'How was this made?',
    a: 'React, Three.js and one hand-written shader. No physics engine, no video, just a very determined sphere.',
  },
];

export default function Faq() {
  const zoneRef = useZone('faq');
  const anchorRef = useAnchor('faq');
  return (
    <section id="faq" ref={zoneRef} className="jf-section jf-faq" aria-labelledby="faq-title">
      <div className="jf-faq__side">
        <p className="jf-kicker">FAQ</p>
        <h2 id="faq-title" className="jf-title">Fair questions.</h2>
        <div ref={anchorRef} className="jf-anchor jf-anchor--faq">
          <Fallback role="neutral" />
        </div>
      </div>
      <div className="jf-faq__list">
        {QA.map((item, i) => (
          <details key={item.q} className="jf-qa" open={i === 0}>
            <summary>
              {item.q}
              <span className="jf-qa__icon" aria-hidden="true" />
            </summary>
            <div className="jf-qa__a">
              <p>{item.a}</p>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
