# tools/ — Génération automatique de voix off via Gemini TTS API

Ce dossier contient un script Python qui prend la config voix d'un épisode et génère directement le fichier WAV via l'API Gemini TTS — plus besoin de manipuler AI Studio manuellement.

## Setup (une seule fois)

### 1. Récupérer une clé API Gemini

- Va sur [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
- Crée une clé (gratuit, quota 500 requêtes/minute et large volume mensuel)
- Copie-la

### 2. Créer le fichier `.env`

Depuis ce dossier `tools/` :

```powershell
cp .env.example .env
# Puis edite .env et remplace 'your_api_key_here' par ta cle
```

### 3. Vérifier les dépendances Python

Le script nécessite : `google-genai`, `python-dotenv`, `pyyaml`.

```powershell
python -c "import google.genai, dotenv, yaml; print('OK')"
```

Si pas OK :

```powershell
pip install google-genai python-dotenv pyyaml
```

## Usage

Depuis la racine `docs/marketing/videos/` :

```powershell
# Sortie standard : concatene tous les blocs
python tools/generate-voiceover.py 03-der-die-das-madchen

# Si le format necessite du silence entre blocs (ex: quiz avec countdown)
python tools/generate-voiceover.py 03-der-die-das-madchen --silence 5000

# Prévisualiser le prompt sans consommer de tokens
python tools/generate-voiceover.py 03-der-die-das-madchen --dry-run
```

### Sortie

Le script écrit dans `episodes/<slug>/voiceover/` :

- `<output_filename>.wav` — piste finale (blocs concaténés + silence si demandé)
- `<output_filename>_block1.wav`, `_block2.wav`, ... — chaque bloc séparé (utile pour re-splicing / analyse)

Le silence entre blocs peut être surchargé via `--silence` ou lu depuis la config (`silence_between_blocks_ms`).

## Format de config par épisode

Chaque épisode a un fichier `episodes/<slug>/voiceover-config.yaml`. Voir [`voiceover-config.example.yaml`](./voiceover-config.example.yaml) pour un template complet.

Structure minimale :

```yaml
model: gemini-3.1-flash-tts-preview  # fallback auto sur 2.5 si indispo
voice: Kore                           # voir doc AI Studio §10 pour les 30 voix
style: Vocal Smile                    # embed dans le prompt (Composer §8)
pace: Natural
temperature: 0.7
output_filename: fr-03-der-die-das-madchen.wav

silence_between_blocks_ms: 5000       # ou 0 pour concatenation directe

scene: |
  <tout le texte du champ Scene de la doc AI Studio §4>

sample_context: |
  <tout le texte du champ Sample Context §5>

audio_profile: |
  <tout le texte du champ Audio Profile §7>

blocks:
  - id: 1
    label: setup + question
    text: |
      Mädchen. Ça veut dire fille en allemand.
      Article : der, die, ou das ? Cinq secondes.

  - id: 2
    label: verdict + rule + examples + CTA
    text: |
      Alors ? DAS. Das Mädchen.
      La règle : Alle Wörter auf chen sind DAS.
      ...
```

## Notes techniques

### Modèles supportés (fallback automatique)

1. `gemini-3.1-flash-tts-preview` — le plus récent, si dispo dans ton compte
2. `gemini-2.5-flash-preview-tts` — stable, généralement disponible
3. `gemini-2.5-pro-preview-tts` — plus lent mais plus soigné

Si le premier échoue (`NOT_FOUND` ou `UNAVAILABLE`), le script essaie automatiquement le suivant.

### Comment les directives sont envoyées à l'API

Contrairement à l'interface Composer d'AI Studio, l'API n'a pas de champ dédié pour Scene / Sample Context / Audio Profile. Le script les concatène en tête du prompt en langage naturel — c'est exactement ce que fait AI Studio en interne (voir doc §16).

Format du prompt envoyé :

```
[SCENE]
{scene}

[SAMPLE CONTEXT]
{sample_context}

[SPEAKER AUDIO PROFILE]
{audio_profile}

[DIRECTOR NOTE]
Style: Vocal Smile. Pace: Natural. Accent: Neutral.

[SPEAK EXACTLY THIS TEXT]
{block.text}
```

### Coût

Facturation Gemini TTS (au 2026-08) :
- Input : $1 / 1M tokens (le prompt fait typiquement ~500 tokens = quasi rien)
- Output audio : $20 / 1M tokens (30s de parole ≈ 4000 tokens ≈ $0.08 par épisode)

Un épisode complet coûte donc **environ 8 centimes** en API. Palier gratuit couvre largement les premiers essais.

### Filigrane

Tout audio Gemini porte un filigrane SynthID inaudible et intégré au signal. Il survit à la ré-encodage. Ce n'est pas désactivable et fait partie des conditions d'utilisation.

## Debugging

### Voir le prompt sans appeler l'API

```powershell
python tools/generate-voiceover.py 03-der-die-das-madchen --dry-run
```

### Vérifier le WAV généré

```powershell
ffprobe -v error -show_entries stream=codec_name,sample_rate,channels:format=duration `
  -of default=noprint_wrappers=1 `
  episodes/03-der-die-das-madchen/voiceover/fr-03-der-die-das-madchen.wav
```

### Erreurs communes

| Symptôme | Cause | Fix |
|---|---|---|
| `GEMINI_API_KEY absent` | `.env` pas lu | Vérifier `tools/.env` existe et contient la clé |
| `NOT_FOUND` sur `gemini-3.1-...` | Modèle preview pas activé sur ton compte | Le script fallback automatique. Sinon change `model:` dans la config. |
| Voix francise un mot allemand | Audio Profile trop vague | Rajouter dans `audio_profile` : « **ne francise jamais** le mot X » |
| Durée trop longue | Débit trop lent | Ajouter dans `scene` : « **maximum N secondes** » |
| Sample rate inattendu | Défaut Gemini | Le script parse le MIME retourné. Défault 24kHz mono s16le. |

## Références

- [Doc AI Studio complete](./ai-studio-generate-voice-cover.md) — les 6 leviers, 30 voix, tags, contrat API
- [Gemini API TTS docs](https://ai.google.dev/gemini-api/docs/speech-generation)
- [Pricing Gemini API](https://ai.google.dev/gemini-api/docs/pricing)
