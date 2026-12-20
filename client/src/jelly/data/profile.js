/** Personal details, taken from Ammer's CV and the existing AmmerVerse site. */

export const PROFILE = {
  name: 'Ammer Saeed',
  title: 'I build AI, IoT and vision things.',
  location: 'Islamabad, Pakistan',
  email: 'ammersaeed21@gmail.com',
  // WhatsApp number in international form, for wa.me links (0323 6508184).
  whatsapp: '923236508184',
  links: {
    github: 'https://github.com/OmgItsAmmer',
    linkedin: 'https://www.linkedin.com/in/ammersaeed21',
    upwork: 'https://www.upwork.com/freelancers/~01ab9339d7aa230b91',
  },
  education: {
    degree: 'BS Software Engineering',
    school: 'National University of Sciences and Technology (NUST)',
    years: '2023 – 2027 (in progress)',
  },
};

export const EXPERIENCE = [
  {
    role: 'Founder',
    org: 'DukaanDar',
    when: '',
    line: '',
  },
  {
    role: 'Rust Developer & Software Architect',
    org: 'BlueDiamondAI',
    when: 'Jul – Sep 2024',
    line: 'Real-time Rust chat service, plus a Rust course curriculum.',
  },
  {
    role: 'ML/DL Intern',
    org: 'Murrabi Lab',
    when: 'Jun – Sep 2024',
    line: 'Skin-cancer detection model and its dashboards.',
  },
];

export const CERTIFICATIONS = [
  'Rust Fundamentals (Duke University)',
  'Rust for LLMOps (Duke University)',
  'Introduction to Large Language Models (Google Cloud)',
  'Advanced Learning Algorithms (DeepLearning.AI)',
];

export const LEADERSHIP =
  'President, The Hustle Hour (SEECS, NUST). Led a team of 12 that brought in founders from Markaz, Vector, Inlights and Search O Pal.';

export const LANGUAGES = 'English (fluent) · Urdu (native) · German (intermediate)';

/**
 * Learning velocity: each entry is a stack I picked up and shipped something
 * with. Dates come from the project and job dates on my CV.
 */
export const TIMELINE = [
  { when: 'Oct 2023', learned: 'Python · Flask · information retrieval', shipped: 'Fashion Oracle', role: 'fullstack' },
  { when: 'Mar 2024', learned: 'Flutter · Dart · Supabase', shipped: 'OMGx POS', role: 'apps' },
  { when: 'Mar 2024', learned: 'Graph algorithms · React', shipped: 'EpiGraph', role: 'systems' },
  { when: 'Jun 2024', learned: 'Deep learning · computer vision', shipped: 'Skin-cancer detection', role: 'vision' },
  { when: 'Jul 2024', learned: 'Rust · WebSockets', shipped: 'BlueDiamondAI chat service', role: 'systems' },
  { when: 'Sep 2024', learned: 'Express · Stripe · QR attendance', shipped: 'Sportivex', role: 'fullstack' },
  { when: 'Nov 2024', learned: 'Docker · Kubernetes · GCP', shipped: 'Video streaming platform', role: 'fullstack' },
  { when: '2024 – 25', learned: 'LangGraph · RAG · pgvector', shipped: 'Sehat', role: 'ai' },
  { when: '2024 – 25', learned: 'On-device LLMs · Ollama', shipped: 'NUST Admissions Assistant', role: 'iot' },
  { when: 'Sep 2025', learned: 'Agentic commerce · Rust + React', shipped: 'okiosk', role: 'ai' },
  { when: 'Jan 2026', learned: 'Three.js · GLSL shaders', shipped: 'This jelly', role: 'vision' },
];
