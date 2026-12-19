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


## Survol 3D de Sion (Google)

L’accueil s’ouvre sur un survol 3D du Valais jusqu’à Sion (Google Photorealistic 3D Tiles).
Sans clé, une version statique s’affiche à la place.

1. Google Cloud Console → créer un projet → activer **Map Tiles API** (facturation requise, quota gratuit mensuel).
2. Créer une clé API, la **restreindre** à l’API Map Tiles et aux référents `bastienryser.ch/*` et `*.vercel.app/*`.
3. Définir un plafond de requêtes / une alerte de budget.
4. En local : copier `.env.example` en `.env` et remplir `PUBLIC_GOOGLE_MAPS_KEY`.
5. Sur Vercel : Settings → Environment Variables → `PUBLIC_GOOGLE_MAPS_KEY`, puis redéployer.

Le logo Google et les attributions s’affichent automatiquement (obligatoire selon les conditions de Google).

## Logos des projets

Déposer `src/assets/logos/webalp.svg`, `cantia.svg`, `drone-valais-production.svg` (SVG, PNG ou WebP).
Tant qu’un fichier manque, un monogramme s’affiche.
