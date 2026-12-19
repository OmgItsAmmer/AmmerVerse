import { useRef, useState } from 'react';
import { useAnchor, useZone } from '../scene/anchors.js';
import { ROLES } from '../data/roles.js';
import { CERTIFICATIONS, EXPERIENCE, LEADERSHIP, PROFILE, TIMELINE } from '../data/profile.js';
import Fallback from '../components/Fallback.jsx';
import portrait from '../assets/ammer.webp';

const PRINCIPLES = [
  { title: 'Honest status', body: 'okiosk runs on OpenAI. Mistral was a test. I say so.' },
  { title: 'Humans in the loop', body: 'When the model is unsure, a person decides.' },
  { title: 'Fail soft', body: 'Local first. Cloud as the fallback.' },
  { title: 'Learn by shipping', body: 'Every stack below came with something delivered.' },
];

function DecisionDemo() {
  const [state, setState] = useState('ask'); // ask | review | hold
  return (
    <div className="jf-demo" aria-labelledby="demo-title">
      <p className="jf-demo__tag">Local demo · nothing is sent anywhere</p>
      <p id="demo-title" className="jf-demo__q">
        The eval passed. Ship the new kiosk model?
      </p>
      {state === 'ask' && (
        <div className="jf-demo__actions">
          <button type="button" className="jf-btn jf-btn--dark jf-btn--sm" onClick={() => setState('review')}>
            Review first
          </button>
          <button type="button" className="jf-btn jf-btn--ghost jf-btn--sm" onClick={() => setState('hold')}>
            Hold
          </button>
        </div>
      )}
      <div aria-live="polite">
        {state === 'review' && (
          <ul className="jf-demo__check">
            <li className="is-done">Evaluation set passed</li>
            <li className="is-done">Fallback path checked</li>
            <li>Human sign-off: waiting</li>
          </ul>
        )}
        {state === 'hold' && <p className="jf-demo__note">Held. Nothing changes until a human says so.</p>}
      </div>
      {state !== 'ask' && (
        <button type="button" className="jf-textbtn" onClick={() => setState('ask')}>
          Reset demo
        </button>
      )}
    </div>
  );
}

const TABS = [
  { id: 'me', label: 'Me' },
  { id: 'journey', label: 'Journey' },
  { id: 'how', label: 'How I work' },
];

export default function About() {
  const zoneRef = useZone('about');
  const anchorRef = useAnchor('about');
  const [tab, setTab] = useState('me');
  const tabs = useRef([]);

  const onTabKey = (e) => {
    const i = TABS.findIndex((t) => t.id === tab);
    let to = null;
    if (e.key === 'ArrowRight') to = (i + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') to = (i - 1 + TABS.length) % TABS.length;
    if (to === null) return;
    e.preventDefault();
    setTab(TABS[to].id);
    tabs.current[to]?.focus();
  };

  return (
    <section id="about" ref={zoneRef} className="jf-section jf-about" aria-labelledby="about-title">
      <header className="jf-about__head">
        <div ref={anchorRef} className="jf-anchor jf-anchor--about">
          <Fallback role="neutral" />
        </div>
        <div>
          <p className="jf-kicker">About</p>
          <h2 id="about-title" className="jf-title jf-title--sm">
            Ammer, quickly.
          </h2>
        </div>
        <div className="jf-tabs jf-about__tabs" role="tablist" aria-label="About" onKeyDown={onTabKey}>
          {TABS.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => (tabs.current[i] = el)}
              type="button"
              role="tab"
              id={`about-tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls="about-panel"
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      <div
        id="about-panel"
        role="tabpanel"
        aria-labelledby={`about-tab-${tab}`}
        className="jf-about__panel jf-swap"
        key={tab}
      >
        {tab === 'me' && (
          <div className="jf-about__intro">
            <figure className="jf-portrait">
              <img
                src={portrait}
                alt="Ammer Saeed smiling, wearing round glasses and a dark varsity jacket"
                width="720"
                height="720"
              />
            </figure>
            <div>
              <p className="jf-section-lede">
                Studying at NUST, Islamabad. Solid at the core: AI, IoT, vision. Stretchy everywhere else.
              </p>
              <dl className="jf-facts">
                <div>
                  <dt>Education</dt>
                  <dd>
                    {PROFILE.education.degree}, {PROFILE.education.school} · {PROFILE.education.years}
                  </dd>
                </div>
                {EXPERIENCE.map((e) => (
                  <div key={e.org}>
                    <dt>{e.role}</dt>
                    <dd>
                      {e.org}
                      {e.when && ` · ${e.when}`}
                      {e.line && <span className="jf-facts__line">{e.line}</span>}
                    </dd>
                  </div>
                ))}
                <div>
                  <dt>Leadership</dt>
                  <dd>{LEADERSHIP}</dd>
                </div>
              </dl>
            </div>
          </div>
        )}

        {tab === 'journey' && (
          <div className="jf-velocity">
            <h3 className="jf-subtitle">{TIMELINE.length} stacks since late 2023. Each one shipped.</h3>
            <ol className="jf-timeline" aria-label="Learning timeline">
              {TIMELINE.map((t) => (
                <li key={t.shipped} style={{ '--blob': ROLES[t.role].theme.resin }}>
                  <span className="jf-timeline__when">{t.when}</span>
                  <span className="jf-timeline__learned">{t.learned}</span>
                  <span className="jf-timeline__shipped">→ {t.shipped}</span>
                </li>
              ))}
            </ol>
            <p className="jf-certs">
              <strong>Certifications:</strong> {CERTIFICATIONS.join(' · ')}
            </p>
          </div>
        )}

        {tab === 'how' && (
          <div className="jf-principles">
            <ul className="jf-principles__list">
              {PRINCIPLES.map((p) => (
                <li key={p.title}>
                  <strong>{p.title}.</strong> {p.body}
                </li>
              ))}
            </ul>
            <DecisionDemo />
          </div>
        )}
      </div>
    </section>
  );
}
