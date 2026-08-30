// Wrapper d'analyse — plus d'IA côté app. L'IA externe (Cursor/Claude/GPT)
// génère un YAML strict via le prompt fourni, on ne fait ici que
// yaml.parse + validation légère + petit délai pour l'UX de feedback.

import type { ParsedDescription, ParsedDesign } from "@/lib/fixtures/projects";
import { parseDescriptionYaml, parseDesignYaml, YamlParseError } from "@/lib/yaml-parser";

export type AiAnalysisStage =
  | { stage: "reading"; label: string }
  | { stage: "parsing"; label: string }
  | { stage: "validating"; label: string }
  | { stage: "done"; label: string }
  | { stage: "error"; label: string; error?: string };

export interface AiAnalysisOptions {
  onStage?: (s: AiAnalysisStage) => void;
  signal?: AbortSignal;
}

async function waitFor(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new Error("aborted"));
    });
  });
}

async function runStages(kind: "description" | "design", raw: string, opts: AiAnalysisOptions = {}) {
  const push = (s: AiAnalysisStage) => opts.onStage?.(s);
  push({ stage: "reading", label: `Lecture du YAML (${raw.length.toLocaleString()} caractères)…` });
  await waitFor(200, opts.signal);
  push({ stage: "parsing", label: "yaml.parse() en cours…" });
  await waitFor(250, opts.signal);
  push({ stage: "validating", label: `Validation du schéma ${kind === "description" ? "ParsedDescription" : "ParsedDesign"}…` });
  await waitFor(200, opts.signal);
}

export async function analyzeDescriptionWithAI(
  raw: string,
  filename: string,
  opts: AiAnalysisOptions = {}
): Promise<ParsedDescription> {
  try {
    await runStages("description", raw, opts);
    const parsed = parseDescriptionYaml(raw, filename);
    opts.onStage?.({ stage: "done", label: "YAML parsé et validé" });
    return parsed;
  } catch (e) {
    if ((e as Error).message === "aborted") throw e;
    const msg = e instanceof YamlParseError ? e.message : String(e);
    opts.onStage?.({ stage: "error", label: "Erreur de parsing YAML", error: msg });
    throw new Error(msg);
  }
}

export async function analyzeDesignWithAI(
  raw: string,
  filename: string,
  opts: AiAnalysisOptions = {}
): Promise<ParsedDesign> {
  try {
    await runStages("design", raw, opts);
    const parsed = parseDesignYaml(raw, filename);
    opts.onStage?.({ stage: "done", label: "YAML parsé et validé" });
    return parsed;
  } catch (e) {
    if ((e as Error).message === "aborted") throw e;
    const msg = e instanceof YamlParseError ? e.message : String(e);
    opts.onStage?.({ stage: "error", label: "Erreur de parsing YAML", error: msg });
    throw new Error(msg);
  }
}
