export type OutputFormat = "video" | "slide" | "image" | "carousel" | "story" | "reel" | "pdf";
export type Platform = "tiktok" | "linkedin" | "facebook" | "whatsapp" | "instagram" | "youtube" | "x" | "threads" | "snapchat" | "bluesky";

// Statut = étape courante du pipeline
export type BriefStatus =
  | "draft"        // rien encore, juste l'idée saisie
  | "step1"        // étape 1 générée, en attente de validation ou en cours d'édition
  | "step2"        // script rédigé
  | "step3"        // script oratoire optimisé
  | "step4"        // voix off générée
  | "motion"       // motion design décrit
  | "assets"       // assets choisis / uploadés
  | "code"         // bundle html/css/js généré
  | "tests"        // tests validés
  | "sfx"          // sfx/musique choisis
  | "final"        // fusion validée, prêt à exporter
  | "archived";

export interface BriefOutput {
  platform: Platform;
  format: OutputFormat;
  duration?: number; // secondes (video / reel / story)
  slides?: number;   // slides / carousels
  dimensions?: { width: number; height: number };
  orientation?: "portrait" | "landscape" | "square";
  notes?: string;    // conseils spécifiques plateforme (ex : "safe zone haut 12%")
}

// ═════════ Sortie de l'étape 1 (Idée → Description) — remplie par l'IA
export interface BriefStep1 {
  title: string;
  description: string;                     // description marketing complète
  targetAudience: string;                  // qui va voir ça, quel persona
  keyMessages: string[];                   // 3-5 messages clés à faire passer
  hashtags: Record<string, string[]>;      // clé = platform id, valeur = liste hashtags
  outputs: BriefOutput[];                  // specs enrichies par plateforme × format
  callToAction: string;
  language: string;                        // fr / en / de / etc
  researchNotes?: string;                  // ce que l'IA a trouvé en ligne (optionnel)
  generatedAt: string;                     // ISO 8601
  validated?: boolean;                     // user a validé cette étape
  validatedAt?: string;
}

// ═════════ Sortie de l'étape 2 (Description → Script) — remplie par l'IA
// Le script est ADAPTATIF : sa forme change selon le type de sortie.
// - spoken  : formats avec voix off (video, reel, story parlée)
// - slides  : formats multi-écrans texte (carousel, slide)
// - caption : formats image statique (image, story silencieuse)
// - written : formats longs écrits (pdf)
export type ScriptKind = "spoken" | "slides" | "caption" | "written";

export interface ScriptSlide {
  index: number;
  headline: string;
  body: string;
  cta?: string;
}
export interface ScriptSection {
  title: string;
  content: string;
}

export interface BriefStep2 {
  kind: ScriptKind;

  // ─── kind: "spoken" (voix off à lire) ───────────────
  hook?: string;                           // 3 premières secondes, punchy
  body?: string[];                         // segments/beats parlés
  spokenCta?: string;                      // CTA parlé (peut différer du CTA écrit du step1)
  fullText?: string;                       // script complet reconstitué (pour TTS)
  estimatedDurationSec?: number;           // durée estimée à la lecture
  wordCount?: number;
  wordsPerMinute?: number;                 // rythme visé (débit)
  tone?: string;                           // ex "dynamique, direct, familier"
  deliveryNotes?: string[];                // consignes rythme, pauses, intonations

  // ─── kind: "slides" (carousel/slide) ────────────────
  coverHeadline?: string;                  // slide 1 (thumbnail/accroche)
  slides?: ScriptSlide[];                  // chaque slide avec son headline + body

  // ─── kind: "caption" (image + texte overlay) ────────
  overlayText?: string;                    // texte incrusté sur l'image
  caption?: string;                        // texte du post (sous l'image)

  // ─── kind: "written" (pdf, long-form) ───────────────
  introduction?: string;
  sections?: ScriptSection[];
  conclusion?: string;

  // ─── commun ─────────────────────────────────────────
  language: string;
  generatedAt: string;
  validated?: boolean;
  validatedAt?: string;
}

// ═════════ Sortie de l'étape 3 (Art oratoire) — optimise le script pour la voix
// Uniquement pertinent quand step2.kind === "spoken"
export interface ArtoratoirePronunciation {
  word: string;
  note: string;         // ex : "se prononce prue-foung, pas pru-fung"
}

export interface BriefStep3 {
  // Script annoté (markup inline : [0.3s] pauses, **mot** insistance, ↗ montée, ↘ descente)
  annotatedText: string;
  pronunciationNotes?: ArtoratoirePronunciation[];
  deliveryTips: string[];              // conseils généraux (débit, énergie, respiration)
  memorabilityDevices?: string[];      // techniques utilisées (allitération, répétition, chute…)
  targetWpm?: number;                  // débit visé (mots/min)
  language: string;
  generatedAt: string;
  validated?: boolean;
  validatedAt?: string;
}

// ═════════ Sortie de l'étape 4 (Voix off / TTS) — audio synthétisé
// Uniquement pertinent quand step2.kind === "spoken"
export interface BriefStep4 {
  audioBase64: string;                   // WAV encodé base64 (inclut le header RIFF)
  audioMimeType: string;                 // ex "audio/wav"
  sampleRate: number;                    // ex 24000
  voiceName: string;                     // Gemini prebuilt voice, ex "Kore"
  modelId: string;                       // ex "gemini-2.5-flash-preview-tts"
  styledPromptSent: string;              // le prompt envoyé au TTS (pour transparence + debug)
  estimatedDurationSec?: number;         // durée calculée depuis la taille du blob
  playbackSpeed?: number;                // vitesse de lecture préférée (1.0 = normal, 1.25 = 25% +)
  audioPreset?: "original" | "podcast" | "warm" | "radio";  // preset de traitement audio à appliquer
  costUsd?: number;
  durationMs?: number;                   // durée de génération (network + processing)
  generatedAt: string;
  validated?: boolean;
  validatedAt?: string;
}

// ═════════ Voix Gemini prebuilt (30 voix — auto-adaptent à la langue détectée)
export interface GeminiVoice {
  name: string;
  gender: "male" | "female" | "neutral";
  tone: string;             // ex "warm", "energetic", "calm", "authoritative"
  bestFor?: string;         // suggestion d'usage
}

export const GEMINI_TTS_VOICES: GeminiVoice[] = [
  { name: "Zephyr",         gender: "female",  tone: "bright, cheerful",             bestFor: "édito, lifestyle" },
  { name: "Puck",           gender: "male",    tone: "upbeat, playful",              bestFor: "storytelling ludique" },
  { name: "Charon",         gender: "male",    tone: "deep, informative",            bestFor: "docu, éducation" },
  { name: "Kore",           gender: "female",  tone: "firm, professional",           bestFor: "corporate, LinkedIn" },
  { name: "Fenrir",         gender: "male",    tone: "excitable, dynamic",           bestFor: "hooks courts, action" },
  { name: "Leda",           gender: "female",  tone: "youthful, energetic",          bestFor: "TikTok, jeune public" },
  { name: "Orus",           gender: "male",    tone: "firm, grounded",               bestFor: "conseil, expertise" },
  { name: "Aoede",          gender: "female",  tone: "breezy, warm",                 bestFor: "wellness, lifestyle" },
  { name: "Callirrhoe",     gender: "female",  tone: "easy-going, natural" },
  { name: "Autonoe",        gender: "female",  tone: "bright, articulate" },
  { name: "Enceladus",      gender: "male",    tone: "breathy, intimate",            bestFor: "narration, whisper" },
  { name: "Iapetus",        gender: "male",    tone: "clear, neutral" },
  { name: "Umbriel",        gender: "male",    tone: "easy-going, casual" },
  { name: "Algieba",        gender: "male",    tone: "smooth, calm" },
  { name: "Despina",        gender: "female",  tone: "smooth, confident" },
  { name: "Erinome",        gender: "female",  tone: "clear, precise" },
  { name: "Algenib",        gender: "male",    tone: "gravelly, distinctive" },
  { name: "Rasalgethi",     gender: "male",    tone: "informative, authoritative" },
  { name: "Laomedeia",      gender: "female",  tone: "upbeat, sunny" },
  { name: "Achernar",       gender: "female",  tone: "soft, gentle" },
  { name: "Alnilam",        gender: "male",    tone: "firm, direct" },
  { name: "Schedar",        gender: "male",    tone: "even, measured" },
  { name: "Gacrux",         gender: "female",  tone: "mature, seasoned" },
  { name: "Pulcherrima",    gender: "female",  tone: "forward, engaging" },
  { name: "Achird",         gender: "male",    tone: "friendly, approachable" },
  { name: "Zubenelgenubi",  gender: "male",    tone: "casual, laid-back" },
  { name: "Vindemiatrix",   gender: "female",  tone: "gentle, warm" },
  { name: "Sadachbia",      gender: "male",    tone: "lively, bouncy" },
  { name: "Sadaltager",     gender: "male",    tone: "knowledgeable, sober" },
  { name: "Sulafat",        gender: "female",  tone: "warm, inviting" },
];

// Détermine le kind de script à partir du format de sortie
export function getScriptKindForFormat(format: OutputFormat): ScriptKind {
  switch (format) {
    case "video":
    case "reel":
    case "story":
      return "spoken";
    case "carousel":
    case "slide":
      return "slides";
    case "image":
      return "caption";
    case "pdf":
      return "written";
    default:
      return "spoken";
  }
}

// ═════════ Message de chat de modification (persisté avec le brief)
export type BriefChatMessageRole = "user" | "assistant";
export type BriefChatMessageKind = "text" | "modification" | "error" | "pending";

export interface BriefChatMessage {
  id: string;
  role: BriefChatMessageRole;
  kind: BriefChatMessageKind;
  content: string;                         // texte libre (markdown pour "text", résumé pour "modification")
  changes?: string[];                      // liste des sections modifiées (kind = "modification")
  targetStep?: "step1" | "step2" | "step3" | "step4"; // étape ciblée par la modification (défaut = étape courante)
  costUsd?: number;
  durationMs?: number;
  modelId?: string;
  at: string;                              // ISO
}

export interface Brief {
  id: string;
  projectId: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;

  // Input utilisateur
  idea: string;
  targetPlatforms: Platform[];             // plateformes ciblées à la création
  targetFormats: OutputFormat[];           // formats voulus
  language: string;

  // État du pipeline
  status: BriefStatus;

  // Sorties des étapes (remplies au fur et à mesure)
  // Étape 1 unifiée = step1 (description) + step2 (script) + step3 (art oratoire, si spoken)
  step1?: BriefStep1;
  step2?: BriefStep2;
  step3?: BriefStep3;
  step4?: BriefStep4;   // Voix off (TTS) — uniquement si kind = spoken
  // motion, assets, code, ... viendront dans les prochaines itérations

  // Historique des messages de chat (modifs + questions)
  chatHistory?: BriefChatMessage[];
}

// Aucun brief pré-chargé — les briefs sont créés par l'utilisateur.
export const briefs: Brief[] = [];

export function briefsByProject(projectId: string) {
  return briefs.filter((b) => b.projectId === projectId);
}
export function briefById(id: string) {
  return briefs.find((b) => b.id === id);
}
