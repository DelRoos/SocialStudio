# Brief audio — Épisode 03 · Quiz Der/Die/Das Mädchen

> Durée : 40 s | 60 fps | Livrable : `03-der-die-das-madchen-FINAL.mp4`

## Fichiers audio en place

Tous les 7 fichiers déjà dans `episodes/03-der-die-das-madchen/audio/` :

| Fichier | Rôle | Durée |
|---|---|---|
| `bed-music.mp3` | Musique bed gameshow (loop pour tenir 40s) | 25.1s |
| `sfx-tick-clock.mp3` | Clock tick countdown 5s | 7.26s |
| `sfx-buzz.mp3` | Buzzer wrong answer (DER + DIE) | 1.78s |
| `sfx-ding-success.mp3` | Chime CORRECT (DAS) | 1.32s |
| `sfx-impact.mp3` | Impact reveal + apparition mot Mädchen | 1.59s |
| `sfx-pop.mp3` | Pop des 3 boutons + 3 exemples | 1.63s |
| `sfx-swoosh.mp3` | Transitions entre scènes | 1.06s |

## Voix off

Voir [`script.md`](./script.md). Note critique :
- **2 blocs de parole** générés en une seule prise AI Studio
- **5 secondes de silence** à insérer entre les 2 blocs par le dev (pour countdown visuel)

## Pipeline mix ffmpeg (Phase 2)

Complexité supplémentaire vs ep 01-02 : **insertion de silence de 5s au milieu de la voix**.

Approche :
1. Détecter avec Whisper la fin du bloc 1 ("cinq secondes pour trouver") — timecode T1
2. Détecter le début du bloc 2 ("alors ?") — timecode T2
3. Dans le mix : voix bloc 1 (0 → T1) + silence (T1 → T1+5s) + voix bloc 2 (T2 → fin)

Filter ffmpeg :
```
[voice_raw]atrim=0:T1,asetpts=PTS-STARTPTS[block1];
[voice_raw]atrim=T2,asetpts=PTS-STARTPTS,adelay=5000|5000[block2_delayed];
[block1][block2_delayed]concat=n=2:v=0:a=1[voice_full]
```

Puis on ajoute adelay=200 sur voice_full pour laisser 200ms de bed s'installer.

## Structure timeline audio (approximative, à figer Phase 2)

| Time (ms) | Piste | Événement |
|---|---|---|
| 0 | bed | démarre (volume 0.16, loop) |
| 200 | voice bloc 1 | "Mädchen. Ça veut dire fille..." |
| 700 | sfx-impact | apparition mot Mädchen |
| 4000-6000 | sfx-pop x3 | 3 boutons apparaissent |
| ~6200 | fin bloc 1 (silence commence) | |
| 7000-12000 | sfx-tick-clock | 5x tick sec pour countdown |
| ~11200 | voice bloc 2 | "Alors ? DAS..." (après 5s de silence) |
| 12500 | sfx-buzz x2 | DER + DIE barrés |
| 13000 | sfx-ding-success | DAS révélé |
| 13500 | sfx-impact | "DAS Mädchen" apparaît |
| 18000 | sfx-swoosh | transition scène 3 → 4 |
| 24000-28500 | sfx-pop x3 | 3 exemples apparaissent |
| ~32000 | sfx-swoosh | transition scène 4 → 5 |
| 34000 | sfx-ding-success | CTA pop |

Bed music (25s) sera loopée pour couvrir 40s. Fade in 800ms début, fade out 1s fin.

Sidechain compression : bed volume 0.16 baisse à ~0.05 quand voix parle (ratio 10:1, attack 30ms, release 350ms).

## Master

- `loudnorm I=-14:TP=-1:LRA=11` — norme TikTok/Reels
- `volume=2.5` boost final
- `alimiter limit=0.98` — anti-clip

Cible : mean -14 LUFS ±1, max -1 dBTP.

## Checklist QC avant livraison

- [ ] Mot "Mädchen" bien prononcé à l'allemande (pas "madchennn")
- [ ] Countdown 5-4-3-2-1 clairement audible avec ticks
- [ ] Buzz + Ding synchrones sur la révélation DER/DIE/DAS
- [ ] Voix reste devant en permanence (ducking OK)
- [ ] Confetti visuel PILE sur le ding success
- [ ] Bed loop naturel, pas de "click" au join
- [ ] Fade out propre à la fin (dernière seconde)
