import { openLabDb } from "./db";
import { verifyOpfsRoundTrip } from "./opfs";
import type { CapabilityResult, CapabilityState, StorageSnapshot } from "./types";

const row = (id: string, label: string, state: CapabilityState, detail: string, impact: string, critical = false): CapabilityResult => ({ id, label, state, detail, impact, critical });
const feature = (id: string, label: string, ok: boolean, impact: string, critical = false) => row(id, label, ok ? "compatible" : "incompatible", ok ? "API disponible" : "API absente", impact, critical);

export async function inspectBrowserCapabilities(): Promise<CapabilityResult[]> {
  const out: CapabilityResult[] = [];
  out.push(row("secure", "Contexte sécurisé", isSecureContext ? "compatible" : "incompatible", isSecureContext ? "HTTPS ou localhost actif" : "HTTPS ou localhost requis", "Accès aux APIs locales modernes", true));
  try { await openLabDb(); out.push(row("idb", "IndexedDB", "compatible", "Base ouverte", "Projets et checkpoints", true)); }
  catch (e) { out.push(row("idb", "IndexedDB", "incompatible", errorMessage(e), "Persistance structurée impossible", true)); }
  try { const n = await verifyOpfsRoundTrip(); out.push(row("opfs", "OPFS", "compatible", `Écriture et relecture validées (${n} octets)`, "Assets lourds locaux", true)); }
  catch (e) { out.push(row("opfs", "OPFS", "incompatible", errorMessage(e), "Stockage de fichiers impossible", true)); }
  const picker = "showSaveFilePicker" in window;
  out.push(row("files", "Fichiers locaux", picker ? "compatible" : "limited", picker ? "Sélecteur natif disponible" : "Téléchargement classique uniquement", "Sauvegarde externe"));
  try { const answer = await workerRoundTrip(); out.push(row("worker", "Web Workers", answer === 42 ? "compatible" : "incompatible", `Calcul isolé retourné : ${answer}`, "Traitements hors interface", true)); }
  catch (e) { out.push(row("worker", "Web Workers", "incompatible", errorMessage(e), "Traitements hors interface", true)); }
  out.push(feature("wasm", "WebAssembly", "WebAssembly" in window, "Conversions FFmpeg WASM", true));
  out.push(feature("canvas", "Canvas", !!document.createElement("canvas").getContext("2d"), "Rendu image", true));
  out.push(feature("audio", "Web Audio", "AudioContext" in window || "webkitAudioContext" in window, "Mixage audio", true));
  try {
    if (!("VideoEncoder" in window) || !("VideoFrame" in window)) throw new Error("VideoEncoder absent");
    const support = await VideoEncoder.isConfigSupported({ codec: "vp09.00.10.08", width: 720, height: 1280, bitrate: 4_000_000, framerate: 30 });
    out.push(row("codecs", "WebCodecs", support.supported ? "compatible" : "limited", support.supported ? "VP9 720×1280 @ 30 fps accepté" : "Configuration VP9 témoin refusée", "Encodage vidéo final", true));
  } catch (e) { out.push(row("codecs", "WebCodecs", "incompatible", errorMessage(e), "Encodage vidéo final", true)); }
  out.push(feature("recorder", "MediaRecorder", "MediaRecorder" in window && "captureStream" in HTMLCanvasElement.prototype, "Vidéo témoin", true));
  out.push(feature("sw", "Service Worker", "serviceWorker" in navigator, "PWA et cache local", true));
  out.push(feature("cache", "Cache API", "caches" in window, "Mode hors ligne"));
  out.push(feature("locks", "Navigator Locks", "locks" in navigator, "Protection multi-onglets", true));
  out.push(feature("channel", "BroadcastChannel", "BroadcastChannel" in window, "Synchronisation multi-onglets", true));
  const browser = browserName(); const supported = browser.startsWith("Chrome") || browser.startsWith("Edge");
  out.push(row("browser", "Navigateur cible", supported ? "compatible" : "limited", browser, "Chrome ou Edge desktop officiellement supporté", true));
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  out.push(row("memory", "Mémoire annoncée", memory == null ? "untested" : memory >= 4 ? "compatible" : "limited", memory ? `${memory} Go` : "Non exposée", "Limites de rendu"));
  return out;
}

export async function getStorageSnapshot(): Promise<StorageSnapshot> {
  const estimate = await navigator.storage.estimate();
  return { usage: estimate.usage ?? 0, quota: estimate.quota ?? 0, persisted: "persisted" in navigator.storage ? await navigator.storage.persisted() : false };
}
export async function requestPersistentStorage(): Promise<StorageSnapshot> {
  if (!("persist" in navigator.storage)) throw new Error("Demande de persistance indisponible.");
  await navigator.storage.persist(); return getStorageSnapshot();
}
export function bestVideoMimeType(): string {
  if (!("MediaRecorder" in window)) return "";
  return ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find(MediaRecorder.isTypeSupported) ?? "";
}
export function browserName(): string {
  const ua = navigator.userAgent; const edge = ua.match(/Edg\/(\d+)/); if (edge) return `Edge ${edge[1]}`;
  const chrome = ua.match(/Chrome\/(\d+)/); if (chrome) return `Chrome ${chrome[1]}`;
  return ua.match(/Firefox\/(\d+)/) ? "Firefox" : ua.match(/Safari/) ? "Safari" : ua;
}
const errorMessage = (error: unknown) => error instanceof Error ? error.message : String(error);

async function workerRoundTrip(): Promise<number> {
  if (!("Worker" in window)) throw new Error("Worker absent");
  const source = "self.onmessage=e=>self.postMessage(e.data*2)"; const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
  const worker = new Worker(url); const value = await new Promise<number>((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(new Error("Timeout Worker")), 1500);
    worker.onmessage = event => { window.clearTimeout(timeout); resolve(event.data as number); };
    worker.onerror = () => reject(new Error("Exécution Worker échouée")); worker.postMessage(21);
  });
  worker.terminate(); URL.revokeObjectURL(url); return value;
}
