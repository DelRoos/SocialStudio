export type MediaKind = "music" | "sfx" | "voice" | "photo" | "illustration" | "icon";
export type License = "CC0" | "CC-BY" | "commercial" | "internal";

export interface MediaAsset {
  id: string;
  kind: MediaKind;
  name: string;
  filepath?: string;
  duration_ms?: number;
  bpm?: number;
  lufs?: number;
  key?: string;
  mood?: string[];
  energy?: number;
  tags: string[];
  pairs_platforms?: string[];
  license: License;
  credit?: string;
  source_url?: string;
  usage_count: number;
  last_used_at?: string;
  preview_url?: string;
  agent_note?: string;
}

export const mediaAssets: MediaAsset[] = [
  {
    id: "m_001",
    kind: "music",
    name: "bed_educ_afrobeat_98",
    duration_ms: 45000,
    bpm: 98,
    lufs: -22,
    key: "A minor",
    mood: ["educational", "positive", "afrobeat"],
    energy: 6,
    tags: ["bed", "educ", "afrobeat", "loop-ok"],
    pairs_platforms: ["tiktok", "reels"],
    license: "CC0",
    usage_count: 4,
    last_used_at: "2026-08-22",
    agent_note: "Excellent pour hooks TikTok education < 15s, mix voix Kore Vocal Smile.",
  },
  {
    id: "m_002",
    kind: "music",
    name: "hook_energetic_105bpm",
    duration_ms: 12000,
    bpm: 105,
    lufs: -18,
    key: "D minor",
    mood: ["energetic", "modern"],
    energy: 8,
    tags: ["hook", "sting", "punchy"],
    pairs_platforms: ["tiktok"],
    license: "CC-BY",
    credit: "Producer XYZ / freemusicarchive.org",
    usage_count: 2,
    last_used_at: "2026-08-15",
  },
  {
    id: "m_003",
    kind: "music",
    name: "calm_intro_pad",
    duration_ms: 20000,
    bpm: 70,
    lufs: -24,
    key: "C major",
    mood: ["calm", "warm"],
    energy: 3,
    tags: ["pad", "intro", "chill"],
    pairs_platforms: ["linkedin", "youtube"],
    license: "CC0",
    usage_count: 1,
  },
  {
    id: "s_001",
    kind: "sfx",
    name: "sfx_swoosh_soft",
    duration_ms: 180,
    tags: ["swoosh", "transition", "soft"],
    license: "CC0",
    usage_count: 12,
  },
  {
    id: "s_002",
    kind: "sfx",
    name: "sfx_pop_bright",
    duration_ms: 120,
    tags: ["pop", "ui", "bubbly"],
    license: "CC0",
    usage_count: 8,
  },
  {
    id: "s_003",
    kind: "sfx",
    name: "sfx_ding_reveal",
    duration_ms: 320,
    tags: ["ding", "reveal", "positive"],
    license: "CC0",
    usage_count: 6,
  },
  {
    id: "p_001",
    kind: "photo",
    name: "student_focus_hoodie",
    tags: ["student", "focus", "hoodie", "african"],
    license: "commercial",
    credit: "Unsplash / photographer_x",
    source_url: "https://unsplash.com/photos/xyz",
    usage_count: 3,
  },
  {
    id: "i_001",
    kind: "illustration",
    name: "chat_bot_conversation",
    tags: ["chat", "bot", "vector", "flat"],
    license: "CC0",
    credit: "unDraw",
    source_url: "https://undraw.co/illustrations/chat",
    usage_count: 5,
  },
  {
    id: "ic_001",
    kind: "icon",
    name: "graduation-cap (lucide)",
    tags: ["lucide", "graduation", "education"],
    license: "CC0",
    credit: "Lucide via Iconify",
    usage_count: 22,
  },
];

export function mediaByKind(kind: MediaKind) {
  return mediaAssets.filter((m) => m.kind === kind);
}

// Scout suggestions fake
export interface ScoutSuggestion {
  id: string;
  briefId: string;
  requirement: string;
  candidates: ScoutCandidate[];
}
export interface ScoutCandidate {
  source: string;
  title: string;
  preview_url: string;
  download_url: string;
  license: string;
  why: string;
}

export const scoutSuggestions: ScoutSuggestion[] = [
  {
    id: "scout_1",
    briefId: "brief_51_msq",
    requirement: "Illustration jeune africain concentré sur laptop, style vector flat.",
    candidates: [
      { source: "unDraw", title: "Studying illustration", preview_url: "https://undraw.co/preview/studying.png", download_url: "https://undraw.co/download/studying.svg", license: "MIT", why: "Vector flat, personnage africain, laptop scene." },
      { source: "Storyset", title: "Study time young man", preview_url: "https://storyset.com/preview/study.png", download_url: "https://storyset.com/study.svg", license: "Attribution", why: "Personnage capuche, ambiance étudiant." },
      { source: "DrawKind", title: "Man with laptop chill", preview_url: "https://drawkind.com/preview/laptop.png", download_url: "https://drawkind.com/laptop.svg", license: "Free", why: "Style plus minimal, brand-friendly." },
    ],
  },
];
