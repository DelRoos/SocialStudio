// Chaîne d'effets audio Web Audio API appliquée en temps réel à un <audio>.
//
// Presets inspirés du traitement d'un micro pro :
// - Original : signal sec (aucun traitement, référence)
// - Podcast  : compresseur + high-pass léger + boost présence 2.5 kHz (voix "en face")
// - Warm     : compresseur doux + boost bas médium 250 Hz + de-esser léger
// - Radio    : compression lourde + boost 3-5 kHz (voix punchy, in-your-face)

export type AudioPreset = "original" | "podcast" | "warm" | "radio";

export const AUDIO_PRESET_META: Record<AudioPreset, { label: string; description: string; icon: string }> = {
  original: {
    label: "Original",
    description: "Signal brut, sans traitement",
    icon: "lucide:wave-sine",
  },
  podcast: {
    label: "Podcast",
    description: "Compression + boost présence — voix claire et en face",
    icon: "lucide:mic",
  },
  warm: {
    label: "Chaleureux",
    description: "Boost bas-médium + de-esser — voix ronde et douce",
    icon: "lucide:flame",
  },
  radio: {
    label: "Radio / Punch",
    description: "Compression lourde + brillance — voix pro punchy",
    icon: "lucide:radio",
  },
};

// Paramètres exacts par preset (ratio, freq, gain)
interface PresetParams {
  compressor: { threshold: number; ratio: number; attack: number; release: number; knee: number };
  lowShelf: { frequency: number; gain: number };       // grave/bas-médium
  midPeak: { frequency: number; Q: number; gain: number };  // médium (présence)
  highShelf: { frequency: number; gain: number };      // aigu (brillance / de-esser)
  outputGain: number;                                   // makeup gain
}

const PRESET_PARAMS: Record<AudioPreset, PresetParams> = {
  original: {
    compressor: { threshold: 0, ratio: 1, attack: 0.003, release: 0.25, knee: 0 },
    lowShelf:   { frequency: 100, gain: 0 },
    midPeak:    { frequency: 2500, Q: 1, gain: 0 },
    highShelf:  { frequency: 8000, gain: 0 },
    outputGain: 1,
  },
  podcast: {
    compressor: { threshold: -20, ratio: 3, attack: 0.004, release: 0.2, knee: 6 },
    lowShelf:   { frequency: 90, gain: -4 },
    midPeak:    { frequency: 2500, Q: 1, gain: 3 },
    highShelf:  { frequency: 8000, gain: 2 },
    outputGain: 1.1,
  },
  warm: {
    compressor: { threshold: -18, ratio: 2.5, attack: 0.01, release: 0.3, knee: 8 },
    lowShelf:   { frequency: 200, gain: 3 },
    midPeak:    { frequency: 700, Q: 0.7, gain: 2 },
    highShelf:  { frequency: 8500, gain: -3 },
    outputGain: 1,
  },
  radio: {
    compressor: { threshold: -26, ratio: 5, attack: 0.003, release: 0.15, knee: 10 },
    lowShelf:   { frequency: 80, gain: -3 },
    midPeak:    { frequency: 3500, Q: 1.2, gain: 5 },
    highShelf:  { frequency: 10000, gain: -1 },
    outputGain: 1.2,
  },
};

// ═══════════════════════════════════════════════════════════════════════
// Attachement à un <audio> — crée AudioContext + chaîne de nœuds une fois,
// permet de swapper les params en fonction du preset actif.
// ═══════════════════════════════════════════════════════════════════════

export interface AudioEffectChain {
  applyPreset(preset: AudioPreset): void;
  resumeContext(): Promise<void>;                       // à appeler sur user gesture (iOS)
  destroy(): void;
}

export function attachAudioEffects(el: HTMLAudioElement): AudioEffectChain {
  // Certains navigateurs (Safari) requièrent AudioContext webkit-préfixé
  const Ctx: typeof AudioContext =
    (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext!;
  if (!Ctx) throw new Error("Web Audio API non supportée par ce navigateur");

  const ctx = new Ctx();
  const source = ctx.createMediaElementSource(el);
  const compressor = ctx.createDynamicsCompressor();
  const lowShelf = ctx.createBiquadFilter();
  lowShelf.type = "lowshelf";
  const midPeak = ctx.createBiquadFilter();
  midPeak.type = "peaking";
  const highShelf = ctx.createBiquadFilter();
  highShelf.type = "highshelf";
  const output = ctx.createGain();

  source
    .connect(compressor)
    .connect(lowShelf)
    .connect(midPeak)
    .connect(highShelf)
    .connect(output)
    .connect(ctx.destination);

  function applyPreset(preset: AudioPreset) {
    const p = PRESET_PARAMS[preset];
    const now = ctx.currentTime;
    compressor.threshold.setValueAtTime(p.compressor.threshold, now);
    compressor.ratio.setValueAtTime(p.compressor.ratio, now);
    compressor.attack.setValueAtTime(p.compressor.attack, now);
    compressor.release.setValueAtTime(p.compressor.release, now);
    compressor.knee.setValueAtTime(p.compressor.knee, now);
    lowShelf.frequency.setValueAtTime(p.lowShelf.frequency, now);
    lowShelf.gain.setValueAtTime(p.lowShelf.gain, now);
    midPeak.frequency.setValueAtTime(p.midPeak.frequency, now);
    midPeak.Q.setValueAtTime(p.midPeak.Q, now);
    midPeak.gain.setValueAtTime(p.midPeak.gain, now);
    highShelf.frequency.setValueAtTime(p.highShelf.frequency, now);
    highShelf.gain.setValueAtTime(p.highShelf.gain, now);
    output.gain.setValueAtTime(p.outputGain, now);
  }

  async function resumeContext() {
    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        // ignore — geste utilisateur peut être requis à nouveau
      }
    }
  }

  function destroy() {
    try {
      source.disconnect();
    } catch {
      // ignore
    }
    void ctx.close();
  }

  return { applyPreset, resumeContext, destroy };
}
