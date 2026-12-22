/**
 * Films de la chaîne YouTube de Drone Valais Production
 * (https://www.youtube.com/channel/UC4fiRv9vspgAbhEtVf_IDKw). Titres et durées repris de la chaîne.
 */
export type Film = {
  id: string;
  title: string;
  duration: string;
  /** Image disponible sur YouTube (maxresdefault = 1280×720, sddefault = 640×480) */
  thumb?: 'maxresdefault' | 'sddefault';
};

export const channelUrl = 'https://www.youtube.com/channel/UC4fiRv9vspgAbhEtVf_IDKw';

/** Le film mis en avant sur l'accueil */
export const featured: Film = { id: 'rN2t-Y9B9C8', title: 'Paragliding VS Drone FPV in Verbier', duration: '1:07' };

export const films: Film[] = [
  featured,
  { id: 'U5gptyRV8IU', title: 'Matterhorn Cinematic Long Range | Drone FPV 4K | Swiss Alps', duration: '3:25', thumb: 'sddefault' },
  { id: 'CKDkz_ztBsQ', title: 'Drone FPV Skiing with Richard Amacker in 4k', duration: '0:59' },
  { id: 'r333KXPIElU', title: 'NENDAZ FREERIDE JUNIOR 3★ – Highlights of the day', duration: '1:24' },
  { id: 'KbcAsVY_yf8', title: 'Verbier Pure Energy', duration: '0:38' },
  { id: 'yDbHYNGUg-E', title: 'Throwback 2021 | Drone Valais Production', duration: '0:40' },
];
