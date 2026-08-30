
# Console Voix Gemini

**Google AI Studio · Generate Speech**

Tout ce qui pilote une voix off dans AI Studio : les six champs de prompt, les trois réglages du Director's note, les trente voix du catalogue, les tags inline, et la méthode pour faire tomber une lecture pile sur la durée d'un montage.

|                    |                                  |
| ------------------ | -------------------------------- |
| **Modèle**  | `gemini-3.1-flash-tts-preview` |
| **Voix**     | 30                               |
| **Sortie**   | WAV 24 kHz · 16 bit · mono     |
| **Contexte** | 32 000 tokens                    |

---

## Sommaire

**Le terrain** — [Le modèle](#1-ce-que-fait-le-modèle) · [Text ou Composer](#2-text-ou-composer) · [Chaîne de commande](#3-la-chaîne-de-commande)
**Les champs** — [Scene](#4-scene) · [Sample Context](#5-sample-context) · [Speech block](#6-le-bloc-de-parole) · [Audio Profile](#7-audio-profile) · [Director&#39;s note](#8-directors-note) · [Temperature](#9-temperature)
**Le casting** — [Les 30 voix](#10-les-30-voix) · [Personnages](#11-créer-des-personnages)
**L'écriture** — [Tags audio](#12-les-tags-audio) · [Caler une durée](#13-caler-une-durée) · [Recettes](#14-quatre-réglages-prêts-à-lemploi)
**Production** — [Fichier de sortie](#15-le-fichier-de-sortie) · [L&#39;équivalent API](#16-léquivalent-api) · [Limites et erreurs](#17-limites-et-erreurs) · [Checklist](#18-avant-de-lancer)

---

## 1. Ce que fait le modèle

La page *Generate Speech* d'AI Studio est une interface de pilotage pour les modèles TTS de Gemini. Elle ne fait qu'une chose : convertir du texte en audio parlé. Elle n'accepte aucune entrée audio, ne clone pas de voix, et ne monte rien — c'est un générateur de prise, pas une station de travail.

| Modèle                          | Ce qu'il apporte                                                     | Quand le prendre                                     |
| -------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------- |
| `gemini-3.1-flash-tts-preview` | Tags audio expressifs, prompts pilotables, streaming, faible latence | Par défaut. C'est celui de la page Generate Speech. |
| `gemini-2.5-flash-preview-tts` | Génération rapide, contrôle plus sommaire                         | Volume élevé, exigence expressive faible           |
| `gemini-2.5-pro-preview-tts`   | Rendu plus soigné, plus lent                                        | Narration longue où la constance prime              |

Les trois savent faire du mono-locuteur et du multi-locuteurs. La langue n'est pas un réglage : le modèle la détecte dans le texte, sur plus de 70 langues. Écrire en français produit du français ; glisser un mot allemand dans une phrase française produit ce mot en allemand, à condition de le lui demander explicitement (voir [Audio Profile](#7-audio-profile)).

> **Filigrane** — Tout audio sorti de Gemini TTS porte un filigrane SynthID, inaudible et intégré au signal. Il survit à un ré-encodage. Ce n'est pas désactivable.

---

## 2. Text ou Composer

En haut de la page, deux onglets basculent entre deux façons d'écrire la même requête.

| Mode               | Forme            | Ce que ça change                                                                                                                                   |
| ------------------ | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Text**     | Un seul bloc     | Vous écrivez la consigne et le texte dans une zone unique, en langage naturel : « Lis ceci d'un ton posé : … ». Rapide, mais tout se mélange. |
| **Composer** | Champs séparés | Scene, Sample Context, blocs de parole, réglages par locuteur. Chaque intention a son champ, donc chaque intention est modifiable seule.           |

Pour une voix off de production, **Composer** gagne : quand la prise est trop lente, vous ne touchez qu'au champ *Scene* sans risquer de casser le texte, et vous pouvez relancer dix variantes en ne changeant qu'un paramètre à la fois.

---

## 3. La chaîne de commande

Six leviers agissent sur la même prise. Ils ne pèsent pas le même poids, et ils se contredisent volontiers. Du plus général au plus local :

| # | Levier                    | Portée            | Ce qu'il décide                                                       |
| - | ------------------------- | ------------------ | ---------------------------------------------------------------------- |
| 1 | **Scene**           | Toute la prise     | Le contexte, le lieu, l'intention globale, la contrainte de débit     |
| 2 | **Sample Context**  | Toute la prise     | Ce qui vient de se passer juste avant — l'état émotionnel d'entrée |
| 3 | **Audio Profile**   | Un locuteur        | Qui parle : timbre, âge, accent, tics, prononciations imposées       |
| 4 | **Director's note** | Un locuteur        | Style, Pace, Accent — trois listes fermées                           |
| 5 | **Voice**           | Un locuteur        | Le grain de base, non négociable                                      |
| 6 | **Tags inline**     | Un endroit précis | Une pause, un souffle, un changement d'humeur à ce mot-là            |

Règle pratique : **le plus local gagne**. Un `[whispers]` posé au milieu d'une phrase l'emporte sur un *Style : Newscaster*. Mais le grain de la voix, lui, ne bouge jamais — si vous demandez une voix d'homme mûr à `Leda` (Youthful, Higher pitch), vous obtiendrez une voix jeune qui joue la maturité, pas une autre voix.

---

## 4. Scene

La toile de fond. C'est ici que se placent le média, le lieu de captation, et — le point le plus sous-utilisé — **la contrainte de durée**. Le modèle sait respecter une consigne de débit exprimée en mots par minute ou en secondes.

```
Voix off pour une vidéo pédagogique TikTok sur l'examen Goethe B1.
Studio traité, micro cardioïde à 15 cm, aucune réverbération.
Débit soutenu et rapide, environ 175 mots par minute : la lecture
complète doit tenir en 27 secondes maximum, pauses comprises.
Enchaîne les phrases sans temps mort, sauf après les verdicts.
```

Quatre choses y figurent, et chacune sert : le média (registre), l'acoustique (le modèle simule la distance micro et la réverbération), le débit chiffré, et l'exception explicite (« sauf après les verdicts ») qui empêche la consigne de vitesse d'écraser les pauses voulues.

> **Ce qui marche** — Écrire l'acoustique comme un ingénieur du son plutôt que comme un adjectif. « Micro cardioïde à 15 cm, pas de réverbération » donne une prise plus proche et plus sèche que « voix claire ».

---

## 5. Sample Context

Ce qui vient de se produire une seconde avant la première syllabe. Le champ existe pour régler **l'état d'entrée** : une voix qui enchaîne après une mauvaise nouvelle n'attaque pas comme une voix qui reprend après un rire.

| Situation posée                                             | Effet sur l'attaque                                          |
| ------------------------------------------------------------ | ------------------------------------------------------------ |
| « Le générique vient de se terminer. »                   | Attaque nette, énergie stable dès le premier mot           |
| « L'interlocuteur vient de raconter une longue histoire. » | Entrée en réaction, plus basse, plus posée                |
| « La locutrice corrige la copie d'un candidat. »           | Registre pédagogique, adresse directe, autorité tranquille |

C'est aussi le bon endroit pour interdire un travers plutôt que pour demander une qualité : « jamais moqueuse ni publicitaire » se tient mieux dans la prise que « sois sympathique ».

---

## 6. Le bloc de parole

Le bloc contient **uniquement ce qui doit être prononcé**, plus les tags inline. Toute direction d'acteur écrite dans le bloc risque d'être lue à voix haute.

**Add speech block** ajoute un bloc supplémentaire. Deux usages :

- **Découper une longue prise** — même locuteur, plusieurs blocs. Chaque bloc respire séparément, ce qui évite la dérive de débit sur les lectures longues.
- **Faire dialoguer** — un bloc par locuteur, chacun avec sa voix et son Audio Profile. C'est le mode multi-locuteurs.

Le bouton micro d'un bloc permet de dicter le texte au lieu de le taper. Il ne clone pas votre voix : il ne sert qu'à la saisie.

---

## 7. Audio Profile

La fiche du personnage, attachée à un locuteur. Champ libre, et le plus puissant de l'interface parce qu'il accepte ce qu'aucune liste déroulante ne propose : une langue, un âge, un métier, un défaut de diction, une règle de prononciation.

C'est là que se règle le cas le plus courant en pédagogie des langues — **un mot étranger dans une phrase française** :

```
Voix off féminine française, français métropolitain standard, ton
direct, net et pédagogique, style éditorial. Aucune emphase
publicitaire. Articulation propre et incisive. Les mots allemands
(Schreiben, Hallo Anna, Ich habe, Büro, müde, Woche) sont prononcés
avec une prononciation allemande native, jamais francisée.
```

Deux détails font la différence : **énumérer les mots concernés** plutôt que dire « les mots allemands », et écrire *« jamais francisée »*, une interdiction que le modèle tient mieux qu'une demande positive.

### Ce qui se met utilement dans l'Audio Profile

| Dimension                | Exemple de formulation                                                              |
| ------------------------ | ----------------------------------------------------------------------------------- |
| Langue et variété      | « français métropolitain standard », « français québécois »                |
| Âge et genre perçus    | « femme, autour de trente ans »                                                   |
| Rôle                    | « professeure », « narratrice de documentaire », « collègue au téléphone » |
| Registre interdit        | « aucune emphase publicitaire », « ne sourit pas »                              |
| Prononciations imposées | «*Schreiben* à l'allemande », « sigles épelés lettre par lettre »          |
| Signature                | « respire audiblement avant chaque énumération »                                |

---

## 8. Director's note

Trois listes fermées, appliquées au locuteur sélectionné. Elles sont grossières mais fiables — contrairement au texte libre, elles ne se font jamais ignorer.

### Style — 6 valeurs

| Style           | Description officielle                                                               | Bon pour                                     |
| --------------- | ------------------------------------------------------------------------------------ | -------------------------------------------- |
| `Vocal Smile` | Le voile du palais se lève : timbre lumineux, ensoleillé, explicitement engageant  | Accueil, onboarding, marque chaleureuse      |
| `Newscaster`  | Professionnel, autoritaire, articulation claire, cadence de broadcast                | Voix off éditoriale, pédagogie, actualité |
| `Whisper`     | Intime, soufflé, effet de proximité micro                                          | ASMR, confidence, révélation               |
| `Empathetic`  | Chaleureux, compréhensif, timbre doux, inflexions tendres                           | Santé, support client, sujets sensibles     |
| `Promo/Hype`  | Haute énergie, consonnes percutantes, voyelles allongées sur les mots d'excitation | Bande-annonce, promo, lancement              |
| `Deadpan`     | Affect plat, variation de hauteur minimale, débit sec                               | Humour pince-sans-rire, comptage, robot      |

### Pace — 4 valeurs

| Pace           | Description officielle                                                    | Effet sur le minutage                              |
| -------------- | ------------------------------------------------------------------------- | -------------------------------------------------- |
| `Natural`    | Rythme conversationnel naturel                                            | Référence. Respecte les pauses écrites.         |
| `Rapid Fire` | Rapide, énergique, aucun blanc ; les phrases se chevauchent légèrement | Raccourcit fort — mais écrase les pauses voulues |
| `The Drift`  | Lent, liquide, zéro urgence, longues pauses de respiration               | Allonge beaucoup                                   |
| `Staccato`   | Phrases courtes et coupées, pauses marquées entre les mots              | Allonge, mais donne du relief aux énumérations   |

> **Piège** — *Rapid Fire* est tentant pour tenir une durée courte. Il supprime aussi les silences après vos verdicts et vos points de ponctuation. Pour un montage rythmé, gardez *Natural* et pilotez le débit par une consigne chiffrée dans [Scene](#4-scene).

### Accent — 8 valeurs

Toutes anglophones. Pour une voix off en français, la seule valeur utile est **Neutral** — une variété régionale française se demande dans l'[Audio Profile](#7-audio-profile), pas ici.

| Accent                | Ce que ça donne                                                |
| --------------------- | --------------------------------------------------------------- |
| `Neutral`           | Aucune coloration régionale imposée — à garder hors anglais |
| `American (Gen)`    | Américain général                                            |
| `American (Valley)` | Californien, jeune, montant en fin de phrase                    |
| `American (South)`  | Sud des États-Unis                                             |
| `British (RP)`      | Received Pronunciation, britannique standard                    |
| `British (Brixton)` | Londonien contemporain, multiculturel                           |
| `Transatlantic`     | Accent de cinéma des années 1940                              |
| `Australian`        | Australien                                                      |

---

## 9. Temperature

Curseur de 0 à 2, dans *Model settings*. Il gouverne la variabilité de l'interprétation, pas la qualité.

| Valeur                | Comportement        | Usage                                                                                                                       |
| --------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **0 à 0,6**    | Reproductible       | Deux lancements donnent presque la même prise. À utiliser pour refaire une phrase au milieu d'une série déjà validée. |
| **1** (défaut) | Équilibré         | Le bon réglage pour produire, puis choisir entre trois ou quatre prises.                                                   |
| **1,5 à 2**    | Expressif, instable | Plus de relief et d'accidents heureux — mais aussi plus de dérive de débit et d'intonations ratées.                     |

Si vous produisez une série d'épisodes qui doivent se ressembler, verrouillez la température basse et gardez le même Audio Profile mot pour mot d'un épisode à l'autre.

---

## 10. Les 30 voix

Le catalogue est fixe : trente voix, chacune décrite par un trait de caractère et un registre. Les noms sont ceux d'étoiles — ils ne portent aucune indication de genre, et le genre perçu peut changer selon la langue et le contexte. Fiez-vous au trait et au registre, puis écoutez.

Le registre est le seul paramètre de la voix que ni le style ni le prompt ne peuvent déplacer beaucoup. C'est donc par lui qu'il faut commencer un casting.

| Voix              | Trait         | Registre      | En clair        |
| ----------------- | ------------- | ------------- | --------------- |
| `Achernar`      | Soft          | Aigu          | Douce           |
| `Achird`        | Friendly      | Médium-grave | Amicale         |
| `Algenib`       | Gravelly      | Grave         | Rocailleuse     |
| `Algieba`       | Smooth        | Grave         | Veloutée       |
| `Alnilam`       | Firm          | Médium-grave | Ferme           |
| `Aoede`         | Breezy        | Médium       | Légère        |
| `Autonoe`       | Bright        | Médium       | Lumineuse       |
| `Callirrhoe`    | Easy-going    | Médium       | Décontractée  |
| `Charon`        | Informative   | Grave         | Informative     |
| `Despina`       | Smooth        | Médium       | Veloutée       |
| `Enceladus`     | Breathy       | Grave         | Soufflée       |
| `Erinome`       | Clear         | Médium       | Claire          |
| `Fenrir`        | Excitable     | Médium-grave | Excitable       |
| `Gacrux`        | Mature        | Médium       | Mûre           |
| `Iapetus`       | Clear         | Médium-grave | Claire          |
| `Kore`          | Firm          | Médium       | Ferme           |
| `Laomedeia`     | Upbeat        | Aigu          | Enjouée        |
| `Leda`          | Youthful      | Aigu          | Juvénile       |
| `Orus`          | Firm          | Médium-grave | Ferme           |
| `Puck`          | Upbeat        | Médium       | Enjouée        |
| `Pulcherrima`   | Forward       | Médium       | Directe         |
| `Rasalgethi`    | Informative   | Médium       | Informative     |
| `Sadachbia`     | Lively        | Grave         | Vive            |
| `Sadaltager`    | Knowledgeable | Médium       | Savante         |
| `Schedar`       | Even          | Médium-grave | Égale          |
| `Sulafat`       | Warm          | Médium       | Chaleureuse     |
| `Umbriel`       | Easy-going    | Médium-grave | Décontractée  |
| `Vindemiatrix`  | Gentle        | Médium       | Douce et posée |
| `Zephyr`        | Bright        | Aigu          | Lumineuse       |
| `Zubenelgenubi` | Casual        | Médium-grave | Familière      |

### Raccourci de casting

| Besoin                    | Candidates                                                       |
| ------------------------- | ---------------------------------------------------------------- |
| Autorité pédagogique    | `Kore` · `Orus` · `Alnilam` · `Rasalgethi`            |
| Narration grave et posée | `Charon` · `Algieba` · `Schedar` · `Gacrux`           |
| Énergie, promo, punch    | `Puck` · `Laomedeia` · `Fenrir` · `Sadachbia`         |
| Douceur, confidence       | `Enceladus` · `Achernar` · `Vindemiatrix` · `Sulafat` |
| Jeunesse, spontanéité   | `Leda` · `Zephyr` · `Autonoe` · `Zubenelgenubi`       |
| Neutralité informative   | `Erinome` · `Iapetus` · `Sadaltager` · `Pulcherrima`  |

---

## 11. Créer des personnages

Un « personnage » n'est pas une voix du catalogue : c'est un **couple voix + Audio Profile**, monté par vous et réutilisable d'un projet à l'autre. La même `Kore` devient une professeure, une opératrice ou une journaliste selon le profil qu'on lui attache.

### Monter un dialogue à deux voix

1. Créez un bloc de parole par personnage avec **Add speech block**.
2. Sur chaque bloc, ouvrez *Speaker settings* et choisissez une voix de registre nettement différent — deux voix de même registre se confondent au casque.
3. Donnez à chacun son Audio Profile : c'est ce qui les rend distincts au-delà du timbre.
4. Mettez la relation entre eux dans *Scene* — « une soignante rassure un patient inquiet » vaut mieux que deux profils décrits séparément.

### Quatre personnages prêts à réutiliser

| Personnage                    | Voix                               | Style      | Pace      | Profil                                                   |
| ----------------------------- | ---------------------------------- | ---------- | --------- | -------------------------------------------------------- |
| **La prof**             | `Kore` · Firm · médium        | Newscaster | Natural   | Corrige une copie, jamais moqueuse, articulation nette   |
| **Le narrateur doc**    | `Charon` · Informative · grave | Newscaster | The Drift | Voix posée, phrases qui se déposent, aucune insistance |
| **L'élève qui doute** | `Leda` · Youthful · aigu       | Empathetic | Natural   | Hésite, monte légèrement en fin de phrase             |
| **La bande-annonce**    | `Algenib` · Gravelly · grave   | Promo/Hype | Staccato  | Consonnes appuyées, silences larges entre les phrases   |

---

## 12. Les tags audio

Écrits entre crochets **à l'intérieur du bloc de parole**, ils agissent à l'endroit exact où ils sont posés et ne sont pas prononcés. C'est le seul outil de contrôle vraiment local.

```
Mais ta réponse, elle, est hors sujet. [pause] La consigne
demande trois choses. [tired] J'ai déjà vu cette erreur
cent fois. [excited] Et voilà comment on la corrige.
```

| Famille              | Tags                                                                                                                                                              |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Non-verbal           | `[laughs]` `[giggles]` `[sighs]` `[gasp]` `[cough]` `[crying]`                                                                                        |
| Volume et proximité | `[whispers]` `[shouting]`                                                                                                                                     |
| Émotion             | `[excited]` `[bored]` `[reluctant]` `[amazed]` `[curious]` `[panicked]` `[serious]` `[tired]` `[trembling]` `[sarcastic]` `[mischievously]` |
| Tempo                | `[very fast]` `[very slow]` `[pause]`                                                                                                                       |

La liste n'est pas figée : le champ accepte du langage naturel. `[sarcastically, one painfully slow word at a time]` fonctionne comme une direction d'acteur. Deux règles tiennent :

- **Rédigez les tags en anglais**, même dans un texte français — c'est ce que recommande la documentation, et le rendu est plus fiable.
- **Un tag ne s'annule pas.** Il tient jusqu'à ce qu'un autre tag ou une nouvelle phrase le remplace. Sur une longue lecture, reposez un tag neutre pour revenir au ton de base.

> **Pour une pause chiffrée** — `[pause]` ne prend pas de durée. Pour un silence court et régulier après un mot-verdict, posez `[pause]` et ajoutez la précision dans *Scene* : « marque une pause d'environ deux dixièmes de seconde après chaque verdict ». Pour un silence au millième près, coupez dans le montage — c'est plus rapide et exact.

---

## 13. Caler une durée

Le cas le plus fréquent en montage : l'animation fait 28 secondes, la voix doit tomber dedans. La méthode qui converge en deux essais :

1. **Comptez les mots.** Une voix off française posée tourne autour de 150 mots/minute ; nerveuse, autour de 175. Pour 28 secondes, comptez 70 à 82 mots.
2. **Générez une première prise** sans contrainte de débit et relevez la durée affichée sous le lecteur.
3. **Corrigez par la règle de trois.** Prise obtenue 33 s pour une cible de 27 s → il faut environ 22 % plus vite, soit 150 × 33/27 ≈ 183 mots/minute.
4. **Écrivez le chiffre dans *Scene***, avec la durée cible et l'exception qui protège vos silences : *« Débit soutenu, environ 175 mots par minute : la lecture complète doit tenir en 27 secondes maximum, pauses comprises. Enchaîne sans temps mort, sauf après les verdicts. »*
5. **Relancez.** Si l'écart reste supérieur à 10 %, coupez un mot plutôt que d'accélérer encore — une voix off trop rapide s'entend, un adverbe supprimé ne s'entend pas.

> **Marge de montage** — Visez la durée de la vidéo **moins une seconde**. Il faut de la place pour les 250 ms de silence en tête et les 500 ms en queue qu'attend n'importe quel monteur.

---

## 14. Quatre réglages prêts à l'emploi

| Usage                                  | Voix                                              | Style                    | Pace       | Temp. | Point clé                                      |
| -------------------------------------- | ------------------------------------------------- | ------------------------ | ---------- | ----- | ----------------------------------------------- |
| **Voix off pédagogique TikTok** | `Kore` · `Orus` · `Rasalgethi`            | Newscaster               | Natural    | 1     | Scene = média + débit chiffré + durée cible |
| **Narration longue**             | `Charon` · `Algieba` · `Schedar`          | Newscaster ou Empathetic | The Drift  | 0,6   | Découper en blocs de 2 min max                 |
| **Promo produit**                | `Puck` · `Laomedeia` · `Fenrir`           | Promo/Hype               | Rapid Fire | 1,3   | Un`[excited]` sur le bénéfice clé          |
| **Confidence / ASMR**            | `Enceladus` · `Achernar` · `Vindemiatrix` | Whisper                  | The Drift  | 0,8   | Scene = « micro à 5 cm, pièce silencieuse » |

---

## 15. Le fichier de sortie

La prise apparaît dans le lecteur en bas de page, avec sa durée. Le bouton de téléchargement enregistre le fichier tel quel.

| Caractéristique | Valeur    | À savoir                                                                            |
| ---------------- | --------- | ------------------------------------------------------------------------------------ |
| Échantillonnage | 24 000 Hz | Suffisant pour la voix. À rééchantillonner en 48 kHz si votre timeline est en 48. |
| Résolution      | 16 bit    | PCM linéaire. Convertissez en 24 bit avant tout traitement destructif.              |
| Canaux           | Mono      | Un seul canal, y compris en multi-locuteurs.                                         |
| Conteneur        | WAV       | Non compressé, sans métadonnées de projet.                                        |

Le fichier sort **sans normalisation**. Pour une plateforme sociale, passez-le à −16 LUFS mono avec un plafond à −3 dBFS avant montage.

Chaque nouvelle génération **remplace** la prise dans le lecteur : téléchargez une prise avant d'en lancer une autre si vous voulez la garder.

---

## 16. L'équivalent API

Le bouton *Get code* exporte les réglages courants. La forme, pour une voix unique :

```python
interaction = client.interactions.create(
    model="gemini-3.1-flash-tts-preview",
    input="Ton allemand est correct. Mais ta réponse, elle, est hors sujet.",
    response_format={"type": "audio"},
    generation_config={
        "speech_config": [
            {"voice": "Kore"}
        ]
    }
)
```

Et pour un dialogue, un locuteur nommé par entrée — les noms doivent correspondre à ceux employés dans le texte :

```python
generation_config={
    "speech_config": [
        {"speaker": "Anna", "voice": "Kore"},
        {"speaker": "Tom",  "voice": "Puck"}
    ]
}
```

Scene, Sample Context, Audio Profile et Director's note n'ont pas de champ dédié dans l'API : ils se replient dans le texte d'entrée, en tête, sous forme de consigne en langage naturel. C'est exactement ce que fait l'interface Composer avant d'envoyer la requête.

---

## 17. Limites et erreurs

| Symptôme                             | Cause                                                                            | Ce qu'on fait                                                                                                                  |
| ------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `HTTP 403`                          | Clé API non associée, quota épuisé, ou compte de facturation à régulariser | Associer une clé dans la boîte de dialogue proposée ; vérifier la bannière de facturation. Inutile de relancer en boucle. |
| La prise dépasse 32 000 tokens       | Limite de contexte d'une session TTS                                             | Découper en blocs ou en requêtes successives                                                                                 |
| Le débit dérive après 2–3 minutes | Dérive de qualité sur les lectures longues                                     | Générer par segments de moins de deux minutes et raccorder au montage                                                        |
| Du texte revient au lieu de l'audio   | Comportement occasionnel du modèle                                              | Relancer la même requête                                                                                                     |
| Une consigne est ignorée             | Conflit entre deux leviers                                                       | Vérifier la hiérarchie : le plus local gagne. Retirer la consigne concurrente.                                               |
| Le mot étranger est francisé        | Consigne trop vague                                                              | Énumérer les mots dans l'Audio Profile et ajouter « jamais francisée »                                                    |

Côté tarif, le modèle 3.1 Flash TTS dispose d'un palier gratuit ; en payant, l'entrée texte est facturée 1 $ et la sortie audio 20 $ par million de tokens. Les tokens audio se comptent vite : une minute de parole en consomme nettement plus qu'une minute de texte.

---

## 18. Avant de lancer

- [ ] Le bloc de parole ne contient **que** ce qui doit être prononcé.
- [ ] Les mots étrangers sont énumérés nommément dans l'Audio Profile.
- [ ] Scene porte une durée cible et un débit chiffré.
- [ ] L'exception qui protège les silences est écrite (« sauf après… »).
- [ ] Le registre de la voix correspond au rôle, pas seulement au genre.
- [ ] La température est basse si la prise doit ressembler aux épisodes précédents.
- [ ] La prise précédente est téléchargée avant toute nouvelle génération.
- [ ] Le fichier est normalisé après export, pas avant.

---

*Réglages relevés directement dans l'interface Generate Speech d'AI Studio (août 2026) et croisés avec la documentation Gemini API. Les listes fermées — 6 styles, 4 rythmes, 8 accents, 30 voix — sont celles affichées par l'interface au moment du relevé et peuvent évoluer.*

**Sources :** [Text-to-speech generation · Gemini API](https://ai.google.dev/gemini-api/docs/speech-generation) · [Gemini 3.1 Flash TTS · Google Blog](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-3-1-flash-tts/) · [Tarifs Gemini API](https://ai.google.dev/gemini-api/docs/pricing)
