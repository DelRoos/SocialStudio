"use client";
// Client LLM multi-provider — appels directs depuis le navigateur.
//
// Providers supportés : Anthropic, OpenAI, Google Gemini, Groq, OpenRouter.
// Chaque provider a son endpoint + son format de requête/réponse.
// Aucun SDK — raw fetch pour éviter le bloat + garder le contrôle CORS.

import { BUILTIN_MODELS, getApiKey, type ModelDef } from "@/lib/store/settings";

// ═══════════════════════════════════════════════════════════════════════
// Types publics
// ═══════════════════════════════════════════════════════════════════════

export interface LLMCallOptions {
  modelId: string;
  systemPrompt?: string;
  userMessage: string;
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
}

export interface LLMResponse {
  text: string;
  modelId: string;
  inputTokens?: number;
  outputTokens?: number;
  costUsd?: number;
  durationMs: number;
  raw?: unknown;
}

export class LLMError extends Error {
  constructor(
    message: string,
    public kind: "no-key" | "no-model" | "http" | "parse" | "aborted" | "cors" | "unknown",
    public status?: number,
    public providerBody?: unknown
  ) {
    super(message);
    this.name = "LLMError";
  }
}

// ═══════════════════════════════════════════════════════════════════════
// Dispatcher public
// ═══════════════════════════════════════════════════════════════════════

export async function callLLM(options: LLMCallOptions): Promise<LLMResponse> {
  const model = BUILTIN_MODELS.find((m) => m.id === options.modelId);
  if (!model) throw new LLMError(`Modèle inconnu : ${options.modelId}`, "no-model");

  const apiKey = getApiKey(model.provider);
  if (!apiKey) {
    throw new LLMError(
      `Clé API manquante pour ${model.provider}. Configure-la dans /settings/api-keys.`,
      "no-key"
    );
  }

  const start = Date.now();
  try {
    let response: LLMResponse;
    switch (model.provider) {
      case "anthropic":
        response = await callAnthropic(model, apiKey, options);
        break;
      case "openai":
        response = await callOpenAI(model, apiKey, options);
        break;
      case "google":
        response = await callGoogle(model, apiKey, options);
        break;
      case "groq":
        response = await callOpenAICompatible(
          model,
          apiKey,
          options,
          "https://api.groq.com/openai/v1"
        );
        break;
      case "openrouter":
        response = await callOpenRouter(model, apiKey, options);
        break;
      case "xai":
        response = await callOpenAICompatible(
          model,
          apiKey,
          options,
          "https://api.x.ai/v1"
        );
        break;
      default:
        throw new LLMError(`Provider non supporté : ${model.provider}`, "unknown");
    }
    response.durationMs = Date.now() - start;
    if (
      response.inputTokens !== undefined &&
      response.outputTokens !== undefined &&
      model.costInputPerM !== undefined &&
      model.costOutputPerM !== undefined
    ) {
      response.costUsd =
        (response.inputTokens / 1_000_000) * model.costInputPerM +
        (response.outputTokens / 1_000_000) * model.costOutputPerM;
    }
    return response;
  } catch (e) {
    if (e instanceof LLMError) throw e;
    if ((e as Error).name === "AbortError") throw new LLMError("Appel annulé", "aborted");
    const msg = e instanceof Error ? e.message : String(e);
    if (/failed to fetch|network|cors/i.test(msg)) {
      throw new LLMError(`Erreur réseau ou CORS : ${msg}`, "cors");
    }
    throw new LLMError(msg, "unknown");
  }
}

// ═══════════════════════════════════════════════════════════════════════
// Adapter Anthropic
// ═══════════════════════════════════════════════════════════════════════

async function callAnthropic(
  model: ModelDef,
  apiKey: string,
  options: LLMCallOptions
): Promise<LLMResponse> {
  // Mapping id local → id API Anthropic
  const apiModelId = mapAnthropicModel(model.id);

  const body = {
    model: apiModelId,
    max_tokens: options.maxTokens ?? 4096,
    temperature: options.temperature ?? 0.7,
    ...(options.systemPrompt ? { system: options.systemPrompt } : {}),
    messages: [{ role: "user", content: options.userMessage }],
  };

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify(body),
    signal: options.signal,
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new LLMError(
      `Anthropic ${res.status} : ${extractError(json) ?? res.statusText}`,
      "http",
      res.status,
      json
    );
  }
  const text = extractAnthropicText(json);
  return {
    text,
    modelId: model.id,
    inputTokens: json?.usage?.input_tokens,
    outputTokens: json?.usage?.output_tokens,
    durationMs: 0,
    raw: json,
  };
}

function mapAnthropicModel(id: string): string {
  // Nos ids locaux → ids API officiels Anthropic (août 2026).
  const map: Record<string, string> = {
    "claude-opus-5":     "claude-opus-5-20260801",
    "claude-sonnet-5":   "claude-sonnet-5-20260801",
    "claude-fable-5":    "claude-fable-5-20260801",
    "claude-opus-4-8":   "claude-opus-4-8-20260501",
    "claude-sonnet-4-6": "claude-sonnet-4-6-20250514",
    "claude-haiku-4-5":  "claude-haiku-4-5-20251001",
    "claude-opus-4-7":   "claude-opus-4-7-20250514",
    "claude-3-5-sonnet": "claude-3-5-sonnet-20241022",
  };
  return map[id] ?? id;
}

function extractAnthropicText(json: unknown): string {
  const obj = json as { content?: Array<{ type: string; text?: string }> };
  const first = obj?.content?.find((c) => c.type === "text");
  return first?.text ?? "";
}

// ═══════════════════════════════════════════════════════════════════════
// Adapter OpenAI (et compat via Groq / autres)
// ═══════════════════════════════════════════════════════════════════════

async function callOpenAI(
  model: ModelDef,
  apiKey: string,
  options: LLMCallOptions
): Promise<LLMResponse> {
  return callOpenAICompatible(model, apiKey, options, "https://api.openai.com/v1");
}

async function callOpenAICompatible(
  model: ModelDef,
  apiKey: string,
  options: LLMCallOptions,
  baseUrl: string,
  extraHeaders: Record<string, string> = {}
): Promise<LLMResponse> {
  const messages: Array<{ role: "system" | "user"; content: string }> = [];
  if (options.systemPrompt) messages.push({ role: "system", content: options.systemPrompt });
  messages.push({ role: "user", content: options.userMessage });

  const body: Record<string, unknown> = {
    model: mapOpenAIModel(model.id),
    messages,
    temperature: options.temperature ?? 0.7,
  };
  if (options.maxTokens) body.max_tokens = options.maxTokens;

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders,
    },
    body: JSON.stringify(body),
    signal: options.signal,
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new LLMError(
      `${model.provider} ${res.status} : ${extractError(json) ?? res.statusText}`,
      "http",
      res.status,
      json
    );
  }
  const obj = json as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const text = obj?.choices?.[0]?.message?.content ?? "";
  return {
    text,
    modelId: model.id,
    inputTokens: obj?.usage?.prompt_tokens,
    outputTokens: obj?.usage?.completion_tokens,
    durationMs: 0,
    raw: json,
  };
}

function mapOpenAIModel(id: string): string {
  const map: Record<string, string> = {
    // OpenAI direct — ids identiques pour la plupart
    "gpt-5.6-sol":   "gpt-5.6-sol",
    "gpt-5.6-terra": "gpt-5.6-terra",
    "gpt-5.6-luna":  "gpt-5.6-luna",
    "gpt-5.5":       "gpt-5.5",
    "gpt-5.4":       "gpt-5.4",
    "gpt-5":         "gpt-5",
    "gpt-5-nano":    "gpt-5-nano",
    "gpt-4o":        "gpt-4o",
    "gpt-4o-mini":   "gpt-4o-mini",
    "o3":            "o3",
    "o1":            "o1",
    // Groq — mapping vers ids catalogue Groq
    "llama-3.3-70b-groq":     "llama-3.3-70b-versatile",
    "llama-3.1-8b-groq":      "llama-3.1-8b-instant",
    "kimi-k2-groq":           "moonshotai/kimi-k2-instruct",
    "deepseek-r1-distill-groq": "deepseek-r1-distill-llama-70b",
    "gpt-oss-groq":           "openai/gpt-oss-20b",
  };
  return map[id] ?? id;
}

// ═══════════════════════════════════════════════════════════════════════
// Adapter Google Gemini
// ═══════════════════════════════════════════════════════════════════════

async function callGoogle(
  model: ModelDef,
  apiKey: string,
  options: LLMCallOptions
): Promise<LLMResponse> {
  const apiModelId = mapGoogleModel(model.id);
  const body: Record<string, unknown> = {
    contents: [{ role: "user", parts: [{ text: options.userMessage }] }],
    generationConfig: {
      temperature: options.temperature ?? 0.7,
      ...(options.maxTokens ? { maxOutputTokens: options.maxTokens } : {}),
    },
  };
  if (options.systemPrompt) {
    body.systemInstruction = { parts: [{ text: options.systemPrompt }] };
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${apiModelId}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: options.signal,
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new LLMError(
      `Google ${res.status} : ${extractError(json) ?? res.statusText}`,
      "http",
      res.status,
      json
    );
  }
  const obj = json as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
  };
  const text = obj?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  return {
    text,
    modelId: model.id,
    inputTokens: obj?.usageMetadata?.promptTokenCount,
    outputTokens: obj?.usageMetadata?.candidatesTokenCount,
    durationMs: 0,
    raw: json,
  };
}

function mapGoogleModel(id: string): string {
  // Ids catalogue local ↔ ids API Google (août 2026).
  const map: Record<string, string> = {
    "gemini-3-ultra":       "gemini-3-ultra-latest",
    "gemini-3.1-pro":       "gemini-3.1-pro",
    "gemini-3-pro":         "gemini-3-pro",
    "gemini-3.7-flash":     "gemini-3.7-flash",
    "gemini-3.6-flash":     "gemini-3.6-flash",
    "gemini-3.5-flash-lite": "gemini-3.5-flash-lite",
    "gemini-2.5-pro":       "gemini-2.5-pro",
    "gemini-2.5-flash":     "gemini-2.5-flash",
    "gemini-2.0-flash":     "gemini-2.0-flash",
  };
  return map[id] ?? id;
}

// ═══════════════════════════════════════════════════════════════════════
// Adapter OpenRouter (multi-modèles derrière une API OpenAI-compat)
// ═══════════════════════════════════════════════════════════════════════

async function callOpenRouter(
  model: ModelDef,
  apiKey: string,
  options: LLMCallOptions
): Promise<LLMResponse> {
  return callOpenAICompatible(model, apiKey, options, "https://openrouter.ai/api/v1", {
    "HTTP-Referer": typeof window !== "undefined" ? window.location.origin : "http://localhost:3000",
    "X-Title": "SocialStudio",
  });
}

// ═══════════════════════════════════════════════════════════════════════
// Utils
// ═══════════════════════════════════════════════════════════════════════

function extractError(json: unknown): string | undefined {
  if (!json || typeof json !== "object") return undefined;
  const obj = json as Record<string, unknown>;
  if (typeof obj.error === "string") return obj.error;
  if (obj.error && typeof obj.error === "object") {
    const e = obj.error as Record<string, unknown>;
    if (typeof e.message === "string") return e.message;
  }
  if (typeof obj.message === "string") return obj.message;
  return undefined;
}

// ═══════════════════════════════════════════════════════════════════════
// Extraction YAML depuis une réponse LLM
// ═══════════════════════════════════════════════════════════════════════

// Certains modèles enveloppent le YAML dans ```yaml ... ``` malgré les consignes.
// Cette fonction nettoie les fences si présents.
export function extractYamlFromResponse(text: string): string {
  const trimmed = text.trim();
  const fenceMatch = trimmed.match(/```(?:yaml|yml)?\s*\n?([\s\S]*?)\n?```/i);
  if (fenceMatch) return fenceMatch[1].trim();
  return trimmed;
}
