import type { LocalAsset, LocalCheckpoint, LocalEvent, LocalJob, LocalProject, NetworkAuditEntry, PerformanceMeasure } from "./types";
export const LAB_DB_NAME = "socialstudio-local-lab";
export type LabStoreName = "projects" | "assets" | "jobs" | "checkpoints" | "events" | "metrics" | "networkAudit";
export type LabRecord = LocalProject | LocalAsset | LocalJob | LocalCheckpoint | LocalEvent | PerformanceMeasure | NetworkAuditEntry;
let opening: Promise<IDBDatabase> | null = null;

export function openLabDb(): Promise<IDBDatabase> {
  if (!globalThis.indexedDB) return Promise.reject(new Error("IndexedDB indisponible."));
  if (opening) return opening;
  opening = new Promise((resolve, reject) => {
    const req = indexedDB.open(LAB_DB_NAME, 1);
    req.onupgradeneeded = () => createStores(req.result);
    req.onsuccess = () => { req.result.onversionchange = () => req.result.close(); resolve(req.result); };
    req.onerror = () => { opening = null; reject(req.error); };
  });
  return opening;
}

function createStores(db: IDBDatabase): void {
  const names: LabStoreName[] = ["projects", "assets", "jobs", "checkpoints", "events", "metrics", "networkAudit"];
  names.forEach((name) => {
    if (db.objectStoreNames.contains(name)) return;
    const store = db.createObjectStore(name, { keyPath: "id" });
    if (!["metrics", "networkAudit"].includes(name)) store.createIndex("projectId", "projectId");
    store.createIndex("createdAt", "createdAt");
  });
}

function waitRequest<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
}
function waitTx(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => { tx.oncomplete = () => resolve(); tx.onerror = tx.onabort = () => reject(tx.error); });
}

export async function putLabRecord(store: LabStoreName, value: LabRecord): Promise<void> {
  const tx = (await openLabDb()).transaction(store, "readwrite", { durability: "strict" });
  tx.objectStore(store).put(value); await waitTx(tx);
}
export async function putLabRecords(store: LabStoreName, values: LabRecord[]): Promise<void> {
  if (!values.length) return;
  const tx = (await openLabDb()).transaction(store, "readwrite", { durability: "strict" });
  values.forEach((value) => tx.objectStore(store).put(value)); await waitTx(tx);
}
export async function getLabRecord<T extends LabRecord>(store: LabStoreName, id: string): Promise<T | undefined> {
  const db = await openLabDb(); return waitRequest(db.transaction(store).objectStore(store).get(id)) as Promise<T | undefined>;
}
export async function getAllLabRecords<T extends LabRecord>(store: LabStoreName): Promise<T[]> {
  const db = await openLabDb(); return waitRequest(db.transaction(store).objectStore(store).getAll()) as Promise<T[]>;
}
export async function getProjectRecords<T extends LabRecord>(store: LabStoreName, projectId: string): Promise<T[]> {
  const db = await openLabDb(); const index = db.transaction(store).objectStore(store).index("projectId");
  return waitRequest(index.getAll(IDBKeyRange.only(projectId))) as Promise<T[]>;
}
export async function deleteLabRecord(store: LabStoreName, id: string): Promise<void> {
  const tx = (await openLabDb()).transaction(store, "readwrite", { durability: "strict" });
  tx.objectStore(store).delete(id); await waitTx(tx);
}
export function makeId(prefix: string): string { return `${prefix}_${Date.now().toString(36)}_${crypto.randomUUID().slice(0, 8)}`; }

export async function markRunningJobsInterrupted(): Promise<LocalJob[]> {
  const jobs = await getAllLabRecords<LocalJob>("jobs");
  const rows = jobs.filter(j => j.status === "running").map(j => ({
    ...j, status: "interrupted" as const, nextAction: "Reprendre depuis le dernier checkpoint", updatedAt: new Date().toISOString(),
  }));
  await putLabRecords("jobs", rows); return rows;
}

export async function appendEvent(message: string, level: LocalEvent["level"] = "info", category: LocalEvent["category"] = "system", projectId?: string): Promise<LocalEvent> {
  const row: LocalEvent = { id: makeId("evt"), projectId, level, category, message, createdAt: new Date().toISOString() };
  await putLabRecord("events", row); return row;
}
