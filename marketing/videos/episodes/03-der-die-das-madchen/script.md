# Script voix off — Épisode 03 · « Mädchen : der, die, ou das ? »

> ID : `fr-de-a2b1-quiz-003`
> Template : `quiz_reveal` (question → countdown → réveal → règle → CTA)
> Durée cible : **~35 s de voix**, vidéo **40 s** (5 s de silence pour countdown)
> Voix : Kore (continuité série)
> Ratio langue : **~35 % DE / 65 % FR** (les moments-clés sont en allemand, le contexte pédagogique en français)

---

## 1. Texte à lire dans AI Studio (2 blocs de parole séparés)

**⚠ IMPORTANT** : utilise « **Add speech block** » pour créer DEUX blocs consécutifs (même speaker Kore). AI Studio fera une pause naturelle entre les deux — le dev l'étirera à 5 s exactes dans le mix final pour laisser place au countdown visuel.

### Bloc 1 (setup + question) — durée cible ~6 s

```
Mädchen. Ça veut dire « fille » en allemand.

Article : der, die, ou das ? Cinq secondes pour trouver.
```

### Bloc 2 (verdict + règle + exemples + CTA) — durée cible ~28 s

```
Alors ? DAS. Das Mädchen. Presque tout le monde se trompe.

La règle est simple. Alle Wörter auf « chen » sind DAS.

Tous les mots en « chen » sont neutres. Même s'ils désignent une personne.

Regarde ces trois exemples : Das Häuschen — la petite maison. Das Kätzchen — le chaton. Das Männchen — le petit homme.

Trois pour trois. Envie de tous les autres pièges d'allemand ? Télécharge l'app Deutsch Exam.
```

**Compte total** : ~88 mots (~62 FR + 26 DE) → ~30-32 s parlés à 175 wpm + pauses naturelles.

**Tags inline** : aucun cette fois — la voix Kore + Vocal Smile suffit pour l'énergie quiz.

---

## 2. Paramètres AI Studio

### Mode

- **Onglet** : `Composer` (obligatoire pour les 2 blocs séparés)
- **Model** : `gemini-3.1-flash-tts-preview`
- **Temperature** : `0.7` — un poil plus expressif que ep 01-02 (0.6) pour le côté quiz

### Speaker settings (Kore, appliqués aux DEUX blocs)

- **Voice** : `Kore` (Firm · médium) — même voix que ep 01-02 (continuité série)
- **Director's note** :
  - **Style** : `Vocal Smile` — **CHANGEMENT vs ep 01-02** (était Newscaster). Le sourire vocal donne l'énergie enjouée d'un animateur de quiz sans tomber dans le publicitaire.
  - **Pace** : `Natural`
  - **Accent** : `Neutral`

### Scene (champ Composer)

```
Voix off pour un TikTok pédagogique Deutsch Exam, épisode 03 : quiz allemand "der, die, ou das ?" avec le mot piège Mädchen.
Studio traité, micro cardioïde à 15 cm, aucune réverbération.
Débit modéré à soutenu, environ 165 mots par minute : la voix parlée totale (les deux blocs) doit tenir en 32 secondes maximum, pauses comprises.
Ton curieux et taquin sur la question, verdict sec sur DAS, articulé sur la règle et les exemples, teasing sur le CTA.
Pause naturelle marquée entre le bloc 1 (question) et le bloc 2 (verdict) — le monteur l'étirera à 5 s pour un countdown visuel.
```

### Sample Context (champ Composer)

```
La locutrice ouvre un nouvel épisode de la série "Réflexes Schreiben" avec un nouveau format : quiz allemand rapide.
Elle attaque frontalement en allemand avec le mot piège "Mädchen", puis explique en français avec une énergie de coach de langue.
Registre pédagogique enjoué, jamais moqueur. Elle taquine gentiment le viewer qui va se tromper.
Aucune emphase publicitaire. Aucune inflexion de bande-annonce.
```

### Audio Profile (champ Composer, sur le Speaker Kore)

```
Voix off féminine française bilingue français/allemand, français métropolitain standard, allemand hochdeutsch standard.
Ton direct, curieux et enjoué (style animatrice de quiz de langue), articulation propre et incisive.
Aucune emphase publicitaire. Aucune inflexion de bande-annonce.

TRÈS IMPORTANT — prononciation des mots allemands, avec prononciation allemande native, JAMAIS francisée :
- Mädchen (« mèd-yenne » approx.)
- der, die, das (« dèr », « di », « dass »)
- Alle Wörter auf « chen » sind DAS
- Häuschen, Kätzchen, Männchen (toutes ces terminaisons -chen prononcées « yenne » à l'allemande)

Le « ch » allemand après voyelle claire (ich-Laut) est un son de friction palatal, pas un « ch » français ni un « k ».
Le « ä » se prononce comme un « è » ouvert.
Le mot « DAS » quand il est un verdict est prononcé net et sec, avec insistance.
```

---

## 3. Après génération dans AI Studio

1. **Generate**.
2. **Écoute attentive** — checkpoints :
   - Le mot **« Mädchen »** est-il prononcé à l'allemande (`mèd-yenne`) et pas à la française (`madchennn`) ?
   - Les 3 exemples **Häuschen / Kätzchen / Männchen** ont-ils le bon son « -chen » palatal ?
   - Le verdict **DAS** est-il incisif ?
   - La pause entre les 2 blocs est-elle bien marquée (au moins 1 s de silence naturel) ?
   - Durée totale entre 30 s et 35 s.
3. Si un mot allemand est francisé : re-génère en renforçant l'Audio Profile avec « **ne francise jamais ce mot** ».
4. Si durée > 35 s : ajoute dans Scene « maximum 32 secondes ». Regen.
5. Si durée < 28 s : baisse le débit dans Scene à « 155 mots par minute ».
6. **Download** WAV.
7. **Renomme** en `fr-03-der-die-das-madchen.wav`.
8. **Dépose ici** :
   ```
   docs/marketing/videos/episodes/03-der-die-das-madchen/voiceover/fr-03-der-die-das-madchen.wav
   ```
9. Dis au dev **« voix en place »** → Whisper transcript + alignement HTML + render + mix (avec insertion de 5 s de silence entre les 2 blocs pour le countdown).

---

## 4. Sous-titres burnés (SRT à produire en Phase 2)

Contraintes différentes des ép. précédents (mélange FR/DE) :
- Mots allemands **en gras** dans le SRT
- Traductions FR **en italique** entre parenthèses
- Position Y 1160-1450 (safe zone bas TikTok)
- Font Inter 700 52 px

Exemple :
```
1
00:00:00,300 --> 00:00:01,500
Mädchen.

2
00:00:01,600 --> 00:00:04,500
Ça veut dire "fille" en allemand.
```

---

## 5. Notes de continuité série

- **Voix** : Kore identique à ep 01-02.
- **Style change** : Newscaster (éditorial) → Vocal Smile (enjoué) — nouveau format quiz mérite un nouveau ton.
- **Musique bed** : totalement différente (game show au lieu de corporate) — le format quiz a sa propre signature sonore.
- **Format** : rupture avec les ep 01-02 (exam_method / level_upgrade) → nouveau template `quiz_reveal`.
