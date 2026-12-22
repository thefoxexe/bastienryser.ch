/**
 * Détail des projets à côté. Textes et réalisations repris des sites des projets
 * (dronevalais-production.ch, webalp.ch/realisations, cantia.ch).
 */
export type Shot = { file: string; title: string; text?: string; href?: string };

export const projectDetails: Record<
  string,
  { intro: string; points: string[]; shotsTitle?: string; shots: Shot[]; clients?: boolean; films?: boolean }
> = {
  'drone-valais-production': {
    intro: 'Production photo et vidéo en Valais, au drone et au sol. Co-fondée en 2021 ; je filme, je pilote et je monte.',
    points: ['Prises de vues aériennes et vols FPV', 'Projets audiovisuels pour des événements', 'Montage vidéo et post-production'],
    shots: [],
    clients: true,
    films: true,
  },
  webalp: {
    intro: 'Agence web à Sion. On crée des sites vitrines, des boutiques en ligne et des applications web pour les PME suisses.',
    points: ['Sites vitrines et e-commerce', 'Applications web sur mesure', 'Maintenance et référencement'],
    shotsTitle: 'Réalisations',
    shots: [
      { file: 'webalp/dronevalais', title: 'Drone Valais Production', text: 'Site vitrine et back-office pour les devis et les factures.', href: 'https://dronevalais-production.ch' },
      { file: 'webalp/monhygiene', title: 'MonHygiène', text: 'Site et réservation en ligne pour une entreprise de nettoyage.', href: 'https://monhygiene.ch' },
      { file: 'webalp/vestedwear', title: 'Vestedwear', text: 'Boutique Shopify pour une marque de mode.', href: 'https://vestedwear.com' },
      { file: 'webalp/yourbizflow', title: 'YourBizFlow', text: 'Application SaaS complète : facturation, CRM, devis.', href: 'https://yourbizflow.com' },
      { file: 'webalp/goldenbulls', title: 'Golden Bulls', text: 'Application web avec espace membres sécurisé.', href: 'https://goldenbulls.ch' },
    ],
  },
  cantia: {
    intro: 'Logiciel suisse de gestion pour les entreprises qui travaillent par projets : devis, factures QR, planning, heures et salaires.',
    points: ['Un devis devient un projet, les heures rejoignent le suivi', 'Factures QR, acomptes et paiements', 'Données hébergées en Suisse'],
    shotsTitle: 'L’interface',
    shots: [
      { file: 'cantia/accueil', title: 'Tableau de bord' },
      { file: 'cantia/chantier', title: 'Fiche de chantier' },
      { file: 'cantia/planning', title: 'Planning de l’équipe' },
      { file: 'cantia/facturation', title: 'Factures' },
      { file: 'cantia/rapports-chantier', title: 'Notes et suivi' },
      { file: 'cantia/rentabilite', title: 'Rentabilité d’un chantier' },
    ],
  },
};
