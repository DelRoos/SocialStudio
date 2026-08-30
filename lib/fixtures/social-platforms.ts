import type { SocialPlatformId } from "@/lib/fixtures/projects";
import type { OutputFormat } from "@/lib/fixtures/briefs";

export type SocialPlatformDef = {
  id: SocialPlatformId;
  name: string;
  icon: string; // Iconify icon (simple-icons:*)
  color: string; // brand hex
  placeholder: string; // handle placeholder
  urlPrefix?: string; // pour construire un lien depuis le handle
  formats: OutputFormat[]; // formats de sortie supportés par la plateforme
};

export const SOCIAL_PLATFORMS: SocialPlatformDef[] = [
  { id: "tiktok",    name: "TikTok",       icon: "simple-icons:tiktok",    color: "#FF0050", placeholder: "@deutschexam",             urlPrefix: "https://tiktok.com/",         formats: ["video", "image"] },
  { id: "instagram", name: "Instagram",    icon: "simple-icons:instagram", color: "#E4405F", placeholder: "@deutschexam",             urlPrefix: "https://instagram.com/",      formats: ["reel", "carousel", "story", "image"] },
  { id: "linkedin",  name: "LinkedIn",     icon: "simple-icons:linkedin",  color: "#0A66C2", placeholder: "company/deutsch-exam",     urlPrefix: "https://linkedin.com/",       formats: ["video", "carousel", "image", "slide"] },
  { id: "facebook",  name: "Facebook",     icon: "simple-icons:facebook",  color: "#1877F2", placeholder: "deutschexam",              urlPrefix: "https://facebook.com/",       formats: ["video", "image", "story"] },
  { id: "whatsapp",  name: "WhatsApp",     icon: "simple-icons:whatsapp",  color: "#25D366", placeholder: "+237 6XX XXX XXX",         urlPrefix: "https://wa.me/",              formats: ["image", "story", "video"] },
  { id: "youtube",   name: "YouTube",      icon: "simple-icons:youtube",   color: "#FF0000", placeholder: "@deutschexam",             urlPrefix: "https://youtube.com/",        formats: ["video", "reel"] },
  { id: "x",         name: "X (Twitter)",  icon: "simple-icons:x",         color: "#000000", placeholder: "@deutschexam",             urlPrefix: "https://x.com/",              formats: ["video", "image"] },
  { id: "threads",   name: "Threads",      icon: "simple-icons:threads",   color: "#000000", placeholder: "@deutschexam",             urlPrefix: "https://threads.net/",        formats: ["video", "image", "carousel"] },
  { id: "snapchat",  name: "Snapchat",     icon: "simple-icons:snapchat",  color: "#FFFC00", placeholder: "@deutschexam",             urlPrefix: "https://snapchat.com/add/",   formats: ["story", "video", "image"] },
  { id: "bluesky",   name: "Bluesky",      icon: "simple-icons:bluesky",   color: "#0085FF", placeholder: "@deutschexam.bsky.social", urlPrefix: "https://bsky.app/profile/",   formats: ["image", "video"] },
];

export const FORMAT_LABELS: Record<OutputFormat, string> = {
  video: "Vidéo",
  slide: "Slides",
  image: "Image",
  carousel: "Carrousel",
  story: "Story",
  reel: "Reel",
  pdf: "PDF",
};

export const FORMAT_ICONS: Record<OutputFormat, string> = {
  video: "lucide:video",
  slide: "lucide:presentation",
  image: "lucide:image",
  carousel: "lucide:layers",
  story: "lucide:circle-play",
  reel: "lucide:film",
  pdf: "lucide:file-text",
};

export function getPlatformDef(id: SocialPlatformId): SocialPlatformDef | undefined {
  return SOCIAL_PLATFORMS.find((p) => p.id === id);
}
