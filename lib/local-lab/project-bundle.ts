import { getLabRecord, getProjectRecords, makeId, putLabRecord, putLabRecords } from "./db";
import { base64ToBlob, blobToBase64, readOpfsFile, sha256, writeOpfsFile } from "./opfs";
import { downloadBlob } from "./renderers";
import type { LocalAsset, LocalCheckpoint, LocalEvent, LocalJob, LocalProject, ProjectBundle, ProjectBundleManifestEntry } from "./types";

export const DEMO_PROJECT_ID = "iteration-0-deutsch-exam";

export async function ensureDemoProject(): Promise<LocalProject> {
  const existing = await getLabRecord<LocalProject>("projects", DEMO_PROJECT_ID); if (existing) return existing;
  const now = new Date().toISOString();
  const project: LocalProject = { id: DEMO_PROJECT_ID, schemaVersion: 1, name: "Deutsch Exam — Faisabilité", description: "Tu apprends des mots… mais tu les oublies ?", colors: ["#FFCC00", "#00D9FF", "#0A0A0B"], fonts: ["Inter", "system-ui"], workflowState: "draft", currentStep: "diagnostic", productionId: makeId("production"), createdAt: now, updatedAt: now };
  await putLabRecord("projects", project); return project;
}

const allowed = ["image/png", "image/jpeg", "image/svg+xml", "audio/wav", "audio/mpeg", "audio/ogg", "video/mp4", "video/webm", "application/json"];
export async function importLocalAsset(file: File, projectId = DEMO_PROJECT_ID): Promise<LocalAsset> {
  if (!allowed.includes(file.type)) throw new Error(`Type non supporté : ${file.type || "inconnu"}`);
  if (file.size > 100 * 1024 * 1024) throw new Error("L'asset dépasse la limite de test de 100 Mo.");
  const id = makeId("asset"); const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "-"); const path = `projects/${projectId}/assets/${id}-${safe}`;
  await writeOpfsFile(path, file); const meta = await mediaMetadata(file); const kind = file.type.startsWith("image/") ? (file.type === "image/svg+xml" ? "svg" : "image") : file.type.startsWith("audio/") ? "audio" : file.type.startsWith("video/") ? "video" : file.type === "application/json" ? "json" : "other";
  const asset: LocalAsset = { id, projectId, name: file.name, path, mimeType: file.type, size: file.size, hash: await sha256(file), kind, ...meta, createdAt: new Date().toISOString() };
  await putLabRecord("assets", asset); return asset;
}

async function mediaMetadata(file: File): Promise<{ width?: number; height?: number; duration?: number }> {
  if (file.type.startsWith("image/") && file.type !== "image/svg+xml") return new Promise((resolve, reject) => { const image = new Image(); const url = URL.createObjectURL(file); image.onload = () => { resolve({ width: image.naturalWidth, height: image.naturalHeight }); URL.revokeObjectURL(url); }; image.onerror = () => reject(new Error("Image indécodable.")); image.src = url; });
  if (file.type.startsWith("audio/") || file.type.startsWith("video/")) return new Promise((resolve, reject) => { const media = document.createElement(file.type.startsWith("audio/") ? "audio" : "video"); const url = URL.createObjectURL(file); media.onloadedmetadata = () => { const video = media as HTMLVideoElement; resolve({ duration: media.duration, width: video.videoWidth || undefined, height: video.videoHeight || undefined }); URL.revokeObjectURL(url); }; media.onerror = () => reject(new Error("Média indécodable.")); media.src = url; });
  return {};
}

export async function exportProjectBundle(projectId = DEMO_PROJECT_ID): Promise<ProjectBundle> {
  const project = await getLabRecord<LocalProject>("projects", projectId); if (!project) throw new Error("Projet local introuvable.");
  const assets = await getProjectRecords<LocalAsset>("assets", projectId); const packedAssets = await Promise.all(assets.map(async asset => ({ ...asset, base64: await blobToBase64(await readOpfsFile(asset.path)) })));
  const checkpoints = await getProjectRecords<LocalCheckpoint>("checkpoints", projectId); const jobs = await getProjectRecords<LocalJob>("jobs", projectId); const events = await getProjectRecords<LocalEvent>("events", projectId);
  const manifest: ProjectBundleManifestEntry[] = [];
  manifest.push(await entry(project.id, "project", "project.json", JSON.stringify(project), []));
  for (const asset of assets) manifest.push({ id: asset.id, type: "asset", path: asset.path, size: asset.size, hash: asset.hash, version: 1, dependencies: [project.id] });
  for (const item of checkpoints) manifest.push(await entry(item.id, "checkpoint", `checkpoints/${item.id}.json`, JSON.stringify(item), [project.id, item.jobId]));
  const bundle: ProjectBundle = { format: "socialstudio.contentflow", formatVersion: 1, exportedAt: new Date().toISOString(), project, assets: packedAssets, checkpoints, jobs, events, manifest };
  downloadBlob(new Blob([JSON.stringify(bundle)], { type: "application/vnd.socialstudio.contentflow+json" }), "deutsch-exam-faisabilite.contentflow"); return bundle;
}

async function entry(id: string, type: ProjectBundleManifestEntry["type"], path: string, data: string, dependencies: string[]): Promise<ProjectBundleManifestEntry> {
  return { id, type, path, size: new TextEncoder().encode(data).byteLength, hash: await sha256(data), version: 1, dependencies };
}

export async function restoreProjectBundle(file: File): Promise<ProjectBundle> {
  let bundle: ProjectBundle; try { bundle = JSON.parse(await file.text()) as ProjectBundle; } catch { throw new Error("Fichier projet illisible ou corrompu."); }
  if (bundle.format !== "socialstudio.contentflow" || bundle.formatVersion !== 1) throw new Error("Version de fichier projet non supportée.");
  const projectEntry = bundle.manifest.find(item => item.type === "project"); if (!projectEntry || projectEntry.hash !== await sha256(JSON.stringify(bundle.project))) throw new Error("Empreinte du projet incorrecte.");
  for (const asset of bundle.assets) { const blob = base64ToBlob(asset.base64, asset.mimeType); if (await sha256(blob) !== asset.hash) throw new Error(`Asset corrompu : ${asset.name}`); await writeOpfsFile(asset.path, blob); }
  await putLabRecord("projects", bundle.project); await putLabRecords("assets", bundle.assets.map(({ base64: _, ...asset }) => asset)); await putLabRecords("checkpoints", bundle.checkpoints); await putLabRecords("jobs", bundle.jobs); await putLabRecords("events", bundle.events); return bundle;
}
