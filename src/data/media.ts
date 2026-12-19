import type { ImageMetadata } from 'astro';
import placeholder from '../assets/portrait-placeholder.png';

/**
 * Portrait : déposer le fichier HD dans src/assets/portrait.jpg.
 * Tant qu'il est absent, on utilise la photo extraite du CV (basse définition).
 */
const found = import.meta.glob<{ default: ImageMetadata }>('../assets/portrait.{jpg,jpeg,png,webp}', {
  eager: true,
});
const first = Object.values(found)[0];

export const portrait: ImageMetadata = first ? first.default : placeholder;
export const portraitIsPlaceholder = !first;
export const portraitAlt = 'Portrait de Bastien Ryser';
