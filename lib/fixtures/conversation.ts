export type MessageRole = "user" | "agent" | "system";
export type ArtifactKind = "script" | "audio" | "music" | "sfx" | "finalMix" | "motion" | "render" | "metadata";

export interface ChatMessage {
  id: string;
  role: MessageRole;
  timestamp: string;
  fromAgent?: string;
  content: string;
  actions?: MessageAction[];
  artifact?: {
    kind: ArtifactKind;
    data: any;
  };
  reasoning?: string;
  tokensUsed?: number;
  // task-typed messages (progress card inline in chat)
  task?: {
    id: string;
    kind: string;
    label: string;
    eta?: string;
    status: "running" | "done" | "failed";
    progress?: number;
  };
}

export interface MessageAction {
  id: string;
  label: string;
  icon?: string;
  variant?: "primary" | "secondary" | "ghost";
}

export type Phase = "discovery" | "voice" | "music" | "sfx" | "motion" | "renders" | "delivery";

export interface BriefState {
  id: string;
  projectId: string;
  intent: string;
  currentPhase: Phase;
  activeOutputTab: string;
  outputs: BriefOutput[];
  conversation: ChatMessage[];
  assetsRequired: AssetRequirement[];
}

export interface BriefOutput {
  id: string;
  platform: string;
  format: "video" | "slide" | "image";
  duration?: number;
  slides?: number;
  aspect: string;
  status: "planned" | "in-progress" | "ready";
}

export interface AssetSuggestion {
  source: string;         // 'unsplash', 'freesound', 'undraw'...
  title: string;
  thumbnail: string;      // preview URL
  downloadUrl: string;    // direct download / open page
  license: string;
  attributionRequired?: boolean;
  attributionText?: string;
  duration_ms?: number;
  fileSize?: string;
  score?: number;         // 0-1 relevance to requirement
  overflowStrategy?: OverflowStrategy;
}
export type OverflowStrategy =
  | { kind: "trim"; targetSec: number; from: number; to: number; note: string }
  | { kind: "loop"; targetSec: number; note: string }
  | { kind: "speed"; factor: number; note: string }
  | { kind: "crop"; aspect: string; note: string }
  | { kind: "downsize"; targetRes: string; note: string }
  | { kind: "not-adapted"; reason: string; fallback?: string };

export interface AssetRequirement {
  id: string;
  kind: "music" | "sfx" | "photo" | "illustration" | "icon" | "video";
  description: string;
  targetSpecs?: {
    aspect?: string;
    minDurationS?: number;
    maxDurationS?: number;
    minResolution?: string;
    bpmRange?: [number, number];
  };
  suggestions: AssetSuggestion[]; // pre-scouted by asset-scout agent
  status: "missing" | "user-uploaded" | "scouted-pending" | "scouted-selected";
  matchedAssetId?: string;
}

// ---------------------------- Fake conversation ----------------------------
// FRESH state : conversation starts empty (user just landed from brief/new),
// orchestrator will welcome and propose. Everything advances step-by-step on user input.
export const sampleBrief: BriefState = {
  id: "brief_51_msq",
  projectId: "deutsch-exam",
  intent: "Expliquer pourquoi mes étudiants oublient le vocabulaire allemand qu'ils apprennent, et montrer la méthode Deutsch Exam pour vraiment retenir.",
  currentPhase: "discovery",
  activeOutputTab: "tiktok_video",
  outputs: [
    { id: "o1", platform: "tiktok", format: "video", duration: 75, aspect: "9:16", status: "planned" },
  ],
  assetsRequired: [
    {
      id: "a1", kind: "music",
      description: "Bed music BPM 95-115, mood éducatif enjoué, 45s min, commercial-ok",
      targetSpecs: { bpmRange: [95, 115], minDurationS: 45 },
      status: "missing",
      suggestions: [],
    },
    {
      id: "a2", kind: "sfx",
      description: "Swoosh soft <200ms pour transitions scènes",
      targetSpecs: { maxDurationS: 0.2 },
      status: "missing",
      suggestions: [],
    },
    {
      id: "a3", kind: "photo",
      description: "Portrait étudiant africain 18-25 ans, concentration, lumière naturelle",
      targetSpecs: { aspect: "9:16", minResolution: "1080x1920" },
      status: "missing",
      suggestions: [
        {
          source: "Unsplash", title: "Focused student working on laptop",
          thumbnail: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=200",
          downloadUrl: "https://unsplash.com/photos/two-women-sitting-at-a-table-1UnTLxvWuwk",
          license: "Unsplash License (free commercial)",
          attributionRequired: false,
          fileSize: "3.2 MB",
          score: 0.85,
        },
        {
          source: "Pexels", title: "Young man studying",
          thumbnail: "https://images.pexels.com/photos/4144222/pexels-photo-4144222.jpeg?w=200",
          downloadUrl: "https://www.pexels.com/photo/photo-of-woman-looking-at-laptop-4144222/",
          license: "Pexels License (free commercial)",
          attributionRequired: false,
          fileSize: "2.8 MB",
          score: 0.78,
          overflowStrategy: { kind: "crop", aspect: "9:16", note: "Photo 4:3 originale → crop centre pour 9:16" },
        },
        {
          source: "Pixabay", title: "African student portrait",
          thumbnail: "https://cdn.pixabay.com/photo/2020/07/student.jpg?w=200",
          downloadUrl: "https://pixabay.com/photos/student-african-portrait-1234/",
          license: "Pixabay Content License (free)",
          attributionRequired: false,
          fileSize: "1.9 MB",
          score: 0.92,
        },
      ],
    },
    {
      id: "a4", kind: "illustration",
      description: "Chat bubble bot conversation, vector flat, palette Deutsch Exam",
      targetSpecs: { aspect: "1:1" },
      status: "missing",
      suggestions: [
        {
          source: "unDraw", title: "Chat with AI",
          thumbnail: "https://undraw.co/illustrations/chat_bot.svg",
          downloadUrl: "https://undraw.co/search/chat",
          license: "MIT (free commercial, no attribution)",
          attributionRequired: false,
          fileSize: "42 KB (SVG)",
          score: 0.88,
        },
        {
          source: "Storyset", title: "Chat bot conversation",
          thumbnail: "https://storyset.com/preview/chat-bot.png",
          downloadUrl: "https://storyset.com/illustration/chat-bot/rafiki",
          license: "Free with attribution",
          attributionRequired: true,
          attributionText: "Illustration by Storyset",
          fileSize: "156 KB (SVG)",
          score: 0.75,
        },
      ],
    },
    {
      id: "a5", kind: "video",
      description: "B-roll : étudiant tape sur téléphone en gros plan, 3-5s",
      targetSpecs: { aspect: "9:16", minDurationS: 3, maxDurationS: 5 },
      status: "missing",
      suggestions: [
        {
          source: "Pexels Video", title: "Person using smartphone close-up",
          thumbnail: "https://videos.pexels.com/preview/typing-phone.jpg",
          downloadUrl: "https://www.pexels.com/video/close-up-of-hands-typing-on-mobile-phone-3130284/",
          license: "Pexels Video License (free commercial)",
          duration_ms: 12000,
          fileSize: "18 MB",
          score: 0.82,
          overflowStrategy: { kind: "trim", targetSec: 4, from: 2, to: 6, note: "Vidéo source 12s → trim au moment le plus expressif (2s-6s)" },
        },
        {
          source: "Coverr", title: "Student on phone in library",
          thumbnail: "https://coverr.co/preview/library-phone.jpg",
          downloadUrl: "https://coverr.co/videos/library-phone",
          license: "Coverr License (free)",
          duration_ms: 2400,
          fileSize: "6 MB",
          score: 0.68,
          overflowStrategy: { kind: "loop", targetSec: 4, note: "Vidéo 2.4s → loop 2x pour atteindre 4s (transition douce)" },
        },
        {
          source: "Mixkit", title: "Hand tapping screen slow motion",
          thumbnail: "https://mixkit.co/preview/tapping-screen.jpg",
          downloadUrl: "https://mixkit.co/free-stock-video/tapping-mobile-screen-42191/",
          license: "Mixkit License",
          duration_ms: 15000,
          fileSize: "24 MB",
          score: 0.55,
          overflowStrategy: { kind: "not-adapted", reason: "Slow motion trop artistique pour ton demo direct, aspect ratio 16:9 (need 9:16)", fallback: "Skip et remplacer par mockup animé HTML/CSS du phone tap" },
        },
      ],
    },
  ],
  conversation: [
    {
      id: "m1",
      role: "user",
      timestamp: "14:20:00",
      content: "Je veux annoncer aux étudiants B1 qu'un bot IA d'allemand est dispo 24/7 dans l'app.",
    },
    {
      id: "m2",
      role: "agent",
      fromAgent: "orchestrator",
      timestamp: "14:20:03",
      content: "Bienvenue ! Je suis l'**orchestrator**. J'ai lu ton intention et je vais coordonner les agents pour livrer tes 3 sorties (TikTok video, LinkedIn slides, Facebook video).\n\n**Étapes prévues** :\n1. 📝 Script par le scriptwriter\n2. 🎙️ Voix off + music bed (sound-designer)\n3. 🎬 Motion plan (motion-designer + asset-scout)\n4. 🎞️ Renders parallèles par plateforme\n5. 🏷️ Metadata (captions + hashtags) + livraison\n\nEnvoie « **Ok, lance le scriptwriter** » ou clique le bouton pour démarrer.",
      actions: [
        { id: "a1", label: "Ok, lance le scriptwriter", icon: "lucide:play", variant: "primary" },
        { id: "a2", label: "Ajuste le brief d'abord", icon: "lucide:pen" },
      ],
      tokensUsed: 180,
    },
  ],
};
