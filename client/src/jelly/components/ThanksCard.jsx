import { useEffect, useRef } from 'react';
import { store, useStore } from '../state/store.js';
import { go } from '../state/nav.js';

const selectOpen = (s) => s.thanks;
const close = () => store.setState({ thanks: false });
const askForDemo = () => {
  close();
  go({ zone: 'contact' });
};

/** Ammer, caught standing on his own Work screen. */
function MeCard({ btn }) {
  return (
    <>
      <p className="jf-thanks__kicker">Yep, that&rsquo;s me</p>
      <h2 id="jf-thanks-title" className="jf-thanks__title">
        Ammer, out from behind the code.
      </h2>
      <p>
        Usually the projects do the talking. Since you found me: hi. I build the AI behind them, from the first prompt to
        the production deploy.
      </p>
      <p className="jf-thanks__note">
        <b>Heads-up on live links.</b> AI is expensive to keep running around the clock, so some projects&rsquo; live
        URLs may be asleep. If one won&rsquo;t load, ask me for a demo and I&rsquo;ll walk you through it live.
      </p>
      <div className="jf-thanks__actions">
        <button type="button" className="jf-btn jf-btn--light jf-btn--sm" onClick={askForDemo}>
          Ask for a demo
        </button>
        <button ref={btn} type="button" className="jf-btn jf-btn--primary jf-btn--sm" onClick={close}>
          Back to the work
        </button>
      </div>
    </>
  );
}

/**
 * A little thank-you note: the look of this portfolio is a fan's tribute to
 * the art of Hollow Knight.
 */
export default function ThanksCard() {
  const open = useStore(selectOpen);
  const btn = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const back = document.activeElement;
    btn.current?.focus();
    const onKey = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (back instanceof HTMLElement) back.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="jf-thanks" onClick={close}>
      <div className="jf-thanks__card" role="dialog" aria-modal="true" aria-labelledby="jf-thanks-title" onClick={(e) => e.stopPropagation()}>
        {open === 'me' ? (
          <MeCard btn={btn} />
        ) : (
          <>
        <p className="jf-thanks__kicker">A note of appreciation</p>
        <h2 id="jf-thanks-title" className="jf-thanks__title">
          Inspired by the art of Hollow Knight
        </h2>
        <p>
          The look of this portfolio, its shadowy halls and city, the thorny roots, the silk threads and this little masked
          visitor, is inspired by the art of <b>Hollow Knight</b> and <b>Hollow Knight: Silksong</b> by Team Cherry.
        </p>
        <p>
          Their hand-drawn world is a big reason I love making things that feel alive. All credit for that world goes to
          them, and if you haven&rsquo;t played it yet, you really should.
        </p>
        <p className="jf-thanks__small">A fan tribute. Not affiliated with or endorsed by Team Cherry.</p>
        <div className="jf-thanks__actions">
          <a className="jf-btn jf-btn--light jf-btn--sm" href="https://www.teamcherry.com.au/" target="_blank" rel="noreferrer">
            Visit Team Cherry ↗
          </a>
          <button ref={btn} type="button" className="jf-btn jf-btn--primary jf-btn--sm" onClick={close}>
            Back to the portfolio
          </button>
        </div>
          </>
        )}
      </div>
    </div>
  );
}
