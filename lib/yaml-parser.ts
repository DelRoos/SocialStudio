// Parser YAML → ParsedDescription / ParsedDesign
// L'IA externe (Cursor/Claude/GPT) génère un YAML strict conforme au
// template des prompts. Ici on ne fait qu'un yaml.load + validation légère.

import { load as yamlLoad } from "js-yaml";
import type { ParsedDescription, ParsedDesign, Persona, Objection } from "@/lib/fixtures/projects";

export class YamlParseError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = "YamlParseError";
  }
}

function loadYaml(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  if (!trimmed) throw new YamlParseError("Contenu vide");

  // Strip un éventuel bloc ```yaml ... ``` que l'IA aurait laissé
  const stripped = trimmed
    .replace(/^```(?:yaml|yml)?\s*\n/i, "")
    .replace(/\n```\s*$/i, "")
    .trim();

  let parsed: unknown;
  try {
    parsed = yamlLoad(stripped);
  } catch (e) {
    throw new YamlParseError(`YAML invalide : ${(e as Error).message}`, e);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new YamlParseError("Le YAML doit être un objet racine avec des clés au top level.");
  }
  return parsed as Record<string, unknown>;
}

/* ==========================================================================
   Helpers de coercion — sanitize les valeurs incertaines venues du LLM
   ========================================================================== */

function asString(v: unknown): string | undefined {
  if (typeof v === "string") {
    const s = v.trim();
    if (!s || s === "(à préciser)" || s === "_(à préciser)_") return undefined;
    return s;
  }
  return undefined;
}

function asStringArray(v: unknown): string[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out = v
    .map((item) => (typeof item === "string" ? item.trim() : String(item ?? "").trim()))
    .filter((s) => s && s !== "(à préciser)");
  return out.length ? out : undefined;
}

function asRecord(v: unknown): Record<string, string> | undefined {
  if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;
  const out: Record<string, string> = {};
  for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
    const s = asString(val);
    if (s) out[k] = s;
  }
  return Object.keys(out).length ? out : undefined;
}

function asPersonas(v: unknown): Persona[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out: Persona[] = [];
  for (const item of v) {
    if (!item || typeof item !== "object") continue;
    const name = asString((item as any).name);
    const description = asString((item as any).description);
    if (name && description) out.push({ name, description });
  }
  return out.length ? out : undefined;
}

function asObjections(v: unknown): Objection[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out: Objection[] = [];
  for (const item of v) {
    if (!item || typeof item !== "object") continue;
    const objection = asString((item as any).objection);
    const counter = asString((item as any).counter);
    if (objection) out.push({ objection, counter });
  }
  return out.length ? out : undefined;
}

/* ==========================================================================
   DESCRIPTION
   ========================================================================== */

export function parseDescriptionYaml(raw: string, filename: string): ParsedDescription {
  const y = loadYaml(raw);
  return {
    pitch: asString(y.pitch),
    mission: asString(y.mission),
    problem: asString(y.problem),
    positioning: asString(y.positioning),
    targetAudience: asString(y.targetAudience),
    personas: asPersonas(y.personas),
    toneOfVoice: asString(y.toneOfVoice),
    toneReferences: asString(y.toneReferences),
    targetEmotions: asStringArray(y.targetEmotions),
    rationalBenefits: asStringArray(y.rationalBenefits),
    emotionalBenefits: asStringArray(y.emotionalBenefits),
    keyFeatures: asStringArray(y.keyFeatures),
    uniqueSellingPoints: asStringArray(y.uniqueSellingPoints),
    socialProof: asStringArray(y.socialProof),
    objections: asObjections(y.objections),
    preferredCTAs: asStringArray(y.preferredCTAs),
    originStory: asString(y.originStory),
    competitors: asStringArray(y.competitors),
    wordsToUse: asStringArray(y.wordsToUse),
    wordsToAvoid: asStringArray(y.wordsToAvoid),
    businessModel: asString(y.businessModel),
    languages: asStringArray(y.languages),
    markets: asStringArray(y.markets),
    signaturePhrases: asStringArray(y.signaturePhrases),
    briefContext: asString(y.briefContext),
    filename,
    raw,
  };
}

/* ==========================================================================
   DESIGN
   ========================================================================== */

function asFonts(v: unknown): ParsedDesign["fonts"] {
  if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;
  const o = v as Record<string, unknown>;
  const heading = asString(o.heading);
  const body = asString(o.body);
  const mono = asString(o.mono);
  if (!heading && !body && !mono) return undefined;
  return { heading, body, mono };
}

function asTypographyScale(v: unknown): ParsedDesign["typographyScale"] {
  if (!Array.isArray(v)) return undefined;
  const out: NonNullable<ParsedDesign["typographyScale"]> = [];
  for (const item of v) {
    if (!item || typeof item !== "object") continue;
    const name = asString((item as any).name);
    if (!name) continue;
    out.push({
      name,
      size: asString((item as any).size),
      weight: asString((item as any).weight),
      lineHeight: asString((item as any).lineHeight),
    });
  }
  return out.length ? out : undefined;
}

function asMotionTokens(v: unknown): ParsedDesign["motionTokens"] {
  if (!Array.isArray(v)) return undefined;
  const out: NonNullable<ParsedDesign["motionTokens"]> = [];
  for (const item of v) {
    if (!item || typeof item !== "object") continue;
    const name = asString((item as any).name);
    const value = asString((item as any).value);
    if (name && value) out.push({ name, value });
  }
  return out.length ? out : undefined;
}

export function parseDesignYaml(raw: string, filename: string): ParsedDesign {
  const y = loadYaml(raw);
  return {
    colors: asRecord(y.colors),
    fonts: asFonts(y.fonts),
    typographyScale: asTypographyScale(y.typographyScale),
    spacing: asRecord(y.spacing),
    radius: asRecord(y.radius),
    shadows: asRecord(y.shadows),
    borders: asRecord(y.borders),
    motion: asString(y.motion),
    motionTokens: asMotionTokens(y.motionTokens),
    breakpoints: asRecord(y.breakpoints),
    iconLibrary: asString(y.iconLibrary),
    components: asStringArray(y.components),
    filename,
    raw,
  };
}
