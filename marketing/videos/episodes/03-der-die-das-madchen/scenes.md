# Design des scènes — Épisode 03 · Quiz Der / Die / Das « Mädchen »

> ID : `fr-de-a2b1-quiz-003`
> Template : `quiz_reveal` (nouveau)
> Durée : **40 s** à 60 fps · 1080 × 1920
> **Note** : timecodes précis figés en Phase 2 après transcript Whisper

---

## Vue d'ensemble narrative

| Scène | Nom | Durée approx. | Contenu |
|---|---|---|---|
| 1 | Hook + Question | 0-7 s | Mot Mädchen géant + 3 boutons |
| 2 | Countdown 5→0 | 7-12 s | Silence voix, tension musicale, tick clock |
| 3 | Reveal | 12-18 s | DER + DIE se barrent, DAS bounce vert + confetti |
| 4 | Règle + Exemples | 18-32 s | Explication + 3 exemples animés |
| 5 | CTA | 32-40 s | App download |

---

## Scène 1 · HOOK + QUESTION · fond dark → fond app-bg

### Anatomie

- Module chip haut : `● Quiz allemand · A2-B1` (vert)
- **Mot géant central** : `Mädchen` (Montserrat Black 180 px, blanc) — ARRIVAL avec scale bounce
- Sous-titre italique : `« fille » en allemand`
- Question en dessous : `Der, die, ou das ?`
- 3 gros boutons horizontaux : `[ DER ]` `[ DIE ]` `[ DAS ]` (Montserrat Black 60 px, chacun avec sa couleur genre der=bleu, die=rouge, das=vert — mais tous en NEUTRE au départ pour ne pas spoiler)
- Petit chip bas : `⏱ 5 secondes`

### Micro-animations

| Événement | Timing (approx, voix-driven) | Effet |
|---|---|---|
| Fade in scène + module chip | 0-500ms | slide down |
| **Mot Mädchen apparaît** | Voix "Mädchen" (~200ms) | Scale bounce 0→1.15→1.0, 500ms, avec **impact ring** |
| Sous-titre "fille en allemand" | Voix "Ça veut dire..." | Slide up + fade |
| Question "der die ou das ?" | Voix "der, die, ou das ?" | Typewriter char by char (~1s) |
| 3 boutons pop staggered | Voix "der die ou das" mots successifs | Chaque bouton pop bounce à 200ms interval |
| Chip "5 secondes" pop | Voix "Cinq secondes pour trouver" | Pop + subtle shake |

### Audio SFX

- `sfx-impact.mp3` (vol 1.2) sur arrivée mot Mädchen
- `sfx-pop.mp3` (vol 1.3) x3 sur les 3 boutons
- `sfx-tick-clock.mp3` (vol 0.8) sur apparition chip 5 sec

---

## Scène 2 · COUNTDOWN 5→0 · fond app-bg

### Anatomie

- Mot Mädchen reste au centre (subtle breathe)
- 3 boutons DER / DIE / DAS restent visibles en bas
- **GRAND COMPTEUR** au centre : `5` → `4` → `3` → `2` → `1` (Montserrat Black 320 px, jaune)
- Chaque chiffre pop puis fade en 1s
- Progress ring circulaire autour du compteur qui se remplit

### Micro-animations

| Événement | Timing | Effet |
|---|---|---|
| Compteur `5` | 7000ms | Pop scale 0→1, hold 800ms, fade out |
| Compteur `4` | 8000ms | Idem |
| Compteur `3` | 9000ms | Idem |
| Compteur `2` | 10000ms | Idem |
| Compteur `1` | 11000ms | Idem |
| Ring progress | 7000-12000ms | Cercle qui se remplit à 100% |
| Mot Mädchen | continu | Micro-shake tension (dernières 2s) |
| 3 boutons | continu | Subtle glow/breathe |

### Audio SFX

- `sfx-tick-clock.mp3` en boucle courte (1 tick par seconde x5)
- Musique bed monte en tension (drum roll style)

---

## Scène 3 · REVEAL · fond app-bg

### Anatomie

- **Boutons DER + DIE se barrent** :
  - Une croix rouge tracée en X sur chacun
  - Le bouton devient gris + opacité 40%
  - Buzz sound
- **Bouton DAS** :
  - Devient vert vif (background success)
  - Scale bounce 1.0 → 1.3 → 1.0
  - Coche verte apparaît à côté
  - Confetti burst autour
- **Mot Mädchen** :
  - Reçoit "DAS" en tag jaune devant : `DAS Mädchen`
  - Le "DAS" apparaît avec impact
- Grand badge en haut : `✓ CORRECT: DAS`

### Micro-animations

| Événement | Timing | Effet |
|---|---|---|
| DER se barre en rouge | 12100ms | X draw stroke SVG + buzz + gris |
| DIE se barre en rouge | 12300ms | Idem staggered |
| DAS bounce vert | 12500ms | Scale 1.0→1.3→1.0 + bg green + coche |
| **Confetti burst** | 12500ms | 40 particules pop 3s |
| "DAS" tag apparaît devant Mädchen | 13000ms | Slide right avec squash |
| Badge "CORRECT DAS" haut | 13500ms | Pop + sparkle burst |

### Audio SFX

- `sfx-buzz.mp3` (vol 1.6) x2 pour DER et DIE (staggered 200ms)
- `sfx-ding-success.mp3` (vol 1.8) sur DAS révélé
- `sfx-impact.mp3` (vol 1.2) sur "DAS Mädchen" apparaît
- `sfx-pop.mp3` sur confetti burst

---

## Scène 4 · RÈGLE + EXEMPLES · fond crème/notebook

### Anatomie

- Titre grand : `LA RÈGLE`
- Encadré central : `Alle Wörter auf « -chen » sind DAS.` (Montserrat Black 80 px, dark)
- Traduction en dessous : `Tous les mots en « -chen » sont neutres.` (Inter 500, italic, gris)
- **3 cartes exemples empilées** (fond blanc avec bordure jaune) :
  - `das Häuschen` — petite maison + emoji 🏡
  - `das Kätzchen` — chaton + emoji 🐱
  - `das Männchen` — petit homme + emoji 🧍‍♂️

### Micro-animations

| Événement | Timing (approx) | Effet |
|---|---|---|
| Titre "LA RÈGLE" | 18000ms | Slide down + fade |
| Encadré règle | 18500ms | Pop + border draw |
| Traduction | 19000ms | Fade in |
| Exemple 1 "das Häuschen" | 24000ms | Slide right + pop emoji |
| Exemple 2 "das Kätzchen" | 26000ms | Idem staggered |
| Exemple 3 "das Männchen" | 28000ms | Idem staggered |
| Coche verte apparaît sur chaque | +300ms après chaque exemple | Pop bounce |

### Audio SFX

- `sfx-swoosh.mp3` sur transition scène 3 → 4
- `sfx-pop.mp3` (vol 1.4) x3 sur chaque exemple
- `sfx-ding-success.mp3` (subtil, vol 0.8) sur chaque coche verte

---

## Scène 5 · CTA · fond dark

### Anatomie

- Épisode tag : `[ QUIZ EXPRESS · 03 / 60 ]`
- Titre : `Envie de tous les autres pièges d'allemand ?`
- Sous-titre : `+ 59 quiz express dans l'app Deutsch Exam`
- Bouton CTA jaune : `Télécharger l'app →`
- Signature logo Deutsch Exam
- Confetti résiduel du reveal qui continue à tomber

### Micro-animations

| Événement | Timing | Effet |
|---|---|---|
| Fade in scène | 32000ms | 240ms |
| Épisode tag | 32200ms | Slide down |
| Titre | 32500ms | Slide up + emphasize mot "pièges" |
| Sous-titre | 33500ms | Slide up |
| CTA bouton | 34000ms | Pop + shine sweep loop |
| Signature | 34500ms | Slide up |
| Confetti bonus | 34000ms | Nouvelle vague 20 particules |

### Audio SFX

- `sfx-swoosh.mp3` sur transition
- `sfx-ding-success.mp3` sur CTA pop

---

## Nouveaux composants CSS requis

Extension de `tokens.css` (à ajouter en Phase 2 si pas déjà là) :

- `.quiz-button` : gros bouton horizontal avec state (neutral/correct/wrong)
- `.big-countdown` : chiffre géant 320px centré avec ring progress
- `.quiz-word-hero` : mot allemand géant style hero
- `.strike-x` : SVG X animation stroke draw

Certains helpers timeline existants seront réutilisés :
- `typewriter` pour question et règle
- `sparkleBurst` pour DAS et exemples
- `confettiRain` pour reveal
- `wipe` pour transitions scène

---

## Estimation Phase 2

| Tâche | Estimation |
|---|---|
| Extension tokens.css (quiz-button, big-countdown) | ~30 min |
| Écriture HTML avec toutes les scènes | ~1.5 h |
| Alignement voice-off Whisper + fine tuning | ~45 min |
| Render 60fps + mix audio (2 blocs + silence + SFX) | ~30 min |
| Itérations validation | ~1 h |
| **Total Phase 2** | **~4 h** |
