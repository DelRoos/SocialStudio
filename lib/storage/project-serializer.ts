"use client";

// Sérialise / désérialise un Project vers/depuis l'arborescence du dossier local.
//
// Structure écrite dans le dossier racine :
//   projects.json                        (index minimal)
//   events.json                          (historique)
//   projects/{id}/project.json           (metadata sans binaires)
//   projects/{id}/brand-tokens.json      (parsedDesign, séparé)
//   projects/{id}/brand/logo.{ext}       (fichier physique)
//   projects/{id}/assets/{assetId}.{ext} (fichiers physiques)
//   projects/{id}/productions/           (vide, futur)
//   projects/{id}/renders/               (vide, futur)
//   projects/{id}/exports/               (vide, futur)

import type { Project, ProjectAsset, ParsedDesign } from "@/lib/fixtures/projects";
import {
  ensureDirectory,
  readBlob,
  readJson,
  removeDirectory,
  writeBlob,
  writeJson,
  listChildren,
} from "./folder-sync";

const INDEX_FILE = "projects.json";
const EVENTS_FILE = "events.json";
const PROJECTS_DIR = "projects";

const SUBFOLDERS = ["brand", "assets", "productions", "renders", "exports"] as const;

// ---------------------------------------------------------------- Types stockage

interface StoredBinaryRef {
  path: string;      // relatif au dossier projet, ex "brand/logo.png"
  mimeType: string;
  size?: number;
}

interface StoredAsset extends Omit<ProjectAsset, "url"> {
  ref: StoredBinaryRef;
}

interface StoredProject extends Omit<Project, "logoUrl" | "assets" | "parsedDesign"> {
  logoRef?: StoredBinaryRef;
  assets?: StoredAsset[];
}

export interface ProjectIndexEntry {
  id: string;
  name: string;
  updatedAt: string;
}

export interface ProjectsIndex {
  version: 1;
  updatedAt: string;
  entries: ProjectIndexEntry[];
}

export interface EventLogEntry {
  id: string;
  at: string;
  action: string;
  projectId?: string;
  detail?: string;
}

// ---------------------------------------------------------------- Utils base64

const DATA_URL_RX = /^data:([^;,]+)(;base64)?,(.*)$/;

function isDataUrl(value: string): boolean {
  return DATA_URL_RX.test(value);
}

function dataUrlToBlob(dataUrl: string): Blob {
  const match = DATA_URL_RX.exec(dataUrl);
  if (!match) throw new Error("Data URL invalide.");
  const mime = match[1] || "application/octet-stream";
  const isBase64 = !!match[2];
  const raw = match[3];
  if (isBase64) {
    const binary = atob(raw);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }
  return new Blob([decodeURIComponent(raw)], { type: mime });
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function extForMime(mime: string): string {
  const map: Record<string, string> = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/svg+xml": "svg",
    "video/mp4": "mp4",
    "video/webm": "webm",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
    "audio/ogg": "ogg",
  };
  return map[mime] ?? "bin";
}

// ---------------------------------------------------------------- Écriture

function projectRoot(id: string): string {
  return `${PROJECTS_DIR}/${id}`;
}

export async function ensureProjectStructure(
  root: FileSystemDirectoryHandle,
  id: string
): Promise<void> {
  for (const sub of SUBFOLDERS) {
    await ensureDirectory(root, `${projectRoot(id)}/${sub}`);
  }
}

export async function writeProject(
  root: FileSystemDirectoryHandle,
  project: Project
): Promise<void> {
  await ensureProjectStructure(root, project.id);
  const base = projectRoot(project.id);

  // 1) Logo
  let logoRef: StoredBinaryRef | undefined;
  if (project.logoUrl) {
    if (isDataUrl(project.logoUrl)) {
      const blob = dataUrlToBlob(project.logoUrl);
      const ext = extForMime(blob.type);
      const path = `brand/logo.${ext}`;
      await writeBlob(root, `${base}/${path}`, blob);
      logoRef = { path, mimeType: blob.type, size: blob.size };
    } else {
      // URL absolue — on la garde tel quel dans les meta
      logoRef = { path: project.logoUrl, mimeType: "external/url" };
    }
  }

  // 2) Assets
  let storedAssets: StoredAsset[] | undefined;
  if (project.assets && project.assets.length > 0) {
    storedAssets = [];
    for (const asset of project.assets) {
      const { url, ...meta } = asset;
      if (isDataUrl(url)) {
        const blob = dataUrlToBlob(url);
        const ext = extForMime(blob.type);
        const path = `assets/${asset.id}.${ext}`;
        await writeBlob(root, `${base}/${path}`, blob);
        storedAssets.push({ ...meta, ref: { path, mimeType: blob.type, size: blob.size } });
      } else {
        storedAssets.push({
          ...meta,
          ref: { path: url, mimeType: asset.mimeType || "external/url" },
        });
      }
    }
  }

  // 3) brand-tokens.json (parsedDesign séparé)
  if (project.parsedDesign) {
    await writeJson(root, `${base}/brand-tokens.json`, project.parsedDesign);
  }

  // 4) project.json (le reste)
  const { logoUrl: _logo, assets: _assets, parsedDesign: _design, ...rest } = project;
  void _logo; void _assets; void _design;
  const stored: StoredProject = {
    ...rest,
    logoRef,
    assets: storedAssets,
  };
  await writeJson(root, `${base}/project.json`, stored);
}

export async function removeProject(
  root: FileSystemDirectoryHandle,
  id: string
): Promise<void> {
  await removeDirectory(root, projectRoot(id));
}

// ---------------------------------------------------------------- Lecture

async function readBinary(
  root: FileSystemDirectoryHandle,
  base: string,
  ref: StoredBinaryRef
): Promise<string> {
  if (ref.mimeType === "external/url") return ref.path;
  const blob = await readBlob(root, `${base}/${ref.path}`);
  if (!blob) throw new Error(`Fichier introuvable : ${ref.path}`);
  return blobToDataUrl(blob);
}

export async function readProject(
  root: FileSystemDirectoryHandle,
  id: string
): Promise<Project | null> {
  const base = projectRoot(id);
  const stored = await readJson<StoredProject>(root, `${base}/project.json`);
  if (!stored) return null;

  const project: Project = {
    ...stored,
    id: stored.id ?? id,
  } as unknown as Project;

  if (stored.logoRef) {
    project.logoUrl = await readBinary(root, base, stored.logoRef);
  }

  if (stored.assets && stored.assets.length > 0) {
    project.assets = await Promise.all(
      stored.assets.map(async ({ ref, ...meta }) => ({
        ...meta,
        url: await readBinary(root, base, ref),
      } as ProjectAsset))
    );
  }

  const tokens = await readJson<ParsedDesign>(root, `${base}/brand-tokens.json`);
  if (tokens) project.parsedDesign = tokens;

  return project;
}

// ---------------------------------------------------------------- Index & events

export async function writeIndex(
  root: FileSystemDirectoryHandle,
  projects: Project[]
): Promise<void> {
  const index: ProjectsIndex = {
    version: 1,
    updatedAt: new Date().toISOString(),
    entries: projects.map((p) => ({
      id: p.id,
      name: p.name,
      updatedAt: new Date().toISOString(),
    })),
  };
  await writeJson(root, INDEX_FILE, index);
}

export async function readIndex(
  root: FileSystemDirectoryHandle
): Promise<ProjectsIndex | null> {
  return readJson<ProjectsIndex>(root, INDEX_FILE);
}

export async function appendEvent(
  root: FileSystemDirectoryHandle,
  entry: Omit<EventLogEntry, "id" | "at">
): Promise<void> {
  const existing = (await readJson<EventLogEntry[]>(root, EVENTS_FILE)) ?? [];
  existing.push({
    id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    at: new Date().toISOString(),
    ...entry,
  });
  // Cap à 500 événements pour ne pas gonfler.
  const trimmed = existing.length > 500 ? existing.slice(-500) : existing;
  await writeJson(root, EVENTS_FILE, trimmed);
}

// ---------------------------------------------------------------- Bulk load

export async function readAllProjects(
  root: FileSystemDirectoryHandle
): Promise<Project[]> {
  const children = await listChildren(root, PROJECTS_DIR);
  const dirs = children.filter((c) => c.kind === "directory").map((c) => c.name);
  const results = await Promise.all(dirs.map((id) => readProject(root, id).catch(() => null)));
  return results.filter((p): p is Project => p !== null);
}
