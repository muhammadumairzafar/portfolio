export interface WorkProjectFact {
  label: string;
  value: string;
}

export interface WorkProjectStat {
  value: string;
  label: string;
}

export interface WorkProjectChapter {
  label: string;
  title: string;
  body: string;
}

export interface WorkProject {
  slug: string;
  title: string;
  category: string;
  year: string;
  image: string;
  url?: string;
  /** Two-stop gradient used while the photo is loading / if it fails. */
  accent: [string, string];

  // ── Case study / detail page ──────────────────────────────
  /** Large poster copy shown over the expanded card; one entry per line. */
  heading: string[];
  /** Short lede under the poster heading. */
  summary: string;
  /** Line shown in the fixed info block, e.g. "Design & Frontend Development". */
  role: string;
  /** Client line shown in the fixed info block. */
  client: string;
  linkLabel?: string;
  /** Long-form overview paragraph. */
  overview: string;
  facts: WorkProjectFact[];
  stats: WorkProjectStat[];
  chapters: WorkProjectChapter[];
  /** Case-study gallery images. */
  gallery: string[];
}

/**
 * The slides of the work carousel and the case studies behind them.
 *
 * Every project uses its own local artwork from `public/images/work/`.
 * The carousel shader only needs a landscape source image with a bit of
 * headroom; the detail page reuses the same shot as a muted backdrop for the
 * story panels so a single image still feels intentional.
 */
export const WORK_PROJECTS: WorkProject[] = [
  {
    slug: 'quorum',
    title: 'Quorum',
    category: 'Enterprise Asset Management',
    year: '2026',
    image: '/images/work/quorum.jpeg',
    url: 'https://quorum-frontend-drab.vercel.app',
    accent: ['#0c1a2b', '#4f8ef7'],
    heading: ['Every asset,', 'accounted for,', 'in one place.'],
    summary:
      'An enterprise asset management platform that tracks equipment from purchase to retirement: assignments, maintenance, depreciation and audit trails, branded AssetFlow in the live app.',
    role: 'Full-stack Development & Product Design',
    client: 'Quorum',
    linkLabel: 'Open live app',
    overview:
      'Quorum, branded AssetFlow in the interface, is an enterprise asset management platform for tracking everything an organization owns, from laptops and servers to the maintenance work that keeps them running. The dashboard rolls up total assets, assignments, availability, maintenance, spend and outstanding purchases alongside an asset value chart and status distribution. Dedicated modules cover purchases, assignments, a six-stage maintenance workflow, audit logs, depreciation, notifications, employees and settings, with an AI assistant on hand for issue descriptions and asset categorization. The stack pairs a Django REST Framework API with an Angular 20 and Ionic front end, shipped as a responsive web app and a Capacitor-based mobile client.',
    facts: [
      { label: 'Year', value: '2026' },
      { label: 'Role', value: 'Full-stack, Product' },
      { label: 'Stack', value: 'Angular · Django · PostgreSQL' },
      { label: 'Platform', value: 'Web & Mobile' },
    ],
    stats: [
      { value: '04', label: 'built-in roles with granular permissions' },
      { value: '06', label: 'stages from maintenance request to verified' },
      { value: '10', label: 'modules covering the full asset lifecycle' },
    ],
    chapters: [
      {
        label: '01 The brief',
        title: 'Every asset, one source of truth.',
        body: 'Organizations rarely lose track of equipment because they have too little of it. Assets disappear into spreadsheets, inboxes and group chats. Quorum brings the whole lifecycle into one workspace: what was bought, who has it, what it is worth today, which units need repair and every change made along the way. The dashboard answers the everyday questions first, then hands off to focused modules for the deep work.',
      },
      {
        label: '02 The build',
        title: 'A Django API behind an Angular and Ionic client.',
        body: 'The backend is a Django REST Framework API split into focused apps for assets, assignments, maintenance, purchases, depreciation, audit, notifications and AI, secured with JWT authentication and role-based permissions for four user types. On the front end, Angular 20, Ionic 8 and Tailwind CSS deliver a dense, responsive workspace with a persistent sidebar, date-range charts, status badges and audit timelines. PostgreSQL stores the data, Django Channels with Redis and Firebase Cloud Messaging keep alerts live, and Groq and OpenRouter power the built-in AI assistant. Capacitor is wired in to wrap the same front end for Android and iOS.',
      },
    ],
    gallery: ['/images/work/quorum.jpeg'],
  },
  {
    slug: 'matcha',
    title: 'Matcha',
    category: 'Immersive Landing Page',
    year: '2026',
    image: '/images/work/matcha.jpg',
    url: 'https://matcha-experience.netlify.app/',
    accent: ['#12210a', '#a4c639'],
    heading: ['Crafted energy,', 'poured frame', 'by frame.'],
    summary:
      'A high-speed scrollytelling experience for a ceremonial iced matcha, where one scroll turns a splash into a ritual.',
    role: 'Design & Frontend Development',
    client: 'Matcha',
    linkLabel: 'Visit live site',
    overview:
      'Matcha is an interactive product story for a ceremonial iced matcha brand. The page opens with a full-screen eruption of matcha and ice, then hands the scroll over to a 218-frame canvas sequence that plays the pour in slow motion. Built with Next.js, Tailwind CSS and Framer Motion, the rest of the page unfolds into first-harvest sourcing from Uji, Japan, the ceremonial kit, the daily ritual, testimonials and a newsletter.',
    facts: [
      { label: 'Year', value: '2026' },
      { label: 'Role', value: 'Design, Frontend' },
      { label: 'Stack', value: 'Next.js · Framer Motion' },
      { label: 'Platform', value: 'Web' },
    ],
    stats: [
      { value: '218', label: 'canvas frames in the scroll sequence' },
      { value: '800+', label: 'years of Uji tea heritage' },
      { value: '03', label: 'signature pillars of the blend' },
    ],
    chapters: [
      {
        label: '01 The concept',
        title: 'A product page that moves like a pour.',
        body: 'Matcha does not open with a static hero and a list of features. It opens with an eruption: matcha splashing around a glass of ice, bold type cutting across the frame, and a promise of energy in every drop. The goal was to make the visitor feel the rush before they read a single ingredient.',
      },
      {
        label: '02 The build',
        title: 'Scroll-driven storytelling with a canvas engine.',
        body: 'A preloaded frame sequence is scrubbed on a single canvas and smoothed with a spring, so the pour stays fluid on any scroll speed. A lightweight particle field drifts across the hero and repels gently around the cursor. Below it, restrained reveal animations and a high-contrast black-and-matcha palette carry the story from origin to ritual without slowing the page down.',
      },
    ],
    gallery: ['/images/work/matcha.jpg'],
  },
  {
    slug: 'vynk',
    title: 'Vynk',
    category: 'Real-time Chat App',
    year: '2026',
    image: '/images/work/vynk.png',
    url: 'https://vynk-chat.netlify.app/',
    accent: ['#111c44', '#8b9cf7'],
    heading: ['Conversations,', 'lighter than', 'air.'],
    summary:
      'A fast, privacy-minded messaging app with rooms, friend requests and end-to-end encrypted direct messages on web and mobile.',
    role: 'Product Design & Frontend Development',
    client: 'Vynk',
    linkLabel: 'Open Vynk',
    overview:
      'Vynk is a real-time chat application designed to feel instant and uncluttered. It pairs the familiar rhythm of recent chats, rooms and people with a modern messaging toolkit: replies, reactions, image and voice notes, typing and presence indicators, friend requests and self-destructing messages. Direct messages are encrypted in the browser with ECDH P-256 and AES-GCM, while Firebase Realtime Database keeps conversations in sync. The same codebase ships as a web app, a PWA and native Android and iOS builds through Capacitor.',
    facts: [
      { label: 'Year', value: '2026' },
      { label: 'Role', value: 'Design, Development' },
      { label: 'Stack', value: 'React · Firebase · Capacitor' },
      { label: 'Platform', value: 'Web, Android & iOS' },
    ],
    stats: [
      { value: 'E2EE', label: 'end-to-end encrypted direct messages' },
      { value: '03', label: 'themes: light, dark and blush' },
      { value: '02', label: 'mobile platforms from one codebase' },
    ],
    chapters: [
      {
        label: '01 The idea',
        title: 'Messaging without the weight.',
        body: 'Most chat apps bury a simple conversation under sidebars, badges and pop-ups. Vynk strips the interface back to three clear tabs: Chats, Rooms and People, then lets the empty state do the talking. Soft rounded cards, generous spacing and a calm navy palette keep the focus on the people you are talking to.',
      },
      {
        label: '02 The build',
        title: 'Realtime by default, private by design.',
        body: 'Firebase listeners drive presence, typing state, reactions and delivery in real time. For direct messages, a key pair is generated on the device and a shared AES-GCM key is derived from the two users’ public keys, so the private key never leaves localStorage. The interface is a React 19 and Tailwind app wrapped with Capacitor for Android and iOS, complete with haptic feedback, a splash screen and installable PWA support.',
      },
    ],
    gallery: ['/images/work/vynk.png', '/images/work/vynk-chat.jpg'],
  },
  {
    slug: 'projectmate',
    title: 'ProjectMate',
    category: 'Student Tutoring Platform',
    year: '2026',
    image: '/images/work/projectmate.jpg',
    url: 'https://projectmate.app/',
    accent: ['#0f3d7a', '#3b82f6'],
    heading: ['Meet your new', 'study partner.'],
    summary:
      'A student-first peer tutoring platform where campus peers can find help, offer help and turn late-night study blockers into done deals.',
    role: 'Full-stack Development & Product Design',
    client: 'ProjectMate',
    linkLabel: 'Visit ProjectMate',
    overview:
      'Project Mate connects university students who need help with peers who can teach. One unified account works in two modes: Find Help lets learners browse tutors by subject or course code, compare hourly rates and reviews, and send a request; Offer Help flips the same profile into a tutor listing so students can share their skills. Requests move into a connection chat, with reviews, notifications and an admin dashboard rounding out the platform. The stack is an Angular 22 and Tailwind frontend on an Express, PostgreSQL and Prisma backend, shipped as a web app and an Android APK.',
    facts: [
      { label: 'Year', value: '2026' },
      { label: 'Role', value: 'Full-stack, Product' },
      { label: 'Stack', value: 'Angular · Express · PostgreSQL' },
      { label: 'Platform', value: 'Web & Android' },
    ],
    stats: [
      { value: '02', label: 'modes in one unified account' },
      { value: '100%', label: 'free for students to use' },
      { value: '01', label: 'place for requests, chat and reviews' },
    ],
    chapters: [
      {
        label: '01 The problem',
        title: 'Campus help was hidden in group chats.',
        body: 'Students already help each other every semester, but the search for the right senior or classmate happens in scattered WhatsApp groups and word of mouth. Project Mate turns that informal network into a searchable directory built around real courses, starting with COMSATS Sahiwal and designed for campuses across Pakistan.',
      },
      {
        label: '02 The platform',
        title: 'One account, two modes, real connections.',
        body: 'The Angular frontend pairs a sticky, paper-inspired landing page with a clean dashboard where students switch between Find Help and Offer Help in one tap. On the backend, an Express and Prisma API backed by PostgreSQL handles authentication, tutor listings, help requests, connections, reviews, notifications and admin moderation, while WebSockets keep chat messages live. The same product is distributed as a web app and an Android APK.',
      },
    ],
    gallery: ['/images/work/projectmate.jpg'],
  },
  {
    slug: 'servayni',
    title: 'Servayni',
    category: 'Super App Launchpad',
    year: '2026',
    image: '/images/work/servayni.webp',
    url: 'https://servayni-launchpad-main.pages.dev/',
    accent: ['#5b1f0a', '#f59e0b'],
    heading: ['Everything you', 'need, in one', 'super app.'],
    summary:
      'A cinematic launchpad for Servayni: one app for rides, food, deliveries and bookings, introduced through liquid glass and warm city light.',
    role: 'Frontend Development & Interaction Design',
    client: 'Servayni',
    linkLabel: 'Explore Servayni',
    overview:
      'Servayni is a super-app ecosystem bringing seventeen everyday services under one roof, from ServTaxi, ServEat and ServMarket to ServPharma, ServStay, ServRentals and ServPro. This launchpad tells that story in a single scroll: a full-screen video hero with a liquid-glass refraction treatment, a draggable carousel of every service, a three-step how-it-works flow, an interactive app preview, the Servayni Plus membership section and a download hub. It is built with React, Vite, Tailwind CSS, shadcn/ui and Framer Motion.',
    facts: [
      { label: 'Year', value: '2026' },
      { label: 'Role', value: 'Frontend, Interaction' },
      { label: 'Stack', value: 'React · Vite · Framer Motion' },
      { label: 'Platform', value: 'Web' },
    ],
    stats: [
      { value: '17', label: 'services under one roof' },
      { value: '03', label: 'steps from booking to live tracking' },
      { value: '01', label: 'account for everyday life' },
    ],
    chapters: [
      {
        label: '01 The brief',
        title: 'Seventeen services, one clear story.',
        body: 'A super app can easily feel like a directory. The launchpad had to make the range feel simple and premium in the first five seconds. The hero leads with a warm, sunlit city film overlaid with the Servayni mark and one promise: everything you need in one super app, then lets the services introduce themselves one card at a time.',
      },
      {
        label: '02 The build',
        title: 'Liquid glass, warm light and motion that guides.',
        body: 'A parallax video backdrop sits beneath an SVG refraction filter that gives buttons a liquid-glass edge. Framer Motion handles scroll-linked transforms, staggered reveals and the floating gold coins of the Servayni Plus section. A looping Embla carousel keeps all seventeen service cards light, while the app preview and download panels turn a marketing page into something people can actually try.',
      },
    ],
    gallery: ['/images/work/servayni.webp'],
  },
];

export const findWorkProject = (slug: string): WorkProject | undefined =>
  WORK_PROJECTS.find((project) => project.slug === slug);
