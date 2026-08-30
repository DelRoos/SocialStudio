# Script voix off — Épisode 01 · « Hors sujet »

> ID : `fr-goethe-b1-exammethod-001`
> Durée cible : **28 s** — 30 fps
> Débit visé : environ 165 mots/minute (rapide et direct, style éditorial Deutsch Exam)

## Consignes de voix

- **Ton** : direct, net, pédagogique. Aucune emphase publicitaire.
- **Genre** : indifférent, mais rester cohérent sur toute la série.
- **Accent** : français métropolitain standard, articulation propre.
- **Mots allemands** : prononcés à l'allemande (`Schreiben`, `Hallo Anna`, `Ich habe…`) — pas de version francisée.
- **Pauses** : marquées après chaque verdict (« hors sujet ») pour laisser l'animation respirer.
- **Micro** : cardioïde, distance 15 cm, filtre anti-pop, chambre traitée. Pas de reverb ajoutée.

## Livrable audio attendu

- **Format** : WAV mono, 48 kHz, 24 bit
- **Niveau cible** : -3 dBFS peak, -16 LUFS mono
- **Nommage** : `voiceover/fr-01-hors-sujet.wav`
- **Silence** : 250 ms de silence avant la première syllabe, 500 ms à la fin.
- **Prise alternative** : fournir une V2 avec un ton légèrement plus doux pour A/B test.

---

## Minutage détaillé

Le minutage aligne chaque phrase parlée avec la scène animée correspondante. La colonne « In » est le point d'entrée du son sur la timeline vidéo (en secondes.centièmes).

| # | In    | Out   | Scène | Texte à dire                                                                                                          | Direction                                                    |
|---|------:|------:|:------|-----------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------|
| 1 |  0.60 |  2.10 | S1    | « Ton allemand est correct. »                                                                                          | Neutre, presque une constatation.                            |
| 2 |  2.20 |  4.00 | S1    | « Mais ta réponse, elle, est **hors sujet**. »                                                                         | Attaque sèche sur « hors sujet ». Pause 200 ms avant.        |
| 3 |  4.40 |  6.20 | S2    | « La consigne demande trois choses. »                                                                                  | Rythme calme, pose pédagogique.                              |
| 4 |  6.40 |  9.60 | S2    | « Ta réponse ne parle que de fatigue. Aucune date, aucune confirmation. »                                              | Ton factuel, pas moqueur. On accentue « aucune ».            |
| 5 | 10.20 | 11.40 | S2→S3 | « Verdict : hors sujet. »                                                                                              | Coupe nette. Souffle avant.                                  |
| 6 | 12.00 | 15.60 | S3    | « Ce qui manque : la raison précise, une autre date, la confirmation. »                                                | Énumération très articulée, une virgule = une puce.          |
| 7 | 16.00 | 17.40 | S3→S4 | « Trois réflexes pour ne plus rater. »                                                                                 | Transition, plus haut d'un demi-ton.                         |
| 8 | 18.20 | 21.60 | S4    | « Un : à qui j'écris. Deux : le résultat que je veux. Trois : chaque point de la consigne. »                            | Énumération cadencée, 1 puce = 1 respiration.                |
| 9 | 22.10 | 23.40 | S4→S5 | « Coche les trois avant d'écrire. »                                                                                    | Ton d'ordre calme, pas autoritaire.                          |
| 10 | 24.60 | 27.20 | S5   | « Enregistre cette checklist avant ton prochain Schreiben. »                                                           | Fermeture douce. `Schreiben` prononcé à l'allemande.         |

> Total voix : environ **73 mots**. Débit moyen : **156 mots/minute** (marge disponible pour respirations).

---

## Version pure texte (pour le studio d'enregistrement)

```
[0.60]  Ton allemand est correct.
[2.20]  Mais ta réponse, elle, est hors sujet.
[4.40]  La consigne demande trois choses.
[6.40]  Ta réponse ne parle que de fatigue. Aucune date, aucune confirmation.
[10.20] Verdict : hors sujet.
[12.00] Ce qui manque : la raison précise, une autre date, la confirmation.
[16.00] Trois réflexes pour ne plus rater.
[18.20] Un : à qui j'écris. Deux : le résultat que je veux. Trois : chaque point de la consigne.
[22.10] Coche les trois avant d'écrire.
[24.60] Enregistre cette checklist avant ton prochain Schreiben.
```

---

## Sous-titres burnés (SRT)

Les sous-titres reprennent le script à la virgule près (accessibilité + lecture muette TikTok).
Livrable : `subtitles/fr-01-hors-sujet.srt`

Contraintes :
- 2 lignes max
- 36 caractères par ligne recommandé
- position dans la zone Y 1160–1450 (respecter la zone sûre)
- style : Inter 700, 52 px, couleur `#FFFFFF` sur bandeau `rgba(35,31,15,0.88)` `radius: 22px`, padding 18 × 28 px

---

## Version EN (à produire quand approuvée)

Fichier séparé `script-en.md`. Prévoir :
- Retiming léger (l'anglais est en général 5–8 % plus rapide en syllabes qu'en français).
- Prononciation allemande maintenue à l'identique.
- CTA : « Save this checklist before your next Schreiben. »
