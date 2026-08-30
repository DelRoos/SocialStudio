const ROOT = "socialstudio-lab";
type OpfsStorage = StorageManager & { getDirectory: () => Promise<FileSystemDirectoryHandle> };

async function root(): Promise<FileSystemDirectoryHandle> {
  if (!("getDirectory" in navigator.storage)) throw new Error("OPFS indisponible.");
  const directory = await (navigator.storage as OpfsStorage).getDirectory();
  return directory.getDirectoryHandle(ROOT, { create: true });
}

async function parentFor(path: string, create = true): Promise<[FileSystemDirectoryHandle, string]> {
  const parts = path.split("/").filter(Boolean); const name = parts.pop();
  if (!name) throw new Error("Chemin OPFS invalide.");
  let parent = await root();
  for (const part of parts) parent = await parent.getDirectoryHandle(part, { create });
  return [parent, name];
}

export async function writeOpfsFile(path: string, data: Blob | ArrayBuffer | string): Promise<File> {
  const [parent, name] = await parentFor(path);
  const handle = await parent.getFileHandle(name, { create: true });
  const writable = await handle.createWritable(); await writable.write(data); await writable.close();
  return handle.getFile();
}

export async function readOpfsFile(path: string): Promise<File> {
  const [parent, name] = await parentFor(path, false); return (await parent.getFileHandle(name)).getFile();
}

export async function deleteOpfsFile(path: string): Promise<void> {
  const [parent, name] = await parentFor(path, false); await parent.removeEntry(name);
}

export async function sha256(data: Blob | ArrayBuffer | string): Promise<string> {
  const buffer = data instanceof Blob ? await data.arrayBuffer() : typeof data === "string" ? new TextEncoder().encode(data).buffer : data;
  const hash = await crypto.subtle.digest("SHA-256", buffer);
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("");
}

export async function verifyOpfsRoundTrip(): Promise<number> {
  const bytes = new TextEncoder().encode(`opfs-${crypto.randomUUID()}`); const path = "diagnostics/roundtrip.txt";
  await writeOpfsFile(path, bytes.buffer as ArrayBuffer); const restored = await readOpfsFile(path); await deleteOpfsFile(path);
  if (restored.size !== bytes.byteLength) throw new Error("Échec de vérification OPFS.");
  return restored.size;
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer()); let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export function base64ToBlob(value: string, type: string): Blob {
  const binary = atob(value); const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type });
}
