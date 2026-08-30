# Design des scènes — Épisode 02 · « Introduction B2 vide »

> ID : `fr-goethe-b2-levelupgrade-002`
> Template : `level_upgrade` (comparaison AVANT / APRÈS)
> Durée : **28 s** à 60 fps · 1080 × 1920
> Niveau de détail : **motion pro** (notebook mockup + typewriter + score meters + emojis + confetti)
>
> **Note critique** : les TIMECODES précis (colonne "ms") seront figés en Phase 2 après transcript Whisper de la voix off. Ce document définit **la structure, les éléments et les micro-animations** — pas le minutage exact.

---

## Vue d'ensemble narrative

| Scène | Nom | Durée approx. | Cœur pédagogique |
|---|---|---|---|
| 1 | Hook — « propre mais vide » | 4 s | Verdict : jolie forme, zéro fond |
| 2 | La mauvaise intro | 6 s | Notebook + score meters à 0% |
| 3 | Les 3 règles | 6 s | Wipe → 3 cards avec icônes |
| 4 | La bonne intro | 8 s | Typewriter + underlines colorés + score meters remontent |
| 5 | CTA + confetti | 4 s | Bouton avec shine sweep + confetti |

---

## Scène 1 · HOOK · fond dark

### Anatomie

- Module chip haut : `● Schreiben · B2` (vert)
- Titre 1 avec **effet typewriter cursor** : `Cette introduction est parfaite.`
- 3 badges verts qui pop successivement sous le titre :
  - `[✓ Grammaire]` · `[✓ Orthographe]` · `[✓ Connecteurs]`
  - Chacun avec sparkle burst à l'arrivée
- Ligne 2 (Montserrat 900, blanc) : `Mais elle ne dit strictement`
- Verdict pastille rouge : `RIEN` avec effet **squash+stretch** au pop
- 3 blobs ambient (jaune, rouge, jaune) qui dérivent lentement en fond

### Micro-animations planifiées

| Élément | Effet |
|---|---|
| Titre "Cette introduction est parfaite." | Typewriter caractère par caractère (~40 chars, 30ms/char = 1.2s), cursor `|` qui blink |
| Badge "Grammaire" | Pop bounce + sparkle burst (3 étoiles jaunes qui explosent) |
| Badge "Orthographe" | Pop bounce + sparkle burst (staggered 200ms) |
| Badge "Connecteurs" | Pop bounce + sparkle burst |
| "Mais elle ne dit strictement" | Slide up + fade |
| Verdict "RIEN" | Anticipation (recul 5px) → squash (scaleX 1.3 scaleY 0.7 sur impact) → settle (1.0) — 500ms |
| Impact ring | Concentrique rouge autour du RIEN au moment de l'impact |
| Ambient | Blobs drift continu |

### Alignement voix (approximatif, à figer Phase 2)

- Voix "Cette introduction est parfaite" → typewriter du titre
- Voix "Grammaire, orthographe, connecteurs" → 3 badges pop staggered PILE sur les 3 mots
- Voix "tout est là" → dernier badge + settle
- Voix "Mais elle ne dit strictement rien" → ligne 2 slide, verdict "RIEN" pop sur le mot exact

---

## Scène 2 · LA MAUVAISE INTRO · fond app-bg clair

### Anatomie — **NOUVEAU : Notebook mockup**

Ce qui change par rapport à ep 01 : le texte est présenté dans un **vrai fake carnet** style copie d'examen :

```
┌─────────────────────────┐
│ ┃                       │ ← marge rouge verticale à gauche
│ ┃  ═══════════════════  │ ← lignes horizontales bleu clair (comme feuille double)
│ ┃  De nos jours, ce     │
│ ┃  sujet est très       │
│ ┃  intéressant.         │
│ ┃  ═══════════════════  │
│                         │
│                    ✂ ⌐  │ ← coin corné (fake bookmark)
└─────────────────────────┘
```

- Fond crème `#FDFBF5`
- Marge rouge verticale à X=100px
- Lignes horizontales bleues très pâles tous les 60px (fake feuille)
- Texte en Inter 700, italique, comme écrit à la main
- Coin haut-droit corné (triangle plié)

### Éléments à droite : score meters

3 barres verticales à droite du notebook (dans safe zone) :
```
[Info]      [░░░░░░░░░░] 0%
[Position]  [░░░░░░░░░░] 0%
[Plan]      [░░░░░░░░░░] 0%
```

- Font Inter 800 pour label
- Barre : hauteur 12px, fond gris clair, remplissage rouge `#FF4B4B`
- Compteur % : Montserrat 900, rouge

### Éléments accessoires

- Emoji `🤔` haut-droit (68px), pop-in
- Cursor icon (main pointeur) qui vient souligner "intéressant" (surlignage rouge dashed dessous)
- Badge en bas : `[⨯ ZERO B2]` fond rouge, texte blanc

### Micro-animations planifiées

| Élément | Effet |
|---|---|
| Notebook mockup | Slide up + soft settle (avec rotation légère -1° puis 0°) |
| Marge rouge | Draw-line effect (scaleY 0 → 1 top-down) 400ms |
| Lignes horizontales | Stagger draw (chaque ligne scaleX 0 → 1, 60ms delay entre chacune) |
| Texte "De nos jours..." | Typewriter caractère par caractère aligné sur la voix |
| Score meters labels | Fade in staggered |
| Score meters bars | Restent vides à 0% (visuellement bloquantes, elles remonteront en scène 4) |
| Compteur "0%" | Numérique clignotant rouge |
| Emoji 🤔 | Pop-in + subtle bounce infinie |
| Cursor icon | Slide in de la droite, s'arrête sous "intéressant", trace un underline dashed rouge |
| Badge ZERO B2 | Pop avec squash + wiggle rotation ±3° |
| Ambient | Blobs drift + subtle grain overlay 3% opacity |

---

## Scène 3 · LES 3 RÈGLES · wipe jaune → fond app-bg

### Transition WIPE (nouveau)

- Bande jaune horizontale qui traverse l'écran gauche→droite en 500ms
- Balaie tout le contenu de scène 2 et révèle scène 3 derrière

### Anatomie

- Titre : `Voici comment on la [réécrit]` — le mot "réécrit" dans une pastille jaune
- 3 cards empilées, chacune avec :
  - Cercle noir 80px avec numéro `1` `2` `3` en jaune
  - Icône Lucide à droite du numéro (SVG) :
    - Card 1 : icône **target** 🎯 (reformuler = viser le sujet)
    - Card 2 : icône **quote** 💬 (position = prendre parole)
    - Card 3 : icône **list** 📋 (plan = structurer)
  - Titre de règle (Montserrat 800, 44px)
  - Sous-titre (Inter 500, 30px)
- Progress dots haut : 4 puces, la 3e active
- Compteur bas : `Règle 1/3 ✓ · 2/3 ✓ · 3/3 ✓` qui s'illumine au fur et à mesure

### Micro-animations planifiées

| Élément | Effet |
|---|---|
| Wipe jaune | Bande X 0 → 100% width, then fade out 300ms |
| Titre | Slide down |
| Card 1 | Slide right + sparkle burst sur l'icône | 
| Icône card 1 | Draw stroke (SVG stroke-dashoffset 0 → 100%, 400ms) |
| Numéro `1` | Pop scale 0 → 1 avec bounce |
| Card 2 | Idem staggered 400ms plus tard |
| Card 3 | Idem staggered 400ms plus tard |
| Compteur bas | Chaque `n/3 ✓` s'illumine vert à la fin de chaque card slide |
| Ambient | Blobs drift (rouge + orange, moins agressifs qu'en scène 2) |

---

## Scène 4 · LA BONNE INTRO · fond app-bg (MÊME notebook mockup, continuité)

### Anatomie — **Le pay-off pédagogique**

Le NOTEBOOK reste visible (continuité de scène 2), mais :
- L'ancien texte "De nos jours..." est **effacé progressivement** (mask reveal droite→gauche, 400ms)
- Le nouveau texte apparaît en **typewriter** caractère par caractère, aligné sur la voix
- Sous chaque partie clé, un underline coloré se dessine :
  - `Le télétravail change notre rapport au travail.` — underline **vert** (règle 1 : sujet reformulé)
  - `Je pense qu'il est bénéfique` — underline **bleu** (règle 2 : position)
  - `malgré ses risques` — underline **orange** (règle 3 : nuance/plan implicite)

### Éléments à droite : score meters remontent EN TEMPS RÉEL

Les 3 barres qui étaient à 0% en scène 2 se remplissent maintenant :
- `Info` : 0% → 80% (remplissage vert, compteur qui count-up)
- `Position` : 0% → ✓ (barre remplace le % par un checkmark vert)
- `Plan` : 0% → ✓ (idem)

### Éléments accessoires

- Emoji `🎯` remplace le `🤔` (crossfade smooth)
- Badge `[✓ B2 STYLE]` fond vert, pop en bas
- 3 icônes règle en petit à droite du notebook (1/2/3) qui s'illuminent une par une quand l'underline correspondante se dessine

### Micro-animations planifiées

| Élément | Effet |
|---|---|
| Notebook (continuité) | Reste en place, subtle breathe |
| Ancien texte fade out | Mask reveal droite→gauche 400ms |
| Nouveau texte typewriter | Char-by-char aligné voix, cursor `|` qui blink |
| Underline vert (sujet) | Draw scaleX 0 → 1 quand la voix dit "télétravail change notre rapport au travail" |
| Underline bleu (position) | Draw quand voix dit "Je pense qu'il est bénéfique" |
| Underline orange (nuance) | Draw quand voix dit "malgré ses risques" |
| Score meters | Count-up animation 800ms (0 → 80 pour Info), checkmark pour les 2 autres |
| Emoji 🤔 → 🎯 | Crossfade 300ms |
| Badge B2 STYLE | Pop bounce + sparkle burst |
| Icônes règles 1/2/3 | Glow vert successif à chaque underline |

### Alignement voix (à figer Phase 2)

- Voix "Le télétravail change notre rapport" → typewriter + underline vert sync
- Voix "Je pense qu'il est bénéfique" → typewriter + underline bleu
- Voix "malgré ses risques" → typewriter + underline orange
- Voix "Ça, c'est du B2" → badge vert pop + emoji change

---

## Scène 5 · CTA · fond dark + confetti

### Anatomie

- Épisode tag haut : `[ÉPISODE 02 / 60]`
- Titre CTA (Montserrat 900, 88px) : `Écris ton sujet : on te donne la première [phrase].`
- Sous-titre (Inter 600, 34px) : `+ 58 autres épisodes anti-erreurs dans l'app Deutsch Exam.`
- Bouton CTA jaune avec flèche → : `Télécharger l'app` + `→`
- Signature : logo + `Deutsch Exam`

### Éléments motion pro

- **Confetti burst** : 20-30 particules colorées (jaune, rouge, blanc) qui tombent du haut, physique légère (gravité + rotation), durée 3-4s
- **Shine sweep** sur bouton CTA : reflet blanc en diagonale qui traverse le bouton toutes les 2s
- **CTA breathe** : scale 1 ↔ 1.03 continu
- **Arrow oscillation** : flèche `→` qui va et vient horizontalement
- **Épisode counter** : mini progress bar sous "02/60" qui montre 02/60 = 3.3% rempli

### Micro-animations planifiées

| Élément | Effet |
|---|---|
| Fade in scène | 240ms |
| Épisode tag | Slide down + count-up (99 → 02 numérique 300ms) |
| Titre "Écris ton sujet" | Slide up + word-by-word emphasis (chaque mot bump scale 105% en cascade) |
| Sous-titre | Slide up staggered |
| Bouton CTA | Anticipation (descend 5px) → pop bounce → shine sweep loop |
| Signature | Slide up |
| Confetti | 25 particules qui tombent avec gravité + rotation, durée 3.5s |
| Ambient blobs | Drift continu, plus dense qu'en scène 1 |

---

## Style tokens à ajouter au design system

Pour supporter ces micro-anims, je vais étendre `tokens.css` avec :

- **Notebook mockup class** : `.notebook` (fond crème, marge rouge, lignes bleues, coin corné)
- **Score meter class** : `.meter` avec `.meter-bar` + `.meter-value`
- **Sparkle particles** : `.sparkle-container` + JS générateur
- **Cursor blink** : `.cursor-blink::after` avec `@keyframes blink`
- **Confetti particles** : `.confetti-container` + JS générateur physique
- **Icon draw stroke** : SVG avec `stroke-dasharray` animé
- **Shine sweep** : `.shine::before` gradient blanc + translate X

---

## Ce qui sera ajouté au moteur d'animation

Nouvelles helpers dans le timeline JS :

- `typewriter(sel, text, msPerChar, startMs)` — remplit le texte char par char
- `sparkleBurst(x, y, ms, count=3)` — génère N étoiles qui pop et fade
- `countUp(sel, from, to, dur, suffix='%')` — anime un chiffre
- `drawStroke(svgPathSel, dur)` — anime stroke-dashoffset
- `confettiRain(count=25, dur=3500)` — génère particules avec physique
- `emphasize(sel, at, scale=1.05)` — bump un mot au moment voix
- `wipe(sel, direction, ms, color)` — bande qui traverse pour transition

---

## Estimation Phase 2

| Tâche | Estimation |
|---|---|
| Extension tokens.css (notebook, meter, sparkle, cursor, confetti) | ~1h |
| Extension timeline.js (7 nouveaux helpers) | ~1.5h |
| Design HTML/CSS scène par scène | ~2h |
| Alignement voix Whisper + timings précis | ~1h |
| Render + mix audio + validation | ~1h |
| Itérations sur feedback | ~1.5h |
| **Total Phase 2** | **~7-8h** |

Après approbation utilisateur, on peut aussi retrofit ces micro-animations sur l'épisode 01 (~3h supplémentaires).
