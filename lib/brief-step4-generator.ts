// Génère l'étape 4 (voix off) d'un brief à partir de l'étape 3 (art oratoire).
// Encapsule : conversion annotations → prompt Gemini + appel TTS + wrap WAV.

import { callGeminiTTS, estimateTTSCost } from "@/lib/ai/tts-client";
import { convertArtOratoireToGeminiPrompt } from "@/lib/tts-annotation-converter";
import type { Brief, BriefStep4 } from "@/lib/fixtures/briefs";

export interface GenerateStep4Args {
  brief: Brief;
  voiceName: string;
  modelId?: string;                // défaut "gemini-2.5-flash-preview-tts"
  signal?: AbortSignal;
}

export interface GenerateStep4Result {
  step4: BriefStep4;
  warnings: string[];              // annotations non transposables fidèlement
}

const DEFAULT_TTS_MODEL = "gemini-2.5-flash-preview-tts";

export async function generateStep4(args: GenerateStep4Args): Promise<GenerateStep4Result> {
  const { brief, voiceName, modelId = DEFAULT_TTS_MODEL, signal } = args;

  // Prérequis : step3 (art oratoire) doit exister ou fallback sur step2.fullText
  const step3 = brief.step3;
  const step2 = brief.step2;
  if (!step3 && (!step2 || step2.kind !== "spoken" || !step2.fullText)) {
    throw new Error(
      "Étape 4 impossible : ni art oratoire (step3) ni script parlé (step2.fullText) disponibles"
    );
  }

  // Si step3 absent, on construit un pseudo-step3 minimal depuis step2 pour bénéficier du convertisseur
  const effectiveStep3 = step3 ?? {
    annotatedText: step2!.fullText ?? "",
    deliveryTips: step2!.deliveryNotes ?? [],
    language: brief.language,
    generatedAt: new Date().toISOString(),
    targetWpm: step2!.wordsPerMinute,
  };

  const conv = convertArtOratoireToGeminiPrompt(effectiveStep3);

  const ttsResult = await callGeminiTTS({
    modelId,
    voiceName,
    promptText: conv.styledPrompt,
    signal,
  });

  const costUsd = estimateTTSCost(modelId, ttsResult.estimatedDurationSec, conv.styledPrompt.length);

  const step4: BriefStep4 = {
    audioBase64: ttsResult.audioBase64Wav,
    audioMimeType: ttsResult.audioMimeType,
    sampleRate: ttsResult.sampleRate,
    voiceName,
    modelId,
    styledPromptSent: conv.styledPrompt,
    estimatedDurationSec: ttsResult.estimatedDurationSec,
    costUsd,
    durationMs: ttsResult.durationMs,
    generatedAt: new Date().toISOString(),
  };

  return { step4, warnings: conv.warnings };
}
