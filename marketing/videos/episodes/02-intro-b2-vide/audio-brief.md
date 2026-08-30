# Brief audio — Épisode 02 · « Introduction B2 vide »

> Durée : 28 s | 60 fps | Livrable : `02-intro-b2-vide-FINAL.mp4` avec voix + bed + SFX

## Fichiers déjà en place

Les 7 fichiers audio (bed + 6 SFX) ont été **copiés** depuis l'épisode 01 pour cohérence de série. Aucun téléchargement nouveau requis.

Emplacement : `episodes/02-intro-b2-vide/audio/`
- `bed-music.mp3` — musique bed (Uplifting Corporate)
- `sfx-impact.mp3` — impact / verdict punch
- `sfx-swoosh.mp3` — transitions entre scènes
- `sfx-stamp.mp3` — tampon rouge
- `sfx-tick.mp3` — check / clic UI
- `sfx-pop.mp3` — pop de carte
- `sfx-ding.mp3` — CTA / notification

Si tu veux d'autres SFX (par exemple typewriter effect pour la scène "on réécrit"), demande-moi la shortlist Pixabay et je te sors 3-5 candidats.

## Voix off

Voir [`script.md`](./script.md) pour le texte exact et les paramètres AI Studio.
Fichier attendu : `voiceover/fr-02-intro-b2-vide.wav`

## Pipeline de mix (auto généré en Phase 2)

Une fois la voix en place ET le HTML animé rendu en MP4 muet, le dev lance :

```bash
cd docs/marketing/videos/episodes/02-intro-b2-vide
node ../../render.js 02-intro-b2-vide           # rendu MP4 muet
# puis pipeline ffmpeg pour mixer voix + bed (ducké) + SFX aux vrais timecodes
```

## Structure audio timeline (à finaliser en Phase 2)

Sera calculée après transcription Whisper. Structure prévue :

- **Bed** : volume 0.16, sidechain ducké sous voix (ratio 10:1, attack 30 ms, release 350 ms), fade out sur la dernière seconde
- **Voix** : volume 1.0, adelay +600 ms
- **SFX aux pics visuels** (timings alignés sur animations qui seront alignées sur la voix) :
  - `impact` sur verdict "rien" et "B2"
  - `swoosh` sur chaque transition de scène
  - `pop` sur apparition des cartes before/after
  - `tick` sur les 3 items "Un/Deux/Trois"
  - `stamp` sur badge "ZERO B2"
  - `ding` sur CTA final

Volumes de départ (à ajuster si trop discrets) :
| SFX | Volume |
|---|---|
| impact | 1.6 – 2.0 |
| swoosh | 1.10 |
| stamp | 1.60 |
| tick | 1.40 – 1.60 |
| pop | 1.80 |
| ding | 1.60 |

**Master** : `loudnorm I=-14 TP=-1` + `volume=2.5` + `alimiter limit=0.98` → cible TikTok/Reels.

## Checklist QC audio avant livraison

- [ ] Loudness intégré entre -13 et -15 LUFS
- [ ] Aucun clip > -1 dBTP
- [ ] Voix reste devant en permanence (test ducking)
- [ ] SFX audibles mais ne masquent pas la voix
- [ ] Bed fade out propre à la fin
- [ ] Mot allemand `Schreiben` clairement prononcé
