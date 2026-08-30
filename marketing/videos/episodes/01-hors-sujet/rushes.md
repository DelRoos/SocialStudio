# Rushes / assets externes — Épisode 01 · « Hors sujet »

## TL;DR

**Aucun rush caméra requis pour cette vidéo.**

L'épisode 01 est **100 % motion design** généré par le moteur HTML/CSS/JS. Le monteur reçoit :

1. Le MP4 muet 28 s produit par `render.js` (base image).
2. La voix off enregistrée (`voiceover/fr-01-hors-sujet.wav`).
3. La musique + les SFX (voir `audio-brief.md`).

Le monteur n'a donc **aucun tournage** à commander pour cet épisode.

---

## Assets image utilisés (déjà présents dans le repo)

| Fichier                                                                                            | Rôle                            | Origine                        |
|----------------------------------------------------------------------------------------------------|---------------------------------|--------------------------------|
| [`docs/marketing/assets/logo_no_bg.png`](../../../assets/logo_no_bg.png)                            | Icône Deutsch Exam scène 5      | App Flutter (`assets/images/`) |
| Fonts Inter (4 graisses) — [`videos/engine/fonts/inter/`](../../engine/fonts/inter/)                | Typographie corps               | App Flutter (`assets/fonts/`)  |
| Fonts Montserrat (4 graisses) — [`videos/engine/fonts/montserrat/`](../../engine/fonts/montserrat/) | Typographie titres et verdicts | App Flutter (`assets/fonts/`)  |

Aucun autre asset externe n'est référencé.

---

## Si vous voulez enrichir la vidéo (variantes optionnelles)

Ces rushes ne sont **pas obligatoires** — l'épisode fonctionne sans. Ils sont listés uniquement au cas où on voudrait produire une variante hybride « motion + tournage » pour A/B test.

### V2 — Ouverture caméra (optionnel)

- **Plan attendu** : plan poitrine, face caméra, 4 s. Personne parle à la caméra : « Ton allemand est bon. Ta réponse est hors sujet. »
- **Décor** : arrière-plan neutre uni (mur clair `#F8F9FA` ou dark `#231F0F`), aucun objet visible.
- **Cadrage** : vertical 9:16 natif (pas de recadrage). Les yeux à hauteur de tiers supérieur.
- **Lumière** : key light 45°, remplissage doux à gauche. Aucun light contour.
- **Costume** : couleur unie, éviter jaune (conflit avec le CTA). Noir, blanc, bleu marine ou vert forêt validés.
- **Micro** : cravate ou perche hors champ, WAV 48 kHz.
- **Durée exacte** : 3,8 à 4,0 s. Coupe cut vers la scène 2.

### V3 — Overlay téléphone (optionnel)

- Rush caméra d'un téléphone posé, main qui scrolle l'app Deutsch Exam sur la page « Schreiben ».
- Format 9:16, focus sur l'écran, 3 s.
- Pourrait remplacer le décor de la scène 5 (CTA).

### V4 — Capture d'écran de l'app (optionnel)

- Screenshot de la page Schreiben à jour dans un cadre téléphone stylisé.
- À placer scène 5 à gauche du CTA (largeur max 400 px).
- Format PNG transparent 2160 × 3840, à réduire à l'insertion.
- **Ne pas** utiliser une capture obsolète ou une maquette Figma non-livrée.

---

## Ce que le monteur reçoit du dev

```
episodes/01-hors-sujet/
├── index.html            # source animation (à conserver pour re-render)
├── data.yaml             # métadonnées structurées
├── script.md             # texte voix + minutage
├── scenes.md             # description scène par scène
├── audio-brief.md        # brief musique + SFX + mix
├── rushes.md             # ce fichier
├── voiceover/            # voix off (à remplir)
│   └── README.md         # spec d'enregistrement
└── out/                  # dossier de sortie (créé par render.js)
    ├── 01-hors-sujet-muet.mp4   # rendu vidéo sans audio
    └── frames/                  # dump PNG (debug, peut être supprimé)
```

Le monteur travaille dans son NLE (Premiere, Final Cut, DaVinci, CapCut) en important `01-hors-sujet-muet.mp4` comme base image. Il n'a rien à re-timer côté animation : tous les timecodes sont déjà déterministes.

---

## Modifications post-tournage interdites

- **Ne pas re-timer** la vidéo motion (allonger, raccourcir des scènes). Si un timing ne convient pas, remonter au dev pour re-render.
- **Ne pas modifier** les couleurs, la typographie ou les positions par overlay. Toute variation esthétique passe par un nouveau rendu.
- **Autorisé** : couche audio, sous-titres burnés, subtitle SRT, réétalonnage global léger (< ±3 % luminosité), grain pellicule discret.
