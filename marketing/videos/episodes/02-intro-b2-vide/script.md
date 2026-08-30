# Script voix off — Épisode 02 · « Cette introduction B2 ne dit rien »

> ID : `fr-goethe-b2-levelupgrade-002`
> Template : `level_upgrade` — 20 à 35 s
> Durée cible : **27 s** (28 s vidéo - 1 s marge de montage tête + queue)
> Voix : Kore (même que épisode 01 pour continuité de série)

---

## 1. Texte à lire (copier-coller EXACT dans AI Studio · bloc de parole)

```
Cette introduction est parfaite. Grammaire, orthographe, connecteurs, tout est là.
[pause] Mais elle ne dit strictement rien.

Regarde. « De nos jours, ce sujet est très intéressant. »
Zéro information. Zéro position. [pause] Zéro niveau B2.

Voici comment on la réécrit.
Un : reformule le sujet. Deux : prends position. Trois : annonce ton plan.

« Le télétravail change notre rapport au travail. Je pense qu'il est bénéfique, malgré ses risques. »
[pause] Ça, c'est du B2.

Écris ton sujet : on te donne la première phrase.
```

**Compte de mots** : ~87 mots.
**Débit visé** : 175 mots/minute → ~29 s de parole brute, 27 s avec les 3 `[pause]` qui compactent.
**Tags inline** : 3 × `[pause]` (une après chaque verdict clé). Ne pas en ajouter d'autres.

---

## 2. Paramètres AI Studio (à recopier tels quels)

### Mode

- **Onglet** : `Composer` (pas Text — on veut chaque champ isolé)
- **Model** (dans *Model settings*) : `gemini-3.1-flash-tts-preview`
- **Temperature** : `0.6` — bas pour ressembler à l'épisode 01

### Speaker settings

- **Voice** : `Kore` (Firm · médium) — même voix que épisode 01
- **Director's note** :
  - **Style** : `Newscaster`
  - **Pace** : `Natural`
  - **Accent** : `Neutral`

### Scene (champ Composer)

```
Voix off pour un TikTok pédagogique Deutsch Exam, épisode 02 sur l'examen Goethe B2 module Schreiben (introductions).
Studio traité, micro cardioïde à 15 cm, aucune réverbération.
Débit soutenu, environ 175 mots par minute : la lecture complète doit tenir en 27 secondes maximum, pauses comprises.
Enchaîne les phrases sans temps mort, sauf après les verdicts (« rien », « B2 ») et après chaque item d'énumération « Un / Deux / Trois ».
```

### Sample Context (champ Composer)

```
La locutrice ouvre une nouvelle vidéo de la série "Réflexes Schreiben". Elle vient de terminer un épisode sur les hors sujets. Elle attaque, directe, sans salutation, sur la faiblesse cachée d'une introduction B2 qui semble correcte.
Registre pédagogique, adresse directe. Jamais moqueuse ni publicitaire. Aucune emphase de bande-annonce.
```

### Audio Profile (champ Composer, sur le Speaker)

```
Voix off féminine française, français métropolitain standard, ton direct, net et pédagogique, style éditorial Deutsch Exam. Aucune emphase publicitaire. Articulation propre et incisive. Cadence de broadcast. Les mots allemands (Schreiben, Meinung, Argument, B2) sont prononcés avec une prononciation allemande native, jamais francisée. « B2 » se lit « Bé-Deux » à la française si contexte français, sinon à l'allemande « Beh-Zwei » — ici : à la française.
```

---

## 3. Après génération dans AI Studio

1. Cliquer **Generate**.
2. Écouter la prise. Points de contrôle :
   - « Schreiben » prononcé à l'allemande, pas « Chraïben »
   - Ton pédagogique, aucune emphase pub
   - Durée affichée entre 25 s et 28 s (viser 27 s ±1)
3. Si durée > 28 s : ajouter dans Scene « **maximum 27 secondes** ». Regen.
4. Si durée < 25 s : retirer la contrainte de débit et remettre `Pace: Natural`.
5. Cliquer **Download** — le fichier arrive en WAV mono 24 kHz 16 bit.
6. Renommer en `fr-02-intro-b2-vide.wav`.
7. Déposer dans :
   ```
   docs/marketing/videos/episodes/02-intro-b2-vide/voiceover/fr-02-intro-b2-vide.wav
   ```
8. Dire au dev **« voix en place »**. Le dev fait :
   - `whisper voiceover/fr-02-intro-b2-vide.wav --language fr --word_timestamps True`
   - Aligne les animations HTML sur les timecodes réels
   - Render vidéo + mix audio final

---

## 4. Bandeau sous-titres (SRT à produire en Phase 2)

Fichier livrable final : `subtitles/fr-02-intro-b2-vide.srt`

Contraintes :
- 2 lignes max, 36 caractères/ligne recommandé
- Font Inter 700, 52 px, blanc sur bandeau dark radius 22 px
- Position Y 1160-1450 (safe zone bas)
- Le texte SRT reprend le script à la virgule près (pas de reformulation)

---

## 5. Version EN (à produire quand approuvée)

Fichier séparé `script-en.md`. Voix `Kore` gardée, Audio Profile ajusté pour l'anglais. Adapter :
- « De nos jours » → « These days »
- CTA : « Write your prompt — we send you the perfect first sentence. »
- « Schreiben » : reste en allemand (jamais anglicisé)
