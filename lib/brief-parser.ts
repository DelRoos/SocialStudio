import { load as yamlLoad } from "js-yaml";
import type {
  BriefStep1,
  BriefStep2,
  BriefStep3,
  BriefOutput,
  Platform,
  OutputFormat,
  ScriptKind,
  ScriptSlide,
  ScriptSection,
  ArtoratoirePronunciation,
} from "@/lib/fixtures/briefs";

export class BriefYamlError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BriefYamlError";
  }
}

const VALID_PLATFORMS: Platform[] = [
  "tiktok", "instagram", "linkedin", "facebook", "whatsapp",
  "youtube", "x", "threads", "snapchat", "bluesky",
];
const VALID_FORMATS: OutputFormat[] = [
  "video", "slide", "image", "carousel", "story", "reel", "pdf",
];

export function parseBriefStep1Yaml(raw: string): BriefStep1 {
  const stripped = raw.trim().replace(/^```(?:yaml|yml)?\s*\n/i, "").replace(/\n```\s*$/, "");
  let parsed: unknown;
  try {
    parsed = yamlLoad(stripped);
  } catch (e) {
    throw new BriefYamlError(`YAML invalide : ${e instanceof Error ? e.message : String(e)}`);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new BriefYamlError("Le YAML doit contenir un objet à la racine.");
  }
  const root = parsed as Record<string, unknown>;

  const title = str(root.title);
  const description = str(root.description);
  if (!title) throw new BriefYamlError("Champ manquant : title");
  if (!description) throw new BriefYamlError("Champ manquant : description");

  return {
    title,
    description,
    targetAudience: str(root.targetAudience) || "",
    keyMessages: strArray(root.keyMessages),
    callToAction: str(root.callToAction) || "",
    language: str(root.language) || "fr",
    hashtags: parseHashtags(root.hashtags),
    outputs: parseOutputs(root.outputs),
    researchNotes: str(root.researchNotes) || undefined,
    generatedAt: new Date().toISOString(),
  };
}

function parseHashtags(value: unknown): Record<string, string[]> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, string[]> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    const clean = strArray(val).map((h) => (h.startsWith("#") ? h : `#${h}`));
    if (clean.length > 0) out[key] = clean;
  }
  return out;
}

function parseOutputs(value: unknown): BriefOutput[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v))
    .map((row): BriefOutput | null => {
      const platform = str(row.platform).toLowerCase() as Platform;
      const format = str(row.format).toLowerCase() as OutputFormat;
      if (!VALID_PLATFORMS.includes(platform)) return null;
      if (!VALID_FORMATS.includes(format)) return null;
      const out: BriefOutput = { platform, format };
      if (typeof row.duration === "number") out.duration = row.duration;
      if (typeof row.slides === "number") out.slides = row.slides;
      const dim = row.dimensions;
      if (dim && typeof dim === "object" && !Array.isArray(dim)) {
        const d = dim as Record<string, unknown>;
        if (typeof d.width === "number" && typeof d.height === "number") {
          out.dimensions = { width: d.width, height: d.height };
        }
      }
      const ori = str(row.orientation).toLowerCase();
      if (ori === "portrait" || ori === "landscape" || ori === "square") out.orientation = ori;
      const notes = str(row.notes);
      if (notes) out.notes = notes;
      return out;
    })
    .filter((o): o is BriefOutput => o !== null);
}

// ═══════════════════════════════════════════════════════════════════════
// Parser Étape 2 — Script (YAML → BriefStep2)
// ═══════════════════════════════════════════════════════════════════════

const VALID_SCRIPT_KINDS: ScriptKind[] = ["spoken", "slides", "caption", "written"];

export function parseBriefStep2Yaml(raw: string, expectedKind?: ScriptKind): BriefStep2 {
  const stripped = raw.trim().replace(/^```(?:yaml|yml)?\s*\n/i, "").replace(/\n```\s*$/, "");
  let parsed: unknown;
  try {
    parsed = yamlLoad(stripped);
  } catch (e) {
    throw new BriefYamlError(`YAML invalide : ${e instanceof Error ? e.message : String(e)}`);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new BriefYamlError("Le YAML doit contenir un objet à la racine.");
  }
  const root = parsed as Record<string, unknown>;

  const kindRaw = str(root.kind).toLowerCase() as ScriptKind;
  if (!VALID_SCRIPT_KINDS.includes(kindRaw)) {
    throw new BriefYamlError(`kind manquant ou invalide (attendu : ${VALID_SCRIPT_KINDS.join(" | ")})`);
  }
  if (expectedKind && kindRaw !== expectedKind) {
    throw new BriefYamlError(`kind reçu "${kindRaw}" ≠ kind attendu "${expectedKind}"`);
  }

  const step2: BriefStep2 = {
    kind: kindRaw,
    language: str(root.language) || "fr",
    generatedAt: new Date().toISOString(),
  };

  const tone = str(root.tone);
  if (tone) step2.tone = tone;

  if (kindRaw === "spoken") {
    const hook = str(root.hook);
    if (hook) step2.hook = hook;
    step2.body = strArray(root.body);
    const cta = str(root.spokenCta);
    if (cta) step2.spokenCta = cta;
    const fullText = str(root.fullText);
    if (fullText) step2.fullText = fullText;
    if (typeof root.estimatedDurationSec === "number") step2.estimatedDurationSec = root.estimatedDurationSec;
    if (typeof root.wordCount === "number") step2.wordCount = root.wordCount;
    if (typeof root.wordsPerMinute === "number") step2.wordsPerMinute = root.wordsPerMinute;
    step2.deliveryNotes = strArray(root.deliveryNotes);
  } else if (kindRaw === "slides") {
    const cover = str(root.coverHeadline);
    if (cover) step2.coverHeadline = cover;
    step2.slides = parseSlides(root.slides);
  } else if (kindRaw === "caption") {
    const overlay = str(root.overlayText);
    if (overlay) step2.overlayText = overlay;
    const caption = str(root.caption);
    if (caption) step2.caption = caption;
  } else if (kindRaw === "written") {
    const intro = str(root.introduction);
    if (intro) step2.introduction = intro;
    step2.sections = parseSections(root.sections);
    const conclusion = str(root.conclusion);
    if (conclusion) step2.conclusion = conclusion;
  }

  return step2;
}

function parseSlides(value: unknown): ScriptSlide[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v))
    .map((row, idx): ScriptSlide | null => {
      const headline = str(row.headline);
      const body = str(row.body);
      if (!headline && !body) return null;
      const s: ScriptSlide = {
        index: typeof row.index === "number" ? row.index : idx + 1,
        headline,
        body,
      };
      const cta = str(row.cta);
      if (cta) s.cta = cta;
      return s;
    })
    .filter((s): s is ScriptSlide => s !== null);
}

function parseSections(value: unknown): ScriptSection[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v))
    .map((row): ScriptSection | null => {
      const title = str(row.title);
      const content = str(row.content);
      if (!title && !content) return null;
      return { title, content };
    })
    .filter((s): s is ScriptSection => s !== null);
}

// ═══════════════════════════════════════════════════════════════════════
// Parser Étape 3 — Art oratoire (YAML → BriefStep3)
// ═══════════════════════════════════════════════════════════════════════

export function parseBriefStep3Yaml(raw: string): BriefStep3 {
  const stripped = raw.trim().replace(/^```(?:yaml|yml)?\s*\n/i, "").replace(/\n```\s*$/, "");
  let parsed: unknown;
  try {
    parsed = yamlLoad(stripped);
  } catch (e) {
    throw new BriefYamlError(`YAML invalide : ${e instanceof Error ? e.message : String(e)}`);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new BriefYamlError("Le YAML doit contenir un objet à la racine.");
  }
  return parseStep3Object(parsed as Record<string, unknown>, "fr");
}

function parseStep3Object(root: Record<string, unknown>, defaultLang: string): BriefStep3 {
  const step3: BriefStep3 = {
    annotatedText: str(root.annotatedText),
    deliveryTips: strArray(root.deliveryTips),
    language: str(root.language) || defaultLang,
    generatedAt: new Date().toISOString(),
  };
  const pron = parsePronunciationNotes(root.pronunciationNotes);
  if (pron.length > 0) step3.pronunciationNotes = pron;
  const mem = strArray(root.memorabilityDevices);
  if (mem.length > 0) step3.memorabilityDevices = mem;
  if (typeof root.targetWpm === "number") step3.targetWpm = root.targetWpm;
  return step3;
}

function parsePronunciationNotes(value: unknown): ArtoratoirePronunciation[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v))
    .map((row): ArtoratoirePronunciation | null => {
      const word = str(row.word);
      const note = str(row.note);
      if (!word || !note) return null;
      return { word, note };
    })
    .filter((p): p is ArtoratoirePronunciation => p !== null);
}

// ═══════════════════════════════════════════════════════════════════════
// Parser UNIFIÉ (YAML avec { brief, script, art? }) → { step1, step2, step3? }
// ═══════════════════════════════════════════════════════════════════════

export interface UnifiedBriefParsed {
  step1: BriefStep1;
  step2: BriefStep2;
  step3?: BriefStep3;
}

export function parseBriefUnifiedYaml(raw: string, expectedKind?: ScriptKind): UnifiedBriefParsed {
  const stripped = raw.trim().replace(/^```(?:yaml|yml)?\s*\n/i, "").replace(/\n```\s*$/, "");
  let parsed: unknown;
  try {
    parsed = yamlLoad(stripped);
  } catch (e) {
    throw new BriefYamlError(`YAML invalide : ${e instanceof Error ? e.message : String(e)}`);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new BriefYamlError("Le YAML doit contenir un objet à la racine.");
  }
  const root = parsed as Record<string, unknown>;

  // Sous-bloc "brief"
  const briefRaw = root.brief;
  if (!briefRaw || typeof briefRaw !== "object" || Array.isArray(briefRaw)) {
    throw new BriefYamlError("Sous-bloc « brief » manquant dans le YAML unifié");
  }
  const briefObj = briefRaw as Record<string, unknown>;
  const title = str(briefObj.title);
  const description = str(briefObj.description);
  if (!title) throw new BriefYamlError("brief.title manquant");
  if (!description) throw new BriefYamlError("brief.description manquant");

  const step1: BriefStep1 = {
    title,
    description,
    targetAudience: str(briefObj.targetAudience) || "",
    keyMessages: strArray(briefObj.keyMessages),
    callToAction: str(briefObj.callToAction) || "",
    language: str(briefObj.language) || str(root.language) || "fr",
    hashtags: parseHashtags(briefObj.hashtags),
    outputs: parseOutputs(briefObj.outputs),
    researchNotes: str(briefObj.researchNotes) || undefined,
    generatedAt: new Date().toISOString(),
  };

  // Sous-bloc "script"
  const scriptRaw = root.script;
  if (!scriptRaw || typeof scriptRaw !== "object" || Array.isArray(scriptRaw)) {
    throw new BriefYamlError("Sous-bloc « script » manquant dans le YAML unifié");
  }
  const scriptObj = scriptRaw as Record<string, unknown>;
  const kindRaw = str(scriptObj.kind).toLowerCase() as ScriptKind;
  if (!VALID_SCRIPT_KINDS.includes(kindRaw)) {
    throw new BriefYamlError(`script.kind manquant ou invalide (attendu : ${VALID_SCRIPT_KINDS.join(" | ")})`);
  }
  if (expectedKind && kindRaw !== expectedKind) {
    throw new BriefYamlError(`script.kind reçu "${kindRaw}" ≠ kind attendu "${expectedKind}"`);
  }
  const step2 = parseStep2Object(scriptObj, kindRaw, step1.language);

  // Sous-bloc "art" (optionnel — présent uniquement si kind = spoken)
  let step3: BriefStep3 | undefined;
  const artRaw = root.art;
  if (artRaw && typeof artRaw === "object" && !Array.isArray(artRaw)) {
    step3 = parseStep3Object(artRaw as Record<string, unknown>, step1.language);
  }

  return { step1, step2, step3 };
}

// Extrait la partie parsing de step2 pour réutilisation
function parseStep2Object(root: Record<string, unknown>, kind: ScriptKind, defaultLang: string): BriefStep2 {
  const step2: BriefStep2 = {
    kind,
    language: str(root.language) || defaultLang,
    generatedAt: new Date().toISOString(),
  };
  const tone = str(root.tone);
  if (tone) step2.tone = tone;
  if (kind === "spoken") {
    const hook = str(root.hook);
    if (hook) step2.hook = hook;
    step2.body = strArray(root.body);
    const cta = str(root.spokenCta);
    if (cta) step2.spokenCta = cta;
    const fullText = str(root.fullText);
    if (fullText) step2.fullText = fullText;
    if (typeof root.estimatedDurationSec === "number") step2.estimatedDurationSec = root.estimatedDurationSec;
    if (typeof root.wordCount === "number") step2.wordCount = root.wordCount;
    if (typeof root.wordsPerMinute === "number") step2.wordsPerMinute = root.wordsPerMinute;
    step2.deliveryNotes = strArray(root.deliveryNotes);
  } else if (kind === "slides") {
    const cover = str(root.coverHeadline);
    if (cover) step2.coverHeadline = cover;
    step2.slides = parseSlides(root.slides);
  } else if (kind === "caption") {
    const overlay = str(root.overlayText);
    if (overlay) step2.overlayText = overlay;
    const caption = str(root.caption);
    if (caption) step2.caption = caption;
  } else if (kind === "written") {
    const intro = str(root.introduction);
    if (intro) step2.introduction = intro;
    step2.sections = parseSections(root.sections);
    const conclusion = str(root.conclusion);
    if (conclusion) step2.conclusion = conclusion;
  }
  return step2;
}

// ═══════════════════════════════════════════════════════════════════════
// Parser d'un sous-bloc unifié (envoyé par le chat quand il modifie 1 seul bloc)
// ═══════════════════════════════════════════════════════════════════════

export type UnifiedSubBlock =
  | { key: "brief"; step1: BriefStep1 }
  | { key: "script"; step2: BriefStep2 }
  | { key: "art"; step3: BriefStep3 };

export function parseUnifiedSubBlockYaml(
  raw: string,
  currentLang: string,
  scriptKindIfNeeded?: ScriptKind
): UnifiedSubBlock {
  const stripped = raw.trim().replace(/^```(?:yaml|yml)?\s*\n/i, "").replace(/\n```\s*$/, "");
  let parsed: unknown;
  try {
    parsed = yamlLoad(stripped);
  } catch (e) {
    throw new BriefYamlError(`YAML invalide : ${e instanceof Error ? e.message : String(e)}`);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new BriefYamlError("Le YAML doit contenir un objet à la racine.");
  }
  const root = parsed as Record<string, unknown>;

  if (root.brief && typeof root.brief === "object" && !Array.isArray(root.brief)) {
    const b = root.brief as Record<string, unknown>;
    const title = str(b.title);
    const description = str(b.description);
    if (!title || !description) throw new BriefYamlError("brief.title ou brief.description manquant");
    return {
      key: "brief",
      step1: {
        title,
        description,
        targetAudience: str(b.targetAudience) || "",
        keyMessages: strArray(b.keyMessages),
        callToAction: str(b.callToAction) || "",
        language: str(b.language) || currentLang,
        hashtags: parseHashtags(b.hashtags),
        outputs: parseOutputs(b.outputs),
        researchNotes: str(b.researchNotes) || undefined,
        generatedAt: new Date().toISOString(),
      },
    };
  }
  if (root.script && typeof root.script === "object" && !Array.isArray(root.script)) {
    const s = root.script as Record<string, unknown>;
    const kindRaw = (str(s.kind).toLowerCase() || scriptKindIfNeeded) as ScriptKind;
    if (!VALID_SCRIPT_KINDS.includes(kindRaw)) {
      throw new BriefYamlError(`script.kind manquant ou invalide`);
    }
    return { key: "script", step2: parseStep2Object(s, kindRaw, currentLang) };
  }
  if (root.art && typeof root.art === "object" && !Array.isArray(root.art)) {
    return {
      key: "art",
      step3: parseStep3Object(root.art as Record<string, unknown>, currentLang),
    };
  }
  throw new BriefYamlError("Le YAML doit contenir un sous-bloc « brief », « script » ou « art »");
}

function str(v: unknown): string {
  if (typeof v === "string") return v.trim();
  if (v == null) return "";
  return String(v).trim();
}

function strArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is string => typeof x === "string" && x.trim().length > 0).map((s) => s.trim());
}
