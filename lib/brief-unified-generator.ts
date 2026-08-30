// Génère le brief UNIFIÉ (step1 + step2 + step3?) en un seul appel LLM.
// Remplace l'ancien flux séquentiel step1 → step2.

import { callLLM, extractYamlFromResponse } from "@/lib/ai/llm-client";
import { buildUnifiedPrompt } from "@/lib/brief-unified-prompt-builder";
import { parseBriefUnifiedYaml, type UnifiedBriefParsed } from "@/lib/brief-parser";
import type { Platform, OutputFormat } from "@/lib/fixtures/briefs";
import type { Project } from "@/lib/fixtures/projects";
import type { ModelDef } from "@/lib/store/settings";

export interface GenerateUnifiedResult extends UnifiedBriefParsed {
  costUsd?: number;
  durationMs?: number;
  modelId: string;
}

export async function generateBriefUnified(args: {
  idea: string;
  platform: Platform;
  format: OutputFormat;
  language: string;
  project: Project;
  model: ModelDef;
  signal?: AbortSignal;
}): Promise<GenerateUnifiedResult> {
  const { idea, platform, format, language, project, model, signal } = args;

  const { systemPrompt, userMessage, kind } = buildUnifiedPrompt({
    platform,
    format,
    language,
    idea,
    project,
  });

  const response = await callLLM({
    modelId: model.id,
    systemPrompt,
    userMessage,
    temperature: 0.7,
    maxTokens: 6000, // plus large : on produit 3 blocs
    signal,
  });

  const yaml = extractYamlFromResponse(response.text);
  const parsed = parseBriefUnifiedYaml(yaml, kind);

  return {
    ...parsed,
    costUsd: response.costUsd,
    durationMs: response.durationMs,
    modelId: model.id,
  };
}
