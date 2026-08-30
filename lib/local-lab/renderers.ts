import { bestVideoMimeType } from "./capabilities";

const WIDTH = 720; const HEIGHT = 1280;

function drawDemo(ctx: CanvasRenderingContext2D, progress = 0.35): void {
  const secondScene = progress >= 0.52; const local = secondScene ? (progress - 0.52) / 0.48 : progress / 0.52;
  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, secondScene ? "#101C22" : "#0A0A0B"); gradient.addColorStop(1, secondScene ? "#063847" : "#21150E");
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = "#00D9FF"; ctx.beginPath(); ctx.arc(610, 110, 120 + Math.sin(progress * Math.PI * 4) * 15, 0, Math.PI * 2); ctx.globalAlpha = 0.16; ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = "#FFCC00"; roundRect(ctx, 56, 58, 188, 48, 14); ctx.fill();
  ctx.fillStyle = "#151515"; ctx.font = "700 20px system-ui"; ctx.fillText("DEUTSCH EXAM", 74, 90);
  ctx.save(); ctx.translate((1 - easeOut(local)) * 70, 0); ctx.globalAlpha = Math.min(1, local * 3);
  ctx.fillStyle = "#F5F5F7"; ctx.font = "800 58px system-ui";
  const lines = secondScene ? ["La méthode compte", "plus que la mémoire."] : ["Tu apprends des mots…", "mais tu les oublies ?"];
  lines.forEach((line, i) => ctx.fillText(line, 58, 310 + i * 76)); ctx.restore();
  ctx.fillStyle = "#171719"; roundRect(ctx, 58, 540, 604, 330, 28); ctx.fill();
  ctx.strokeStyle = secondScene ? "#00D9FF" : "#FF6B35"; ctx.lineWidth = 3; roundRect(ctx, 58, 540, 604, 330, 28); ctx.stroke();
  ctx.fillStyle = secondScene ? "#00D9FF" : "#FF6B35"; ctx.font = "700 38px system-ui"; ctx.fillText(secondScene ? "✓" : "?", 105, 635);
  ctx.fillStyle = "#F5F5F7"; ctx.font = "700 31px system-ui"; ctx.fillText(secondScene ? "Relie le mot à un contexte" : "Ce n'est pas un manque", 168, 625); ctx.fillText(secondScene ? "puis réutilise-le." : "de mémoire.", 168, 672);
  ctx.fillStyle = "#A0A0A8"; ctx.font = "500 24px system-ui"; ctx.fillText("Prototype local • aucune donnée envoyée", 83, 810);
  ctx.fillStyle = "#F5F5F7"; ctx.font = "700 25px system-ui"; ctx.fillText("SOCIALSTUDIO — ITERATION 0", 58, 1170);
  ctx.fillStyle = "#3A3A42"; ctx.fillRect(58, 1205, 604, 6); ctx.fillStyle = "#00D9FF"; ctx.fillRect(58, 1205, 604 * progress, 6);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
const easeOut = (x: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);

export async function renderDemoPng(): Promise<Blob> {
  await document.fonts.ready; const canvas = document.createElement("canvas"); canvas.width = WIDTH; canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Canvas 2D indisponible."); drawDemo(ctx, 0.72);
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Export PNG impossible.")), "image/png"));
}

export async function renderDemoAudio(): Promise<Blob> {
  const rate = 48000; const duration = 6; const context = new OfflineAudioContext(2, rate * duration, rate);
  const master = context.createGain(); master.gain.value = 0.62; master.connect(context.destination);
  [130.81, 164.81, 196].forEach((frequency, i) => {
    const oscillator = context.createOscillator(); const gain = context.createGain(); oscillator.type = "sine"; oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, 0); gain.gain.linearRampToValueAtTime(0.09, 0.2 + i * 0.05); gain.gain.setValueAtTime(0.09, 5.2); gain.gain.linearRampToValueAtTime(0, 5.9);
    oscillator.connect(gain).connect(master); oscillator.start(0); oscillator.stop(duration);
  });
  [0.35, 3.1].forEach(time => { const osc = context.createOscillator(); const gain = context.createGain(); osc.frequency.value = 740; gain.gain.setValueAtTime(0.3, time); gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18); osc.connect(gain).connect(master); osc.start(time); osc.stop(time + 0.2); });
  return audioBufferToWav(await context.startRendering());
}

function audioBufferToWav(buffer: AudioBuffer): Blob {
  const channels = buffer.numberOfChannels; const size = 44 + buffer.length * channels * 2; const data = new ArrayBuffer(size); const view = new DataView(data);
  const text = (offset: number, value: string) => [...value].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  text(0, "RIFF"); view.setUint32(4, size - 8, true); text(8, "WAVE"); text(12, "fmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
  view.setUint16(22, channels, true); view.setUint32(24, buffer.sampleRate, true); view.setUint32(28, buffer.sampleRate * channels * 2, true); view.setUint16(32, channels * 2, true); view.setUint16(34, 16, true); text(36, "data"); view.setUint32(40, size - 44, true);
  const source = Array.from({ length: channels }, (_, c) => buffer.getChannelData(c)); let offset = 44;
  for (let i = 0; i < buffer.length; i++) for (let c = 0; c < channels; c++) { const sample = Math.max(-1, Math.min(1, source[c][i])); view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true); offset += 2; }
  return new Blob([data], { type: "audio/wav" });
}

export async function renderDemoVideo(onProgress?: (value: number) => void, signal?: AbortSignal): Promise<Blob> {
  const canvas = document.createElement("canvas"); canvas.width = WIDTH; canvas.height = HEIGHT; const ctx = canvas.getContext("2d");
  if (!ctx || !("captureStream" in canvas)) throw new Error("Capture Canvas indisponible.");
  const stream = canvas.captureStream(30); const audio = new AudioContext(); const destination = audio.createMediaStreamDestination();
  const osc = audio.createOscillator(); const gain = audio.createGain(); osc.frequency.value = 155; gain.gain.value = 0.06; osc.connect(gain).connect(destination); osc.start();
  destination.stream.getAudioTracks().forEach(track => stream.addTrack(track)); const mimeType = bestVideoMimeType();
  if (!mimeType) throw new Error("Aucun format WebM compatible.");
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_000_000 }); const chunks: Blob[] = [];
  recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); }; const duration = 6000; const started = performance.now();
  const completed = new Promise<Blob>((resolve, reject) => { recorder.onerror = () => reject(new Error("Encodage vidéo échoué.")); recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType })); });
  recorder.start(500);
  await new Promise<void>((resolve, reject) => {
    const frame = (now: number) => {
      if (signal?.aborted) { recorder.stop(); reject(new DOMException("Rendu interrompu", "AbortError")); return; }
      const progress = Math.min(1, (now - started) / duration); drawDemo(ctx, progress); onProgress?.(Math.round(progress * 100));
      if (progress < 1) requestAnimationFrame(frame); else { recorder.stop(); resolve(); }
    }; requestAnimationFrame(frame);
  });
  const blob = await completed; osc.stop(); await audio.close(); stream.getTracks().forEach(track => track.stop()); return blob;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = filename; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
