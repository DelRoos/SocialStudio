# Brief audio monteur — Épisode 01 · « Hors sujet »

> Durée : 28 s | 30 fps | Livraison finale : `01-hors-sujet.mp4` avec mixdown intégré + version mute-friendly (voix + SFX only)

## Stack audio à assembler

Trois pistes principales à empiler dans l'ordre suivant, du bas vers le haut :

1. **Musique** (bed instrumental)
2. **SFX** (effets ponctuels alignés sur les animations)
3. **Voix off** (script.md, wav livré séparé)

## 1. Musique — bed

**Mood** : tension pédagogique. Attaque directe, pas de progression émotionnelle lourde. Pas d'ambient éthéré.

**Références sonores acceptables** (à des fins de style, pas de plagiat) :
- Duolingo — sound-design des vidéos in-app (rythmique tuilée légère)
- Beat pédagogique tech house doux, 90–100 BPM
- Bandes de type Kevin MacLeod « Corporate uplifting » (sans marimba), variante minimale

**Sources libres à utiliser en priorité** (à documenter dans la licence) :
- YouTube Audio Library — filtre : « No copyright », « Cinematic », « Corporate ».
- Pixabay Music — filtres identiques.
- Uppbeat.io (compte gratuit) — style « Inspiring / Pop / Learning ».

**Contraintes**
- **Durée** : exactement 28 s. Prévoir un trim propre sur temps musical (pas de coupe en pleine mesure).
- **Volume master musique** : `-22 LUFS` mono avant ducking. Sous la voix : ducker à `-30 LUFS` (side-chain sur la voix, attaque 40 ms, release 300 ms).
- **Structure** :
  - 0,0 – 4,2 s → intro tendue (percussion sèche + one-shot bas)
  - 4,2 – 17,8 s → boucle A (rythme régulier, texture pédagogique)
  - 17,8 – 24,5 s → variation B (léger uplift sur la checklist jaune)
  - 24,5 – 28,0 s → outro : arrêt sec ou coup unique à 25,3 s (drop sur pop CTA), puis fondu -6 dB sur 800 ms

## 2. SFX — effets ponctuels

Liste chronologique. Tous exportés `mono 48 kHz`, alignés à la ms.

| Time (s) | Nom             | Type                     | Volume    | Notes                              |
|---------:|-----------------|--------------------------|----------:|------------------------------------|
|    0.00  | intro-hit       | one-shot bas             | -12 dBFS  | Attaque sur frame 0                |
|    1.30  | verdict-punch   | impact court + snap      | -8 dBFS   | Sur pop « HORS SUJET »             |
|    4.20  | swoosh-in       | balayage doux            | -18 dBFS  | Transition S1 → S2                 |
|    6.70  | scratch         | frottement crayon        | -20 dBFS  | Sur barrage rouge du texte         |
|    7.20  | stamp           | tampon carton            | -14 dBFS  | Sur pop badge « HORS SUJET » S2    |
|   11.50  | swoosh-in       | balayage doux            | -18 dBFS  | Transition S2 → S3                 |
|   12.30  | tick-1          | UI click court           | -22 dBFS  | Item 1 « raison précise »          |
|   12.70  | tick-2          | UI click court           | -22 dBFS  | Item 2 « autre date »              |
|   13.10  | tick-3          | UI click court           | -22 dBFS  | Item 3 « confirmation »            |
|   17.80  | swoosh-in       | balayage doux            | -18 dBFS  | Transition S3 → S4                 |
|   18.50  | chip-pop        | bulle chip                | -14 dBFS  | Pop carte jaune (checklist)        |
|   19.10  | tick-1          | UI click court           | -22 dBFS  | Case 1                             |
|   19.50  | tick-2          | UI click court           | -22 dBFS  | Case 2                             |
|   19.90  | tick-3          | UI click court           | -22 dBFS  | Case 3                             |
|   24.50  | swoosh-in       | balayage doux            | -18 dBFS  | Transition S4 → S5                 |
|   25.30  | ding-soft       | notification douce        | -16 dBFS  | Pop bouton CTA                     |

**Où trouver les SFX**
- Pixabay SFX (gratuit, licence commerciale) : `swoosh`, `stamp`, `click`, `pop`, `notification`
- Zapsplat (compte gratuit) : idem, meilleure qualité
- Splice (payant, si abonnement) : catégories `UI Sounds` et `Impacts`

## 3. Voix off

Voir `script.md` pour texte et timecodes exacts.
Fichier attendu : `voiceover/fr-01-hors-sujet.wav` (WAV 48 kHz, 24 bit, mono).

**Traitement à appliquer par le monteur** :
1. Noise gate léger (seuil -60 dBFS)
2. EQ : coupe sous 80 Hz, boost léger +2 dB à 3 kHz
3. Compresseur 4:1, seuil -18 dB, attack 10 ms, release 100 ms
4. De-esser sur 6 kHz si nécessaire
5. Normalisation finale à -3 dBFS peak
6. Positionnement centre (mono duplique gauche + droite)

## 4. Ducking automatique

Configurer un side-chain **musique <- voix** :
- Ratio 4:1
- Attack 40 ms
- Release 300 ms
- Range -8 dB
- Threshold -20 dBFS sur la piste voix

Ça garantit que la voix reste toujours devant sans qu'il faille faire les baisses à la main.

## 5. Mix final

**Normes plateforme** :
- **TikTok / Reels / Shorts** : loudness cible `-14 LUFS integrated`, true peak max `-1 dBTP`.
- **Format** : AAC LC 48 kHz 320 kbps stereo (dupliquer mono voix en L/R).

**Livrables**
- `01-hors-sujet.mp4` — vidéo finale, voix + SFX + musique
- `01-hors-sujet-nomusic.mp4` — variante voix + SFX only (pour éventuelle republication muette)
- `01-hors-sujet.srt` — sous-titres (voir `script.md` section SRT)

## 6. Checklist QC audio avant livraison

- [ ] Loudness intégré entre -13 et -15 LUFS
- [ ] Aucun clip > -1 dBTP
- [ ] Voix intelligible avec haut-parleur téléphone (test iPhone SE minimum)
- [ ] Musique ne masque pas les mots allemands (`Schreiben`, `Hallo Anna`, etc.)
- [ ] SFX alignés à ±40 ms sur les animations
- [ ] Dernière frame : pas de « pop » audio au fade-out
- [ ] Version muette lisible grâce aux sous-titres burnés
