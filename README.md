# bastienryser.ch

Site personnel de Bastien Ryser. Astro + TypeScript, 100 % statique, GSAP + ScrollTrigger, Lenis, WebGL2.

Pages : `/` (accueil), `/profil`, `/parcours`, `/formation`, `/a-cote`, `/contact`.
Transitions en rideau entre les pages, preloader à la première visite seulement.

## Développement

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # vérification des types + build dans dist/
npm run preview
```

## Contenu

- Tous les textes : `src/data/cv.ts`
- Portrait : déposer `src/assets/portrait.jpg` (HD). Il remplace automatiquement le placeholder et il est converti en AVIF/WebP au build.
- Vidéos : `public/videos/drone-1.mp4`, `drone-2.mp4` et leurs posters `drone-1-poster.webp`, `drone-2-poster.webp`.

Compresser une vidéo source (H.264, sans son, 1920 px max) :

```bash
ffmpeg -i source.mov -vf "scale='min(1920,iw)':-2" -c:v libx264 -preset slow -crf 26 \
  -pix_fmt yuv420p -movflags +faststart -an public/videos/drone-1.mp4
ffmpeg -ss 1 -i public/videos/drone-1.mp4 -frames:v 1 -c:v libwebp -quality 75 public/videos/drone-1-poster.webp
```

## Déploiement (Vercel)

```bash
npm i -g vercel
vercel login
vercel link          # crée le projet
vercel --prod        # déploie en production
vercel domains add bastienryser.ch
```


## L’accueil : animations au défilement

Pas de 3D : tout est en HTML/CSS animé avec GSAP (ScrollTrigger) et Lenis.

- Ouverture : le nom s’écarte et la photo du Valais s’ouvre en plein écran (`src/scripts/animations/home.ts`).
- Bandeau de mots qui glisse avec le scroll, parcours en cartes qui défilent à l’horizontale sur ordinateur
  (verticales sur mobile), texte « Qui je suis » qui s’allume mot par mot, vidéo FPV qui grandit, photo finale qui dézoome
  (`src/scripts/animations/scrollfx.ts`).
- `prefers-reduced-motion` : rien ne bouge, tout reste lisible.

## Logos des projets

Déposer `src/assets/logos/webalp.svg`, `cantia.svg`, `drone-valais-production.svg` (SVG, PNG ou WebP).
Tant qu’un fichier manque, un monogramme s’affiche.
