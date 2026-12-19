/**
 * Project content. Every fact here comes from Ammer's CVs or the existing
 * AmmerVerse project data. Edit freely: the scene code only reads `role`.
 */
import sehatShot from '../assets/sehat.webp';
import okioskShot from '../assets/okiosk.webp';
import sportivexShot from '../assets/sportivex.webp';
import kksShot from '../assets/kks.webp';
import dukaandarShot from '../assets/dukaandar.webp';
import careShot from '../assets/care-ai.webp';
import autopulseShot from '../assets/autopulse.webp';
import diarizationShot from '../assets/speaker-diarization.webp';
import watchlineShot from '../assets/watchline.webp';
import harfShot from '../assets/harf.webp';
import nustShot from '../assets/nust-assistant.webp';
import skinShot from '../assets/skin-cancer.webp';
import streamingShot from '../assets/streaming.webp';
import fashionShot from '../assets/fashion-oracle.webp';
import epigraphShot from '../assets/epigraph.webp';

/**
 * The newest, most important work (details from docs/PROJECTS.md, checked
 * against each project's code and docs on 19 Dec 2026).
 */
export const LATEST = [
  {
    id: 'care-ai',
    name: 'CARE AI',
    role: 'ai',
    line: 'An AI friend that actually remembers: names, dates, what you like, across text and voice. Hybrid, reranked memory search, walled off per user, with Stripe weekly budgets.',
    stack: ['FastAPI', 'LangGraph', 'Qdrant', 'Redis', 'Next.js'],
    links: [{ label: 'Live site', href: 'https://arizona-ai-front-end.vercel.app' }],
    image: careShot,
    imageAlt: 'CARE AI thumbnail: an AI companion that remembers across chats',
  },
  {
    id: 'autopulse',
    name: 'AutoPulse',
    role: 'ai',
    line: 'A dealership CRM that never ghosts a lead. Replies in seconds, follows up until there’s a booking, and can’t quote a price no tool gave it. 1,924 tests; the AI layer is built, not live yet.',
    stack: ['LangGraph', 'Pydantic AI', 'FastAPI', 'Next.js', 'BullMQ'],
    links: [{ label: "Client's product", href: 'https://www.autopulse.ai' }],
    image: autopulseShot,
    imageAlt: 'AutoPulse thumbnail: an AI CRM for car dealerships',
  },
  {
    id: 'diarization',
    name: 'Speaker Diarization',
    role: 'vision',
    when: 'Real-time audio',
    line: 'Who said what, live. Names every speaker in a meeting stream and types the transcript as they talk. 96.5% right on days it never heard; captions 1.1 s behind. One RTX 3090, zero cloud.',
    stack: ['Silero VAD', 'WeSpeaker', 'Kyutai STT', 'ONNX'],
    links: [],
    image: diarizationShot,
    imageAlt: 'Speaker diarization thumbnail: live speaker names and a who-spoke-when timeline',
  },
  {
    id: 'harf',
    name: 'Harf: Urdu OCR',
    role: 'vision',
    when: 'Qwen hackathon winner',
    line: 'Won the Qwen hackathon. Snap a photo of Urdu, printed or handwritten, and get text back, offline on a plain CPU. 7.9% character error rate; Tesseract manages 18.7%.',
    stack: ['Qwen3-VL-2B', 'LoRA', 'GGUF', 'llama.cpp'],
    links: [
      { label: 'GitHub', href: 'https://github.com/OmgItsAmmer/urdu-nastaliq-ocr-qwen3vl' },
      { label: 'Model', href: 'https://huggingface.co/OmgItsAmmer/urdu-nastaliq-ocr-qwen3vl-2b-GGUF' },
    ],
    image: harfShot,
    imageAlt: 'Harf thumbnail: Urdu Nastaliq text read from a photo, with error rates compared to Tesseract',
  },
  {
    id: 'watchline',
    name: 'Watchline VMS',
    role: 'vision',
    line: 'CCTV that pays attention. Spots and tracks people, then flags zone intrusions, line crossings and wrong-way walkers. The video is never re-encoded.',
    stack: ['Tauri', 'React', 'FastAPI', 'YOLO', 'pgvector'],
    links: [{ label: 'Walkthrough', href: 'https://drive.google.com/file/d/1Aldsz2CnHCLVNs_UBinB2mVIS5xk1UDN/view' }],
    image: watchlineShot,
    imageAlt: 'Watchline thumbnail: a CCTV video management app with an intrusion alert',
  },
  {
    id: 'dukaandar',
    name: 'DukaanDar',
    role: 'apps',
    when: 'Final-year project · NUST SEECS',
    line: 'A shop’s whole back office in one Flutter app: POS and installments on web, desktop and mobile. Works offline on an encrypted database, and its Urdu assistant asks before touching anything.',
    stack: ['Flutter', 'Node.js', 'TypeScript', 'Supabase', 'Redis'],
    links: [{ label: 'Live site', href: 'https://dukaandar-6bf37.web.app' }],
    image: dukaandarShot,
    imageAlt: 'DukaanDar thumbnail: a point-of-sale and installment app',
  },
  {
    id: 'kks-online',
    name: 'KKS Online',
    role: 'fullstack',
    when: 'Jul 2024 – Jun 2025',
    line: 'Groceries online for Chishtian and the villages around it. Drop a pin for delivery, stock is held the moment you order, pay cash or JazzCash.',
    stack: ['React', 'TypeScript', 'Express', 'Prisma', 'Supabase'],
    links: [
      { label: 'Live site', href: 'https://www.kks-online.com' },
      { label: 'GitHub', href: 'https://github.com/OmgItsAmmer/kks_web' },
    ],
    image: kksShot,
    imageAlt: 'KKS Online thumbnail: an online grocery store',
  },
];

/** Featured chapters, in scroll order. */
export const FEATURED = [
  {
    id: 'sehat',
    name: 'Sehat',
    role: 'ai',
    keyword: 'TRIAGE',
    when: '2024 – 2025',
    line: 'Emergencies first, always. AI triages a clinic inbox, cardiac and breathing words jump the queue, and a human can step in anytime. Every override is logged.',
    problem: 'A clinic inbox where an emergency can sit unread.',
    build:
      'LangGraph triage with human-in-the-loop interrupts, cardiac and respiratory keyword overrides, and RAG over pgvector.',
    result: 'Urgent first. Every human override logged.',
    stack: ['LangGraph', 'FastAPI', 'pgvector', 'Redis', 'React'],
    links: [
      { label: 'Live site', href: 'https://sehat-six.vercel.app' },
      { label: 'GitHub', href: 'https://github.com/OmgItsAmmer/Sehat' },
    ],
    image: sehatShot,
    imageAlt: 'Sehat landing page showing a triage chat that flags an emergency message',
  },
  {
    id: 'nust-assistant',
    name: 'NUST Admissions Assistant',
    role: 'iot',
    keyword: 'OFFLINE',
    when: '2024 – 2025',
    line: 'Ask NUST admissions anything, in English, Urdu or both. A 3B Llama runs right on the device; the cloud only steps in when it has to.',
    problem: 'Admissions questions in English, Urdu or both, on a shaky connection.',
    build:
      'Llama 3.2 3B on-device through Ollama, ChromaDB retrieval, and Gemini only as the fallback.',
    result: 'Local first. Cloud only when it has to.',
    stack: ['Ollama', 'Llama 3.2 3B', 'ChromaDB', 'FastAPI', 'Gemini'],
    links: [{ label: 'GitHub', href: 'https://github.com/OmgItsAmmer/nust_faq_bot' }],
    image: nustShot,
    imageAlt: 'NUST Assistant thumbnail: an admissions chat in English and Urdu, local model first',
  },
  {
    id: 'skin-cancer',
    name: 'Skin-cancer detection',
    role: 'vision',
    keyword: 'DETECT',
    when: 'Jun – Sep 2024 · Murrabi Lab',
    line: 'A skin-cancer detector people can actually try: deep learning behind a Flask app, with Power BI and Tableau dashboards to read it. Built in my ML internship.',
    problem: 'A model nobody can try is a model nobody trusts.',
    build: 'A deep-learning skin-cancer detector with a Flask front door, built during my ML/DL internship.',
    result: 'Plus Power BI and Tableau dashboards to read its outputs.',
    stack: ['Deep learning', 'Python', 'Flask', 'Power BI', 'Tableau'],
    links: [],
    image: skinShot,
    imageAlt: 'Skin-cancer detection thumbnail: a skin lesion being analysed, with dashboards',
  },
  {
    id: 'okiosk',
    name: 'okiosk',
    role: 'systems',
    keyword: 'KIOSK',
    when: 'Sep – Dec 2025',
    line: 'Kiosk menus are slow, so just say it. Type your order in Roman Urdu, English or Urdu and an AI agent fills the cart. React and Rust on Supabase.',
    problem: 'Kiosk menus are slow. People would rather just say it.',
    build:
      'React and Rust on Supabase. Type it in Roman Urdu, English or Urdu and an OpenAI-powered agent fills the cart.',
    result: 'Live on OpenAI. Mistral 7B was tested locally, never deployed.',
    stack: ['Rust', 'React', 'Supabase', 'OpenAI', 'Agents'],
    links: [
      { label: 'Live site', href: 'https://okiosk.vercel.app' },
      { label: 'GitHub', href: 'https://github.com/OmgItsAmmer/okiosk' },
    ],
    image: okioskShot,
    imageAlt: 'okiosk landing page with the headline Stop clicking, start buying',
  },
];

/** Compact index of other real work. */
export const MORE_WORK = [
  {
    id: 'sportivex',
    name: 'Sportivex',
    role: 'fullstack',
    when: 'Sep – Dec 2024',
    line: 'NUST’s sports complex, minus the paperwork: memberships, Stripe renewals and live QR check-ins.',
    stack: ['React', 'Express', 'Supabase', 'Stripe'],
    image: sportivexShot,
    imageAlt: 'Sportivex dashboard with a QR attendance scanner',
  },
  {
    id: 'streaming',
    name: 'Video streaming platform',
    role: 'systems',
    when: 'Nov – Dec 2024',
    line: 'Video streaming as six Dockerised microservices on Google Kubernetes Engine, with JWT auth, per-user storage quotas and bandwidth watching.',
    stack: ['Flask', 'GKE', 'Docker', 'MongoDB'],
    href: 'https://github.com/OmgItsAmmer/video_streaming_webapp',
    image: streamingShot,
    imageAlt: 'Video streaming thumbnail: six microservices in a Kubernetes cluster',
  },
  {
    id: 'fashion-oracle',
    name: 'Fashion Oracle',
    role: 'fullstack',
    when: 'Oct – Dec 2023',
    line: 'Early Google, rebuilt for fashion: forward and inverted indexes split into barrels, searching 50,000+ images from a 25 GB dataset.',
    stack: ['Python', 'Flask', 'NLP'],
    image: fashionShot,
    imageAlt: 'Fashion Oracle thumbnail: fashion search through forward and inverted indexes',
  },
  {
    id: 'epigraph',
    name: 'EpiGraph',
    role: 'systems',
    when: 'Mar – Apr 2024',
    line: 'How a disease spreads depends on who knows whom. Outbreaks simulated on three classic networks: Barabási–Albert, Watts–Strogatz and Erdős–Rényi.',
    stack: ['React', 'Graph algorithms'],
    href: 'https://v0-epi-graph-disease-spread-simulator.vercel.app/',
    image: epigraphShot,
    imageAlt: 'EpiGraph thumbnail: disease spreading across a network',
  },
];

const ALL = [...LATEST, ...FEATURED, ...MORE_WORK];
export const projectById = (id) => ALL.find((p) => p.id === id);

/** In-page link to a project's chapter or index card. */
export const projectHref = (id) => (FEATURED.some((p) => p.id === id) ? `#work-${id}` : `#more-${id}`);
