import './ProjectPreviewFrame.css';

/**
 * Device-appropriate preview shell.
 *
 * Three templates, picked from what the project actually is:
 *   browser  - web apps and AI services, shown in a browser window with a URL bar
 *   phone    - Flutter mobile apps, shown in a handset shell with a notch
 *   desktop  - Flutter desktop apps, shown in a native window with a title bar
 *
 * A single generic card treated a phone app and a POS desktop app as the same
 * thing, which threw away the most immediately readable fact about each project.
 */

/** Maps a project onto a template using its stack, falling back to category. */
function frameVariantFor(project) {
    const frontend = (project?.techStack?.frontend || '').toLowerCase();
    if (frontend.includes('desktop')) return 'desktop';
    if (frontend.includes('mobile') || frontend.includes('flutter')) return 'phone';

    switch (project?.category) {
        case 'mobile':
            return 'phone';
        case 'desktop':
            return 'desktop';
        default:
            return 'browser';
    }
}

/** Fake host name for the browser chrome, derived from the project name. */
function hostFor(project) {
    const slug = (project?.name || 'project')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    return `${slug}.app`;
}

/**
 * Stand-in UI for projects with no screenshot on disk (the AI services).
 * Built from blocks that echo a real interface rather than a gradient with text
 * stamped on it.
 */
function MockInterface({ variant }) {
    return (
        <div className={`pv-mock pv-mock--${variant}`} aria-hidden="true">
            {variant !== 'phone' && (
                <div className="pv-mock__sidebar">
                    <span className="pv-mock__logo" />
                    <span className="pv-mock__navline" />
                    <span className="pv-mock__navline pv-mock__navline--active" />
                    <span className="pv-mock__navline" />
                    <span className="pv-mock__navline pv-mock__navline--short" />
                </div>
            )}
            <div className="pv-mock__body">
                <div className="pv-mock__toolbar">
                    <span className="pv-mock__pill" />
                    <span className="pv-mock__pill pv-mock__pill--wide" />
                </div>
                <div className="pv-mock__grid">
                    <span className="pv-mock__tile pv-mock__tile--tall" />
                    <span className="pv-mock__tile" />
                    <span className="pv-mock__tile" />
                    <span className="pv-mock__tile pv-mock__tile--wide" />
                </div>
                <div className="pv-mock__rows">
                    <span className="pv-mock__row" />
                    <span className="pv-mock__row pv-mock__row--short" />
                    <span className="pv-mock__row" />
                </div>
            </div>
        </div>
    );
}

export default function ProjectPreviewFrame({ project, image, variant }) {
    const kind = variant ?? frameVariantFor(project);

    const screen = image ? (
        <img
            className="pv-screen-img"
            src={image}
            alt={`${project?.name ?? 'Project'} interface`}
            loading="lazy"
            decoding="async"
        />
    ) : (
        <MockInterface variant={kind} />
    );

    if (kind === 'phone') {
        return (
            <div className="pv-frame pv-frame--phone liquid-glass">
                <span className="pv-phone__notch" aria-hidden="true" />
                <div className="pv-screen pv-screen--phone">{screen}</div>
                <span className="pv-phone__bar" aria-hidden="true" />
            </div>
        );
    }

    if (kind === 'desktop') {
        return (
            <div className="pv-frame pv-frame--desktop liquid-glass">
                <div className="pv-titlebar" aria-hidden="true">
                    <span className="pv-titlebar__text">{project?.name}</span>
                    <span className="pv-winbtns">
                        <i /> <i /> <i className="pv-winbtns__close" />
                    </span>
                </div>
                <div className="pv-screen pv-screen--desktop">{screen}</div>
            </div>
        );
    }

    return (
        <div className="pv-frame pv-frame--browser liquid-glass">
            <div className="pv-browserbar" aria-hidden="true">
                <span className="pv-dots">
                    <i /> <i /> <i />
                </span>
                <span className="pv-urlbar">{hostFor(project)}</span>
            </div>
            <div className="pv-screen pv-screen--browser">{screen}</div>
        </div>
    );
}
