/**
 * STEP_META — description sémantique de chaque step du scriptedFlow.
 * Sert à alimenter :
 *  - la section "Entrées" de PhaseNav (ce que l'agent consomme MAINTENANT)
 *  - la carte "Sortie de l'étape" du PreviewPanel (ce que le step vient de produire)
 *
 * Indexé strictement dans le même ordre que `scriptedFlow` dans
 * `lib/store/simulation.ts`. Si tu ajoutes/retires un step là-bas, mets à jour ici.
 */

export type InputSpec =
  // Brief-level
  | { kind: "intent" }                                    // brief.intent
  | { kind: "output-spec" }                               // brief.outputs[0] (platform × format × specs)
  // Projet · parsedDescription
  | { kind: "tone-of-voice" }
  | { kind: "personas" }
  | { kind: "key-features" }
  | { kind: "usps" }
  | { kind: "words-to-use" }
  | { kind: "words-to-avoid" }
  | { kind: "preferred-ctas" }
  | { kind: "signature-phrases" }
  | { kind: "languages" }
  | { kind: "objections" }
  // Projet · parsedDesign
  | { kind: "palette" }
  | { kind: "fonts" }
  | { kind: "motion-signature" }
  | { kind: "radius-shadows" }
  | { kind: "logo" }
  // Artifacts produits en amont (fixtures)
  | { kind: "artifact-script" }
  | { kind: "artifact-audio" }
  | { kind: "artifact-scene-plan" }
  | { kind: "artifact-video" }
  // Assets
  | { kind: "assets-missing" }
  | { kind: "assets-selected" }
  // Static / phase config
  | { kind: "voice-preset"; label?: string; sub?: string }
  | { kind: "music-bed"; label?: string; sub?: string }
  | { kind: "render-target"; label?: string; sub?: string }
  | { kind: "auditor-checks" }
  | { kind: "platform-limits" }
  // Custom one-off
  | { kind: "custom"; icon: string; label: string; value: string; sub?: string; tone?: "cyan" | "success" | "danger" | "warning" };

export type OutputSpec = {
  icon: string;
  title: string;          // "Task lancée", "Script variants A/B", "Audio + timings prêt"
  detail: string;         // one-line preview
  produces?: "task" | "script" | "audio" | "music" | "sfx" | "motion" | "render" | "metadata" | "asset" | "phase-change" | "prompt";
  status?: "pending" | "running" | "done" | "waiting-user";
  tone?: "cyan" | "warning" | "success" | "info" | "danger";
};

export type StepMeta = {
  title: string;          // Court libellé du step
  agent: string;          // qui agit
  phase: "discovery" | "voice" | "music" | "sfx" | "motion" | "renders" | "delivery";
  inputs: InputSpec[];
  output: OutputSpec;
};

/** Regroupements réutilisables pour éviter la duplication */
const BRAND_TEXT: InputSpec[] = [
  { kind: "tone-of-voice" },
  { kind: "words-to-use" },
  { kind: "words-to-avoid" },
  { kind: "preferred-ctas" },
  { kind: "signature-phrases" },
];

const BRAND_VISUAL: InputSpec[] = [
  { kind: "palette" },
  { kind: "fonts" },
  { kind: "motion-signature" },
  { kind: "radius-shadows" },
  { kind: "logo" },
];

export const STEP_META: StepMeta[] = [
  // ============================================================
  // 0 · createTask script generation
  // ============================================================
  {
    title: "Lancement génération script",
    agent: "scriptwriter",
    phase: "discovery",
    inputs: [
      { kind: "intent" },
      { kind: "output-spec" },
      { kind: "tone-of-voice" },
      { kind: "personas" },
      { kind: "key-features" },
      { kind: "usps" },
      { kind: "words-to-use" },
      { kind: "words-to-avoid" },
      { kind: "preferred-ctas" },
      { kind: "signature-phrases" },
      { kind: "objections" },
    ],
    output: {
      icon: "lucide:cpu",
      title: "Task lancée",
      detail: "Génération script · 2 variants A/B · ~ 20 s",
      produces: "task",
      status: "running",
      tone: "cyan",
    },
  },

  // ============================================================
  // 1 · completeTask + message Variants A/B (avec actions)
  // ============================================================
  {
    title: "Livraison des variants A/B",
    agent: "scriptwriter",
    phase: "discovery",
    inputs: [
      { kind: "intent" },
      { kind: "tone-of-voice" },
      { kind: "personas" },
      { kind: "preferred-ctas" },
      { kind: "signature-phrases" },
    ],
    output: {
      icon: "lucide:file-text",
      title: "Script · variants A/B produits",
      detail: "Variant A pédagogique 75s (6 blocs) vs Variant B direct 45s (4 blocs) · 1240 tokens",
      produces: "script",
      status: "waiting-user",
      tone: "warning",
    },
  },

  // ============================================================
  // 2 · message "Variant A validé" (avec actions)
  // ============================================================
  {
    title: "Confirmation script + prompt handoff voix",
    agent: "scriptwriter",
    phase: "discovery",
    inputs: [
      { kind: "artifact-script" },
      { kind: "custom", icon: "lucide:check", label: "Choix user", value: "Variant A", tone: "success" },
    ],
    output: {
      icon: "lucide:message-square-more",
      title: "Prompt : voix off ou ajustement ?",
      detail: "Deux options : passer à la voix, ou raccourcir le body",
      produces: "prompt",
      status: "waiting-user",
      tone: "warning",
    },
  },

  // ============================================================
  // 3 · phaseChange voice + msg from sound-designer (handoff)
  // ============================================================
  {
    title: "Handoff vers sound-designer",
    agent: "sound-designer",
    phase: "voice",
    inputs: [
      { kind: "artifact-script" },
      { kind: "voice-preset", label: "Kore Vocal Smile · FR", sub: "pace 1.0× · temp 0.7 · Gemini TTS" },
      { kind: "music-bed", label: "bed_educ_afrobeat_98bpm.mp3", sub: "Mood éducatif enjoué · BPM 98" },
      { kind: "tone-of-voice" },
      { kind: "languages" },
    ],
    output: {
      icon: "lucide:mic",
      title: "Phase VOICE amorcée",
      detail: "Voice preset + music bed sélectionnés · TTS imminent",
      produces: "phase-change",
      status: "done",
      tone: "info",
    },
  },

  // ============================================================
  // 4 · createTask TTS
  // ============================================================
  {
    title: "Génération TTS Gemini · 4 blocs",
    agent: "sound-designer",
    phase: "voice",
    inputs: [
      { kind: "artifact-script" },
      { kind: "voice-preset", label: "Kore Vocal Smile · FR", sub: "pace 1.0× · temp 0.7" },
      { kind: "custom", icon: "lucide:list-tree", label: "Blocs", value: "hook · promise · body · cta", sub: "4 blocs indépendants" },
    ],
    output: {
      icon: "lucide:cpu",
      title: "Task TTS lancée",
      detail: "Gemini TTS · 4 blocs voix · ~ 45 s",
      produces: "task",
      status: "running",
      tone: "cyan",
    },
  },

  // ============================================================
  // 5 · message "Voix TTS en cours"
  // ============================================================
  {
    title: "Progress TTS · info user",
    agent: "sound-designer",
    phase: "voice",
    inputs: [
      { kind: "custom", icon: "lucide:activity", label: "TTS state", value: "En cours · 4 blocs", sub: "Whisper prévu en aval" },
    ],
    output: {
      icon: "lucide:info",
      title: "Info : TTS en cours",
      detail: "Message d'attente au user pendant la génération",
      produces: "prompt",
      status: "done",
    },
  },

  // ============================================================
  // 6 · completeTask TTS + createTask Whisper
  // ============================================================
  {
    title: "TTS livré → Whisper alignement",
    agent: "whisper",
    phase: "voice",
    inputs: [
      { kind: "custom", icon: "lucide:file-audio", label: "Audio brut TTS", value: "4 blocs · WAV 48kHz", sub: "Prêt pour alignement word-level" },
    ],
    output: {
      icon: "lucide:cpu",
      title: "Task Whisper lancée",
      detail: "Alignement word-level · ~ 15 s",
      produces: "task",
      status: "running",
      tone: "cyan",
    },
  },

  // ============================================================
  // 7 · completeTask Whisper + audio artifact + gate user
  // ============================================================
  {
    title: "Audio + timings livrés · éditeur voix off",
    agent: "sound-designer",
    phase: "voice",
    inputs: [
      { kind: "custom", icon: "lucide:file-audio", label: "TTS brut", value: "6 blocs alignés" },
      { kind: "custom", icon: "lucide:clock", label: "Timings Whisper", value: "Word-level JSON", sub: "Précision ~50ms" },
    ],
    output: {
      icon: "lucide:audio-lines",
      title: "Audio final · 74.6 s / 152 wpm",
      detail: "Hook 5.8s · Promise 5.9s · Body méthode 19.4s · Exemple 15.2s · Produit 13.7s · CTA 14.6s",
      produces: "audio",
      status: "waiting-user",
      tone: "warning",
    },
  },

  // ============================================================
  // 8 · Handoff MUSIC · handoff message
  // ============================================================
  {
    title: "Handoff vers music-designer",
    agent: "music-designer",
    phase: "music",
    inputs: [
      { kind: "artifact-audio" },
      { kind: "tone-of-voice" },
    ],
    output: {
      icon: "lucide:arrow-right",
      title: "Phase VOICE validée · passage MUSIC",
      detail: "Voix off approuvée, music-designer prend la main",
      produces: "phase-change",
      status: "done",
      tone: "info",
    },
  },

  // 9 · Sélection music bed
  {
    title: "Sélection music bed",
    agent: "music-designer",
    phase: "music",
    inputs: [
      { kind: "tone-of-voice" },
      { kind: "custom", icon: "lucide:library", label: "Library", value: "5 beds propres" },
    ],
    output: {
      icon: "lucide:cpu",
      title: "Task music bed lancée",
      detail: "Scoring + ducking · ~ 10 s",
      produces: "task",
      status: "running",
      tone: "cyan",
    },
  },

  // 10 · Musique prête · gate user
  {
    title: "Music bed prêt · éditeur mix",
    agent: "music-designer",
    phase: "music",
    inputs: [
      { kind: "custom", icon: "lucide:music-2", label: "Bed sélectionné", value: "bed_educ_afrobeat_98bpm.mp3" },
    ],
    output: {
      icon: "lucide:music",
      title: "Musique isolée prête",
      detail: "Afrobeat 98 bpm · -22 dB · ducking 8:1 · fade 800/1200 ms",
      produces: "music",
      status: "waiting-user",
      tone: "warning",
    },
  },

  // 11 · Handoff SFX
  {
    title: "Handoff vers sfx-designer",
    agent: "sfx-designer",
    phase: "sfx",
    inputs: [
      { kind: "artifact-audio" },
      { kind: "custom", icon: "lucide:music", label: "Musique", value: "afrobeat validée" },
    ],
    output: {
      icon: "lucide:arrow-right",
      title: "Phase MUSIC validée · passage SFX",
      detail: "Musique approuvée, sfx-designer prend la main",
      produces: "phase-change",
      status: "done",
      tone: "info",
    },
  },

  // 12 · Task SFX placement
  {
    title: "Placement SFX par scène",
    agent: "sfx-designer",
    phase: "sfx",
    inputs: [
      { kind: "artifact-scene-plan" },
      { kind: "custom", icon: "lucide:library", label: "SFX library", value: "swoosh · notif · riser · click · ding" },
    ],
    output: {
      icon: "lucide:cpu",
      title: "Task SFX lancée",
      detail: "Scoring temporel + volume · ~ 8 s",
      produces: "task",
      status: "running",
      tone: "cyan",
    },
  },

  // 13 · SFX prêts · gate user
  {
    title: "SFX prêts · éditeur timeline",
    agent: "sfx-designer",
    phase: "sfx",
    inputs: [
      { kind: "custom", icon: "lucide:audio-waveform", label: "SFX placés", value: "5 effets · placement chirurgical" },
    ],
    output: {
      icon: "lucide:audio-waveform",
      title: "SFX isolés prêts",
      detail: "swoosh 0.2s · notif 12s · riser 32.2s · click 48.5s · ding 62.4s · -16 dB global",
      produces: "sfx",
      status: "waiting-user",
      tone: "warning",
    },
  },

  // 14 · Mixdown final task
  {
    title: "Mixdown audio global",
    agent: "sound-designer",
    phase: "sfx",
    inputs: [
      { kind: "artifact-audio" },
      { kind: "custom", icon: "lucide:music", label: "Musique validée", value: "afrobeat -22 dB" },
      { kind: "custom", icon: "lucide:audio-waveform", label: "SFX validés", value: "5 effets -16 dB" },
    ],
    output: {
      icon: "lucide:cpu",
      title: "Task mixdown lancée",
      detail: "3 pistes vers LUFS -14 · TP -1 · ~ 6 s",
      produces: "task",
      status: "running",
      tone: "cyan",
    },
  },

  // 15 · Mix final prêt · dernier gate audio
  {
    title: "Mix final · aperçu global",
    agent: "sound-designer",
    phase: "sfx",
    inputs: [
      { kind: "custom", icon: "lucide:combine", label: "3 pistes mixées", value: "voix + musique + SFX", sub: "Solo par piste possible" },
    ],
    output: {
      icon: "lucide:combine",
      title: "Mix audio final · voix + musique + SFX",
      detail: "LUFS -14 · TP -1 · dernière écoute avant handoff motion",
      produces: "audio",
      status: "waiting-user",
      tone: "success",
    },
  },

  // 16 · Handoff motion
  {
    title: "Handoff vers motion-designer",
    agent: "sound-designer",
    phase: "motion",
    inputs: [
      { kind: "custom", icon: "lucide:combine", label: "Mix final", value: "audio complet 74.6s" },
    ],
    output: {
      icon: "lucide:arrow-right",
      title: "Audio validé · passage MOTION",
      detail: "Mix approuvé, motion-designer prend la main",
      produces: "phase-change",
      status: "done",
      tone: "success",
    },
  },

  // ============================================================
  // 8 · message from motion-designer "Sur base voix..."
  // ============================================================
  {
    title: "Scene plan initial",
    agent: "motion-designer",
    phase: "motion",
    inputs: [
      { kind: "artifact-audio" },
      { kind: "output-spec" },
      { kind: "palette" },
      { kind: "fonts" },
      { kind: "motion-signature" },
    ],
    output: {
      icon: "lucide:film",
      title: "Plan 7 scenes · 75 s TikTok",
      detail: "Hook · Diagnostic · Explication · Exemple Bewerbung · Produit · CTA question · Logo",
      produces: "motion",
      status: "running",
      tone: "cyan",
    },
  },

  // ============================================================
  // 9 · createTask scout illustration bot
  // ============================================================
  {
    title: "Scout illustration bot conversation",
    agent: "asset-scout",
    phase: "motion",
    inputs: [
      { kind: "custom", icon: "lucide:search", label: "Requête", value: "chat-bot illustration", sub: "Scene 3 · Solution reveal" },
      { kind: "custom", icon: "lucide:database", label: "Sources", value: "unDraw · Storyset · Blush", sub: "3 libraries en parallèle" },
      { kind: "palette" },
    ],
    output: {
      icon: "lucide:cpu",
      title: "Task scout lancée",
      detail: "Recherche multi-source · ~ 8 s",
      produces: "task",
      status: "running",
      tone: "cyan",
    },
  },

  // ============================================================
  // 10 · completeTask scout + updateAsset + msg avec 3 suggestions
  // ============================================================
  {
    title: "Suggestions scout livrées",
    agent: "asset-scout",
    phase: "motion",
    inputs: [
      { kind: "custom", icon: "lucide:search-check", label: "Résultats scout", value: "3 assets scorés", sub: "unDraw 88% · Storyset 75% · Blush 71%" },
    ],
    output: {
      icon: "lucide:sparkles",
      title: "3 suggestions à évaluer",
      detail: "Meilleur match : unDraw (88%, MIT no attribution)",
      produces: "asset",
      status: "waiting-user",
      tone: "warning",
    },
  },

  // ============================================================
  // 11 · updateAsset x2 + msg "Assets sélectionnés"
  // ============================================================
  {
    title: "Verrouillage assets sélectionnés",
    agent: "asset-scout",
    phase: "motion",
    inputs: [
      { kind: "custom", icon: "lucide:check", label: "Choix user", value: "unDraw bot-conversation", tone: "success" },
      { kind: "custom", icon: "lucide:check", label: "Auto-select", value: "Storyset student-focus", tone: "success" },
    ],
    output: {
      icon: "lucide:image-plus",
      title: "2 assets verrouillés dans le brief",
      detail: "Prêts à être injectés dans le scene plan final",
      produces: "asset",
      status: "done",
      tone: "success",
    },
  },

  // ============================================================
  // 12 · msg "Scene plan finalisé" + phaseChange renders
  // ============================================================
  {
    title: "Scene plan final envoyé au renderer",
    agent: "motion-designer",
    phase: "motion",
    inputs: [
      { kind: "artifact-scene-plan" },
      { kind: "assets-selected" },
      { kind: "palette" },
      { kind: "fonts" },
      { kind: "custom", icon: "lucide:layout-template", label: "Templates scene", value: "hook-typewriter · problem-emotion · solution-reveal · demo-split · cta-bubbly · logo-out" },
    ],
    output: {
      icon: "lucide:check-check",
      title: "Motion plan verrouillé · phase RENDERS",
      detail: "7 scenes · 12 keyframes · toutes les dépendances OK",
      produces: "phase-change",
      status: "done",
      tone: "success",
    },
  },

  // ============================================================
  // 13 · createTask render + updateOutput in-progress
  // ============================================================
  {
    title: "Rendu vidéo scene par scene",
    agent: "render-engine",
    phase: "renders",
    inputs: [
      { kind: "artifact-scene-plan" },
      { kind: "artifact-audio" },
      { kind: "render-target", label: "H.264 · 30 fps · 1080×1920", sub: "Bitrate 8 Mbps · target 6-10 MB" },
      { kind: "custom", icon: "lucide:layers-2", label: "Pipeline", value: "Puppeteer + ffmpeg", sub: "Cache incrémental par scene" },
    ],
    output: {
      icon: "lucide:cpu",
      title: "Task render lancée",
      detail: "Rendu scene par scene · ~ 2 min",
      produces: "task",
      status: "running",
      tone: "cyan",
    },
  },

  // ============================================================
  // 14 · msg "Rendu en cours" (info orchestrator)
  // ============================================================
  {
    title: "Progress render · info user",
    agent: "orchestrator",
    phase: "renders",
    inputs: [
      { kind: "custom", icon: "lucide:activity", label: "Render state", value: "Encodage en cours", sub: "Cache incrémental actif" },
    ],
    output: {
      icon: "lucide:info",
      title: "Info : rendu en cours",
      detail: "Explication user du process d'encodage",
      produces: "prompt",
      status: "done",
    },
  },

  // ============================================================
  // 15 · completeTask render + updateOutput ready + msg "MP4 prêt"
  // ============================================================
  {
    title: "MP4 rendu",
    agent: "render-engine",
    phase: "renders",
    inputs: [
      { kind: "custom", icon: "lucide:layers", label: "7 scenes encodées", value: "H.264 · 30 fps", sub: "Cache réutilisé pour 3 scenes" },
      { kind: "artifact-audio" },
    ],
    output: {
      icon: "lucide:video",
      title: "MP4 prêt · 11.4 MB · 75 s",
      detail: "H.264 · LUFS -14 · True Peak -1 — prêt pour audit qualité",
      produces: "render",
      status: "done",
      tone: "success",
    },
  },

  // ============================================================
  // 16 · createTask auditor
  // ============================================================
  {
    title: "Audit qualité vidéo",
    agent: "auditor",
    phase: "renders",
    inputs: [
      { kind: "artifact-video" },
      { kind: "auditor-checks" },
      { kind: "output-spec" },
    ],
    output: {
      icon: "lucide:cpu",
      title: "Task audit lancée",
      detail: "Scoring qualité · ~ 5 s",
      produces: "task",
      status: "running",
      tone: "cyan",
    },
  },

  // ============================================================
  // 17 · completeTask audit + msg "Contrôle qualité" + phaseChange delivery
  // ============================================================
  {
    title: "Résultat audit · handoff copywriter",
    agent: "auditor",
    phase: "delivery",
    inputs: [
      { kind: "artifact-video" },
      { kind: "auditor-checks" },
    ],
    output: {
      icon: "lucide:shield-check",
      title: "Score 9.2 / 10 · aucun flag critique",
      detail: "Hook 1s ✓ · LUFS -14 ✓ · Safe zone ✓ · Cadence optimale ✓",
      produces: "phase-change",
      status: "done",
      tone: "success",
    },
  },

  // ============================================================
  // 18 · createTask meta generation
  // ============================================================
  {
    title: "Génération metadata · caption + hashtags",
    agent: "copywriter",
    phase: "delivery",
    inputs: [
      { kind: "artifact-script" },
      { kind: "output-spec" },
      { kind: "preferred-ctas" },
      { kind: "words-to-use" },
      { kind: "words-to-avoid" },
      { kind: "signature-phrases" },
      { kind: "languages" },
      { kind: "platform-limits" },
    ],
    output: {
      icon: "lucide:cpu",
      title: "Task metadata lancée",
      detail: "Copywriter · ~ 20 s",
      produces: "task",
      status: "running",
      tone: "cyan",
    },
  },

  // ============================================================
  // 19 · completeTask meta + msg "Metadata générée" + actions
  // ============================================================
  {
    title: "Metadata livrée · éditable",
    agent: "copywriter",
    phase: "delivery",
    inputs: [
      { kind: "custom", icon: "lucide:hash", label: "Mix hashtags", value: "trending + niche", sub: "goetheb1 · deutschexam · allemand · examen · bourse · cameroun · langue · ia" },
    ],
    output: {
      icon: "lucide:file-badge",
      title: "Caption + 8 hashtags + CTA",
      detail: "« Tu apprends 20 mots d'allemand et t'en retiens 3 ? Le problème n'est pas ta mémoire — c'est ta méthode. »",
      produces: "metadata",
      status: "waiting-user",
      tone: "warning",
    },
  },

  // ============================================================
  // 20 · msg "Bundle prêt" + actions finales
  // ============================================================
  {
    title: "Packaging final · bundle téléchargeable",
    agent: "orchestrator",
    phase: "delivery",
    inputs: [
      { kind: "artifact-video" },
      { kind: "custom", icon: "lucide:file-text", label: "metadata.json", value: "caption + hashtags", sub: "Généré à l'étape précédente" },
      { kind: "custom", icon: "lucide:image", label: "thumbnail.jpg", value: "Poster auto scene 1", sub: "84 KB" },
      { kind: "custom", icon: "lucide:file-warning", label: "attribution.txt", value: "0 asset avec attribution", tone: "success" },
    ],
    output: {
      icon: "lucide:package-check",
      title: "Bundle 11.5 MB · $0.104 · 5 min 03 s",
      detail: "video.mp4 (75s) + thumbnail.jpg + caption.txt + metadata.json + attribution.txt",
      produces: "metadata",
      status: "waiting-user",
      tone: "success",
    },
  },
];

/** Retourne la meta du step courant, ou la dernière si dépassé */
export function getStepMeta(index: number): StepMeta | null {
  if (index < 0) return null;
  return STEP_META[Math.min(index, STEP_META.length - 1)] || null;
}

/**
 * Renvoie les phases applicables selon le format de sortie.
 *  - video       : tout (voice + music + sfx + motion + renders)
 *  - slide/carousel : pas de voice/music/sfx (silencieux), garde motion
 *  - image       : pas de voice/music/sfx/motion, garde discovery + renders + delivery
 */
export type PhaseId = "discovery" | "voice" | "music" | "sfx" | "motion" | "renders" | "delivery";

export function getApplicablePhases(format: string | undefined): PhaseId[] {
  switch (format) {
    case "video":
    case "reel":
    case "story":
      return ["discovery", "voice", "music", "sfx", "motion", "renders", "delivery"];
    case "slide":
    case "carousel":
      return ["discovery", "motion", "renders", "delivery"];
    case "image":
      return ["discovery", "renders", "delivery"];
    default:
      return ["discovery", "voice", "music", "sfx", "motion", "renders", "delivery"];
  }
}

/**
 * Indique si le step à l'index donné doit être exécuté ou skippé,
 * selon le format de sortie.
 */
export function isStepApplicable(stepIndex: number, format: string | undefined): boolean {
  const meta = STEP_META[stepIndex];
  if (!meta) return true;
  return getApplicablePhases(format).includes(meta.phase);
}
