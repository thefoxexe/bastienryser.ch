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
  title: 'Dessinateur en génie civil CFC',
  status: 'Étudiant en 3e année de Bachelor HES-SO en génie civil',
  school: 'HEPIA, Genève',
  graduation: '2027',
  email: 'bastienryser20004@gmail.com',
  linkedin: 'https://www.linkedin.com/in/bastien-ryser-6117191a4',
  instagram: 'https://www.instagram.com/bastien_ryser/',
} as const;

export const profile = {
  lead: 'Je suis dessinateur en génie civil CFC et étudiant en troisième année de Bachelor HES-SO en génie civil à l’HEPIA, à Genève.',
  body: [
    'J’ai fait mon apprentissage chez Editech SA, à Ayent, de 2019 à 2023, puis j’y ai travaillé comme dessinateur jusqu’en 2024. J’y retourne pendant les étés.',
    'En parallèle de l’apprentissage, j’ai obtenu une maturité professionnelle technique à l’EPTM, à Sion.',
    'En dehors du génie civil, je filme au drone avec Drone Valais Production, que j’ai co-fondé en 2021, et je développe des sites web et une application de gestion.',
  ],
  facts: [
    { label: 'Basé à', value: 'Sion, Valais' },
    { label: 'Titre', value: 'CFC dessinateur en génie civil' },
    { label: 'Études', value: 'Bachelor HES-SO, HEPIA' },
    { label: 'Fin prévue', value: '2027' },
  ],
} as const;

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
    slug: 'webalp',
    name: 'WebAlp',
    role: 'Fondateur',
    text: 'Agence web à Sion : sites internet, e-commerce et applications web pour les PME.',
    url: 'https://webalp.ch' as string | undefined,
    links: [
      { kind: 'site', label: 'Site web', href: 'https://webalp.ch' },
      { kind: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/webalp.ch' },
      { kind: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/company/webalpch/' },
    ],
  },
  {
    slug: 'cantia',
    name: 'Cantia',
    role: 'Fondateur',
    text: 'Logiciel de gestion pour les PME suisses qui travaillent par projets : devis, factures, planning, rapports et heures.',
    url: 'https://cantia.ch' as string | undefined,
    links: [
      { kind: 'site', label: 'Site web', href: 'https://cantia.ch' },
      { kind: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/cantia.ch/' },
      { kind: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/company/cantiach/' },
      { kind: 'youtube', label: 'YouTube', href: 'https://www.youtube.com/@Cantiach' },
    ],
  },
  {
    slug: 'drone-valais-production',
    name: 'Drone Valais Production',
    role: 'Co-fondateur et filmmaker',
    text: 'Prises de vues aériennes, montage et post-production pour des événements et des clients.',
    url: 'https://dronevalais-production.ch' as string | undefined,
    links: [
      { kind: 'site', label: 'Site web', href: 'https://dronevalais-production.ch' },
      { kind: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/dronevalaisproduction/' },
      { kind: 'tiktok', label: 'TikTok', href: 'https://www.tiktok.com/@dronevalaisproduction' },
      { kind: 'youtube', label: 'YouTube', href: 'https://www.youtube.com/channel/UC4fiRv9vspgAbhEtVf_IDKw' },
    ],
  },
];

export const skills = [
  {
    group: 'Technique',
    items: ['Dessin technique et DAO', 'Lecture de plans', 'Normes SIA', 'Suivi de chantier', 'Relevés et implantations'],
  },
  {
    group: 'Projets',
    items: ['Gestion de projets', 'Production audiovisuelle'],
  },
  {
    group: 'Numérique',
    items: ['Développement web', 'Intelligence artificielle'],
  },
] as const;

export type Tool = {
  name: string;
  /** icône Iconify « set:nom », ou null : nom affiché en texte */
  icon: string | null;
  /** logo officiel en couleurs (set Iconify « logos »), si disponible */
  full?: string;
  color: string;
  level?: 'notions';
};

/** Outils indiqués par Bastien. « notions » = utilisé un peu. */
export const tools: { group: string; items: Tool[] }[] = [
  {
    group: 'Plans et modélisation',
    items: [
      { name: 'AutoCAD', icon: 'simple-icons:autocad', color: '#E51050' },
      { name: 'Civil 3D', icon: 'simple-icons:autodesk', color: '#0696D7' },
      { name: 'Revit', icon: 'simple-icons:autodeskrevit', color: '#186BFF', level: 'notions' },
    ],
  },
  {
    group: 'Calcul et données',
    items: [
      { name: 'Excel', icon: 'simple-icons:microsoftexcel', color: '#217346' },
      { name: 'QGIS', icon: 'simple-icons:qgis', color: '#589632' },
      { name: 'SCIA Engineer', icon: null, color: '#121211', level: 'notions' },
    ],
  },
  {
    group: 'Vidéo, photo et drone',
    items: [
      { name: 'Premiere Pro', icon: 'simple-icons:adobepremierepro', full: 'logos:adobe-premiere', color: '#6E6EF0' },
      { name: 'Lightroom', icon: 'simple-icons:adobelightroom', full: 'logos:adobe-lightroom', color: '#31A8FF' },
      { name: 'Photoshop', icon: 'simple-icons:adobephotoshop', full: 'logos:adobe-photoshop', color: '#31A8FF' },
      { name: 'DJI', icon: 'simple-icons:dji', color: '#121211' },
    ],
  },
  {
    group: 'Web et applications',
    items: [
      { name: 'VS Code', icon: 'logos:visual-studio-code', full: 'logos:visual-studio-code', color: '#007ACC' },
      { name: 'Supabase', icon: 'simple-icons:supabase', full: 'logos:supabase-icon', color: '#3ECF8E' },
      { name: 'Vercel', icon: 'simple-icons:vercel', full: 'logos:vercel-icon', color: '#121211' },
      { name: 'Claude', icon: 'simple-icons:claude', full: 'logos:claude-icon', color: '#D97757' },
      { name: 'ChatGPT', icon: 'simple-icons:openai', full: 'logos:openai-icon', color: '#121211' },
    ],
  },
];

export const languages = [
  { name: 'Français', level: 'Langue maternelle', value: 100 },
  { name: 'Allemand', level: 'Courant', value: 80 },
  { name: 'Anglais', level: 'Intermédiaire', value: 55 },
] as const;

export type PageKey = 'accueil' | 'parcours' | 'competences' | 'autres' | 'contact';

export const pages: { key: PageKey; href: string; label: string }[] = [
  { key: 'accueil', href: '/', label: 'Accueil' },
  { key: 'parcours', href: '/parcours', label: 'Parcours' },
  { key: 'competences', href: '/competences', label: 'Compétences' },
  { key: 'autres', href: '/autres', label: 'Autres' },
  { key: 'contact', href: '/contact', label: 'Contact' },
];

export const nextPage = (key: PageKey) => {
  const i = pages.findIndex((p) => p.key === key);
  return pages[(i + 1) % pages.length];
};
