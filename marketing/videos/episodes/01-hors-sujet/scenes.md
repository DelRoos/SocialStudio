# Description des scènes — Épisode 01 · « Hors sujet »

> ID : `fr-goethe-b1-exammethod-001`
> Template : `exam_method` (25–45 s)
> Durée totale : **28 000 ms** (28 s)
> Format : 1080 × 1920, 30 fps
> Source d'animation : [`index.html`](./index.html)

## Récapitulatif temporel

| # | Nom          | Début  | Fin    | Durée  | But narratif                                            |
|---|--------------|-------:|-------:|-------:|---------------------------------------------------------|
| 1 | Hook         |     0 s|  4,2 s |  4,2 s | Verdict cru : « ta réponse est hors sujet »              |
| 2 | Preuve       |  4,2 s | 11,5 s |  7,3 s | Consigne vs réponse — barrer le hors sujet               |
| 3 | Ce qui manque| 11,5 s | 17,8 s |  6,3 s | Isoler ce que la réponse a oublié (3 points)             |
| 4 | Checklist    | 17,8 s | 24,5 s |  6,7 s | Solution actionnable : 3 réflexes                        |
| 5 | CTA          | 24,5 s | 28,0 s |  3,5 s | Enregistrer + logo + app                                 |

---

## Scène 1 · HOOK (0 → 4,2 s)

**Objectif** : accroche immédiate. Le spectateur DOIT comprendre en 3 secondes qu'il va apprendre à ne pas rater son Schreiben.

**Fond** : `#231F0F` (dark). Deux blobs jaune (10 %) et rouge (14 %) en coin, décoratifs.

**Contenu à l'écran**
- Badge module en haut, centré : `● Schreiben · B1–B2` (fond vert 12 %, texte `#58CC02`)
- Ligne 1 (Montserrat 700, 76 px, blanc 86 %) : « Ton allemand est correct. »
- Ligne 2 (Montserrat 900, 110 px, blanc pur) : « Ta réponse, elle, est »
- Verdict inline (Montserrat 900, sur pastille `#FF4B4B` avec ombre solide `#D93434`) : « HORS SUJET. »

**Animations clés**
| ms       | Élément            | Mouvement                          |
|---------:|--------------------|------------------------------------|
|    0 → 200 | scène              | fade-in 0 → 1                       |
|  200 → 600 | badge module       | slide down (-40 → 0), fade          |
|  400 → 900 | ligne 1            | slide right (-60 → 0), fade         |
|  900 →1400 | ligne 2 (bloc)     | slide up (+40 → 0), fade            |
| 1300→1780 | verdict pastille   | scale 0.5 → 1.08 (bounce)           |
| 1780→1980 | verdict            | scale 1.08 → 1.00 (settle)          |
| 1300→1700 | verdict            | wiggle horizontal ±14 → 0           |
| 4000→4200 | scène              | fade-out                            |

**Voix off** : lignes 1 + 2 du script (`Ton allemand est correct. Mais ta réponse est hors sujet.`)

**Rushes** : aucun, purement graphique.

**Musique** : entrée du beat sur la frame 0 (voir `audio-brief.md`).

---

## Scène 2 · PREUVE (4,2 → 11,5 s)

**Objectif** : démontrer la faute avec une pièce à conviction. Le viewer VOIT la consigne et la réponse mise en défaut.

**Fond** : `#FDFDFB` (app-bg clair). Blob jaune 10 % en coin haut-droit.

**Contenu à l'écran**
- Progress dots en haut (4 puces, la 2e active)
- Badge module aligné à gauche
- Titre (Montserrat 900, 82 px) : « La consigne demande 3 choses. »
- Carte blanche `card--consigne` (radius 64 px, bordure `#E5E5E5` 6 px)
  - Label `CONSIGNE` (Inter 700, 30 px, gris)
  - Body : « Écris à Anna : [explique pourquoi] tu ne peux pas venir, [propose une autre date], [demande confirmation]. »
  - Les 3 fragments critiques sur fond `rgba(255,204,0,0.35)` (surlignage jaune tokenisé)
- Carte blanche `card--reponse`
  - Label `TA RÉPONSE`
  - Body (allemand, Inter 700, 42 px) : « Hallo Anna, ich kann heute leider nicht kommen. **Ich habe zu viel Arbeit im Büro und bin sehr müde.** Es war eine schwierige Woche. »
  - Le passage en gras s'anime en rouge barré à 6,5 s
- Badge rouge « HORS SUJET » (module 11.2) qui pop en overlay, rotation -8°

**Animations clés**
| ms         | Élément            | Mouvement                         |
|-----------:|--------------------|-----------------------------------|
| 4200→4400  | scène              | fade-in                           |
| 4300→4700  | module chip        | slide down                        |
| 4400→4900  | titre              | slide up + fade                   |
| 4900→5400  | carte consigne     | slide up + fade                   |
| 5500→6000  | carte réponse      | slide up + fade                   |
| 6700→6900  | passage hors sujet | passage à `.strike` progressif    |
| 7200→7700  | badge HORS SUJET   | pop bounce + wiggle rotation      |
|11300→11500 | scène              | fade-out                          |

**Voix off** : lignes 3, 4, 5 du script.

**Rushes** : aucun. 100 % motion design.

**SFX** :
- « stamp » sec à 7,2 s (impact tampon carton, -18 dBFS)
- « scratch » léger sur le barrage à 6,7 s (frottement crayon)

---

## Scène 3 · CE QUI MANQUE (11,5 → 17,8 s)

**Objectif** : isoler et énumérer ce que la réponse a oublié.

**Fond** : `#FDFDFB` (continuité visuelle avec S2).

**Contenu à l'écran**
- Progress dots (3e puce active)
- Titre (Montserrat 900, 96 px) : « Ce qui [manque] vraiment. » — le mot `manque` en `#FF4B4B`
- 3 cartes empilées, chacune avec icône rouge « × » à gauche
  1. « La **raison précise** du refus »
  2. « Une **autre date** concrète »
  3. « La **demande de confirmation** »

**Animations clés**
| ms          | Élément | Mouvement          |
|------------:|---------|--------------------|
| 11500→11700 | scène   | fade-in            |
| 11700→12200 | titre   | slide up + fade    |
| 12300→12700 | item 1  | slide right + fade |
| 12700→13100 | item 2  | slide right + fade |
| 13100→13500 | item 3  | slide right + fade |
| 17600→17800 | scène   | fade-out           |

**Voix off** : lignes 6, 7 du script.

**Rushes** : aucun.

**SFX** : petit « click » Inter à chaque apparition d'item (12,3 / 12,7 / 13,1 s), -22 dBFS.

---

## Scène 4 · CHECKLIST JAUNE (17,8 → 24,5 s)

**Objectif** : c'est le screenshot que le spectateur DOIT sauvegarder. C'est le pay-off pédagogique.

**Fond** : `#FDFDFB`.

**Contenu à l'écran**
- Progress dots (4e puce active)
- Titre (Montserrat 900, 96 px) : « Avant d'écrire, coche : »
- Grande carte jaune signature (fond `#FFCC00`, bordure `#CCA300` 8 px, radius 64, ombre solide `0 14px 0 #CCA300`)
  - Header : tag `CHECKLIST SCHREIBEN` + ligne noire
  - 3 puces à cases noires numérotées :
    1. **Destinataire** — sous-titre : « À qui j'écris et quel ton j'utilise »
    2. **Objectif** — sous-titre : « Le résultat que je veux obtenir »
    3. **3 points de la consigne** — sous-titre : « Chaque point doit apparaître dans la réponse »

**Animations clés**
| ms          | Élément        | Mouvement                |
|------------:|----------------|--------------------------|
| 17800→18000 | scène          | fade-in                  |
| 18000→18500 | titre          | slide up                 |
| 18500→19000 | carte jaune    | pop bounce (0.7 → 1)     |
| 19100→19500 | item 1         | slide right + fade       |
| 19500→19900 | item 2         | slide right + fade       |
| 19900→20300 | item 3         | slide right + fade       |
| 24300→24500 | scène          | fade-out                 |

**Voix off** : lignes 8, 9 du script.

**Rushes** : aucun.

**SFX** :
- « pop chip » sur pop de la carte jaune à 18,5 s
- « tick » discret à chaque case (19,1 / 19,5 / 19,9 s)

**⚠ Note monteur** : cette scène DOIT rester à l'écran au moins **4,5 secondes** (règle screenshotable — le viewer doit avoir le temps de mettre en pause + cadrer).

---

## Scène 5 · CTA (24,5 → 28 s)

**Objectif** : action unique — enregistrer + télécharger.

**Fond** : `#231F0F` (dark, retour à la charte du hook pour boucle éventuelle).

**Contenu à l'écran**
- Blob jaune 8 % centré en fond
- Titre CTA (Montserrat 900, 96 px, blanc) : « Enregistre cette [checklist] avant ton prochain Schreiben. » — `checklist` en `#FFCC00`
- Bouton bubbly (fond `#FFCC00`, texte dark, radius 44, padding 32 × 72, ombre `0 12px 0 #CCA300`) : « Télécharger Deutsch Exam »
- Signature en bas : logo `logo_no_bg.png` (72 px) + « Deutsch Exam » (Montserrat 900, 42 px, blanc)

**Animations clés**
| ms          | Élément        | Mouvement            |
|------------:|----------------|----------------------|
| 24500→24700 | scène          | fade-in              |
| 24700→25300 | titre          | slide up             |
| 25000→25500 | signature      | slide up             |
| 25300→25800 | CTA button     | pop bounce           |
| 26000→26400 | CTA            | pulse scale 1 → 1.05 |
| 26400→26800 | CTA            | pulse retour à 1     |

**Voix off** : ligne 10 du script.

**SFX** :
- « ding » léger sur pop du CTA à 25,3 s
- Musique : fondu court `-6 dB` sur les 800 dernières ms

---

## Contraintes design (rappel du design system)

- **Zone critique** : X 72 → 864, Y 160 → 1560. Aucun texte critique hors de ces bornes.
- **Décor** peut déborder dans les zones réservées, pas le texte ni le CTA.
- **Palette** : verrouillée sur les tokens de `tokens.css`. Aucune couleur externe.
- **Typographie** : Inter et Montserrat locales, jamais téléchargées à la volée.
- **Ombres** : uniquement bubbly solides (`Y: 6px` ou `12px`, blur `0`). Aucun glow ni glassmorphism.
