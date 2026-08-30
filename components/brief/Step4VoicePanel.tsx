"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { clsx } from "clsx";
import { Card, Alert, Select, Textarea } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { base64WavToAudioUrl } from "@/lib/ai/tts-client";
import { GEMINI_TTS_VOICES, type BriefStep4 } from "@/lib/fixtures/briefs";
import { useSettings } from "@/lib/store/settings";
import { attachAudioEffects, AUDIO_PRESET_META, type AudioPreset, type AudioEffectChain } from "@/lib/audio-effects";

interface Props {
  step4?: BriefStep4;
  onGenerate: (voiceName: string, modelId: string) => Promise<void>;
  onSpeedChange?: (speed: number) => void;   // sauvegarde la vitesse dans step4 (persistance)
  onPresetChange?: (preset: AudioPreset) => void;  // sauvegarde le preset audio dans step4
  onDelete?: () => void;
  disabled?: boolean;
  generating?: boolean;
  error?: string | null;
  warnings?: string[];                        // annotations non fidèlement transposables
}

// Vitesse : slider continu, pas de 0.10, bornes [0.5, 2]
const SPEED_MIN = 0.5;
const SPEED_MAX = 2;
const SPEED_STEP = 0.1;

const AVAILABLE_MODELS: Array<{ id: string; label: string; hint: string }> = [
  {
    id: "gemini-2.5-flash-preview-tts",
    label: "Gemini 2.5 Flash TTS (recommandé)",
    hint: "économique, ~$10/1M tokens audio",
  },
  {
    id: "gemini-2.5-pro-preview-tts",
    label: "Gemini 2.5 Pro TTS",
    hint: "fidélité + long-form, ~$20/1M",
  },
  {
    id: "gemini-3.1-flash-tts-preview",
    label: "Gemini 3.1 Flash TTS (preview, 200+ tags)",
    hint: "expressivité maximale",
  },
];

export function Step4VoicePanel({
  step4,
  onGenerate,
  onSpeedChange,
  onPresetChange,
  onDelete,
  disabled,
  generating,
  error,
  warnings,
}: Props) {
  // Préférences TTS persistées entre briefs (voix + modèle + vitesse + preset)
  const ttsPrefs = useSettings((s) => s.ttsPreferences);
  const updateTTSPrefs = useSettings((s) => s.updateTTSPreferences);

  // État local : ordre = valeur du brief existant → préférence sauvée → défaut sain
  // (le fallback évite un crash si le persist store d'avant ce commit n'a pas le champ)
  const initialPreset: AudioPreset =
    (step4?.audioPreset && step4.audioPreset in AUDIO_PRESET_META && step4.audioPreset) ||
    (ttsPrefs.audioPreset && ttsPrefs.audioPreset in AUDIO_PRESET_META && ttsPrefs.audioPreset) ||
    "podcast";
  const [voice, setVoice] = useState<string>(step4?.voiceName ?? ttsPrefs.voiceName ?? "Kore");
  const [modelId, setModelId] = useState<string>(
    step4?.modelId ?? ttsPrefs.modelId ?? "gemini-2.5-flash-preview-tts"
  );
  const [speed, setSpeed] = useState<number>(
    step4?.playbackSpeed ?? ttsPrefs.playbackSpeed ?? 1.25
  );
  const [preset, setPreset] = useState<AudioPreset>(initialPreset);
  const [showPrompt, setShowPrompt] = useState(false);
  const [showWarnings, setShowWarnings] = useState(false);

  // Data URL stable (pas de blob révoqué au switch de tab → l'audio survit)
  const audioUrl = useMemo(() => {
    return step4?.audioBase64 ? base64WavToAudioUrl(step4.audioBase64) : null;
  }, [step4?.audioBase64]);

  const audioRef = useRef<HTMLAudioElement>(null);
  const effectsRef = useRef<AudioEffectChain | null>(null);

  // Attache la chaîne d'effets Web Audio au <audio> une fois que l'élément existe et a une src
  useEffect(() => {
    const el = audioRef.current;
    if (!el || !audioUrl) return;
    // MediaElementAudioSource ne peut être créé qu'une seule fois par élément.
    // Si déjà attaché, on ne recrée pas.
    if (effectsRef.current) {
      effectsRef.current.applyPreset(preset);
      return;
    }
    try {
      const chain = attachAudioEffects(el);
      chain.applyPreset(preset);
      effectsRef.current = chain;
    } catch {
      // Web Audio non supporté → tant pis, l'audio joue en natif
    }
    // On ne détruit pas au démontage : audio element est unmount, l'AudioContext
    // sera GC quand le source sera unref. Créer/détruire à chaque switch de tab
    // coûterait cher.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioUrl]);

  // Applique le preset dès qu'il change (sans recréer la chaîne)
  useEffect(() => {
    if (effectsRef.current) effectsRef.current.applyPreset(preset);
  }, [preset]);

  // Applique la vitesse au player à chaque changement + au chargement
  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = speed;
  }, [speed, audioUrl]);

  function handleSpeedChange(next: number) {
    setSpeed(next);
    updateTTSPrefs({ playbackSpeed: next });
    if (audioRef.current) audioRef.current.playbackRate = next;
    if (step4 && onSpeedChange) onSpeedChange(next);
  }

  function handlePresetChange(next: AudioPreset) {
    setPreset(next);
    updateTTSPrefs({ audioPreset: next });
    if (effectsRef.current) effectsRef.current.applyPreset(next);
    if (step4 && onPresetChange) onPresetChange(next);
  }

  async function handleGenerate() {
    updateTTSPrefs({ voiceName: voice, modelId });
    await onGenerate(voice, modelId);
  }

  // iOS/Safari : AudioContext démarré en suspended. Le premier play() de l'user le débloque.
  function handlePlay() {
    if (effectsRef.current) void effectsRef.current.resumeContext();
  }

  function handleDownload() {
    if (!audioUrl) return;
    const a = document.createElement("a");
    a.href = audioUrl;
    a.download = `voix-off_${voice}_${Date.now()}.wav`;
    a.click();
  }

  const currentVoice = GEMINI_TTS_VOICES.find((v) => v.name === voice);

  return (
    <div className="space-y-3">
      {/* ─── Meta ─────────────────────────────────────────────── */}
      {step4 && (
        <div className="flex items-center gap-2 flex-wrap text-[10px] font-mono text-text-muted px-1">
          <MetaChip icon="lucide:mic" label="Voix" value={step4.voiceName} />
          <MetaChip icon="lucide:sparkles" label="Modèle" value={step4.modelId.replace("gemini-", "")} />
          {step4.estimatedDurationSec !== undefined && (
            <MetaChip
              icon="lucide:clock"
              label="Durée"
              value={
                speed !== 1
                  ? `${(step4.estimatedDurationSec / speed).toFixed(1)}s (× ${speed.toFixed(1)})`
                  : `${step4.estimatedDurationSec.toFixed(1)}s`
              }
            />
          )}
          <MetaChip icon="lucide:hard-drive" label="Format" value="WAV 24 kHz mono" />
          {step4.costUsd !== undefined && (
            <MetaChip icon="lucide:dollar-sign" label="Coût" value={`$${step4.costUsd.toFixed(4)}`} />
          )}
          {step4.durationMs !== undefined && (
            <MetaChip icon="lucide:timer" label="Génération" value={`${(step4.durationMs / 1000).toFixed(1)}s`} />
          )}
        </div>
      )}

      {/* ─── Sélection voix + modèle ──────────────────────────── */}
      <Card>
        <div className="flex items-center gap-2 mb-3">
          <iconify-icon icon="lucide:sliders" width="14" class="text-accent-cyan"></iconify-icon>
          <div className="text-[13px] font-bold">Paramètres de synthèse</div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] text-text-muted mb-1 block">Voix Gemini (30 disponibles)</label>
            <Select
              value={voice}
              onChange={(e) => setVoice(e.target.value)}
              disabled={disabled || generating}
              className="text-[12px] w-full"
            >
              {GEMINI_TTS_VOICES.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name} — {v.gender === "female" ? "F" : v.gender === "male" ? "M" : "N"} · {v.tone}
                  {v.bestFor ? ` · ${v.bestFor}` : ""}
                </option>
              ))}
            </Select>
            {currentVoice && (
              <div className="text-[10px] text-text-muted mt-1">
                {currentVoice.tone}
                {currentVoice.bestFor ? ` · idéal pour ${currentVoice.bestFor}` : ""}
              </div>
            )}
          </div>

          <div>
            <label className="text-[11px] text-text-muted mb-1 block">Modèle</label>
            <Select
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
              disabled={disabled || generating}
              className="text-[12px] w-full"
            >
              {AVAILABLE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </Select>
            <div className="text-[10px] text-text-muted mt-1">
              {AVAILABLE_MODELS.find((m) => m.id === modelId)?.hint}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 justify-end mt-3">
          {step4 && onDelete && !disabled && (
            <Button size="sm" variant="ghost" onClick={onDelete} disabled={generating}>
              <iconify-icon icon="lucide:trash-2" width="12"></iconify-icon>
              Effacer l&apos;audio
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            onClick={() => void handleGenerate()}
            disabled={disabled || generating}
          >
            {generating ? (
              <>
                <iconify-icon icon="lucide:loader-2" width="12" class="animate-spin"></iconify-icon>
                Synthèse en cours…
              </>
            ) : step4 ? (
              <>
                <iconify-icon icon="lucide:refresh-ccw" width="12"></iconify-icon>
                Regénérer
              </>
            ) : (
              <>
                <iconify-icon icon="lucide:sparkles" width="12"></iconify-icon>
                Générer la voix off
              </>
            )}
          </Button>
        </div>
      </Card>

      {/* ─── Erreur ───────────────────────────────────────────── */}
      {error && (
        <Alert tone="danger" title="Échec de la synthèse vocale">
          <div className="text-[11px]">{error}</div>
        </Alert>
      )}

      {/* ─── Warnings compact repliable (transparence sans encombrement) ─ */}
      {step4 && warnings && warnings.length > 0 && (
        <div className="px-1">
          <button
            onClick={() => setShowWarnings((s) => !s)}
            className="text-[10px] text-text-muted hover:text-warning flex items-center gap-1.5"
            title="Détails des conversions Gemini appliquées au script"
          >
            <iconify-icon icon="lucide:info" width="11"></iconify-icon>
            {warnings.length} adaptation{warnings.length > 1 ? "s" : ""} Gemini TTS
            <iconify-icon
              icon={showWarnings ? "lucide:chevron-up" : "lucide:chevron-down"}
              width="10"
            ></iconify-icon>
          </button>
          {showWarnings && (
            <ul className="mt-1.5 text-[10px] text-text-muted list-disc pl-4 space-y-0.5">
              {warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* ─── Lecteur audio + contrôle vitesse ─────────────────── */}
      {step4 && audioUrl && (
        <Card>
          <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
            <div className="flex items-center gap-2">
              <iconify-icon icon="lucide:play-circle" width="14" class="text-accent-cyan"></iconify-icon>
              <div className="text-[13px] font-bold">Écoute</div>
            </div>
            {/* Slider vitesse — pas de 0.10, appliqué au playbackRate */}
            <div className="flex items-center gap-2 text-[10px]">
              <iconify-icon icon="lucide:gauge" width="11" class="text-text-muted"></iconify-icon>
              <span className="text-text-muted">Vitesse</span>
              <button
                onClick={() => handleSpeedChange(1)}
                disabled={speed === 1}
                className="text-[10px] text-text-muted hover:text-accent-cyan disabled:opacity-30"
                title="Réinitialiser à 1× (vitesse normale)"
              >
                <iconify-icon icon="lucide:rotate-ccw" width="10"></iconify-icon>
              </button>
              <input
                type="range"
                min={SPEED_MIN}
                max={SPEED_MAX}
                step={SPEED_STEP}
                value={speed}
                onChange={(e) => handleSpeedChange(parseFloat(e.target.value))}
                className="w-40 accent-accent-cyan"
                title={`${speed.toFixed(1)}×`}
              />
              <span
                className={clsx(
                  "font-mono px-2 py-0.5 rounded border min-w-[42px] text-center",
                  speed === 1
                    ? "border-border-subtle text-text-muted"
                    : "border-accent-cyan/40 bg-accent-cyan/10 text-accent-cyan"
                )}
              >
                {speed.toFixed(1)}×
              </span>
            </div>
          </div>
          <audio
            ref={audioRef}
            src={audioUrl}
            controls
            preload="auto"
            crossOrigin="anonymous"
            onPlay={handlePlay}
            className="w-full"
            style={{ colorScheme: "dark" }}
          />

          {/* Presets audio pro (Web Audio API en temps réel) */}
          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-[10px] text-text-muted">
              <iconify-icon icon="lucide:sliders-horizontal" width="11"></iconify-icon>
              <span>Traitement</span>
            </div>
            {(Object.keys(AUDIO_PRESET_META) as AudioPreset[]).map((p) => {
              const meta = AUDIO_PRESET_META[p];
              const active = preset === p;
              return (
                <button
                  key={p}
                  onClick={() => handlePresetChange(p)}
                  className={clsx(
                    "flex items-center gap-1 px-2 py-1 rounded text-[10px] border transition-colors",
                    active
                      ? "border-accent-cyan bg-accent-cyan/15 text-accent-cyan"
                      : "border-border-subtle text-text-muted hover:border-accent-cyan hover:text-text-secondary"
                  )}
                  title={meta.description}
                >
                  <iconify-icon icon={meta.icon} width="10"></iconify-icon>
                  {meta.label}
                </button>
              );
            })}
          </div>
          <div className="text-[10px] text-text-muted mt-1 italic">
            {(AUDIO_PRESET_META[preset] ?? AUDIO_PRESET_META.podcast).description}
          </div>

          <div className="flex items-center justify-between mt-3">
            <div className="text-[10px] text-text-muted">
              Vitesse et traitement s&apos;appliquent au lecteur (sans regénération). Le téléchargement fournit l&apos;audio brut.
            </div>
            <Button size="sm" variant="ghost" onClick={handleDownload}>
              <iconify-icon icon="lucide:download" width="12"></iconify-icon>
              Télécharger (WAV brut)
            </Button>
          </div>
        </Card>
      )}

      {/* ─── Prompt envoyé (transparence + debug) ─────────────── */}
      {step4?.styledPromptSent && (
        <Card>
          <button
            onClick={() => setShowPrompt((s) => !s)}
            className="flex items-center justify-between w-full text-[13px] font-bold"
          >
            <span className="flex items-center gap-2">
              <iconify-icon icon="lucide:file-terminal" width="14" class="text-accent-cyan"></iconify-icon>
              Prompt envoyé à Gemini TTS
            </span>
            <iconify-icon
              icon={showPrompt ? "lucide:chevron-up" : "lucide:chevron-down"}
              width="14"
              class="text-text-muted"
            ></iconify-icon>
          </button>
          {showPrompt && (
            <>
              <div className="text-[10px] text-text-muted mt-2 mb-2">
                Ce qui a été réellement envoyé après conversion des annotations (pauses, MAJUSCULES pour emphase, ponctuation pour intonation).
              </div>
              <Textarea
                value={step4.styledPromptSent}
                readOnly
                rows={10}
                className={clsx("text-[11px] font-mono", "bg-bg-base")}
              />
            </>
          )}
        </Card>
      )}
    </div>
  );
}

function MetaChip({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <span className="flex items-center gap-1 bg-bg-input border border-border-subtle rounded px-2 py-1">
      <iconify-icon icon={icon} width="10" class="text-accent-cyan"></iconify-icon>
      <span className="text-text-muted">{label}</span>
      <span className="text-text-secondary font-sans font-semibold">{value}</span>
    </span>
  );
}
