import { useEffect, useRef, useState } from 'react';
import './LandingPage.css';
import SpaceTravelSection from '../../components/SpaceTravelSection/SpaceTravelSection.jsx';
import { DECK_IDS, getPos, goBy, subscribePos } from '../../utils/deck.js';

// Global ambient layers (always present)
import Navbar from '../../components/Navbar.jsx';
import Starfield from './components/Starfield';
import SpaceMaterialsOrbit from './components/SpaceMaterialsOrbit/SpaceMaterialsOrbit';

// Sections
import HeroSection from './components/HeroSection/HeroSection.jsx';
import ProjectConstellation from './components/ProjectConstellation/ProjectConstellation.jsx';
import StackurnSection from './components/StackurnSection/StackurnSection.jsx';
import AchievementsSection from './components/AchievementsSection/AchievementsSection.jsx';
import ContactSection from './components/ContactSection/ContactSection.jsx';

// Shared popups
import ProjectPopup from './components/ProjectPopup';
import MessagePopup from './components/MessagePopup';

const PANEL_COUNT = DECK_IDS.length;

/** Slides the track to the animated deck position and parks off-screen panels. */
function useDeckTrack(trackRef) {
    useEffect(() => {
        const track = trackRef.current;
        if (!track) return undefined;
        const panels = Array.from(track.children);
        const hidden = new Array(panels.length).fill(null);

        const apply = (pos) => {
            track.style.transform = `translate3d(${(-pos * 100) / PANEL_COUNT}%, 0, 0)`;
            panels.forEach((panel, i) => {
                // Only the panel(s) actually on screen need to paint.
                const off = Math.abs(pos - i) >= 1.02;
                if (hidden[i] !== off) {
                    panel.style.visibility = off ? 'hidden' : 'visible';
                    hidden[i] = off;
                }
            });
        };

        apply(getPos());
        return subscribePos(apply);
    }, [trackRef]);
}

/** Arrow keys move between panels (the dock buttons are the primary control). */
function useDeckKeys() {
    useEffect(() => {
        const onKeyDown = (event) => {
            if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
            const el = event.target;
            if (
                el instanceof HTMLElement &&
                (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
            ) {
                return;
            }
            if (event.key === 'ArrowRight') goBy(1);
            else if (event.key === 'ArrowLeft') goBy(-1);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);
}

export default function LandingPage() {
    const [selectedProject, setSelectedProject] = useState(null);
    const [isMessagePopupOpen, setIsMessagePopupOpen] = useState(false);
    const trackRef = useRef(null);

    useDeckTrack(trackRef);
    useDeckKeys();

    return (
        <div className="landing-page">
            {/* Fixed layers — outside the sliding track so they stay viewport-locked */}
            <Starfield />
            <SpaceMaterialsOrbit />
            <Navbar />

            <div className="deck">
                <div
                    ref={trackRef}
                    className="deck-track"
                    style={{ width: `${PANEL_COUNT * 100}vw` }}
                >
                    <SpaceTravelSection id="hero" fill>
                        <HeroSection />
                    </SpaceTravelSection>

                    <SpaceTravelSection id="my-projects" fill>
                        <ProjectConstellation />
                    </SpaceTravelSection>

                    <SpaceTravelSection id="stackurn">
                        <StackurnSection onProjectClick={setSelectedProject} />
                    </SpaceTravelSection>

                    <SpaceTravelSection id="achievements">
                        <AchievementsSection />
                    </SpaceTravelSection>

                    <SpaceTravelSection id="contact">
                        <ContactSection
                            onContactClick={() => setIsMessagePopupOpen(true)}
                        />
                    </SpaceTravelSection>
                </div>
            </div>

            {/* ─── Global overlays ─────────────────────────────────────── */}
            {selectedProject && (
                <ProjectPopup
                    project={selectedProject}
                    onClose={() => setSelectedProject(null)}
                />
            )}

            {isMessagePopupOpen && (
                <MessagePopup
                    onClose={() => setIsMessagePopupOpen(false)}
                />
            )}
        </div>
    );
}
