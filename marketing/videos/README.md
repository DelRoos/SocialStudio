# Générateur de vidéos TikTok — Deutsch Exam

Système de production vidéo aligné sur le
[design system vidéo Deutsch Exam](../design-system-videos-deutsch-exam.md)
et la [liste des 60 idées TikTok](../60-idees-contenus-tiktok-deutsch-exam.md).

Chaque vidéo est un fichier HTML autonome, animé par un moteur de timeline
déterministe, puis capturé frame par frame via Puppeteer et assemblé en MP4
H.264 par ffmpeg.

## Structure

```
videos/
├── engine/
│   ├── tokens.css              # Design tokens video (couleurs, typo, ombres bubbly)
│   ├── timeline.js             # Moteur d'animation deterministe seekable
│   └── fonts/                  # Inter + Montserrat (copie des fonts app)
├── episodes/
│   └── 01-hors-sujet/          # UN DOSSIER PAR VIDEO
│       ├── index.html          # Animation (source de verite visuelle)
│       ├── data.yaml           # Metadonnees structurees (id, hook, cta, ...)
│       ├── script.md           # Texte voix off + minutage detaille
│       ├── scenes.md           # Description scene par scene, timecodes, anims
│       ├── audio-brief.md      # Brief musique + SFX + mix pour le monteur
│       ├── rushes.md           # Rushes cam necessaires (souvent : aucun)
│       ├── voiceover/          # Fichier audio de la voix off
│       │   └── README.md       # Specs enregistrement
│       └── out/                # Rendu MP4 (cree par render.js)
│           └── 01-hors-sujet-muet.mp4
├── render.js                   # Renderer : Puppeteer + ffmpeg
├── package.json
└── README.md                   # Ce fichier
```

Les logos et badges partages vivent dans `../assets/` (dossier marketing
existant, pas re-cree pour chaque video).

## Pre-requis

1. **Node.js 18+** installe.
2. **ffmpeg** dans le PATH. Verifier :
   ```powershell
   ffmpeg -version
   ```
   Installation :
   - Windows : `winget install --id Gyan.FFmpeg`
   - macOS : `brew install ffmpeg`
   - Linux : `sudo apt install ffmpeg`
3. `npm install` dans ce dossier (installe Puppeteer + Chromium bundle).

## Workflow recommande : preview -> test frames -> rendu MP4

Une video coute 30 a 90 s a rendre. On ne rend le MP4 que quand tout est
valide visuellement. Le pipeline recommande :

### 1. Preview animee dans le navigateur

```bash
cd docs/marketing/videos
npm install
npm run preview           # animation seule
npm run preview:tiktok    # animation + UI TikTok simulee (barre droite + caption)
npm run preview:debug     # animation + rectangle safe-zone magenta
```

Une URL locale s affiche (`http://127.0.0.1:4123/videos/episodes/01-hors-sujet/index.html`).
Ouvrir dans Chrome. Ajouter `?both=1` a l URL pour cumuler safe-zone + TikTok.

### 2. Frames de test statiques

Utile pour verifier plusieurs moments cles SANS rendre toute la video :

```bash
npm run test:frames           # 8 frames PNG dans out/frames-test/
npm run test:frames:tiktok    # 8 frames AVEC overlay TikTok superpose
npm run test:frames:debug     # 8 frames AVEC rectangle safe-zone
```

Chaque frame est un PNG 1080x1920. Ouvre-les dans l Explorateur Windows
ou VS Code pour valider composition, superpositions, lisibilite.

Frames automatiques capturees (episode 01) :

- 100 ms  (Scene 1 debut)
- 2000 ms (verdict deploye)
- 4500 ms (Scene 2 debut)
- 7500 ms (strike + tampon HORS SUJET)
- 12000 ms (Scene 3 debut)
- 14000 ms (Scene 3 3 items visibles)
- 19500 ms (Scene 4 checklist)
- 26000 ms (Scene 5 CTA pulse)

Capturer une frame specifique :

```bash
node render.js 01-hors-sujet --frame 8500 --tiktok
```

Capturer plusieurs frames arbitraires :

```bash
node render.js 01-hors-sujet --frames 100,4500,11500,17800,24500
```

**IMPORTANT** : passer `--tiktok` sur les tests permet de verifier que
rien d essentiel n est cache par la barre d actions droite (like/comment/share)
ni par le bandeau caption bas. Le design system reserve X 864-1080 et
Y 1560-1920 pour ces zones, mais un test visuel evite les surprises.

### 3. Rendu MP4 complet (une fois la preview validee)

```bash
npm run render:01
```

Ce qui equivaut a :

```bash
node render.js 01-hors-sujet
```

Sortie : `episodes/01-hors-sujet/out/01-hors-sujet-muet.mp4`

Options :
- `--fps 60` : override le fps (defaut 30, lu depuis la timeline)
- `--duration 30000` : override la duree en ms
- `--keep-frames` : garde les PNG intermediaires (debug)

Le fichier est **muet**. Le monteur y ajoute la voix off + musique + SFX
en suivant `audio-brief.md` et `script.md`.

## Ajouter une nouvelle video

1. Creer un dossier `episodes/<slug>/` en s'inspirant de `01-hors-sujet/`.
2. Ecrire l'`index.html` en reutilisant `../../engine/tokens.css`
   et `../../engine/timeline.js`.
3. Ecrire les 5 artefacts monteur :
   - `data.yaml` : metadonnees
   - `script.md` : texte + minutage voix
   - `scenes.md` : description visuelle scene par scene
   - `audio-brief.md` : musique / SFX / mix
   - `rushes.md` : rushes cam (souvent : aucun)
4. Ajouter un script npm : `"render:02": "node render.js 02-ma-video"`.
5. Rendre : `npm run render:02`.

## Contrat du moteur

Un `index.html` d'episode DOIT :

- Definir dans son script :
  ```js
  window.DE.ready(async () => {
    const tl = new Timeline({ durationMs, fps });
    // ... ajouter les tracks ...
    return tl;
  });
  ```
- Exposer `window.__engine = { seek(ms), duration, fps, ready: true }`
  (fait automatiquement par `ready()`).
- Etre 100 % deterministe : meme `seek(t)` -> meme frame, pas de random
  sans graine, pas de Date.now, pas de reseau pendant le rendu.

Le renderer boucle sur les frames et appelle `__engine.seek(i / fps * 1000)`
avant chaque `screenshot`.

## Livrable final pour le monteur

Pour chaque episode, le monteur recoit :

1. `out/<slug>-muet.mp4` (rendu Puppeteer, sans audio)
2. `voiceover/*.wav` (livre par le studio d'enregistrement)
3. `audio-brief.md` (musique, SFX, mix, timecodes)
4. `script.md` (texte parle + minutage synchronise avec la video)
5. `scenes.md` (validation visuelle scene par scene)
6. `rushes.md` (rushes cam, si applicable)

Le monteur assemble dans son NLE, mixe et livre :

- `<slug>.mp4` : version finale (voix + SFX + musique + SRT burne)
- `<slug>-nomusic.mp4` : variante voix + SFX only
- `<slug>.srt` : sous-titres timecodes
- Miniature couverture 1080�1920 en PNG

## Troubleshooting

- **`puppeteer install` echoue** : proxy corporate ?
  Set `PUPPETEER_DOWNLOAD_HOST=https://npmmirror.com/mirrors` ou installe
  Chromium manuellement et pointe `PUPPETEER_EXECUTABLE_PATH`.
- **Fonts pas rendues** : verifier que `engine/fonts/` contient bien les
  8 TTF. Ouvrir la preview et regarder l'onglet Network.
- **Frames vides** : le moteur n'a pas expose `window.__engine`. Verifier
  qu'aucune erreur JS n'est levee (Console navigateur en preview).
- **Video saccade** : `--fps 60` si le mouvement le justifie, sinon 30 fps
  suffit (design system par defaut).

## References

- [Design system video](../design-system-videos-deutsch-exam.md)
- [60 idees TikTok](../60-idees-contenus-tiktok-deutsch-exam.md)
- [Ligne editoriale TikTok](../ligne-editoriale-tiktok-deutsch-exam.md)
