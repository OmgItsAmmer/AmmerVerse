/**
 * Capability catalog. Pure data (no asset imports) so the reducer and its
 * tests can import it under plain Node.
 *
 * ROLES  = the six disciplines (expertise carousel, page themes).
 * STACKS = extra tech-stack pieces that only exist as split-off jellies.
 * `shape` drives the vertex shader: one gel body pushed into a silhouette.
 */

export const ROLE_IDS = ['ai', 'vision', 'iot', 'fullstack', 'apps', 'systems'];

const SPHERE = {
  scale: [1, 1, 1],
  power: 2,
  pinch: 0,
  lobeAmp: 0,
  lobeCount: 3,
  bandAmp: 0,
  bandFreq: 3,
};

export const ROLES = {
  ai: {
    id: 'ai',
    label: 'AI & Agents',
    short: 'AI',
    word: 'AGENTS',
    nucleus: 'ai',
    description: 'Agents that triage, retrieve, and know when to ask a human.',
    skills: ['LangGraph', 'LangChain', 'RAG', 'pgvector', 'Ollama', 'OpenAI', 'FastAPI'],
    projectIds: ['sehat', 'nust-assistant', 'okiosk'],
    theme: { canvas: '#E4EAFF', ink: '#15214A', resin: '#5B74F2', accent: '#2645C4' },
    shape: { ...SPHERE, lobeAmp: 0.11, lobeCount: 3 },
  },
  vision: {
    id: 'vision',
    label: 'Computer Vision',
    short: 'Vision',
    word: 'VISION',
    nucleus: 'vision',
    description: 'Models that look at an image and say something useful.',
    skills: ['Deep learning', 'Image classification', 'Python', 'Flask', 'Power BI', 'Tableau'],
    projectIds: ['skin-cancer'],
    theme: { canvas: '#DDD8FB', ink: '#2B1954', resin: '#8E67E1', accent: '#5E35A4' },
    shape: { ...SPHERE, scale: [1.2, 0.84, 0.92], pinch: 0.34 },
  },
  iot: {
    id: 'iot',
    label: 'IoT & Edge',
    short: 'IoT',
    word: 'EDGE',
    nucleus: 'iot',
    description: 'Intelligence that lives on the device, offline included.',
    skills: ['On-device LLMs', 'Ollama', 'Offline-first', 'Rust', 'Edge functions'],
    projectIds: ['nust-assistant', 'okiosk'],
    theme: { canvas: '#CBECE2', ink: '#0E3A34', resin: '#22B09A', accent: '#0F6C5F' },
    shape: { ...SPHERE, scale: [0.94, 0.94, 0.94], power: 5.5 },
  },
  fullstack: {
    id: 'fullstack',
    label: 'Full-Stack',
    short: 'Full-stack',
    word: 'STACK',
    nucleus: 'fullstack',
    description: 'Interface to API to cloud. One person, the whole stack.',
    skills: ['React', 'Express', 'Flask', 'Supabase', 'PostgreSQL', 'Docker', 'GKE', 'Stripe'],
    projectIds: ['sportivex', 'streaming', 'kks-online'],
    theme: { canvas: '#F8D6C0', ink: '#47232A', resin: '#E6744A', accent: '#A23722' },
    shape: { ...SPHERE, scale: [1.1, 0.96, 1], power: 2.8, bandAmp: 0.07, bandFreq: 3 },
  },
  apps: {
    id: 'apps',
    label: 'Mobile & Desktop',
    short: 'Apps',
    word: 'APPS',
    nucleus: 'apps',
    description: 'Flutter apps that real shops run their day on.',
    skills: ['Flutter', 'Dart', 'Supabase', 'FCM', 'Google OAuth'],
    projectIds: ['dukaandar', 'kks-online'],
    theme: { canvas: '#F5E4AC', ink: '#382E17', resin: '#D19E22', accent: '#7A570F' },
    shape: { ...SPHERE, scale: [0.8, 1.14, 0.62], power: 4.2 },
  },
  systems: {
    id: 'systems',
    label: 'Rust & Systems',
    short: 'Systems',
    word: 'RUST',
    nucleus: 'systems',
    description: 'Fast Rust backends and architecture that stays simple.',
    skills: ['Rust', 'WebSockets', 'Microservices', 'Software architecture', 'C++'],
    projectIds: ['okiosk', 'streaming'],
    theme: { canvas: '#DCE3EA', ink: '#1A2530', resin: '#5D7C97', accent: '#2C465E' },
    shape: { ...SPHERE, lobeAmp: 0.05, lobeCount: 8 },
  },
};

/** Tech-stack pieces: only ever seen as split-off jellies. */
export const STACKS = {
  flutter: {
    id: 'flutter',
    label: 'Flutter',
    short: 'Flutter',
    theme: { resin: '#2FA7E6', accent: '#0C5F94' },
    shape: { ...SPHERE, scale: [0.86, 1.12, 0.8], power: 3.4, pinch: 0.2, lobeAmp: 0.07, lobeCount: 2 },
  },
  rust: {
    id: 'rust',
    label: 'Rust',
    short: 'Rust',
    theme: { resin: '#E0733A', accent: '#8F3A12' },
    shape: { ...SPHERE, power: 2.4, lobeAmp: 0.13, lobeCount: 9 },
  },
  python: {
    id: 'python',
    label: 'Python',
    short: 'Python',
    theme: { resin: '#F2C230', accent: '#2F6FB0' },
    shape: { ...SPHERE, scale: [1.12, 0.94, 1], bandAmp: 0.09, bandFreq: 2 },
  },
  csharp: {
    id: 'csharp',
    label: 'C#',
    short: 'C#',
    theme: { resin: '#A24BD1', accent: '#5C1E86' },
    shape: { ...SPHERE, power: 3, lobeAmp: 0.1, lobeCount: 6 },
  },
  web: {
    id: 'web',
    label: 'Web',
    short: 'Web',
    theme: { resin: '#E8497A', accent: '#9A1F49' },
    shape: { ...SPHERE, bandAmp: 0.1, bandFreq: 4 },
  },
  desktop: {
    id: 'desktop',
    label: 'Desktop',
    short: 'Desktop',
    theme: { resin: '#3FBF8F', accent: '#14694A' },
    shape: { ...SPHERE, scale: [1.26, 0.84, 0.6], power: 4.6 },
  },
};

/** Order in which pieces break off (skipping any already out). */
export const PIECE_ORDER = ['flutter', 'rust', 'python', 'csharp', 'web', 'desktop', 'ai', 'vision', 'iot'];

/**
 * Pieces that only exist on one screen. Home pulls out little things about
 * me (content in data/moments.js); Expertise pulls out the disciplines plus
 * a toolbox. Kept here, asset-free, so the reducer tests run under Node.
 */
const tint = (resin, accent) => ({ resin, accent });
const BLOB = { ...SPHERE, lobeAmp: 0.07, lobeCount: 2 };
export const MOMENT_PIECES = {
  islamabad: { id: 'islamabad', short: 'Islamabad', theme: tint('#6FA8DC', '#2F5F8F'), shape: BLOB },
  rapids: { id: 'rapids', short: 'Rapids AI', theme: tint('#E2403A', '#9C1F1B'), shape: BLOB },
  pfp: { id: 'pfp', short: '#1', theme: tint('#7DC23B', '#3E7A12'), shape: BLOB },
  student: { id: 'student', short: 'Student', theme: tint('#4FA3F7', '#1F63B8'), shape: BLOB },
  event: { id: 'event', short: 'Dressed up', theme: tint('#9B6CF2', '#5B33B5'), shape: BLOB },
  founder: { id: 'founder', short: 'DukaanDar', theme: tint('#F2679B', '#B8295F'), shape: BLOB },
  'rust-summer': { id: 'rust-summer', short: 'Summer 2024', theme: tint('#FF8A5B', '#C24E22'), shape: BLOB },
  offclock: { id: 'offclock', short: 'Off the clock', theme: tint('#F5B921', '#B07A00'), shape: BLOB },
  hustle: { id: 'hustle', short: 'Hustle Hour', theme: tint('#2EC4A0', '#12806A'), shape: BLOB },
  gym: { id: 'gym', short: 'Gym', theme: tint('#5B74F2', '#2645C4'), shape: BLOB },
};
// Home: #1, the profile picture, then Rapids AI, then Islamabad. Add ids back here to bring the others back.
export const MOMENT_IDS = ['pfp', 'rapids', 'islamabad'];

/**
 * Work pulls out projects, one per piece (content and pictures in
 * data/projects.js; the ids must match).
 */
export const PROJECT_PIECES = {
  'care-ai': { id: 'care-ai', short: 'CARE AI', theme: tint('#E26D8A', '#A33352'), shape: BLOB },
  autopulse: { id: 'autopulse', short: 'AutoPulse', theme: tint('#3E8EF0', '#1A56A8'), shape: BLOB },
  diarization: { id: 'diarization', short: 'Speaker Diarization', theme: tint('#C9A227', '#86690F'), shape: BLOB },
  harf: { id: 'harf', short: 'Harf', theme: tint('#2F9E78', '#176A4F'), shape: BLOB },
  watchline: { id: 'watchline', short: 'Watchline', theme: tint('#3FC06E', '#1C7A40'), shape: BLOB },
  dukaandar: { id: 'dukaandar', short: 'DukaanDar', theme: tint('#F08A3C', '#B0521A'), shape: BLOB },
  sehat: { id: 'sehat', short: 'Sehat', theme: tint('#2EC4A0', '#12806A'), shape: BLOB },
  okiosk: { id: 'okiosk', short: 'okiosk', theme: tint('#FF8A5B', '#C24E22'), shape: BLOB },
  sportivex: { id: 'sportivex', short: 'Sportivex', theme: tint('#7DC23B', '#3E7A12'), shape: BLOB },
  'nust-assistant': { id: 'nust-assistant', short: 'NUST Assistant', theme: tint('#4FA3F7', '#1F63B8'), shape: BLOB },
  'skin-cancer': { id: 'skin-cancer', short: 'Skin-cancer AI', theme: tint('#F2679B', '#B8295F'), shape: BLOB },
  streaming: { id: 'streaming', short: 'Streaming', theme: tint('#9B6CF2', '#5B33B5'), shape: BLOB },
  'kks-online': { id: 'kks-online', short: 'KKS Online', theme: tint('#F5B921', '#B07A00'), shape: BLOB },
  'fashion-oracle': { id: 'fashion-oracle', short: 'Fashion Oracle', theme: tint('#E0567A', '#9E2448'), shape: BLOB },
  epigraph: { id: 'epigraph', short: 'EpiGraph', theme: tint('#3FB6C9', '#1A7685'), shape: BLOB },
};
// Every project now has a thumbnail. To hide one, filter it out here.
export const WORK_IDS = Object.keys(PROJECT_PIECES);

/**
 * Work's Easter egg: categories come out of the cage too, and hold their
 * projects up on silk, one column each.
 */
const ALL_CATEGORIES = {
  'cat-ai': { id: 'cat-ai', short: 'AI projects', theme: tint('#B58CF5', '#6A3FC0'), shape: BLOB, projects: ['care-ai', 'autopulse', 'sehat', 'nust-assistant'] },
  'cat-vision': { id: 'cat-vision', short: 'Vision & speech', theme: tint('#E0B93E', '#9A7814'), shape: BLOB, projects: ['diarization', 'harf', 'watchline', 'skin-cancer'] },
  'cat-web': { id: 'cat-web', short: 'Web projects', theme: tint('#5BB8F2', '#1F6FB0'), shape: BLOB, projects: ['kks-online', 'okiosk', 'sportivex', 'fashion-oracle', 'epigraph'] },
  'cat-mobile': { id: 'cat-mobile', short: 'Apps', theme: tint('#5FD3A0', '#1E8A5C'), shape: BLOB, projects: ['dukaandar'] },
  'cat-cloud': { id: 'cat-cloud', short: 'Cloud projects', theme: tint('#F2A65B', '#B5651D'), shape: BLOB, projects: ['streaming'] },
};
// Each category keeps only the projects on show; empty ones are left out.
export const CATEGORY_PIECES = Object.fromEntries(
  Object.entries(ALL_CATEGORIES)
    .map(([id, c]) => [id, { ...c, projects: c.projects.filter((p) => WORK_IDS.includes(p)) }])
    .filter(([, c]) => c.projects.length > 0),
);
export const CATEGORY_IDS = Object.keys(CATEGORY_PIECES);
export const WORK_DECK = [...WORK_IDS, ...CATEGORY_IDS];

export const TOOLBOX = { id: 'toolbox', label: 'Toolbox', short: 'Toolbox', theme: tint('#F5B921', '#B07A00'), shape: BLOB };
export const EXPERTISE_IDS = [...ROLE_IDS, 'toolbox'];

/** Which pieces a screen's jelly holds. Other screens use PIECE_ORDER. */
export function deckFor(zone) {
  if (zone === 'hero') return MOMENT_IDS;
  if (zone === 'expertise') return EXPERTISE_IDS;
  if (zone === 'work') return WORK_DECK;
  return PIECE_ORDER;
}

/** Role, stack, moment or toolbox record for any piece id. */
export const pieceInfo = (id) =>
  ROLES[id] ?? STACKS[id] ?? MOMENT_PIECES[id] ?? PROJECT_PIECES[id] ?? CATEGORY_PIECES[id] ?? (id === 'toolbox' ? TOOLBOX : undefined);

/** Themes for zones that are not tied to one role. */
export const ZONE_THEMES = {
  // First screen: its own lime-jelly colour, not borrowed from a discipline.
  hero: { canvas: '#E6F6C9', ink: '#20330C', resin: '#7DC23B', accent: '#3E7A12' },
  neutral: { canvas: '#F3F2EE', ink: '#1C232C', resin: '#7187AA', accent: '#233B58' },
  contact: { canvas: '#F1E2E7', ink: '#3E2133', resin: '#C97C9C', accent: '#86456A' },
  // Work: a dark treasure hall. Charcoal, with gold for ink and jelly.
  work: { canvas: '#24211D', ink: '#E8D7AE', resin: '#D4A23A', accent: '#8A6414' },
};

/**
 * Work cycles through these: always a dark hall in gold light, but the dark
 * shifts colour (charcoal, navy, plum, forest, wine, slate).
 */
export const WORK_TINTS = [
  // Close neighbours, so the hall shifts mood gently rather than flashing.
  { canvas: '#24211D', ink: '#E8D7AE', resin: '#D4A23A', accent: '#8A6414' }, // charcoal
  { canvas: '#1F2328', ink: '#E2D9C0', resin: '#D0A64C', accent: '#7E6422' }, // slate
  { canvas: '#27201E', ink: '#EAD6C0', resin: '#D69F4C', accent: '#8A5B24' }, // espresso
  { canvas: '#212420', ink: '#DFDEC2', resin: '#CBA64C', accent: '#776522' }, // olive
  { canvas: '#24202A', ink: '#E6D8C8', resin: '#D3A350', accent: '#83602A' }, // dusk
];

/** Home screen cycles through these, each one blooming out of the jelly. */
export const HERO_TINTS = [
  // One soft family: same lightness, gentle saturation, so the cycle stays
  // colourful without glaring, and sits well next to Work and Contact.
  { canvas: '#E9F2DC', ink: '#25331B', resin: '#8CBF5E', accent: '#4C7A2C' }, // sage
  { canvas: '#E2EBF5', ink: '#1A2A3D', resin: '#72A2D6', accent: '#335F90' }, // sky
  { canvas: '#EAE5F3', ink: '#2C2340', resin: '#9C86D2', accent: '#5B4893' }, // lilac
  { canvas: '#F3E4E8', ink: '#43222F', resin: '#D9879F', accent: '#9E4B69' }, // rose
  { canvas: '#F4E8DE', ink: '#44291C', resin: '#E29D78', accent: '#A15D39' }, // peach
  { canvas: '#F3EDDA', ink: '#3A3016', resin: '#D9B45E', accent: '#957326' }, // honey
  { canvas: '#E0EFE8', ink: '#193A31', resin: '#63B89C', accent: '#2C7B65' }, // mint
];

export const ZONE_SHAPES = {
  neutral: { ...SPHERE, scale: [1.04, 0.96, 1] },
  contact: { ...SPHERE },
};

export function nextRoleId(id, step = 1) {
  const i = ROLE_IDS.indexOf(id);
  const n = ROLE_IDS.length;
  return ROLE_IDS[(((i < 0 ? 0 : i) + step) % n + n) % n];
}

/** Next piece id in PIECE_ORDER that is not in `taken`. */
export function nextPiece(id, step = 1, taken = [], order = PIECE_ORDER) {
  const n = order.length;
  const start = order.indexOf(id);
  for (let k = 1; k <= n; k += 1) {
    const cand = order[(((start + step * k) % n) + n) % n];
    if (!taken.includes(cand)) return cand;
  }
  return id;
}
