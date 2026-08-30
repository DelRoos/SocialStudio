"use client";
// Client TTS Gemini — appelle l'API generateContent en modalité AUDIO.
// L'endpoint est le même que le LLM (generativelanguage.googleapis.com), CORS-friendly.
//
// Retour Gemini : audio PCM brut base64 (16-bit signed, mono, 24000 Hz).
// On wrappe en WAV côté client pour que <audio> puisse le jouer.

import { getApiKey } from "@/lib/store/settings";
import { LLMError } from "@/lib/ai/llm-client";

export interface TTSCallOptions {
  modelId: string;                // ex "gemini-2.5-flash-preview-tts"
  voiceName: string;              // ex "Kore"
  promptText: string;             // le texte + style prefix + tags
  signal?: AbortSignal;
}

export interface TTSResult {
  audioBase64Wav: string;         // WAV encodé base64 (avec header RIFF)
  audioMimeType: string;          // "audio/wav"
  sampleRate: number;             // 24000
  pcmByteLength: number;
  estimatedDurationSec: number;   // durée audio calculée depuis les bytes PCM
  durationMs: number;             // temps d'exécution (fetch + décodage)
  raw?: unknown;
}

// Prix Gemini TTS (août 2026, source Google AI docs) — output audio tokens
// gemini-2.5-flash-preview-tts : $0.50 in / $10.00 out per 1M tokens
// gemini-2.5-pro-preview-tts   : $1.00 in / $20.00 out per 1M tokens
// gemini-3.1-flash-tts-preview : $1.00 in / $20.00 out per 1M tokens
// 25 audio tokens ≈ 1 seconde
const TTS_PRICING: Record<string, { input: number; output: number }> = {
  "gemini-2.5-flash-preview-tts": { input: 0.5, output: 10 },
  "gemini-2.5-pro-preview-tts":   { input: 1,   output: 20 },
  "gemini-3.1-flash-tts-preview": { input: 1,   output: 20 },
};

export async function callGeminiTTS(options: TTSCallOptions): Promise<TTSResult> {
  const apiKey = getApiKey("google");
  if (!apiKey) {
    throw new LLMError(
      "Clé API Google manquante pour le TTS Gemini. Configure-la dans /settings/api-keys.",
      "no-key"
    );
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(options.modelId)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const body = {
    contents: [{ parts: [{ text: options.promptText }] }],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: options.voiceName },
        },
      },
    },
  };

  const start = Date.now();
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: options.signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") {
      throw new LLMError("Génération TTS annulée", "aborted");
    }
    const msg = e instanceof Error ? e.message : String(e);
    if (/failed to fetch|networkerror/i.test(msg)) {
      throw new LLMError(`Requête TTS bloquée (réseau / CORS) : ${msg}`, "cors");
    }
    throw new LLMError(`Erreur réseau TTS : ${msg}`, "unknown");
  }

  if (!response.ok) {
    const raw = await response.text();
    throw new LLMError(
      `Gemini TTS HTTP ${response.status}: ${raw.slice(0, 400)}`,
      "http",
      response.status,
      raw
    );
  }

  const json: unknown = await response.json();
  const parts = (json as {
    candidates?: Array<{ content?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }> } }>;
  }).candidates?.[0]?.content?.parts;
  const inline = parts?.find((p) => p.inlineData?.data)?.inlineData;
  if (!inline?.data) {
    throw new LLMError("Réponse TTS invalide (pas de partie audio)", "parse", undefined, json);
  }

  const mimeType = inline.mimeType ?? "audio/L16;rate=24000";
  // Extrait le sample rate depuis le mime type ("audio/L16;codec=pcm;rate=24000")
  const rateMatch = /rate=(\d+)/i.exec(mimeType);
  const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;

  // Décode base64 → Uint8Array PCM
  const pcm = base64ToBytes(inline.data);
  // Wrap en WAV
  const wavBytes = wrapPcmAsWav(pcm, sampleRate);
  const audioBase64Wav = bytesToBase64(wavBytes);

  // Durée = octets PCM / (rate * canaux * bytesParSample)
  const estimatedDurationSec = pcm.length / (sampleRate * 1 * 2);
  const durationMs = Date.now() - start;

  return {
    audioBase64Wav,
    audioMimeType: "audio/wav",
    sampleRate,
    pcmByteLength: pcm.length,
    estimatedDurationSec,
    durationMs,
    raw: json,
  };
}

// Estimation du coût. Le TTS Gemini facture les tokens audio en sortie (~25 tokens/sec).
export function estimateTTSCost(modelId: string, durationSec: number, inputChars: number): number | undefined {
  const price = TTS_PRICING[modelId];
  if (!price) return undefined;
  // ~4 chars par token pour l'input, ~25 tokens/sec pour l'audio
  const inputTokens = inputChars / 4;
  const outputTokens = durationSec * 25;
  return (inputTokens * price.input + outputTokens * price.output) / 1_000_000;
}

// ═══════════════════════════════════════════════════════════════════════
// Helpers : PCM → WAV, base64 ↔ bytes (compatibles browser)
// ═══════════════════════════════════════════════════════════════════════

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(bin);
}

// Encapsule un buffer PCM 16-bit signed mono dans un WAV RIFF (header 44 bytes).
function wrapPcmAsWav(pcm: Uint8Array, sampleRate: number): Uint8Array {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcm.length;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeString = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeString(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);          // fmt chunk size
  view.setUint16(20, 1, true);           // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeString(36, "data");
  view.setUint32(40, dataSize, true);
  new Uint8Array(buffer, 44).set(pcm);
  return new Uint8Array(buffer);
}

// Convertit une base64 WAV en URL utilisable dans <audio src>.
// On utilise un data URL plutôt qu'un blob URL : pas de révocation nécessaire,
// donc l'audio survit aux démontages/remontages (switch de tab).
export function base64WavToAudioUrl(base64Wav: string): string {
  return `data:audio/wav;base64,${base64Wav}`;
}

// Ancien nom conservé pour compat (retourne aussi un data URL désormais)
export const base64WavToBlobUrl = base64WavToAudioUrl;
