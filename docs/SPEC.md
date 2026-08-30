# SocialStudio — Specification

> **Version** : 0.1 (draft consolidée)
> **Date** : 2026-08-24
> **Statut** : En maturation, pas encore d'implémentation

---

## 1. Vision & positionnement

**SocialStudio** est un studio de contenu social **piloté par agents IA**, permettant de produire des **vidéos, slides et images** de qualité professionnelle à destination de **TikTok, LinkedIn, Facebook et WhatsApp**, à partir d'une simple phrase d'intention.

### Positionnement
- **Studio, pas générateur** : gates de validation humaine à chaque étape critique.
- **Multi-plateforme dès le premier brief** : une seule intention → N sorties adaptées aux codes de chaque réseau.
- **Non-destructif** : éditer post-génération sans tout recommencer.
- **Reutilisable** : bibliothèque de médias annotée + assets scout externe pour enrichir sans quitter l'app.
- **Spécialistes en tout** : agent par métier, agent par plateforme, ils dialoguent entre eux.

### Utilisateur cible
Toi (Roosvelt Delano) pour tes marques : Deutsch Exam, Alter Ego, Wanda Land, marque personnelle, Coding Industry, Valide, App Design Studio, etc. Chaque marque = 1 projet SocialStudio.

### Valeur délivrée
- **20 min** de la phrase à un bundle de contenus multi-plateformes.
- **Cohérence brand** garantie via config par projet.
- **Qualité conversion** garantie par auditor + normes plateforme intégrées.
- **Édition** aussi rapide que le brief initial.

---

## 2. Architecture technique

### Stack

| Couche | Choix |
|---|---|
| Frontend | Next.js 15 + React 19 + TypeScript |
| Styling | Tailwind CSS + shadcn/ui + tokens custom |
| Backend | Next.js API routes (Node 20+) |
| DB | SQLite locale via drizzle-orm |
| LLM abstraction | Vercel AI SDK (`ai` + `@ai-sdk/anthropic|google|openai`) |
| Orchestration agents | Custom sur AI SDK (multi-agent conversation loop) |
| Rendu HTML/CSS/JS | Puppeteer + moteur portage `videos/engine/` |
| Video encoding | ffmpeg (via `fluent-ffmpeg`) |
| TTS | Google Gemini 3.1 Flash TTS (default) + ElevenLabs fallback |
| Transcription word-level | OpenAI Whisper API |
| Media DB (audio metadata) | ffmpeg + essentia.js (BPM, LUFS, key) |
| Icônes | Iconify (200+ sets incl. Lucide) |
| Storage assets | Filesystem local `./data/` |
| Package manager | pnpm workspaces |

### Folder structure

```
SocialStudio/
├── apps/
│   └── web/                          # Next.js 15 app (UI + API routes)
│       ├── app/
│       │   ├── (dashboard)/          # projets, briefs
│       │   ├── (brief)/[id]/         # workflow gates
│       │   ├── (settings)/           # brands, voices, models, media library
│       │   └── api/                  # orchestrator endpoints
│       ├── components/               # UI (shadcn + custom)
│       └── lib/
├── packages/
│   ├── agents/                       # agents metier + plateforme
│   │   ├── domain/
│   │   │   ├── scriptwriter.ts
│   │   │   ├── copywriter.ts
│   │   │   ├── motion-designer.ts
│   │   │   ├── sound-designer.ts
│   │   │   ├── visual-designer.ts
│   │   │   ├── asset-scout.ts
│   │   │   └── auditor.ts
│   │   ├── platform/
│   │   │   ├── tiktok.ts
│   │   │   ├── linkedin.ts
│   │   │   ├── facebook.ts
│   │   │   └── whatsapp.ts
│   │   ├── orchestrator.ts           # multi-agent conversation loop
│   │   └── shared/
│   │       ├── prompts/              # prompts communs (persona, format)
│   │       ├── schemas.ts            # Zod schemas partages
│   │       └── llm-router.ts         # model selection per agent
│   ├── render-engine/                # portage videos/engine/
│   │   ├── timeline.ts               # (portage timeline.js)
│   │   ├── tokens.css                # design system tokens exposes aux scenes
│   │   ├── scene-templates/          # 20-30 templates reusables
│   │   ├── video-renderer.ts         # Puppeteer + ffmpeg
│   │   ├── slide-renderer.ts         # keyframes -> PNG
│   │   ├── image-renderer.ts         # 1 frame
│   │   └── mixer.ts                  # audio mix ffmpeg (voix + bed + SFX)
│   ├── media-library/
│   │   ├── db/schema.ts              # SQLite media assets + tags
│   │   ├── ingest/                   # upload + auto-analysis + tagging
│   │   ├── query/                    # findMusic, findSfx, findIcon, findPhoto
│   │   └── ui/                       # library browser + editor components
│   ├── config-loader/                # YAML platforms/brands/voices/models
│   ├── services/
│   │   ├── tts/                      # Gemini + ElevenLabs
│   │   ├── whisper/                  # OpenAI + timestamps
│   │   ├── ffmpeg/                   # wrapper
│   │   ├── asset-sources/            # Unsplash, Pexels, Freesound, etc APIs
│   │   └── storage/                  # local FS abstraction
│   └── db/                           # SQLite principal + drizzle
│       ├── schema.ts
│       └── migrations/
├── config/                           # YAML editables sans redeploy
│   ├── platforms/
│   │   ├── tiktok.yaml
│   │   ├── linkedin.yaml
│   │   ├── facebook.yaml
│   │   └── whatsapp.yaml
│   ├── brands/
│   │   ├── deutsch-exam.yaml
│   │   ├── alter-ego.yaml
│   │   └── ...
│   ├── voices/*.yaml
│   ├── music/*.yaml
│   ├── sources/                      # sources externes asset-scout
│   │   ├── iconify.yaml
│   │   ├── unsplash.yaml
│   │   ├── pexels.yaml
│   │   ├── freesound.yaml
│   │   ├── pixabay-music.yaml
│   │   ├── undraw.yaml
│   │   └── storyset.yaml
│   └── models.yaml                   # defaults par agent
├── data/                             # gitignored
│   ├── projects/{projectId}/
│   │   ├── project.json              # brand config
│   │   └── briefs/{briefId}/
│   │       ├── brief.json
│   │       ├── versions/{v}/         # script, audio, scenes, renders, metadata
│   │       └── artifacts/            # MP4, PNG, WAV finaux
│   ├── media-library/                # assets uploades
│   │   ├── music/
│   │   ├── sfx/
│   │   ├── voices/
│   │   ├── photos/
│   │   ├── illustrations/
│   │   └── fonts/
│   └── socialstudio.db               # SQLite principal
├── design-system/                    # showcase HTML/CSS/JS
│   ├── index.html                    # showcase composants
│   ├── tokens/
│   │   ├── colors.css
│   │   ├── typography.css
│   │   ├── spacing.css
│   │   ├── shadows.css
│   │   ├── motion.css
│   │   └── icons.js
│   ├── components/                   # 40 composants
│   └── templates/                    # 4 layouts ecrans cle
├── .env.local                        # secrets (gitignored)
├── .gitignore
├── package.json                      # pnpm workspace root
├── pnpm-workspace.yaml
└── README.md
```

---

## 3. Modèle de données

### SQLite tables (drizzle schema)

#### `projects`
```
id             text PK
name           text
brand_config   json    -- colors, fonts, logo path, tone-of-voice
default_models json    -- overrides des models.yaml
created_at     timestamp
updated_at     timestamp
```

#### `briefs`
```
id                text PK
project_id        text FK
title             text
intent            text    -- phrase originale user
audience          text
tone              text
languages         json    -- ['fr', 'de']
duration_hint     text
output_matrix     json    -- {tiktok: {video: 45, image: true}, linkedin: {slide: 8}, ...}
model_overrides   json    -- override par brief pour certains agents
status            text    -- draft, running, gate_waiting, done, archived
current_gate      integer -- 1-5
created_at        timestamp
updated_at        timestamp
```

#### `brief_versions`
```
id           text PK
brief_id     text FK
version_num  integer     -- v1, v2, v3
parent_id    text        -- version dont c'est un delta
diff         json        -- champs modifies vs parent
created_at   timestamp
```

#### `assets`  (par version d'un brief)
```
id           text PK
version_id   text FK
kind         text    -- script | audio | whisper | scene-plan | render | package | metadata
platform     text    -- tiktok | linkedin | facebook | whatsapp | null (universel)
format       text    -- video | slide | image | null
content      json    -- JSON structure (script, scene plan, metadata) ou path
files        json    -- fichiers physiques associes (WAV, MP4, PNG)
variants     json    -- si agent a produit A/B, tableau des variantes
selected     integer -- index de la variante choisie
status       text    -- pending, approved, rejected
created_by   text    -- agent id
created_at   timestamp
```

#### `agent_conversations`
```
id           text PK
brief_id     text FK
version_id   text FK
turn         integer  -- ordre chronologique
from_agent   text
to_agent     text     -- null = broadcast
action       text     -- propose | request-revision | approve | ask-clarification
target_asset text     -- referent asset id
message      text
reasoning    text     -- chain of thought
tokens_used  integer
model_used   text
created_at   timestamp
```

#### `media_assets`
```
id             text PK
type           text    -- music | sfx | voice | font | photo | illustration | icon
filepath       text
duration_ms    integer
bpm            real
lufs           real
musical_key    text
mood           json    -- ['energetic', 'positive', 'urgent']
energy         integer -- 1-10
tags           json    -- ['tap', 'soft', 'ui', 'notification']
pairs_with_platforms json  -- ['tiktok', 'reels']
pairs_with_moods     json
license        text    -- 'CC0', 'CC-BY', 'commercial', 'internal'
credit         text
source_url     text
agent_notes    json    -- {"bon pour hook TikTok energetique <15s": "reason..."}
usage_count    integer
last_used_at   timestamp
created_at     timestamp
```

#### `asset_sources`
```
id           text PK
name         text    -- 'unsplash', 'pexels', 'freesound', ...
type         text    -- api | scrape | manual
config       json    -- {api_key_env: 'UNSPLASH_KEY', endpoint: '...'}
enabled      boolean
```

#### `scout_suggestions`
```
id            text PK
brief_id      text FK
asset_type    text     -- music | photo | illustration | ...
requirement   text     -- description besoin
source_name   text
preview_url   text
download_url  text
license       text
status        text     -- pending | downloaded | rejected | added-to-library
created_at    timestamp
```

---

## 4. Catalogue des agents

Chaque agent est défini par : rôle + persona prompt + input schema Zod + output schema Zod + tools + modèle par défaut.

### Agents métier

#### `scriptwriter`
- **Rôle** : produit le script narratif d'une vidéo/slide, adapté au ton et à la plateforme.
- **Input** : brief + platform-specialist context
- **Output** : `{ variants: [{hook, promise, body, cta, structure}], reasoning }`
- **Tools** : accès à `platform.specs` (durée max, hook length, best-practices)
- **Model défaut** : Claude Sonnet 4.6 (créativité + contrainte)

#### `copywriter`
- **Rôle** : produit captions, hashtags, titres, descriptions par plateforme.
- **Input** : script approuvé + platform + brand tone
- **Output** : `{caption, hashtags[], title, description, deep_link_hint}` × platform
- **Tools** : `trending-hashtags-lookup` (via Iconify search équivalent), `char-count-validator`
- **Model défaut** : GPT-4o mini (multilingue rapide) ou Gemini 2.5 Flash

#### `motion-designer`
- **Rôle** : conçoit le scene plan JSON (timeline détaillée : quel template, quel timing, quelles animations, quels assets).
- **Input** : script + audio timestamps (whisper) + platform specs + brand tokens
- **Output** : `{ scenes: [{template, from, to, params, animations, assets, sfx}] }`
- **Tools** : `list-scene-templates`, `query-media-library`, `check-timing-vs-audio`
- **Model défaut** : Claude Opus 4.7 (précision structurée, longs contextes)

#### `sound-designer`
- **Rôle** : sélectionne music bed + SFX + configure voice params.
- **Input** : script + scene plan draft + brand voice preset + mood target
- **Output** : `{ voice_params, music_pick, sfx_plan: [{time, sfx_id, volume}], ducking_params }`
- **Tools** : `query-media-library` (music, sfx), `request-asset-scout` (si rien)
- **Model défaut** : Gemini 2.5 Flash (input audio possible)

#### `visual-designer`
- **Rôle** : décide des visuels par scène (icon vs illustration vs photo vs custom), style, palette, dispositions.
- **Input** : scene plan + brand + platform
- **Output** : `{ visual_specs: [{scene_id, kind: icon|illustration|photo|custom, source_query, style_notes, quality_required}] }`
- **Tools** : `query-media-library`, `request-asset-scout`
- **Model défaut** : Claude Sonnet 4.6

#### `asset-scout`
- **Rôle** : cartographie les sources externes pour trouver des assets manquants.
- **Input** : requirement (type + description + specs)
- **Output** : `{ candidates: [{source, url, preview, license, why_relevant}] }`
- **Tools** : APIs externes (Unsplash, Pexels, Freesound, Pixabay, Iconify) + scrapers (unDraw, Storyset)
- **Model défaut** : Claude Haiku 4.5 (rapide, cheap, structure)

#### `auditor`
- **Rôle** : contrôle qualité final vs normes plateforme + cohérence brand.
- **Input** : output final par plateforme (video/slide/image + metadata)
- **Output** : `{ score: 0-10, flags: [{severity, category, message, suggestion}] }`
- **Tools** : `platform-norms-check` (safe zone, LUFS, char count), `brand-consistency-check`, `banned-hashtags-check`
- **Model défaut** : Claude Haiku 4.5

### Agents plateforme

Chaque agent plateforme est un "adapter" qui :
- Fournit **le contexte plateforme** aux agents métier (règles, best-practices, formats)
- Adapte les **sorties finales** aux specs plateforme (crop, LUFS, format)

#### `tiktok-specialist`
- **Contexte fourni** : hook 1s obligatoire, 60s max, 9:16, LUFS -14, safe zone bottom 220px, hashtags trending, sons trending optionnels
- **Adaptation** : crop 9:16 depuis master, audio mastered TikTok norm, caption < 150 char, 5-10 hashtags mix trending + niche
- **Model défaut** : Claude Sonnet 4.6

#### `linkedin-specialist`
- **Contexte fourni** : hook 3-line max, tone pro, no click-bait, 1300 char description, slides 1080×1080 ou 1200×628, sound optional
- **Adaptation** : formats slide carousel PDF, video 1:1 mastered LUFS -16, description structurée avec CTA
- **Model défaut** : Claude Sonnet 4.6

#### `facebook-specialist`
- **Contexte fourni** : feed 4:5, reels 9:16, stories 9:16, cover, LUFS -14, community standards
- **Adaptation** : ratio auto par format, thumbnail hook 1.91:1
- **Model défaut** : Claude Sonnet 4.6

#### `whatsapp-specialist`
- **Contexte fourni** : statuts 9:16 max 30s auto-play, images 1080×1920, no sound par défaut, deep link central
- **Adaptation** : silencieux par défaut (sous-titres), format PNG haute compression
- **Model défaut** : Claude Sonnet 4.6

---

## 5. Multi-agent conversation loop

L'orchestrateur exécute :

```
1. Init : brief → contexte partagé
2. Round 1 :
   a. Scriptwriter propose 2 variantes par plateforme
   b. Motion-designer commente (feasibility timing, contraintes visuelles)
   c. Sound-designer commente (available music matching)
   d. Auditor pre-check
3. Convergence check : score cohérence global ? Si < seuil, round 2 avec révisions demandées
4. Gate 1 : user valide script (peut choisir variante ou éditer)
5. Round 2 (audio) :
   a. Sound-designer configure voice + music
   b. TTS génère
   c. Whisper aligne
6. Gate 2 : user preview audio
7. Round 3 (motion) :
   a. Motion-designer propose scene plan complet
   b. Sound-designer suggère SFX aux moments motion
   c. Visual-designer identifie needs assets (query media-library, asset-scout si besoin)
8. Gate 3 : user valide motion plan (peut éditer inline)
9. Render (parallèle par platform × format)
10. Package + auditor
11. Gate 4 : user preview par plateforme
12. Copywriter génère metadata par plateforme
13. Gate 5 : user valide metadata + livraison
```

Chaque round est logué dans `agent_conversations` pour transparence + audit + fine-tuning futur.

---

## 6. Media library

### Ingest workflow (upload manuel)
```
User drop fichier → ffprobe extrait metadata → auto-tagger IA optionnel → user confirme tags → asset dispo
```

### Query workflow (agent requête)
```typescript
const music = await mediaLibrary.findMusic({
  bpm: [95, 115],
  mood: ['energetic', 'positive'],
  minDuration: 50,
  license: ['CC0', 'commercial'],
  excludeRecentlyUsed: true,
  limit: 5,
});
// Returns [{id, filepath, preview_url, metadata, why_match_score}]
```

### Asset-scout workflow (rien en base)
```
Agent motion-designer : "besoin bed music BPM 90-110, mood educatif enjoué, 45s"
   ↓ media-library.findMusic() → 0 résultat
   ↓ asset-scout.search({type: 'music', ...specs})
   ↓ Requête parallèle : Pixabay Music API, Freesound API, YouTube Audio Library scrape
   ↓ Returns 5 candidats avec preview URLs
   ↓ UI présente à user : preview écoute + "Ouvrir source" + "Ajouter à library"
   ↓ User télécharge → drop dans app → auto-analyzed → library enrichie
```

---

## 7. Configuration YAML

### `config/platforms/tiktok.yaml`
```yaml
name: TikTok
formats:
  video:
    aspect_ratio: 9:16
    resolution: 1080x1920
    fps: 30 or 60
    duration_max_s: 60
    audio_lufs: -14
    audio_tp: -1
    safe_zone_top_px: 100
    safe_zone_bottom_px: 220
    caption_max_char: 150
    hashtags_recommended: [5, 10]
  image:
    aspect_ratio: 9:16
    resolution: 1080x1920
    max_text_overlay_ratio: 0.3
hook_specs:
  first_second_critical: true
  visual_change_min: 3    # min 3 changements visuels dans 1re seconde
tone_defaults:
  - direct
  - energique
  - jeune
hashtags_banks:
  trending_source: "manual+scraper"
  banned: ["#gore", "#nsfw", ...]
```

### `config/brands/deutsch-exam.yaml`
```yaml
name: Deutsch Exam
identity:
  colors:
    primary: "#FFCC00"
    primary_shadow: "#CCA300"
    dark: "#231F0F"
    ...
  fonts:
    heading: "Montserrat"
    body: "Inter"
  logo:
    path: "./assets/logo_deutsch_exam.png"
  voice_of_brand:
    tone: "positif, direct, chaleureux, jeune"
    forbidden_words: ["hyper-facile", "gratuit sans effort"]
    signature_phrases: ["Ton examen commence ici", "Prépa Goethe/TELC/OSD"]
  tone_examples:
    - "Bloqué en allemand ? Un bot IA t'explique 24/7 ⚡"
    - "Ton parcours vers le B1 commence par un tap."
default_music_moods: ["educatif", "enjoue", "afrobeat", "positive"]
```

### `config/models.yaml`
```yaml
defaults:
  scriptwriter: claude-sonnet-4-6
  copywriter: gpt-4o-mini
  motion-designer: claude-opus-4-7
  sound-designer: gemini-2.5-flash
  visual-designer: claude-sonnet-4-6
  asset-scout: claude-haiku-4-5
  auditor: claude-haiku-4-5
  orchestrator: claude-sonnet-4-6
providers:
  anthropic:
    api_key_env: ANTHROPIC_API_KEY
  google:
    api_key_env: GEMINI_API_KEY
  openai:
    api_key_env: OPENAI_API_KEY
```

---

## 8. Workflow gates détaillés

### Gate 1 — Script Review
- Affiche : variantes A/B par plateforme (script structuré hook/promise/body/cta)
- Actions : approuver variante, éditer inline, regénérer, rejeter tout
- Downstream : voice generation

### Gate 2 — Audio Preview
- Affiche : waveform + player + params voice (voice, pace, style)
- Actions : écouter, tweaker params, regen bloc individuel, approuver
- Downstream : motion designer

### Gate 3 — Motion Plan Review
- Affiche : timeline scene-by-scene + preview keyframes + params par scène
- Actions : éditer template/params/timing d'une scène, ajouter/supprimer scène, approuver
- Downstream : renderer (parallèle par sortie)

### Gate 4 — Render Preview
- Affiche : preview MP4/PNG par plateforme × format en grid
- Actions : preview inline, "regénérer scène X", approuver individuellement ou tout
- Downstream : copywriter metadata

### Gate 5 — Metadata & Delivery
- Affiche : caption + hashtags + title + description par sortie
- Actions : éditer, regen hashtags, télécharger MP4/PNG/PDF/ZIP
- Downstream : done

---

## 9. Édition post-génération

### Principe : non-destructif + delta re-render

Chaque brief a un arbre de versions. Éditer une version crée une nouvelle version enfant avec seulement les deltas.

### Table des impacts par type d'édition

| Édition | Champs impactés | Re-génère | Re-render vidéo |
|---|---|---|---|
| Change hashtag/caption | metadata.assets | non | non |
| Change titre scène | scene.title | scene JSON | Oui, cette scène |
| Change musique | mixer config | audio mix | non (juste re-mux) |
| Change ligne voix | audio bloc N | TTS bloc + whisper realign | Oui, scènes affectées |
| Change plateforme (crop) | package config | package uniquement | non (re-crop) |
| Change template scène | scene config | scene + render | Oui, cette scène |
| Change entièrement script | tout downstream | tout | tout |

### Delta re-render (implementation)
Le renderer maintient un cache par scene_id + params_hash. Si params changent → invalidate + re-render juste cette scène. Concaténation ffmpeg finale rapide.

---

## 10. Design system

### Style direction : "Studio noir dense" (Rive/DaVinci/After Effects vibe)

### Design tokens

#### Colors (base neutre chaud + accents cyan/orange)
```
--c-bg-base: #0A0A0B         (fond principal)
--c-bg-elevated: #141416     (cards, modals)
--c-bg-input: #1A1A1D        (inputs, dropdowns)
--c-bg-hover: #1E1E22
--c-border-subtle: #26262B
--c-border-strong: #3A3A42
--c-text-primary: #F5F5F7
--c-text-secondary: #A0A0A8
--c-text-muted: #6B6B75
--c-text-inverse: #0A0A0B

--c-accent-cyan: #00D9FF         (primary CTA, focus)
--c-accent-cyan-hover: #00BADD
--c-accent-orange: #FF6B35       (secondary CTA, warnings)
--c-accent-orange-hover: #E85A2A

--c-success: #34D399
--c-warning: #FBBF24
--c-danger: #F87171
--c-info: #60A5FA
```

#### Typography (Inter partout)
```
--font-family: 'Inter Variable', system-ui, sans-serif
--font-mono: 'JetBrains Mono Variable', monospace

--text-xs: 11px / 1.4 / 500
--text-sm: 12px / 1.45 / 500
--text-base: 14px / 1.5 / 500
--text-md: 15px / 1.5 / 500
--text-lg: 17px / 1.45 / 600
--text-xl: 20px / 1.4 / 600
--text-2xl: 24px / 1.35 / 700
--text-3xl: 30px / 1.3 / 700
--text-4xl: 36px / 1.25 / 800
```

#### Spacing (base 4)
```
--sp-0: 0
--sp-1: 4px
--sp-2: 8px
--sp-3: 12px
--sp-4: 16px
--sp-5: 20px
--sp-6: 24px
--sp-8: 32px
--sp-10: 40px
--sp-12: 48px
--sp-16: 64px
```

#### Radius
```
--r-xs: 4px
--r-sm: 6px
--r-md: 8px
--r-lg: 12px
--r-xl: 16px
--r-2xl: 20px
--r-full: 999px
```

#### Shadows (subtles pour dark mode)
```
--sh-xs: 0 1px 2px rgba(0,0,0,0.3)
--sh-sm: 0 2px 4px rgba(0,0,0,0.35)
--sh-md: 0 4px 12px rgba(0,0,0,0.4)
--sh-lg: 0 8px 24px rgba(0,0,0,0.5)
--sh-xl: 0 20px 60px rgba(0,0,0,0.6)
--sh-glow-cyan: 0 0 20px rgba(0,217,255,0.4)
```

#### Motion
```
--dur-fast: 120ms
--dur-normal: 200ms
--dur-slow: 400ms
--ease-out: cubic-bezier(0.22, 1, 0.36, 1)
--ease-in-out: cubic-bezier(0.65, 0, 0.35, 1)
--ease-bounce: cubic-bezier(0.34, 1.56, 0.64, 1)
```

### 40 composants (à livrer en `design-system/`)

**Actions** : Button (primary/secondary/ghost/danger/icon), IconButton, Link, DropdownButton, ButtonGroup, SegmentedControl, Toggle, Checkbox, RadioGroup, Switch

**Inputs** : TextInput, TextArea, NumberInput, Select, MultiSelect, Combobox, Slider, ColorPicker, FileUpload, DatePicker

**Feedback** : Toast, Alert, Modal, Popover, Tooltip, Progress, Spinner, Skeleton, EmptyState, ErrorBoundary

**Data** : Card, Badge, StatusPill, Avatar, Tag, KeyValue, Table, DataGrid, Timeline, Waveform

**Navigation** : Sidebar, TopBar, Breadcrumb, Tabs, Stepper, CommandPalette (⌘K)

**Layouts** : SplitPanel, Grid, Stack, Cluster

### 4 templates écran (à livrer en `design-system/templates/`)

1. **Dashboard** — projets + briefs actifs + stats
2. **BriefCreator** — formulaire création brief
3. **GateMotion** — timeline scene-by-scene (le plus complexe)
4. **MediaLibrary** — grid searchable + waveform + editor

---

## 11. UI screens spec

### Dashboard (`/`)
- Sidebar gauche : projets + recent briefs + settings
- Header : search ⌘K, notifications, user menu
- Body : grid projets (cards), stats (briefs done cette semaine, coût mois)
- Footer : version + statut services

### Brief creator (`/brief/new`)
Champs :
- Intent (textarea autoresize)
- Output matrix (grille checkboxes plateformes × formats + durée par sortie)
- Audience, tone, langues
- Brand (auto-fill du projet actif)
- Model overrides (collapsible advanced)
- Coût estimé + durée estimée
- CTA "Lancer pipeline"

### Brief pipeline (`/brief/[id]`)
- Header : titre brief + status pill + progress bar 5 gates
- Body : gate courant en focus (le composant du gate)
- Sidebar droite : conversation agents (live log)

### Gate 1 — Script (`/brief/[id]/gate/1`)
- Colonnes par plateforme
- Variantes A/B stacked par colonne
- Inline edit + regen + reject/approve

### Gate 2 — Audio (`/brief/[id]/gate/2`)
- Player + waveform grand
- Params voice (sliders)
- Blocs individuels avec regen par bloc

### Gate 3 — Motion (`/brief/[id]/gate/3`)
- Timeline horizontale DAW-style avec scenes colorées
- Panneau droite : détails scène sélectionnée
- Keyframes thumbnails scrollables en bas
- Play/pause preview

### Gate 4 — Render (`/brief/[id]/gate/4`)
- Grid previews par plateforme × format (video player mini, image thumb)
- Auditor score visible par preview
- Bouton "Éditer" ouvre re-render inline

### Gate 5 — Metadata (`/brief/[id]/gate/5`)
- Cards par sortie : preview + caption + hashtags + title + description
- Bouton "Télécharger" par sortie ou "Tout télécharger ZIP"

### Settings — Brands (`/settings/brands`)
- Liste brands + create/edit
- Editor : colors, fonts, logo upload, tone-of-voice, tone_examples, signature_phrases

### Settings — Voices (`/settings/voices`)
- Liste voice presets (Kore Vocal Smile, ...)
- Player test avec sample texte
- Edit params + reroute vers TTS pour preview

### Settings — Models (`/settings/models`)
- Table : agent role × model par défaut (dropdown)
- Coût orientatif par 1000 briefs

### Media Library (`/media`)
- Sidebar filtres : type, mood, tags, license
- Grid preview + waveform pour audio, thumbnail pour visuels
- Detail sidebar : metadata, tags editables, usage history

### Media Library — Upload (`/media/upload`)
- Drop zone
- Analyseur affiche BPM/LUFS/duration auto
- Tags proposés par IA (agent auto-tagger) confirmables
- Save vers library

### Asset Scout results (`/scout`)
- Grid candidats par source
- Preview inline (audio play, image lightbox)
- CTA "Ouvrir source pour télécharger" + "Marquer comme ajouté" après upload

---

## 12. Motion design principles

Pour le renderer :
- **Ease default** : `cubic-bezier(0.22, 1, 0.36, 1)` (ease-out-quart) pour entrées
- **Ease transitions inter-scènes** : `cubic-bezier(0.65, 0, 0.35, 1)` (ease-in-out-cubic)
- **Stagger** : 60-100ms entre siblings
- **Durées** : élément 300-400ms, transition scène 500-600ms
- **Motion blur** : activé si > 800px/s
- **Zoom cinema** : push-in max 1.4x, origin sur le point d'intérêt
- **Ken Burns** : slow drift 1.0→1.10 sur 3-4s pour hero scenes stationnaires

---

## 13. Roadmap

| Phase | Livrable | Durée |
|---|---|---|
| **P0** | Design system HTML/CSS/JS (`design-system/`) | 2j |
| **P1** | Repo scaffold Next.js + Tailwind + shadcn + tokens + DB schemas | 2j |
| **P2** | Config loader YAML + brand + platform + models | 1j |
| **P3** | Media library core (SQLite + ingest + query API + browser UI) | 3j |
| **P4** | AI SDK setup + orchestrator + agent scriptwriter TikTok video | 2j |
| **P5** | Gate 1 UI (script review inline edit) | 1j |
| **P6** | Sound designer + TTS + Whisper + Gate 2 | 3j |
| **P7** | Motion designer + scene templates lib + Gate 3 timeline UI | 5j |
| **P8** | Renderer video (Puppeteer + engine + mixer) + Gate 4 | 4j |
| **P9** | Copywriter + platform adapters × 4 + Gate 5 | 3j |
| **P10** | Extend to image + slide formats | 4j |
| **P11** | Asset scout (Iconify + Unsplash + Pexels + Freesound + Pixabay + unDraw + Storyset) | 3j |
| **P12** | Auditor + scoring + UI flags | 2j |
| **P13** | Edition post-generation delta re-render | 3j |
| **P14** | Polish UX + keyboard shortcuts + command palette | 3j |
| **Total** | ~41j (~6-8 semaines) | |

---

## 14. Coûts orientatifs

### Par brief complet (5 outputs multi-plateformes)
- LLM tokens : $0.15-$0.30 (multi-agent conversation)
- TTS Gemini : $0.02 (1 min audio typique)
- Whisper : $0.003 (par minute)
- Storage : négligeable local
- **Total** : ~$0.20-$0.35 par brief

### Rendering compute
- Render vidéo 45s @ 30fps : ~5-8 min Puppeteer + ffmpeg
- Encoding CPU local (pas de cloud)

### APIs médias
- Unsplash : 50 req/h gratuit
- Pexels : 200 req/h gratuit
- Freesound : 60 req/min avec auth gratuit
- Pixabay : 100 req/min gratuit
- Iconify : gratuit CDN

---

## 15. Sécurité + secrets

### `.env.local` (jamais commit)
```
ANTHROPIC_API_KEY=sk-ant-...
GEMINI_API_KEY=...
OPENAI_API_KEY=sk-...
UNSPLASH_ACCESS_KEY=...
PEXELS_API_KEY=...
FREESOUND_API_KEY=...
```

### `.gitignore`
```
node_modules
.env.local
data/
.next
dist
*.log
```

### Aucune API tierce ne stocke le contenu (tout local).

---

## 16. Tests + audit

### Unit tests (vitest)
- Chaque agent : mock LLM + assertion output schema Zod
- Renderer : snapshot tests de scene templates
- Media library : query + ingest

### Integration tests
- 1 brief end-to-end avec LLM mocked deterministe
- Rendering : compare frame vs baseline PNG

### Audit runtime
- Auditor agent score chaque livrable, flag si score < seuil (défaut 7/10)
- User voit flags + accepte ou regénère

---

## 17. Décisions ouvertes / à trancher plus tard

1. Publication API (V2) : quel ordre plateformes ?
2. Multi-langue interface UI (FR only V1 ? ou EN aussi ?)
3. Collab multi-user (V3 ?) ou strict single-user local
4. Templates de scène : bibliothèque fixe ou marketplace communautaire ?
5. Feedback loop utilisateur → fine-tuning des prompts ? (V2/V3)
6. Auto-scheduling publication (calendrier éditorial) — V2
7. Analytics des posts publiés (retour ROI) — V3
8. Integration Notion/Airtable pour source d'idées de briefs — V2

---

## Annexe A — Comparaison decisions design vs alternatives

| Décision | Alternative envisagée | Justification |
|---|---|---|
| SQLite + drizzle | Postgres | Local, zero-config, adapté single-user |
| Vercel AI SDK | LangChain, Mastra | Léger, natif Next.js, structured output |
| Puppeteer + HTML/CSS | After Effects, Motion Canvas | Déjà maîtrisé, coût zéro, déterministe |
| Multi-agent conversation | Sequential agents | Qualité supérieure via négociation |
| Iconify + Lucide | Font Awesome | Cohérence avec Flutter app (lucide_icons) |
| Studio noir dense | Playful creator (Canva) | Cible pro-tool, focus contenu |

---

**Fin du document. Prochaine étape : implémenter Phase 0 (design system HTML/CSS/JS).**
