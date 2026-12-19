/**
 * Contenu du site — source unique : le CV de Bastien Ryser.
 * Ne rien ajouter qui ne figure pas dans le CV.
 */

export const identity = {
  firstName: 'Bastien',
  lastName: 'Ryser',
  fullName: 'Bastien Ryser',
  city: 'Sion',
  region: 'Valais',
  coords: '46.2331° N — 7.3606° E',
  title: 'Dessinateur en génie civil CFC',
  status: 'Étudiant en 3e année de Bachelor HES-SO en génie civil',
  school: 'HEPIA, Genève',
  graduation: '2027',
  email: 'bastienryser20004@gmail.com',
  linkedin: 'https://www.linkedin.com/in/bastien-ryser-6117191a4',
} as const;

export const profile = {
  lead: 'Je dessine des ouvrages de génie civil depuis 2019. Aujourd’hui, j’étudie pour les concevoir.',
  body: [
    'Je suis titulaire d’un CFC de dessinateur en génie civil et j’étudie en troisième année de Bachelor à l’HEPIA, à Genève.',
    'Je suis curieux, autonome et dynamique. J’aime le travail en équipe et la diversité des projets.',
    'Je m’intéresse particulièrement à la construction, à l’innovation et aux nouvelles technologies.',
  ],
  facts: [
    { label: 'Basé à', value: 'Sion, Valais' },
    { label: 'Titre', value: 'CFC dessinateur en génie civil' },
    { label: 'Études', value: 'Bachelor HES-SO, HEPIA' },
    { label: 'Fin prévue', value: '2027' },
  ],
} as const;

export const jobs = [
  'Dessinateur en génie civil',
  'Étudiant ingénieur HES-SO',
  'Filmmaker drone',
  'Fondateur',
] as const;

export type Experience = {
  start: number;
  period: string;
  role: string;
  company: string;
  place: string;
  tasks: string[];
};

/** Ordre chronologique : la timeline se lit de gauche à droite. */
export const experiences: Experience[] = [
  {
    start: 2019,
    period: '2019 — 2023',
    role: 'Apprentissage de dessinateur en génie civil',
    company: 'Editech SA',
    place: 'Ayent',
    tasks: [
      'Formation pratique en bureau d’ingénieurs et apprentissage des bases du métier',
      'Plans dans les différents secteurs du génie civil',
      'Relevés et implantations sur le terrain',
    ],
  },
  {
    start: 2021,
    period: '2021 — aujourd’hui',
    role: 'Co-fondateur et filmmaker',
    company: 'Drone Valais Production',
    place: 'Sion',
    tasks: [
      'Projets audiovisuels et prises de vues pour des événements',
      'Gestion de projets clients et coordination',
      'Montage vidéo et post-production',
    ],
  },
  {
    start: 2023,
    period: '2023 — 2024',
    role: 'Dessinateur en génie civil',
    company: 'Editech SA',
    place: 'Ayent',
    tasks: [
      'Plans techniques et détails d’exécution',
      'Collaboration avec les ingénieurs sur des projets de génie civil',
      'Conception de plans sur logiciels DAO',
      'Suivi de chantiers',
    ],
  },
  {
    start: 2025,
    period: 'Étés 2025 et 2026',
    role: 'Jobs d’été',
    company: 'Editech SA',
    place: 'Ayent',
    tasks: [
      'Renfort sur des tâches techniques liées aux projets',
      'Appui à l’équipe sur différents mandats',
      'Relevés sur le terrain',
    ],
  },
];

export const education = [
  {
    period: '2024 — 2027',
    note: 'prévisionnel',
    title: 'Bachelor of Science HES-SO en génie civil',
    school: 'HEPIA',
    place: 'Genève',
  },
  {
    period: '2020 — 2024',
    title: 'Maturité professionnelle technique',
    school: 'EPTM',
    place: 'Sion',
  },
  {
    period: '2019 — 2023',
    title: 'CFC de dessinateur en génie civil',
    school: 'EPCA',
    place: 'Sion',
  },
] as const;

export const sideProjects = [
  {
    name: 'WebAlp',
    role: 'Fondateur',
    text: 'Des sites web codés sur mesure, sans CMS.',
    url: undefined as string | undefined,
  },
  {
    name: 'Cantia',
    role: 'Fondateur',
    text: 'Une application de gestion pour les entreprises qui travaillent par projets.',
    url: 'https://app.cantia.ch' as string | undefined,
  },
  {
    name: 'Drone Valais Production',
    role: 'Co-fondateur et filmmaker',
    text: 'Prises de vues aériennes, montage et post-production pour des événements et des clients.',
    url: undefined as string | undefined,
  },
];

export const skills = [
  {
    group: 'Technique',
    items: ['Dessin technique et DAO', 'Lecture de plans', 'Normes SIA', 'Suivi de chantier'],
  },
  {
    group: 'Projets',
    items: ['Gestion de projets', 'Production audiovisuelle'],
  },
  {
    group: 'Numérique',
    items: ['Informatique', 'Intelligence artificielle'],
  },
  {
    group: 'Savoir-être',
    items: ['Autonomie', 'Esprit d’équipe', 'Rigueur', 'Adaptation'],
  },
] as const;

export const languages = [
  { name: 'Français', level: 'Langue maternelle' },
  { name: 'Allemand', level: 'Courant' },
  { name: 'Anglais', level: 'Intermédiaire' },
] as const;

export type PageKey = 'accueil' | 'profil' | 'parcours' | 'formation' | 'a-cote' | 'contact';

export const pages: { key: PageKey; href: string; label: string; index: string; teaser: string }[] = [
  { key: 'accueil', href: '/', label: 'Accueil', index: '00', teaser: 'Bastien Ryser, Sion.' },
  { key: 'profil', href: '/profil', label: 'Profil', index: '01', teaser: 'Qui je suis, ce que je sais faire.' },
  { key: 'parcours', href: '/parcours', label: 'Parcours', index: '02', teaser: 'Editech SA, Drone Valais Production.' },
  { key: 'formation', href: '/formation', label: 'Formation', index: '03', teaser: 'CFC, maturité, Bachelor HES-SO.' },
  { key: 'a-cote', href: '/a-cote', label: 'À côté', index: '04', teaser: 'WebAlp, Cantia, Drone Valais Production.' },
  { key: 'contact', href: '/contact', label: 'Contact', index: '05', teaser: 'Un poste, un stage, un projet.' },
];

export const nextPage = (key: PageKey) => {
  const i = pages.findIndex((p) => p.key === key);
  return pages[(i + 1) % pages.length];
};
