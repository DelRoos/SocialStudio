"use client";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { idbStorage } from "./idb-storage";

// ═══════════════════════════════════════════════════════════════════════
// Providers d'API — catalogue statique
// ═══════════════════════════════════════════════════════════════════════

export type ProviderCategory = "llm" | "tts" | "transcription" | "asset";

export interface ProviderDef {
  id: string;
  name: string;
  icon: string;             // Iconify
  color: string;            // brand hex
  category: ProviderCategory;
  docsUrl: string;
  keyFormat: string;        // hint sur le format attendu ("sk-...")
  costHint: string;
  testUrl?: string;         // endpoint pour tester la clé (optionnel)
  testMethod?: "GET" | "POST";
  testHeader?: string;      // ex : "Authorization: Bearer {key}"
}

export const PROVIDERS: ProviderDef[] = [
  {
    id: "anthropic",
    name: "Anthropic (Claude)",
    icon: "simple-icons:anthropic",
    color: "#D97757",
    category: "llm",
    docsUrl: "https://console.anthropic.com/settings/keys",
    keyFormat: "sk-ant-...",
    costHint: "pay-per-token",
  },
  {
    id: "openai",
    name: "OpenAI (GPT)",
    icon: "simple-icons:openai",
    color: "#10A37F",
    category: "llm",
    docsUrl: "https://platform.openai.com/api-keys",
    keyFormat: "sk-...",
    costHint: "pay-per-token",
  },
  {
    id: "google",
    name: "Google Gemini",
    icon: "logos:google-icon",
    color: "#4285F4",
    category: "llm",
    docsUrl: "https://aistudio.google.com/app/apikey",
    keyFormat: "AIza...",
    costHint: "pay-per-token + TTS",
  },
  {
    id: "groq",
    name: "Groq",
    icon: "lucide:zap",
    color: "#F55036",
    category: "llm",
    docsUrl: "https://console.groq.com/keys",
    keyFormat: "gsk_...",
    costHint: "pay-per-token (rapide)",
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    icon: "lucide:router",
    color: "#6366F1",
    category: "llm",
    docsUrl: "https://openrouter.ai/keys",
    keyFormat: "sk-or-...",
    costHint: "pay-per-token (multi-modèles)",
  },
  {
    id: "xai",
    name: "xAI (Grok)",
    icon: "lucide:x",
    color: "#000000",
    category: "llm",
    docsUrl: "https://console.x.ai/",
    keyFormat: "xai-...",
    costHint: "pay-per-token",
  },
  {
    id: "elevenlabs",
    name: "ElevenLabs TTS",
    icon: "lucide:mic",
    color: "#000000",
    category: "tts",
    docsUrl: "https://elevenlabs.io/app/settings/api-keys",
    keyFormat: "xi-...",
    costHint: "pay-per-character",
  },
  {
    id: "whisper",
    name: "OpenAI Whisper",
    icon: "lucide:audio-lines",
    color: "#10A37F",
    category: "transcription",
    docsUrl: "https://platform.openai.com/api-keys",
    keyFormat: "sk-... (même que OpenAI)",
    costHint: "$0.006 / minute",
  },
  {
    id: "unsplash",
    name: "Unsplash",
    icon: "simple-icons:unsplash",
    color: "#000000",
    category: "asset",
    docsUrl: "https://unsplash.com/oauth/applications",
    keyFormat: "Access key",
    costHint: "50 req/h gratuit",
  },
  {
    id: "pexels",
    name: "Pexels",
    icon: "simple-icons:pexels",
    color: "#05A081",
    category: "asset",
    docsUrl: "https://www.pexels.com/api/",
    keyFormat: "Access key",
    costHint: "200 req/h gratuit",
  },
  {
    id: "freesound",
    name: "Freesound",
    icon: "lucide:volume-2",
    color: "#43BE9C",
    category: "asset",
    docsUrl: "https://freesound.org/apiv2/apply/",
    keyFormat: "Token",
    costHint: "60 req/min authentifié",
  },
  {
    id: "pixabay",
    name: "Pixabay",
    icon: "lucide:music",
    color: "#02BE6E",
    category: "asset",
    docsUrl: "https://pixabay.com/api/docs/",
    keyFormat: "Key",
    costHint: "100 req/min gratuit",
  },
];

export const CATEGORY_LABELS: Record<ProviderCategory, string> = {
  llm: "LLM (génération de texte)",
  tts: "TTS (synthèse vocale)",
  transcription: "Transcription",
  asset: "Recherche d'assets",
};

// ═══════════════════════════════════════════════════════════════════════
// Modèles LLM — catalogue
// ═══════════════════════════════════════════════════════════════════════

export type ModelProvider = "anthropic" | "openai" | "google" | "groq" | "openrouter" | "xai" | "custom";

export interface ModelDef {
  id: string;                    // ex: "claude-opus-4-7"
  label: string;                 // ex: "Claude Opus 4.7"
  provider: ModelProvider;
  contextWindow?: number;        // en tokens
  costInputPerM?: number;        // $ par million tokens input
  costOutputPerM?: number;       // $ par million tokens output
  latency?: "very fast" | "fast" | "medium" | "slow";
  strengths?: string[];          // tags : "code", "reasoning", "long-context", "writing"
  builtin?: boolean;             // fait partie du catalogue livré
}

// Catalogue à jour août 2026 (données confirmées via recherche web).
// Rangement : plus récents / phares en premier par provider.
export const BUILTIN_MODELS: ModelDef[] = [
  // ═══════ Anthropic ═══════
  { id: "claude-opus-5",           label: "Claude Opus 5",          provider: "anthropic", contextWindow: 1000000, costInputPerM: 5,    costOutputPerM: 25,  latency: "medium",     strengths: ["reasoning", "writing", "long-context", "top-tier", "latest"], builtin: true },
  { id: "claude-sonnet-5",         label: "Claude Sonnet 5",        provider: "anthropic", contextWindow: 1000000, costInputPerM: 2,    costOutputPerM: 10,  latency: "fast",       strengths: ["reasoning", "writing", "code", "balanced", "latest"], builtin: true },
  { id: "claude-fable-5",          label: "Claude Fable 5",         provider: "anthropic", contextWindow: 1000000, costInputPerM: 10,   costOutputPerM: 50,  latency: "medium",     strengths: ["creative", "storytelling", "latest"], builtin: true },
  { id: "claude-opus-4-8",         label: "Claude Opus 4.8",        provider: "anthropic", contextWindow: 1000000, costInputPerM: 15,   costOutputPerM: 75,  latency: "medium",     strengths: ["reasoning", "writing", "long-context"], builtin: true },
  { id: "claude-sonnet-4-6",       label: "Claude Sonnet 4.6",      provider: "anthropic", contextWindow: 1000000, costInputPerM: 3,    costOutputPerM: 15,  latency: "fast",       strengths: ["reasoning", "code", "balanced"], builtin: true },
  { id: "claude-haiku-4-5",        label: "Claude Haiku 4.5",       provider: "anthropic", contextWindow: 200000,  costInputPerM: 1,    costOutputPerM: 5,   latency: "very fast",  strengths: ["fast", "cheap"], builtin: true },
  { id: "claude-opus-4-7",         label: "Claude Opus 4.7",        provider: "anthropic", contextWindow: 200000,  costInputPerM: 15,   costOutputPerM: 75,  latency: "medium",     strengths: ["reasoning", "long-context"], builtin: true },
  { id: "claude-3-5-sonnet",       label: "Claude 3.5 Sonnet",      provider: "anthropic", contextWindow: 200000,  costInputPerM: 3,    costOutputPerM: 15,  latency: "fast",       strengths: ["code", "legacy"], builtin: true },

  // ═══════ OpenAI ═══════
  { id: "gpt-5.6-sol",             label: "GPT-5.6 Sol",            provider: "openai",    contextWindow: 400000,  costInputPerM: 5,    costOutputPerM: 30,  latency: "medium",     strengths: ["reasoning", "top-tier", "latest"], builtin: true },
  { id: "gpt-5.6-terra",           label: "GPT-5.6 Terra",          provider: "openai",    contextWindow: 400000,  costInputPerM: 2,    costOutputPerM: 12,  latency: "fast",       strengths: ["balanced", "latest"], builtin: true },
  { id: "gpt-5.6-luna",            label: "GPT-5.6 Luna",           provider: "openai",    contextWindow: 200000,  costInputPerM: 0.2,  costOutputPerM: 1.2, latency: "very fast",  strengths: ["cheap", "fast", "latest"], builtin: true },
  { id: "gpt-5.5",                 label: "GPT-5.5",                provider: "openai",    contextWindow: 400000,  costInputPerM: 5,    costOutputPerM: 30,  latency: "medium",     strengths: ["reasoning"], builtin: true },
  { id: "gpt-5.4",                 label: "GPT-5.4",                provider: "openai",    contextWindow: 400000,  costInputPerM: 3,    costOutputPerM: 15,  latency: "fast",       strengths: ["balanced"], builtin: true },
  { id: "gpt-5",                   label: "GPT-5",                  provider: "openai",    contextWindow: 400000,  costInputPerM: 1.25, costOutputPerM: 10,  latency: "medium",     strengths: ["reasoning", "multimodal"], builtin: true },
  { id: "gpt-5-nano",              label: "GPT-5 nano",             provider: "openai",    contextWindow: 128000,  costInputPerM: 0.05, costOutputPerM: 0.4, latency: "very fast",  strengths: ["cheapest", "fast"], builtin: true },
  { id: "o3",                      label: "o3 (reasoning)",         provider: "openai",    contextWindow: 200000,  costInputPerM: 2,    costOutputPerM: 8,   latency: "slow",       strengths: ["reasoning"], builtin: true },
  { id: "o1",                      label: "o1 (reasoning)",         provider: "openai",    contextWindow: 200000,  costInputPerM: 15,   costOutputPerM: 60,  latency: "slow",       strengths: ["reasoning", "legacy"], builtin: true },
  { id: "gpt-4o",                  label: "GPT-4o",                 provider: "openai",    contextWindow: 128000,  costInputPerM: 2.5,  costOutputPerM: 10,  latency: "medium",     strengths: ["multimodal", "vision", "legacy"], builtin: true },
  { id: "gpt-4o-mini",             label: "GPT-4o mini",            provider: "openai",    contextWindow: 128000,  costInputPerM: 0.15, costOutputPerM: 0.6, latency: "fast",       strengths: ["cheap", "legacy"], builtin: true },

  // ═══════ Google Gemini ═══════
  { id: "gemini-3-ultra",          label: "Gemini 3 Ultra",         provider: "google",    contextWindow: 2000000, costInputPerM: 10,   costOutputPerM: 30,  latency: "slow",       strengths: ["top-tier", "long-context", "multimodal", "latest"], builtin: true },
  { id: "gemini-3.1-pro",          label: "Gemini 3.1 Pro",         provider: "google",    contextWindow: 2000000, costInputPerM: 2,    costOutputPerM: 12,  latency: "medium",     strengths: ["reasoning", "long-context", "latest"], builtin: true },
  { id: "gemini-3-pro",            label: "Gemini 3 Pro",           provider: "google",    contextWindow: 2000000, costInputPerM: 2,    costOutputPerM: 12,  latency: "medium",     strengths: ["reasoning", "long-context"], builtin: true },
  { id: "gemini-3.7-flash",        label: "Gemini 3.7 Flash",       provider: "google",    contextWindow: 1000000, costInputPerM: 0.75, costOutputPerM: 3.75, latency: "very fast",  strengths: ["balanced", "fast", "latest"], builtin: true },
  { id: "gemini-3.6-flash",        label: "Gemini 3.6 Flash",       provider: "google",    contextWindow: 1000000, costInputPerM: 0.75, costOutputPerM: 3.75, latency: "very fast",  strengths: ["balanced", "fast"], builtin: true },
  { id: "gemini-3.5-flash-lite",   label: "Gemini 3.5 Flash-Lite",  provider: "google",    contextWindow: 1000000, costInputPerM: 0.3,  costOutputPerM: 2.5, latency: "very fast",  strengths: ["cheap", "fast", "high-volume"], builtin: true },
  { id: "gemini-2.5-pro",          label: "Gemini 2.5 Pro",         provider: "google",    contextWindow: 2000000, costInputPerM: 1.25, costOutputPerM: 5,   latency: "medium",     strengths: ["long-context", "legacy"], builtin: true },
  { id: "gemini-2.5-flash",        label: "Gemini 2.5 Flash",       provider: "google",    contextWindow: 1000000, costInputPerM: 0.075, costOutputPerM: 0.3, latency: "very fast",  strengths: ["cheap", "fast", "legacy"], builtin: true },
  { id: "gemini-2.0-flash",        label: "Gemini 2.0 Flash",       provider: "google",    contextWindow: 1000000, costInputPerM: 0.1,  costOutputPerM: 0.4, latency: "very fast",  strengths: ["cheap", "legacy"], builtin: true },

  // ═══════ xAI (Grok) ═══════
  { id: "grok-4-6",                label: "Grok 4.6",               provider: "xai",       contextWindow: 500000,  costInputPerM: 2,    costOutputPerM: 6,   latency: "fast",       strengths: ["reasoning", "agent", "coding", "long-context", "latest"], builtin: true },
  { id: "grok-4-5",                label: "Grok 4.5",               provider: "xai",       contextWindow: 256000,  costInputPerM: 2,    costOutputPerM: 6,   latency: "fast",       strengths: ["reasoning"], builtin: true },
  { id: "grok-4-3",                label: "Grok 4.3",               provider: "xai",       contextWindow: 256000,  costInputPerM: 1.25, costOutputPerM: 2.5, latency: "fast",       strengths: ["balanced", "cheap"], builtin: true },
  { id: "grok-build-0-1",          label: "Grok Build 0.1",         provider: "xai",       contextWindow: 256000,  costInputPerM: 1,    costOutputPerM: 2,   latency: "fast",       strengths: ["code", "cheap"], builtin: true },

  // ═══════ Groq (open-weights hébergés très rapides sur LPU) ═══════
  { id: "llama-3.3-70b-groq",      label: "Llama 3.3 70B Versatile", provider: "groq",     contextWindow: 128000,  costInputPerM: 0.59, costOutputPerM: 0.79, latency: "very fast", strengths: ["fast", "cheap", "open-weights"], builtin: true },
  { id: "kimi-k2-groq",            label: "Kimi K2 (Moonshot)",     provider: "groq",      contextWindow: 200000,  costInputPerM: 1,    costOutputPerM: 3,    latency: "fast",       strengths: ["reasoning", "long-context", "open-weights"], builtin: true },
  { id: "deepseek-r1-distill-groq", label: "DeepSeek R1 Distill 70B", provider: "groq",    contextWindow: 128000,  costInputPerM: 0.75, costOutputPerM: 0.99, latency: "fast",       strengths: ["reasoning", "open-weights"], builtin: true },
  { id: "gpt-oss-groq",            label: "GPT-OSS (open-weight)",  provider: "groq",      contextWindow: 128000,  costInputPerM: 0.2,  costOutputPerM: 0.5,  latency: "very fast",  strengths: ["cheap", "fast", "open-weights"], builtin: true },
  { id: "llama-3.1-8b-groq",       label: "Llama 3.1 8B Instant",   provider: "groq",      contextWindow: 128000,  costInputPerM: 0.05, costOutputPerM: 0.08, latency: "very fast",  strengths: ["cheapest", "instant"], builtin: true },

  // ═══════ OpenRouter (accès à des centaines de modèles via un seul provider) ═══════
  { id: "openrouter/auto",         label: "OpenRouter · Auto-select", provider: "openrouter", contextWindow: 200000, latency: "medium", strengths: ["routing", "flexible"], builtin: true },
  { id: "openrouter/deepseek-v3",  label: "OpenRouter · DeepSeek V3", provider: "openrouter", contextWindow: 64000,  costInputPerM: 0.14, costOutputPerM: 0.28, latency: "fast", strengths: ["cheap", "open-weights"], builtin: true },
  { id: "openrouter/qwen-72b",     label: "OpenRouter · Qwen 2.5 72B", provider: "openrouter", contextWindow: 32000, costInputPerM: 0.35, costOutputPerM: 0.4, latency: "fast", strengths: ["multilingual", "open-weights"], builtin: true },
];

// ═══════════════════════════════════════════════════════════════════════
// State
// ═══════════════════════════════════════════════════════════════════════

export type ApiKeyStatus = "unset" | "saved" | "testing" | "valid" | "invalid";

export interface ApiKeyEntry {
  key: string;
  savedAt: string;
  testedAt?: string;
  status: ApiKeyStatus;
  errorMessage?: string;
}

export interface UserModel {
  modelId: string;         // référence à BUILTIN_MODELS ou id custom
  enabled: boolean;
  temperature: number;     // 0-2
  maxTokens?: number;
}

// ═════════ Étapes du pipeline (utilisées pour l'assignation par étape)
// Étape 1 "brief" = fusion Description + Script + Art oratoire (générés ensemble car dépendants)
export type BriefStepId =
  | "brief"         // Étape 1 : idée → description + script + art oratoire (fusion)
  | "tts"           // Étape 2 : voix off
  | "motion"        // Étape 3 : motion / slide / image designer
  | "assets"        // Étape 4 : asset scout
  | "code"          // Étape 5 : génération HTML/CSS/JS
  | "tests"         // Étape 6 : tests automatiques
  | "sfx"           // Étape 7 : SFX / musique
  | "fusion";       // Étape 8 : fusion + finalisation

export const BRIEF_STEPS: Array<{ id: BriefStepId; label: string; icon: string; description: string }> = [
  { id: "brief",       label: "Brief",           icon: "lucide:file-text",   description: "Idée → description, script parlé et art oratoire (généré en une passe)" },
  { id: "tts",         label: "Voix off",        icon: "lucide:audio-lines", description: "Script → fichier audio synthétisé" },
  { id: "motion",      label: "Motion / Design", icon: "lucide:film",        description: "Décrit chaque scène / slide / frame à l'animation près" },
  { id: "assets",      label: "Assets",          icon: "lucide:image",       description: "Choisir images, icônes, sons — priorité aux libs locales" },
  { id: "code",        label: "Code",            icon: "lucide:code",        description: "HTML / CSS / JS aligné audio à la milliseconde" },
  { id: "tests",       label: "Tests",           icon: "lucide:test-tube-2", description: "Fluidité, sync, positionnement, contraste" },
  { id: "sfx",         label: "Musique / SFX",   icon: "lucide:music",       description: "Recherche + upload sons / musique de fond" },
  { id: "fusion",      label: "Fusion",          icon: "lucide:combine",     description: "Assemblage final, contrôle qualité global" },
];

export interface GenerationSettings {
  perStepModel: Partial<Record<BriefStepId, string>>;   // override du defaultModelId par étape (vide = utilise le défaut)
  comparisonEnabled: boolean;                           // mode comparaison multi-modèles activé par défaut
  comparisonModelIds: string[];                         // liste de modèles à comparer (2-4)
  autoAdvance: boolean;                                 // passe automatiquement à l'étape suivante après validation
  maxCostPerBrief: number | null;                       // garde-fou en $ (null = pas de limite)
  stepTimeoutSec: number;                               // timeout par étape (défaut 120s)
}

// Préférences TTS persistées (réutilisées à chaque brief pour éviter de re-choisir)
export interface TTSPreferences {
  voiceName: string;              // ex "Kore"
  modelId: string;                // ex "gemini-2.5-flash-preview-tts"
  playbackSpeed: number;          // vitesse par défaut (1.0 = normal, 1.25 = 25% +)
  audioPreset: "original" | "podcast" | "warm" | "radio";  // effet audio par défaut
}

export const DEFAULT_TTS_PREFERENCES: TTSPreferences = {
  voiceName: "Kore",
  modelId: "gemini-2.5-flash-preview-tts",
  playbackSpeed: 1.25,            // léger boost par défaut (Gemini a tendance à générer lent)
  audioPreset: "podcast",         // traitement pro par défaut (compression + présence)
};

interface SettingsState {
  apiKeys: Partial<Record<string, ApiKeyEntry>>;
  setApiKey: (providerId: string, key: string) => void;
  removeApiKey: (providerId: string) => void;
  setApiKeyStatus: (providerId: string, status: ApiKeyStatus, errorMessage?: string) => void;

  userModels: UserModel[];              // config user par-dessus le catalogue builtin
  defaultModelId: string | null;        // le modèle utilisé partout par défaut (MVP)
  providerModel: Partial<Record<ModelProvider, string>>; // modèle choisi par provider
  enableModel: (modelId: string) => void;
  disableModel: (modelId: string) => void;
  updateModelConfig: (modelId: string, patch: Partial<Omit<UserModel, "modelId">>) => void;
  setDefaultModel: (modelId: string | null) => void;
  setProviderModel: (provider: ModelProvider, modelId: string) => void;

  generation: GenerationSettings;
  setStepModel: (stepId: BriefStepId, modelId: string | null) => void;
  updateGeneration: (patch: Partial<GenerationSettings>) => void;
  toggleComparisonModel: (modelId: string) => void;

  ttsPreferences: TTSPreferences;
  updateTTSPreferences: (patch: Partial<TTSPreferences>) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set, get) => ({
      apiKeys: {},
      setApiKey: (providerId, key) =>
        set((state) => ({
          apiKeys: {
            ...state.apiKeys,
            [providerId]: {
              key,
              savedAt: new Date().toISOString(),
              status: "saved",
            },
          },
        })),
      removeApiKey: (providerId) =>
        set((state) => {
          const next = { ...state.apiKeys };
          delete next[providerId];
          return { apiKeys: next };
        }),
      setApiKeyStatus: (providerId, status, errorMessage) =>
        set((state) => {
          const existing = state.apiKeys[providerId];
          if (!existing) return state;
          return {
            apiKeys: {
              ...state.apiKeys,
              [providerId]: {
                ...existing,
                status,
                errorMessage,
                testedAt: status === "valid" || status === "invalid" ? new Date().toISOString() : existing.testedAt,
              },
            },
          };
        }),

      userModels: [],
      defaultModelId: null,
      providerModel: {},
      setProviderModel: (provider, modelId) =>
        set((state) => ({
          providerModel: { ...state.providerModel, [provider]: modelId },
        })),
      enableModel: (modelId) =>
        set((state) => {
          const existing = state.userModels.find((m) => m.modelId === modelId);
          if (existing) {
            return {
              userModels: state.userModels.map((m) =>
                m.modelId === modelId ? { ...m, enabled: true } : m
              ),
            };
          }
          return {
            userModels: [
              ...state.userModels,
              { modelId, enabled: true, temperature: 0.7, maxTokens: undefined },
            ],
          };
        }),
      disableModel: (modelId) => {
        set((state) => ({
          userModels: state.userModels.map((m) =>
            m.modelId === modelId ? { ...m, enabled: false } : m
          ),
        }));
        // Si c'était le modèle par défaut, le déselectionner
        if (get().defaultModelId === modelId) {
          set({ defaultModelId: null });
        }
      },
      updateModelConfig: (modelId, patch) =>
        set((state) => ({
          userModels: state.userModels.map((m) =>
            m.modelId === modelId ? { ...m, ...patch } : m
          ),
        })),
      setDefaultModel: (modelId) => set({ defaultModelId: modelId }),

      generation: {
        perStepModel: {},
        comparisonEnabled: false,
        comparisonModelIds: [],
        autoAdvance: false,
        maxCostPerBrief: null,
        stepTimeoutSec: 120,
      },
      setStepModel: (stepId, modelId) =>
        set((state) => {
          const perStepModel = { ...state.generation.perStepModel };
          if (modelId === null) delete perStepModel[stepId];
          else perStepModel[stepId] = modelId;
          return { generation: { ...state.generation, perStepModel } };
        }),
      updateGeneration: (patch) =>
        set((state) => ({ generation: { ...state.generation, ...patch } })),
      toggleComparisonModel: (modelId) =>
        set((state) => {
          const current = state.generation.comparisonModelIds;
          const next = current.includes(modelId)
            ? current.filter((id) => id !== modelId)
            : [...current, modelId];
          return { generation: { ...state.generation, comparisonModelIds: next } };
        }),

      ttsPreferences: DEFAULT_TTS_PREFERENCES,
      updateTTSPreferences: (patch) =>
        set((state) => ({ ttsPreferences: { ...state.ttsPreferences, ...patch } })),
    }),
    {
      name: "socialstudio-settings",
      storage: createJSONStorage(() => idbStorage),
      // Fusion profonde des objets imbriqués (generation, ttsPreferences) pour
      // conserver les nouveaux champs ajoutés après la première persistance.
      merge: (persistedState, currentState) => {
        const p = (persistedState ?? {}) as Partial<SettingsState>;
        return {
          ...currentState,
          ...p,
          generation: { ...currentState.generation, ...(p.generation ?? {}) },
          ttsPreferences: { ...currentState.ttsPreferences, ...(p.ttsPreferences ?? {}) },
        };
      },
    }
  )
);

// ═══════════════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════════════

export function useApiKey(providerId: string): ApiKeyEntry | undefined {
  return useSettings((s) => s.apiKeys[providerId]);
}

export function getApiKey(providerId: string): string | undefined {
  return useSettings.getState().apiKeys[providerId]?.key;
}

export function useProvidersWithKeys(category?: ProviderCategory) {
  const apiKeys = useSettings((s) => s.apiKeys);
  return PROVIDERS.filter((p) => (!category || p.category === category) && !!apiKeys[p.id]);
}

export function maskKey(key: string): string {
  if (key.length <= 8) return "•".repeat(key.length);
  return key.slice(0, 4) + "•".repeat(Math.min(key.length - 8, 20)) + key.slice(-4);
}

// ═══════════════════════════════════════════════════════════════════════
// Model helpers
// ═══════════════════════════════════════════════════════════════════════

export function useEnabledModels(): Array<{ def: ModelDef; user: UserModel }> {
  const userModels = useSettings((s) => s.userModels);
  return userModels
    .filter((u) => u.enabled)
    .map((u) => {
      const def = BUILTIN_MODELS.find((m) => m.id === u.modelId);
      return def ? { def, user: u } : null;
    })
    .filter((x): x is { def: ModelDef; user: UserModel } => x !== null);
}

export function useDefaultModel(): ModelDef | null {
  const id = useSettings((s) => s.defaultModelId);
  if (!id) return null;
  return BUILTIN_MODELS.find((m) => m.id === id) ?? null;
}

// Un modèle est utilisable si sa clé provider est enregistrée
export function isModelReady(model: ModelDef, apiKeys: SettingsState["apiKeys"]): boolean {
  const providerKey = apiKeys[model.provider];
  return !!providerKey?.key;
}

export function useModelForStep(stepId: BriefStepId): ModelDef | null {
  const perStepModel = useSettings((s) => s.generation.perStepModel[stepId]);
  const defaultModelId = useSettings((s) => s.defaultModelId);
  const id = perStepModel ?? defaultModelId;
  if (!id) return null;
  return BUILTIN_MODELS.find((m) => m.id === id) ?? null;
}

export function resolveModelForStep(stepId: BriefStepId): ModelDef | null {
  const state = useSettings.getState();
  const id = state.generation.perStepModel[stepId] ?? state.defaultModelId;
  if (!id) return null;
  return BUILTIN_MODELS.find((m) => m.id === id) ?? null;
}

// Modèle effectivement utilisable pour une étape :
// 1. Override par étape s'il existe ET a une clé configurée
// 2. Modèle par défaut s'il a une clé configurée
// 3. Fallback : premier modèle sélectionné pour un provider ayant une clé
// 4. Fallback ultime : premier modèle du premier provider avec clé
export function useEffectiveModel(stepId: BriefStepId): ModelDef | null {
  const apiKeys = useSettings((s) => s.apiKeys);
  const perStepModel = useSettings((s) => s.generation.perStepModel[stepId]);
  const defaultModelId = useSettings((s) => s.defaultModelId);
  const providerModel = useSettings((s) => s.providerModel);

  // 1. Override par étape
  if (perStepModel) {
    const m = BUILTIN_MODELS.find((x) => x.id === perStepModel);
    if (m && apiKeys[m.provider]?.key) return m;
  }
  // 2. Modèle par défaut
  if (defaultModelId) {
    const m = BUILTIN_MODELS.find((x) => x.id === defaultModelId);
    if (m && apiKeys[m.provider]?.key) return m;
  }
  // 3. providerModel du 1er provider ayant une clé
  const providersWithKey = Object.keys(apiKeys).filter((p) => !!apiKeys[p]?.key);
  for (const p of providersWithKey) {
    const chosen = providerModel[p as ModelProvider];
    if (chosen) {
      const m = BUILTIN_MODELS.find((x) => x.id === chosen);
      if (m) return m;
    }
  }
  // 4. 1er modèle du 1er provider ayant une clé
  for (const p of providersWithKey) {
    const m = BUILTIN_MODELS.find((x) => x.provider === (p as ModelProvider));
    if (m) return m;
  }
  return null;
}

// Test simple de la clé — pour l'instant simulé, à implémenter selon provider
export async function testApiKey(providerId: string, key: string): Promise<{ valid: boolean; error?: string }> {
  if (!key.trim()) return { valid: false, error: "Clé vide" };
  // MVP : validation par pattern uniquement (pas d'appel réseau depuis le browser à cause de CORS)
  const provider = PROVIDERS.find((p) => p.id === providerId);
  if (!provider) return { valid: false, error: "Provider inconnu" };
  const patterns: Record<string, RegExp> = {
    anthropic: /^sk-ant-/,
    openai: /^sk-/,
    google: /^AIza[\w-]{35,}$/,
    groq: /^gsk_/,
    openrouter: /^sk-or-/,
    elevenlabs: /^[a-f0-9]{32,}$/i,
    whisper: /^sk-/,
  };
  const pattern = patterns[providerId];
  if (pattern && !pattern.test(key.trim())) {
    return { valid: false, error: `Format inattendu (attendu : ${provider.keyFormat})` };
  }
  return { valid: true };
}
