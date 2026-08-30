"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type TaskKind = "script" | "voice-tts" | "whisper" | "motion" | "render" | "audit" | "package" | "scout";
export type TaskStatus = "queued" | "running" | "paused" | "done" | "failed";

export interface Task {
  id: string;
  briefId: string;
  briefTitle?: string;
  agent: string;
  kind: TaskKind;
  label: string;
  progress: number; // 0-100
  status: TaskStatus;
  startedAt: number;
  updatedAt: number;
  eta?: string;
  message?: string;
  cost?: number;
  canPause: boolean;
  errors?: string[];
  // resumability info :
  checkpoint?: any; // where to resume from
}

interface TaskStore {
  tasks: Task[];
  addTask: (t: Omit<Task, "id" | "startedAt" | "updatedAt">) => string;
  updateTask: (id: string, patch: Partial<Task>) => void;
  removeTask: (id: string) => void;
  pauseTask: (id: string) => void;
  resumeTask: (id: string) => void;
  clearDone: () => void;
}
// Derived helpers (use outside selectors)
export const selectRunning = (tasks: Task[]) =>
  tasks.filter((t) => t.status === "running" || t.status === "queued" || t.status === "paused");
export const selectRunningCount = (tasks: Task[]) =>
  tasks.filter((t) => t.status === "running" || t.status === "queued").length;

export const useTaskStore = create<TaskStore>()(
  persist(
    (set) => ({
      tasks: [],
      addTask: (t) => {
        const id = `task_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const now = Date.now();
        set((s) => ({
          tasks: [...s.tasks, { ...t, id, startedAt: now, updatedAt: now }],
        }));
        return id;
      },
      updateTask: (id, patch) =>
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: Date.now() } : t)),
        })),
      removeTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),
      pauseTask: (id) =>
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === id ? { ...t, status: "paused", updatedAt: Date.now() } : t)),
        })),
      resumeTask: (id) =>
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === id ? { ...t, status: "running", updatedAt: Date.now() } : t)),
        })),
      clearDone: () => set((s) => ({ tasks: s.tasks.filter((t) => t.status !== "done" && t.status !== "failed") })),
    }),
    {
      name: "socialstudio-tasks-v1",
      partialize: (state) => ({ tasks: state.tasks }),
      skipHydration: true,   // hydrate manually client-side to avoid SSR mismatch
    }
  )
);

// -------- Tick simulation (fake progress) --------
// In real app this would be replaced by SSE/WebSocket from backend job queue.
export function startTaskSimulation() {
  if (typeof window === "undefined") return;
  const alreadyRunning = (window as any).__ss_task_ticker;
  if (alreadyRunning) return;
  (window as any).__ss_task_ticker = setInterval(() => {
    const { tasks, updateTask } = useTaskStore.getState();
    tasks.forEach((t) => {
      if (t.status !== "running") return;
      const inc = 0.5 + Math.random() * 2;
      const next = Math.min(100, t.progress + inc);
      if (next >= 100) {
        updateTask(t.id, { progress: 100, status: "done", message: "Terminé" });
      } else {
        updateTask(t.id, { progress: next });
      }
    });
  }, 800);
}
