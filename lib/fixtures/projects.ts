export interface Persona {
  name: string;
  description: string;
}

export interface Objection {
  objection: string;
  counter?: string;
}

export interface ParsedDescription {
  pitch?: string;
  mission?: string;
  problem?: string;
  positioning?: string;
  targetAudience?: string;
  personas?: Persona[];
  toneOfVoice?: string;
  toneReferences?: string;
  targetEmotions?: string[];
  rationalBenefits?: string[];
  emotionalBenefits?: string[];
  keyFeatures?: string[];
  uniqueSellingPoints?: string[];
  socialProof?: string[];
  objections?: Objection[];
  preferredCTAs?: string[];
  originStory?: string;
  competitors?: string[];
  wordsToUse?: string[];
  wordsToAvoid?: string[];
  businessModel?: string;
  languages?: string[];
  markets?: string[];
  signaturePhrases?: string[];
  briefContext?: string;
  raw?: string;
  filename?: string;
}

export interface ParsedDesign {
  colors?: Record<string, string>;
  fonts?: { heading?: string; body?: string; mono?: string };
  typographyScale?: Array<{ name: string; size?: string; weight?: string; lineHeight?: string }>;
  spacing?: Record<string, string>;
  radius?: Record<string, string>;
  shadows?: Record<string, string>;
  borders?: Record<string, string>;
  motion?: string;
  motionTokens?: Array<{ name: string; value: string }>;
  breakpoints?: Record<string, string>;
  iconLibrary?: string;
  components?: string[];
  raw?: string;
  filename?: string;
}

export type AssetKind = "image" | "video" | "audio" | "other";

export interface ProjectAsset {
  id: string;
  name: string; // filename original
  displayName?: string; // nom lisible personnalisé par l'user (utilisé par l'IA)
  description?: string; // contexte fourni pour aider l'IA à choisir cet asset
  url: string; // dataURL (base64) ou URL absolue
  kind: AssetKind;
  size: number; // bytes
  mimeType: string;
  // Métadonnées auto-extraites
  dimensions?: { width: number; height: number };
  duration?: number; // secondes (video/audio)
  aspectRatio?: string; // "16:9", "1:1", "9:16"…
}

export type SocialPlatformId =
  | "tiktok"
  | "instagram"
  | "linkedin"
  | "facebook"
  | "whatsapp"
  | "youtube"
  | "x"
  | "threads"
  | "snapchat"
  | "bluesky";

export interface ProjectSocialPlatform {
  id: SocialPlatformId;
  handle?: string; // ex : @deutschexam
  url?: string; // ex : https://tiktok.com/@deutschexam
  isPrimary?: boolean; // canal prioritaire
  notes?: string; // ex : "posts 3x/sem, ton plus casual"
}

export interface Project {
  id: string;
  name: string;
  description: string;
  color: string;
  briefsCount: number;
  activeCount: number;
  lastActivity: string;
  brandTone: string;
  logoUrl?: string; // dataURL (base64) ou URL absolue
  assets?: ProjectAsset[];
  socialPlatforms?: ProjectSocialPlatform[];
  parsedDescription?: ParsedDescription;
  parsedDesign?: ParsedDesign;
  createdAt?: string; // ISO 8601, set à la création (undefined pour fixtures)
  updatedAt?: string; // ISO 8601, set à chaque modif
  archivedAt?: string; // ISO 8601, présent si le projet est archivé (soft-delete)
}

// Aucun projet pré-chargé — l'utilisateur crée les siens.
export const projects: Project[] = [];
