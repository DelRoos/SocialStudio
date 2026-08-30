# Voix off — Épisode 03

Voir [`../script.md`](../script.md) pour :
- Le texte EXACT à coller dans AI Studio (2 blocs séparés, même speaker Kore)
- Tous les paramètres AI Studio (Voice=Kore, Style=Vocal Smile, Pace=Natural, Temp=0.7)
- L'Audio Profile bilingue FR+DE avec liste des mots allemands à prononcer natif

## Fichier attendu ici

- **Nom** : `fr-03-der-die-das-madchen.wav`
- **Format** : WAV mono 24 kHz 16 bit
- **Durée cible** : 30-32 s (2 blocs + pause naturelle entre)

## Points de contrôle avant de déposer

- [ ] Mot **Mädchen** prononcé à l'allemande (« mèd-yenne » approx.), pas francisé
- [ ] Les 3 exemples **Häuschen / Kätzchen / Männchen** ont le bon son « -chen » palatal (ich-Laut)
- [ ] Verdict **DAS** est incisif et net
- [ ] Pause naturelle audible entre bloc 1 et bloc 2 (au moins 1s)
- [ ] Durée totale entre 28 s et 34 s (idéalement 30-32 s)

Une fois le fichier ici, dis au dev **« voix en place »**.

Le dev fera :
1. `whisper voiceover/fr-03-der-die-das-madchen.wav --language fr --word_timestamps True`
2. Extraction fin bloc 1 (fin "trouver") et début bloc 2 (début "alors")
3. Ffmpeg splice : bloc1 + 5 s de silence exact + bloc2 (pour countdown visuel)
4. Design HTML quiz aligné sur les timings
5. Render 60fps + mix audio final
