"use client";

// Helpers autour de la File System Access API.
// L'app peut demander un dossier local au user, y écrire des fichiers,
// et persister le handle dans IndexedDB pour survivre aux refresh.
//
// Support : Chrome / Edge / Brave / Opera / Arc. PAS Firefox ni Safari.

const HANDLE_DB = "socialstudio-fs";
const HANDLE_STORE = "handles";
const HANDLE_KEY = "root";

export function isFileSystemAccessSupported(): boolean {
  return typeof window !== "undefined" && "showDirectoryPicker" in window;
}

export async function pickDirectory(): Promise<FileSystemDirectoryHandle> {
  if (!isFileSystemAccessSupported()) {
    throw new Error("File System Access API non supportée par ce navigateur.");
  }
  const win = window as unknown as {
    showDirectoryPicker: (opts?: { mode?: "read" | "readwrite" }) => Promise<FileSystemDirectoryHandle>;
  };
  return win.showDirectoryPicker({ mode: "readwrite" });
}

type PermissionState = "granted" | "denied" | "prompt";

interface WithPermission {
  queryPermission: (opts: { mode: "read" | "readwrite" }) => Promise<PermissionState>;
  requestPermission: (opts: { mode: "read" | "readwrite" }) => Promise<PermissionState>;
}

export async function verifyPermission(
  handle: FileSystemDirectoryHandle,
  opts: { request?: boolean } = {}
): Promise<PermissionState> {
  const h = handle as unknown as WithPermission;
  const current = await h.queryPermission({ mode: "readwrite" });
  if (current === "granted") return "granted";
  if (!opts.request) return current;
  return h.requestPermission({ mode: "readwrite" });
}

// Demande au navigateur de rendre notre stockage résistant à l'éviction
// automatique. Concerne l'IDB de l'origine (où le handle du dossier est stocké),
// pas le dossier lui-même. Nécessite un geste utilisateur.
export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.storage) return false;
  try {
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

// --- persistance du handle dans IndexedDB ---------------------------------

function openHandleDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB indisponible."));
    const req = indexedDB.open(HANDLE_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(HANDLE_STORE)) db.createObjectStore(HANDLE_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function persistHandle(handle: FileSystemDirectoryHandle): Promise<void> {
  const db = await openHandleDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(HANDLE_STORE, "readwrite");
    tx.objectStore(HANDLE_STORE).put(handle, HANDLE_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function restoreHandle(): Promise<FileSystemDirectoryHandle | null> {
  try {
    const db = await openHandleDb();
    return await new Promise((resolve, reject) => {
      const req = db.transaction(HANDLE_STORE).objectStore(HANDLE_STORE).get(HANDLE_KEY);
      req.onsuccess = () => resolve((req.result as FileSystemDirectoryHandle | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function forgetHandle(): Promise<void> {
  try {
    const db = await openHandleDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(HANDLE_STORE, "readwrite");
      tx.objectStore(HANDLE_STORE).delete(HANDLE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // silent
  }
}

// --- opérations sur le dossier --------------------------------------------

async function resolveDir(
  root: FileSystemDirectoryHandle,
  segments: string[],
  create: boolean
): Promise<FileSystemDirectoryHandle> {
  let current = root;
  for (const segment of segments) {
    if (!segment) continue;
    current = await current.getDirectoryHandle(segment, { create });
  }
  return current;
}

function splitPath(path: string): { dirs: string[]; file: string } {
  const parts = path.split("/").filter(Boolean);
  const file = parts.pop() ?? "";
  return { dirs: parts, file };
}

export async function writeJson(
  root: FileSystemDirectoryHandle,
  path: string,
  data: unknown
): Promise<void> {
  await writeText(root, path, JSON.stringify(data, null, 2));
}

export async function writeText(
  root: FileSystemDirectoryHandle,
  path: string,
  text: string
): Promise<void> {
  const { dirs, file } = splitPath(path);
  const dir = await resolveDir(root, dirs, true);
  const handle = await dir.getFileHandle(file, { create: true });
  const writer = await handle.createWritable();
  await writer.write(text);
  await writer.close();
}

export async function writeBlob(
  root: FileSystemDirectoryHandle,
  path: string,
  blob: Blob
): Promise<void> {
  const { dirs, file } = splitPath(path);
  const dir = await resolveDir(root, dirs, true);
  const handle = await dir.getFileHandle(file, { create: true });
  const writer = await handle.createWritable();
  await writer.write(blob);
  await writer.close();
}

export async function readJson<T = unknown>(
  root: FileSystemDirectoryHandle,
  path: string
): Promise<T | null> {
  const text = await readText(root, path);
  if (text === null) return null;
  return JSON.parse(text) as T;
}

export async function readText(
  root: FileSystemDirectoryHandle,
  path: string
): Promise<string | null> {
  const blob = await readBlob(root, path);
  if (!blob) return null;
  return blob.text();
}

export async function readBlob(
  root: FileSystemDirectoryHandle,
  path: string
): Promise<Blob | null> {
  try {
    const { dirs, file } = splitPath(path);
    const dir = await resolveDir(root, dirs, false);
    const handle = await dir.getFileHandle(file);
    return await handle.getFile();
  } catch {
    return null;
  }
}

export async function deleteFile(
  root: FileSystemDirectoryHandle,
  path: string
): Promise<void> {
  try {
    const { dirs, file } = splitPath(path);
    const dir = await resolveDir(root, dirs, false);
    await dir.removeEntry(file);
  } catch {
    // silent (déjà absent)
  }
}

export async function removeDirectory(
  root: FileSystemDirectoryHandle,
  path: string
): Promise<void> {
  try {
    const parts = path.split("/").filter(Boolean);
    const last = parts.pop();
    if (!last) return;
    const parent = await resolveDir(root, parts, false);
    await parent.removeEntry(last, { recursive: true });
  } catch {
    // silent
  }
}

export async function ensureDirectory(
  root: FileSystemDirectoryHandle,
  path: string
): Promise<void> {
  const parts = path.split("/").filter(Boolean);
  await resolveDir(root, parts, true);
}

export async function listChildren(
  root: FileSystemDirectoryHandle,
  path = ""
): Promise<Array<{ name: string; kind: "file" | "directory" }>> {
  try {
    const parts = path.split("/").filter(Boolean);
    const dir = await resolveDir(root, parts, false);
    const dirWithIter = dir as FileSystemDirectoryHandle & {
      values: () => AsyncIterableIterator<FileSystemHandle>;
    };
    const out: Array<{ name: string; kind: "file" | "directory" }> = [];
    for await (const entry of dirWithIter.values()) {
      out.push({ name: entry.name, kind: entry.kind });
    }
    return out;
  } catch {
    return [];
  }
}
