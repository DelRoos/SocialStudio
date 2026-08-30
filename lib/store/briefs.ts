"use client";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { briefs as fixtureBriefs, type Brief } from "@/lib/fixtures/briefs";
import { idbStorage } from "./idb-storage";

interface UserBriefsState {
  userBriefs: Brief[];
  addBrief: (b: Omit<Brief, "id" | "status">) => string;
  updateBrief: (id: string, patch: Partial<Brief>) => void;
  deleteBrief: (id: string) => void;
  archiveBrief: (id: string) => void;
  restoreBrief: (id: string) => void;
}

const useUserBriefs = create<UserBriefsState>()(
  persist(
    (set) => ({
      userBriefs: [],
      addBrief: (b) => {
        const id = `brief_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        set((state) => ({
          userBriefs: [
            { ...b, id, status: "draft" } as Brief,
            ...state.userBriefs,
          ],
        }));
        return id;
      },
      updateBrief: (id, patch) => {
        set((state) => ({
          userBriefs: state.userBriefs.map((b) =>
            b.id === id ? { ...b, ...patch, updatedAt: new Date().toISOString() } : b
          ),
        }));
      },
      deleteBrief: (id) => {
        set((state) => ({ userBriefs: state.userBriefs.filter((b) => b.id !== id) }));
      },
      archiveBrief: (id) => {
        const now = new Date().toISOString();
        set((state) => ({
          userBriefs: state.userBriefs.map((b) =>
            b.id === id ? { ...b, archivedAt: now, status: "archived", updatedAt: now } : b
          ),
        }));
      },
      restoreBrief: (id) => {
        const now = new Date().toISOString();
        set((state) => ({
          userBriefs: state.userBriefs.map((b) =>
            b.id === id ? { ...b, archivedAt: undefined, status: b.step1 ? "step1" : "draft", updatedAt: now } : b
          ),
        }));
      },
    }),
    {
      name: "socialstudio-briefs",
      storage: createJSONStorage(() => idbStorage),
      version: 2,
      migrate: (persistedState, version) => {
        const state = (persistedState ?? {}) as { userBriefs?: unknown[] };
        if (version < 2) {
          const raw = Array.isArray(state.userBriefs) ? state.userBriefs : [];
          return {
            userBriefs: raw.map((b: unknown) => normalizeLegacyBrief(b as Record<string, unknown>)),
          };
        }
        return persistedState as { userBriefs: Brief[] };
      },
    }
  )
);

// Convertit un brief de l'ancien schéma vers le nouveau. Best-effort, jamais crash.
function normalizeLegacyBrief(b: Record<string, unknown>): Brief {
  const now = new Date().toISOString();
  const outputs = Array.isArray(b.outputs) ? (b.outputs as Array<Record<string, unknown>>) : [];
  const targetPlatforms = Array.isArray(b.targetPlatforms)
    ? (b.targetPlatforms as Brief["targetPlatforms"])
    : (outputs.map((o) => o.platform).filter(Boolean) as Brief["targetPlatforms"]);
  const targetFormats = Array.isArray(b.targetFormats)
    ? (b.targetFormats as Brief["targetFormats"])
    : (outputs.map((o) => o.format).filter(Boolean) as Brief["targetFormats"]);
  const languages = Array.isArray(b.languages) ? (b.languages as string[]) : [];
  return {
    id: String(b.id ?? `brief_${Date.now().toString(36)}`),
    projectId: String(b.projectId ?? ""),
    createdAt: String(b.createdAt ?? now),
    updatedAt: String(b.updatedAt ?? now),
    archivedAt: typeof b.archivedAt === "string" ? b.archivedAt : undefined,
    idea: String(b.idea ?? b.intent ?? b.title ?? ""),
    targetPlatforms: Array.from(new Set(targetPlatforms)),
    targetFormats: Array.from(new Set(targetFormats)),
    language: String(b.language ?? languages[0] ?? "fr"),
    status: (b.status as Brief["status"]) ?? "draft",
    step1: (b.step1 as Brief["step1"]) ?? undefined,
  };
}

export function useAllBriefs(): Brief[] {
  const userBriefs = useUserBriefs((s) => s.userBriefs);
  return [...userBriefs, ...fixtureBriefs];
}

export function useBrief(id: string): Brief | undefined {
  return useAllBriefs().find((b) => b.id === id);
}

export function useBriefsByProject(projectId: string): Brief[] {
  return useAllBriefs().filter((b) => b.projectId === projectId);
}

export function useAddBrief() {
  return useUserBriefs((s) => s.addBrief);
}

export function useUpdateBrief() {
  return useUserBriefs((s) => s.updateBrief);
}

export function useDeleteBrief() {
  return useUserBriefs((s) => s.deleteBrief);
}

export function useArchiveBrief() {
  return useUserBriefs((s) => s.archiveBrief);
}

export function useRestoreBrief() {
  return useUserBriefs((s) => s.restoreBrief);
}

export function isUserBrief(id: string): boolean {
  return useUserBriefs.getState().userBriefs.some((b) => b.id === id);
}

export function findBrief(id: string): Brief | undefined {
  const all = [...useUserBriefs.getState().userBriefs, ...fixtureBriefs];
  return all.find((b) => b.id === id);
}
