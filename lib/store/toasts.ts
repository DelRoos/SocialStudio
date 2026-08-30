"use client";
import { create } from "zustand";

export type ToastKind = "success" | "error" | "info" | "warning" | "loading";

export interface Toast {
  id: string;
  kind: ToastKind;
  title: string;
  description?: string;
  icon?: string;
  duration?: number;   // ms, 0 = persistent
  actions?: Array<{ label: string; onClick: () => void; icon?: string }>;
}

interface ToastStore {
  toasts: Toast[];
  push: (t: Omit<Toast, "id">) => string;
  update: (id: string, patch: Partial<Toast>) => void;
  dismiss: (id: string) => void;
  clear: () => void;
}

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  push: (t) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const duration = t.duration ?? (t.kind === "error" ? 6000 : t.kind === "loading" ? 0 : 3500);
    set((s) => ({ toasts: [...s.toasts, { ...t, id, duration }] }));
    if (duration > 0) {
      setTimeout(() => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })), duration);
    }
    return id;
  },
  update: (id, patch) => set((s) => ({ toasts: s.toasts.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  clear: () => set({ toasts: [] }),
}));

/** Shortcut helpers */
export const toast = {
  success: (title: string, description?: string) => useToastStore.getState().push({ kind: "success", title, description }),
  error: (title: string, description?: string) => useToastStore.getState().push({ kind: "error", title, description }),
  info: (title: string, description?: string) => useToastStore.getState().push({ kind: "info", title, description }),
  warning: (title: string, description?: string) => useToastStore.getState().push({ kind: "warning", title, description }),
  loading: (title: string, description?: string) => useToastStore.getState().push({ kind: "loading", title, description, duration: 0 }),
  update: (id: string, patch: Partial<Toast>) => useToastStore.getState().update(id, patch),
  dismiss: (id: string) => useToastStore.getState().dismiss(id),
};
