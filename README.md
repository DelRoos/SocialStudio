# SocialStudio

> Studio de contenu social piloté par agents IA — video / slide / image multi-plateforme (TikTok / LinkedIn / Facebook / WhatsApp).

**Statut** : Phase 1 — Prototype UI cliquable avec simulations (aucun backend, fake data).

## Démarrage rapide

```bash
cd SocialStudio
npm install
npm run dev
# ouvrir http://localhost:3000
```

**Prérequis** : Node.js 20+ (testé sur 23.9).

## Ce qui est là (V0.1 — prototype)

- ✅ Next.js 15 + Tailwind + tokens design system portés
- ✅ AppShell : sidebar dynamique + topbar + command palette ⌘K
- ✅ Composants UI : Button, Card, Badge, StatusPill, Avatar, Alert, Input, Textarea, Select, Stepper, ProgressBar, KeyValue
- ✅ Pages :
  - `/` **Dashboard** — stats + projets + briefs récents
  - `/projects/[id]` **Project view** — briefs du projet + brand config
  - `/brief/new` **Brief creator** — intent + matrice plateformes × formats + estimation coût
  - `/brief/[id]` **Pipeline** — stepper 5 gates + agents + conversation live
  - `/brief/[id]/gate/1` **Script review** — variants A/B par plateforme, edit inline
  - `/brief/[id]/gate/2` **Audio preview** — waveform + blocs individuels + params voix
  - `/brief/[id]/gate/3` **Motion plan** — timeline DAW (scenes/voice/SFX/music) + inspector + negotiation agents
  - `/brief/[id]/gate/4` **Renders** — grid preview par sortie + status + auditor scores
  - `/brief/[id]/gate/5` **Metadata** — captions + hashtags par plateforme + download
  - `/media` **Media library** — grid + filtres kind/license + search
  - `/scout` **Asset scout** — suggestions externes (unDraw, Storyset, DrawKind...)
  - `/settings/brands` — brands (couleurs, tone, config)
  - `/settings/voices` — presets TTS
  - `/settings/models` — LLM par agent (Claude/GPT/Gemini)

## Ce qui n'est PAS encore là

- ❌ Backend (routes API, orchestrateur agents)
- ❌ SQLite + drizzle DB
- ❌ LLM calls réels (Anthropic / OpenAI / Google)
- ❌ TTS réel (Gemini)
- ❌ Whisper transcription
- ❌ Rendu vidéo réel (Puppeteer + ffmpeg)
- ❌ Ingest media library (upload + auto-analyze)
- ❌ Auth
- ❌ Simulation live temps réel de pipeline (bouton "Lancer pipeline" → redirect fake)

## Structure

```text
SocialStudio/
├── app/                        # Next.js 15 App Router
│   ├── layout.tsx              # Root layout + AppShell wrapper
│   ├── globals.css             # Tokens + Tailwind
│   ├── page.tsx                # Dashboard
│   ├── brief/
│   │   ├── new/page.tsx
│   │   └── [id]/
│   │       ├── page.tsx        # Pipeline view
│   │       └── gate/[num]/page.tsx  # Gate 1-5 dispatcher
│   ├── projects/[id]/page.tsx
│   ├── media/page.tsx
│   ├── scout/page.tsx
│   └── settings/
│       ├── brands/page.tsx
│       ├── voices/page.tsx
│       └── models/page.tsx
├── components/
│   ├── shell/                  # AppShell + Sidebar + TopBar + CmdK
│   ├── ui/                     # Primitives (Button, Card, etc)
│   └── gates/                  # 5 gate components (Script/Audio/Motion/Renders/Metadata)
├── lib/fixtures/               # Fake data (projects, briefs, agents, media)
├── design-system/              # Standalone showcase (avant Next.js)
├── docs/
│   └── SPEC.md                 # Spec technique complète
├── tailwind.config.ts
├── tsconfig.json
├── next.config.mjs
└── package.json
```

## Prochaines étapes (Phase 1 finish + Phase 2)

**Phase 1 finish** (prototype)
- [ ] Simulation live du pipeline (timers avancent gates automatiquement)
- [ ] Simulation live agent conversation (messages apparaissent progressivement)
- [ ] Simulation TTS/render progress avec fake percentages
- [ ] Édition inline scenes (drag timeline, edit template)
- [ ] Upload media flow (drop file → fake analyzer → tags)
- [ ] Notifications toast en temps réel

**Phase 2** (backend)
- [ ] SQLite + drizzle DB + migrations
- [ ] Config loader YAML (platforms, brands, voices, models)
- [ ] AI SDK orchestrator + multi-agent conversation loop
- [ ] Premier agent réel (scriptwriter)
- [ ] Gate 1 wire up (approve → trigger next agent)

Voir [docs/SPEC.md § 13](./docs/SPEC.md#13-roadmap) pour la roadmap complète.
