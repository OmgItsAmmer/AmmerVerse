import { PROJECTS } from './developerModels.js';

/**
 * Constellation layout for the projects browser.
 *
 * Every node maps to a real entry in PROJECTS by id, so the card content stays
 * the single source of truth in developerModels.js. Node coordinates are
 * normalised (0..1) inside the constellation stage:
 *
 *   d = desktop / tablet position (three groups spread horizontally)
 *   m = mobile position (groups stacked vertically so nothing gets crushed)
 *
 * Shapes are deliberately irregular. Perfect polygons read as UI decoration
 * rather than as stars.
 */

const byId = new Map(PROJECTS.map((project) => [project.id, project]));

/** Disambiguates the two OMGx POS entries, which share a name across platforms. */
const PLATFORM_SUFFIX = {
    6: 'Desktop',
    7: 'Mobile',
};

function node(id, label, d, m) {
    const project = byId.get(id);
    if (!project) return null;
    return {
        id,
        label,
        d,
        m,
        project,
        displayName: PLATFORM_SUFFIX[id]
            ? `${project.name} (${PLATFORM_SUFFIX[id]})`
            : project.name,
    };
}

export const CONSTELLATIONS = [
    {
        key: 'ai',
        label: 'AI / LLM',
        accent: '#8d7bdc',
        nodes: [
            node(10, 'Sehat', { x: 0.145, y: 0.24 }, { x: 0.24, y: 0.13 }),
            node(11, 'okiosk', { x: 0.250, y: 0.52 }, { x: 0.62, y: 0.20 }),
            node(12, 'NUST FAQ', { x: 0.090, y: 0.74 }, { x: 0.16, y: 0.29 }),
        ].filter(Boolean),
        // Index pairs into `nodes`.
        edges: [
            [0, 1],
            [1, 2],
            [2, 0],
        ],
    },
    {
        key: 'web',
        label: 'Full-Stack Web',
        accent: '#aac8ff',
        nodes: [
            node(2, 'Sportivex', { x: 0.432, y: 0.20 }, { x: 0.30, y: 0.44 }),
            node(3, 'Streaming', { x: 0.568, y: 0.38 }, { x: 0.70, y: 0.51 }),
            node(4, 'Fashion Oracle', { x: 0.452, y: 0.62 }, { x: 0.22, y: 0.60 }),
            node(5, 'EpiGraph', { x: 0.596, y: 0.76 }, { x: 0.64, y: 0.68 }),
        ].filter(Boolean),
        edges: [
            [0, 1],
            [1, 3],
            [3, 2],
            [2, 0],
            [0, 3],
        ],
    },
    {
        key: 'apps',
        label: 'Mobile / Desktop',
        accent: '#dcecff',
        nodes: [
            node(1, 'KKs Online', { x: 0.792, y: 0.26 }, { x: 0.28, y: 0.80 }),
            node(7, 'OMGx Mobile', { x: 0.902, y: 0.52 }, { x: 0.72, y: 0.86 }),
            node(6, 'OMGx Desktop', { x: 0.752, y: 0.72 }, { x: 0.20, y: 0.93 }),
        ].filter(Boolean),
        edges: [
            [0, 1],
            [1, 2],
            [2, 0],
        ],
    },
];

/** Flat node list with group metadata attached, for hit targets and keyboard order. */
export const CONSTELLATION_NODES = CONSTELLATIONS.flatMap((group) =>
    group.nodes.map((n, index) => ({
        ...n,
        key: `${group.key}-${n.id}`,
        groupKey: group.key,
        groupLabel: group.label,
        accent: group.accent,
        indexInGroup: index,
    })),
);

/** Short tag list for the detail card, built from the project's tech stack. */
export function projectTags(project) {
    const { techStack = {} } = project;
    return [techStack.frontend, techStack.backend, techStack.database]
        .filter(Boolean)
        .flatMap((value) => value.split(/,\s*/))
        .map((value) => value.trim())
        .filter(Boolean)
        .slice(0, 5);
}

/** First sentence or two of the description, so the card stays minimal. */
export function shortDescription(project, maxLength = 190) {
    const text = (project.description || '').replace(/\s+/g, ' ').trim();
    if (text.length <= maxLength) return text;
    const cut = text.slice(0, maxLength);
    const lastStop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('; '));
    if (lastStop > maxLength * 0.5) return cut.slice(0, lastStop + 1);
    return `${cut.slice(0, cut.lastIndexOf(' '))}...`;
}
