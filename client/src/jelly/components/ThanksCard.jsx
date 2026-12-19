import { useEffect, useRef } from 'react';
import { store, useStore } from '../state/store.js';

const selectOpen = (s) => s.thanks;
const close = () => store.setState({ thanks: false });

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
      </div>
    </div>
  );
}
