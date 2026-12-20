import { lazy, Suspense, useEffect, useState } from 'react';
import { useStore, store } from './state/store.js';
import ThemeLayer from './components/ThemeLayer.jsx';
import Guides from './components/Guides.jsx';
import Storyteller from './components/Storyteller.jsx';
import Slicer from './components/Slicer.jsx';
import Trap from './components/Trap.jsx';
import ThanksCard from './components/ThanksCard.jsx';
import { JellyOverlay } from './components/JellyControls.jsx';
import Hero from './sections/Hero.jsx';
import Work from './sections/Work.jsx';
import Contact from './sections/Contact.jsx';
import AmmerSwing from './components/AmmerSwing.jsx';
import { webglAvailable } from './scene/webgl.js';
import { anchorTarget } from './scene/anchors.js';
import { installNav } from './state/nav.js';
import Screen from './components/Screen.jsx';
import './styles/jelly.css';

// three.js and the scene load as a separate chunk; the page is usable before.
const JellyCanvas = lazy(() => import('./scene/JellyCanvas.jsx'));

const selectStatus = (s) => s.hero.status;
const selectWebgl = (s) => s.webgl;

export default function JellyPortfolio() {
  const status = useStore(selectStatus);
  const webgl = useStore(selectWebgl);
  const [canRender, setCanRender] = useState(false);

  useEffect(() => {
    document.title = 'Ammer Saeed';
    const ok = webglAvailable() && !new URLSearchParams(window.location.search).has('no3d');
    if (ok) setCanRender(true);
    else store.setState({ webgl: 'off' });
  }, []);

  // Screens, links, keys, wheel and swipes all go through the nav module.
  useEffect(() => installNav(), []);

  // Without WebGL nothing reads the anchors per frame; keep the reveal origin fresh.
  useEffect(() => {
    if (webgl === 'on') return undefined;
    const sync = () => anchorTarget();
    sync();
    const unsub = store.subscribe(sync);
    window.addEventListener('resize', sync);
    return () => {
      unsub();
      window.removeEventListener('resize', sync);
    };
  }, [webgl]);

  return (
    <div className={`jf ${webgl === 'on' ? 'jf-webgl' : ''}`}>
      <a className="jf-skip" href="#main">
        Skip to content
      </a>
      <ThemeLayer />
      {canRender && (
        <Suspense fallback={null}>
          <JellyCanvas />
        </Suspense>
      )}
      <Guides />
      <main id="main">
        <Screen id="hero">
          <Hero />
        </Screen>
        <Screen id="work">
          <Work />
        </Screen>
        <Screen id="contact">
          <Contact />
        </Screen>
      </main>
      <AmmerSwing />
      <Storyteller />
      <Trap />
      <Slicer />
      <JellyOverlay />
      <ThanksCard />
      <p className="sr-only" aria-live="polite">
        {status}
      </p>
    </div>
  );
}
