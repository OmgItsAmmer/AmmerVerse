import { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import './Navbar.css';
import cvPdf from '../assets/Docs/cv.pdf';
import mobileDevResumePdf from '../assets/Docs/mobile_dev_resume.pdf';
import webResumePdf from '../assets/Docs/web_resume.pdf';
import aiResumePdf from '../assets/Docs/AI_resume.pdf';

import { DECK_IDS, getTarget, goToId, subscribeTarget } from '../utils/deck';

const NAV_LINKS = [
    { label: 'Intro', id: 'hero' },
    { label: 'Projects', id: 'my-projects' },
    { label: 'Stackurn', id: 'stackurn' },
    { label: 'Achievements', id: 'achievements' },
    { label: 'Contact', id: 'contact' },
];

const RESUMES = [
    { label: 'Full CV', pdf: cvPdf, filename: 'Ammer_Saeed_CV.pdf' },
    { label: 'AI / LLM', pdf: aiResumePdf, filename: 'Ammer_Saeed_AI_Resume.pdf' },
    { label: 'Web', pdf: webResumePdf, filename: 'Ammer_Saeed_Web_Resume.pdf' },
    { label: 'Mobile', pdf: mobileDevResumePdf, filename: 'Ammer_Saeed_Mobile_Resume.pdf' },
];

/**
 * Single bottom-left dock. There is deliberately no top header bar: a solid
 * strip across the top of a full-bleed space scene breaks the immersion, and the
 * resume download it held is more prominent here, at the end of the nav list,
 * than it was as a small button in a corner.
 */
export default function Navbar() {
    const [isResumeOpen, setIsResumeOpen] = useState(false);
    const activeIndex = useSyncExternalStore(subscribeTarget, getTarget, getTarget);
    const activeId = DECK_IDS[activeIndex];
    const resumeRef = useRef(null);

    useEffect(() => {
        if (!isResumeOpen) return undefined;

        const onPointerDown = (event) => {
            if (resumeRef.current && !resumeRef.current.contains(event.target)) {
                setIsResumeOpen(false);
            }
        };
        const onKeyDown = (event) => {
            if (event.key === 'Escape') setIsResumeOpen(false);
        };

        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [isResumeOpen]);

    const handleDownload = (pdf, filename) => {
        const link = document.createElement('a');
        link.href = pdf;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setIsResumeOpen(false);
    };

    return (
        <nav className="navbar-tabs-dock" aria-label="Site navigation">
            <div className="navbar-tabs-container">
                {NAV_LINKS.map(({ label, id }) => (
                    <button
                        key={id}
                        type="button"
                        className={`nav-link${activeId === id ? ' nav-link--active' : ''}`}
                        aria-current={activeId === id ? 'true' : undefined}
                        onClick={() => goToId(id)}
                    >
                        {label}
                    </button>
                ))}

                <span className="navbar-dock-divider" aria-hidden="true" />

                <div className="navbar-resume" ref={resumeRef}>
                    <button
                        type="button"
                        className={`navbar-resume-toggle${isResumeOpen ? ' is-open' : ''}`}
                        onClick={() => setIsResumeOpen((open) => !open)}
                        aria-expanded={isResumeOpen}
                        aria-haspopup="true"
                    >
                        <svg
                            className="navbar-resume-icon"
                            viewBox="0 0 24 24"
                            width="14"
                            height="14"
                            aria-hidden="true"
                        >
                            <path
                                d="M12 3v12m0 0 4.5-4.5M12 15l-4.5-4.5M4 19h16"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                        Resume
                    </button>

                    {isResumeOpen && (
                        <ul className="navbar-resume-menu">
                            {RESUMES.map(({ label, pdf, filename }) => (
                                <li key={label}>
                                    <button
                                        type="button"
                                        className="navbar-resume-item"
                                        onClick={() => handleDownload(pdf, filename)}
                                    >
                                        {label}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </nav>
    );
}
