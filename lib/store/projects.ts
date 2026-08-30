"use client";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { projects as fixtureProjects, type Project } from "@/lib/fixtures/projects";
import { idbStorage } from "./idb-storage";
import { useFolderMode, registerOnFolderConnected } from "./folder-mode";
import {
  appendEvent,
  readAllProjects,
  readIndex,
  removeProject as removeProjectFiles,
  writeIndex,
  writeProject,
} from "@/lib/storage/project-serializer";
import { toast } from "./toasts";

const FILE_MARKER = "socialstudio-project";
const FILE_VERSION = 1;

export interface ProjectExportFile {
  type: typeof FILE_MARKER;
  version: number;
  exportedAt: string;
  project: Project;
}

export interface ImportPreview {
  filename: string;
  project?: Project;
  conflict?: Project;
  error?: string;
}

export type ImportResolution = "replace" | "keep-both" | "skip";

interface UserProjectsState {
  userProjects: Project[];
  addProject: (p: Omit<Project, "id" | "briefsCount" | "activeCount" | "lastActivity">) => string;
  updateProject: (id: string, patch: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  duplicateProject: (id: string) => string | null;
  archiveProject: (id: string) => void;
  restoreProject: (id: string) => void;
}

const useUserProjects = create<UserProjectsState>()(
  persist(
    (set) => ({
      userProjects: [],
      addProject: (p) => {
        const id = slugify(p.name) || `project-${Date.now()}`;
        const now = new Date().toISOString();
        set((state) => ({
          userProjects: [
            {
              ...p,
              id,
              briefsCount: 0,
              activeCount: 0,
              lastActivity: formatRelativeTime(now),
              createdAt: now,
              updatedAt: now,
            },
            ...state.userProjects,
          ],
        }));
        return id;
      },
      updateProject: (id, patch) => {
        const now = new Date().toISOString();
        set((state) => ({
          userProjects: state.userProjects.map((p) =>
            p.id === id
              ? {
                  ...p,
                  ...patch,
                  lastActivity: formatRelativeTime(now),
                  updatedAt: now,
                }
              : p
          ),
        }));
      },
      deleteProject: (id) => {
        set((state) => ({
          userProjects: state.userProjects.filter((p) => p.id !== id),
        }));
      },
      duplicateProject: (id) => {
        const { userProjects } = useUserProjects.getState();
        const source = [...userProjects, ...fixtureProjects].find((p) => p.id === id);
        if (!source) return null;
        const baseName = source.name.endsWith(" (copie)") ? source.name : `${source.name} (copie)`;
        const takenIds = userProjects.map((p) => p.id);
        const newId = uniqueSlug(baseName, takenIds);
        const now = new Date().toISOString();
        const copy: Project = {
          ...source,
          id: newId,
          name: baseName,
          briefsCount: 0,
          activeCount: 0,
          lastActivity: formatRelativeTime(now),
          createdAt: now,
          updatedAt: now,
          archivedAt: undefined,
        };
        set((state) => ({ userProjects: [copy, ...state.userProjects] }));
        return newId;
      },
      archiveProject: (id) => {
        const now = new Date().toISOString();
        set((state) => ({
          userProjects: state.userProjects.map((p) =>
            p.id === id ? { ...p, archivedAt: now, updatedAt: now } : p
          ),
        }));
      },
      restoreProject: (id) => {
        const now = new Date().toISOString();
        set((state) => ({
          userProjects: state.userProjects.map((p) =>
            p.id === id ? { ...p, archivedAt: undefined, updatedAt: now, lastActivity: formatRelativeTime(now) } : p
          ),
        }));
      },
    }),
    {
      name: "socialstudio-projects",
      storage: createJSONStorage(() => idbStorage),
    }
  )
);

export function formatRelativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "—";
  const diffMs = Date.now() - then;
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "hier";
  if (days < 30) return `il y a ${days} j`;
  const months = Math.floor(days / 30);
  if (months < 12) return `il y a ${months} mois`;
  return `il y a ${Math.floor(days / 365)} an${days >= 730 ? "s" : ""}`;
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export function useAllProjects(): Project[] {
  const userProjects = useUserProjects((s) => s.userProjects);
  return [...userProjects, ...fixtureProjects];
}

export function useProject(id: string): Project | undefined {
  const all = useAllProjects();
  return all.find((p) => p.id === id);
}

export function useAddProject() {
  return useUserProjects((s) => s.addProject);
}

export function useUpdateProject() {
  return useUserProjects((s) => s.updateProject);
}

export function useDeleteProject() {
  return useUserProjects((s) => s.deleteProject);
}

export function useDuplicateProject() {
  return useUserProjects((s) => s.duplicateProject);
}

export function useArchiveProject() {
  return useUserProjects((s) => s.archiveProject);
}

export function useRestoreProject() {
  return useUserProjects((s) => s.restoreProject);
}

export function isUserProject(id: string): boolean {
  return useUserProjects.getState().userProjects.some((p) => p.id === id);
}

function getAllProjectsSnapshot(): Project[] {
  return [...useUserProjects.getState().userProjects, ...fixtureProjects];
}

function findProject(id: string): Project | undefined {
  return getAllProjectsSnapshot().find((p) => p.id === id);
}

export function exportProject(id: string): void {
  const project = findProject(id);
  if (!project) throw new Error(`Projet introuvable : ${id}`);
  const payload: ProjectExportFile = {
    type: FILE_MARKER,
    version: FILE_VERSION,
    exportedAt: new Date().toISOString(),
    project,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${project.id}.socialstudio.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function readImportFile(file: File): Promise<ImportPreview> {
  try {
    if (file.size > 20 * 1024 * 1024) {
      return { filename: file.name, error: "Fichier trop lourd (max 20 MB)." };
    }
    const raw = await file.text();
    const parsed = JSON.parse(raw) as Partial<ProjectExportFile>;
    if (parsed.type !== FILE_MARKER) {
      return { filename: file.name, error: `Fichier non reconnu (type attendu : ${FILE_MARKER}).` };
    }
    if (parsed.version !== FILE_VERSION) {
      return { filename: file.name, error: `Version ${parsed.version} non prise en charge (attendu : ${FILE_VERSION}).` };
    }
    const project = parsed.project;
    if (!project || typeof project !== "object" || typeof project.id !== "string" || typeof project.name !== "string") {
      return { filename: file.name, error: "Contenu de projet invalide." };
    }
    return {
      filename: file.name,
      project,
      conflict: findProject(project.id),
    };
  } catch (e) {
    return { filename: file.name, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function readImportFiles(files: FileList | File[]): Promise<ImportPreview[]> {
  return Promise.all(Array.from(files).map(readImportFile));
}

export function applyImport(preview: ImportPreview, resolution: ImportResolution): string | null {
  if (!preview.project) return null;
  if (resolution === "skip") return null;
  const { userProjects } = useUserProjects.getState();
  const state = useUserProjects.setState;
  if (resolution === "replace") {
    const source = preview.project;
    const existing = userProjects.find((p) => p.id === source.id);
    if (existing) {
      state({
        userProjects: userProjects.map((p) =>
          p.id === source.id ? { ...source, lastActivity: "à l'instant" } : p
        ),
      });
      return source.id;
    }
    state({
      userProjects: [{ ...source, lastActivity: "à l'instant" }, ...userProjects],
    });
    return source.id;
  }
  const base = preview.project;
  const suffix = " (import)";
  const rename = base.name.endsWith(suffix) ? base.name : `${base.name}${suffix}`;
  const newId = uniqueSlug(rename, userProjects.map((p) => p.id));
  state({
    userProjects: [
      {
        ...base,
        id: newId,
        name: rename,
        briefsCount: 0,
        activeCount: 0,
        lastActivity: "à l'instant",
      },
      ...userProjects,
    ],
  });
  return newId;
}

function uniqueSlug(name: string, taken: string[]): string {
  const base = slugify(name) || `project-${Date.now()}`;
  if (!taken.includes(base)) return base;
  let n = 2;
  while (taken.includes(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

// ---------------------------------------------------------------- Folder sync

const pendingWrites = new Map<string, ReturnType<typeof setTimeout>>();
const SYNC_DEBOUNCE_MS = 500;

function getFolderRoot(): FileSystemDirectoryHandle | null {
  const { status, handle } = useFolderMode.getState();
  return status === "connected" && handle ? handle : null;
}

function scheduleProjectWrite(project: Project): void {
  const existing = pendingWrites.get(project.id);
  if (existing) clearTimeout(existing);
  const timer = setTimeout(async () => {
    pendingWrites.delete(project.id);
    const root = getFolderRoot();
    if (!root) return;
    try {
      await writeProject(root, project);
      await writeIndex(root, useUserProjects.getState().userProjects);
      await appendEvent(root, {
        action: "project-updated",
        projectId: project.id,
        detail: project.name,
      });
    } catch (e) {
      console.error("[folder-sync] écriture projet échouée", project.id, e);
    }
  }, SYNC_DEBOUNCE_MS);
  pendingWrites.set(project.id, timer);
}

async function syncProjectDeletion(id: string): Promise<void> {
  const root = getFolderRoot();
  if (!root) return;
  try {
    await removeProjectFiles(root, id);
    await writeIndex(root, useUserProjects.getState().userProjects);
    await appendEvent(root, { action: "project-deleted", projectId: id });
  } catch (e) {
    console.error("[folder-sync] suppression projet échouée", id, e);
  }
}

// Force l'écriture immédiate d'un projet (contourne le debounce).
// À utiliser après une action utilisateur qui doit être visible dans le dossier
// avant redirection (ex: bouton "Créer le projet").
export async function flushProjectSync(id: string, action = "project-updated"): Promise<void> {
  const timer = pendingWrites.get(id);
  if (timer) {
    clearTimeout(timer);
    pendingWrites.delete(id);
  }
  const root = getFolderRoot();
  if (!root) return;
  const project = findProject(id);
  if (!project) return;
  await writeProject(root, project);
  await writeIndex(root, useUserProjects.getState().userProjects);
  await appendEvent(root, { action, projectId: id, detail: project.name });
}

// Force la suppression immédiate des fichiers d'un projet (avant Zustand delete).
export async function flushProjectDeletion(id: string, name?: string): Promise<void> {
  const timer = pendingWrites.get(id);
  if (timer) {
    clearTimeout(timer);
    pendingWrites.delete(id);
  }
  const root = getFolderRoot();
  if (!root) return;
  await removeProjectFiles(root, id);
  // L'index sera réécrit par la subscription après le state update.
  await appendEvent(root, { action: "project-deleted", projectId: id, detail: name });
}

export async function syncAllToFolder(): Promise<{ written: number }> {
  const root = getFolderRoot();
  if (!root) throw new Error("Aucun dossier connecté.");
  const projects = useUserProjects.getState().userProjects;
  for (const project of projects) {
    await writeProject(root, project);
  }
  await writeIndex(root, projects);
  await appendEvent(root, {
    action: "bulk-sync",
    detail: `${projects.length} projet(s) écrit(s)`,
  });
  return { written: projects.length };
}

export async function loadFromFolder(): Promise<{ loaded: number }> {
  const root = getFolderRoot();
  if (!root) throw new Error("Aucun dossier connecté.");
  const projects = await readAllProjects(root);
  useUserProjects.setState({ userProjects: projects });
  return { loaded: projects.length };
}

// Setup one-time des subscriptions.
let subscribed = false;
export function initFolderSync(): void {
  if (subscribed || typeof window === "undefined") return;
  subscribed = true;
  let previous = useUserProjects.getState().userProjects;
  useUserProjects.subscribe((state) => {
    const current = state.userProjects;
    if (current === previous) return;
    const prevMap = new Map(previous.map((p) => [p.id, p]));
    const currMap = new Map(current.map((p) => [p.id, p]));
    for (const [id, p] of currMap) {
      const prev = prevMap.get(id);
      if (prev !== p) scheduleProjectWrite(p);
    }
    for (const id of prevMap.keys()) {
      if (!currMap.has(id)) void syncProjectDeletion(id);
    }
    previous = current;
  });
  registerOnFolderConnected(performInitialSync);
}

// Décide automatiquement quoi faire quand un dossier vient d'être connecté.
// Phase "pick"     : premier choix par l'utilisateur → migration ou load complet
// Phase "bootstrap": handle restauré au boot → load uniquement si IDB est vide (recovery)
async function performInitialSync(
  root: FileSystemDirectoryHandle,
  phase: "pick" | "bootstrap"
): Promise<void> {
  try {
    const index = await readIndex(root);
    const folderHasData = !!index && index.entries.length > 0;
    const idbProjects = useUserProjects.getState().userProjects;
    const idbHasData = idbProjects.length > 0;

    // Bootstrap conservatif : ne touche pas les données déjà chargées
    if (phase === "bootstrap") {
      if (idbHasData) return; // le state runtime est déjà là, on laisse
      if (!folderHasData) return; // rien à charger
      const folderProjects = await readAllProjects(root);
      useUserProjects.setState({ userProjects: folderProjects });
      toast.info(
        "Projets chargés",
        `${folderProjects.length} projet(s) récupéré(s) depuis ${root.name}`
      );
      return;
    }

    // Phase pick — 4 cas
    if (!folderHasData && !idbHasData) return;

    if (!folderHasData && idbHasData) {
      // Migration IDB → dossier
      for (const p of idbProjects) await writeProject(root, p);
      await writeIndex(root, idbProjects);
      await appendEvent(root, {
        action: "bulk-migrate",
        detail: `${idbProjects.length} projet(s) migré(s) depuis le stockage navigateur`,
      });
      toast.success(
        "Migration terminée",
        `${idbProjects.length} projet(s) écrit(s) dans ${root.name}`
      );
      return;
    }

    if (folderHasData && !idbHasData) {
      const folderProjects = await readAllProjects(root);
      useUserProjects.setState({ userProjects: folderProjects });
      toast.success(
        "Projets chargés",
        `${folderProjects.length} projet(s) récupéré(s) depuis ${root.name}`
      );
      return;
    }

    // Les deux ont des données → merge (dossier prioritaire, IDB-only ajoutés)
    const folderProjects = await readAllProjects(root);
    const folderIds = new Set(folderProjects.map((p) => p.id));
    const additional = idbProjects.filter((p) => !folderIds.has(p.id));
    const merged = [...folderProjects, ...additional];
    useUserProjects.setState({ userProjects: merged });
    for (const p of additional) await writeProject(root, p);
    await writeIndex(root, merged);
    if (additional.length > 0) {
      toast.info(
        "Projets fusionnés",
        `${folderProjects.length} chargé(s) depuis le dossier, ${additional.length} ajouté(s) depuis le navigateur`
      );
    } else {
      toast.info(
        "Projets synchronisés",
        `${folderProjects.length} projet(s) alignés avec ${root.name}`
      );
    }
  } catch (e) {
    console.error("[folder-sync] initial sync failed", e);
    toast.error(
      "Synchronisation initiale impossible",
      e instanceof Error ? e.message : String(e)
    );
  }
}
