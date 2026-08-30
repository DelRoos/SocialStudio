"use client";

import { create } from "zustand";
import {
  forgetHandle,
  isFileSystemAccessSupported,
  persistHandle,
  pickDirectory,
  requestPersistentStorage,
  restoreHandle,
  verifyPermission,
} from "@/lib/storage/folder-sync";

// Callback pattern pour éviter la dépendance circulaire folder-mode ↔ projects.
type OnConnectedCallback = (root: FileSystemDirectoryHandle, phase: "pick" | "bootstrap") => Promise<void>;
let onConnectedCallback: OnConnectedCallback | null = null;
export function registerOnFolderConnected(cb: OnConnectedCallback): void {
  onConnectedCallback = cb;
}

export type FolderStatus =
  | "unsupported"   // navigateur non compatible
  | "unset"         // aucun dossier configuré
  | "reconnecting"  // handle restauré, vérification en cours
  | "denied"        // permission refusée par le user
  | "connected"     // OK, prêt à écrire
  | "error";        // erreur technique

interface FolderModeState {
  status: FolderStatus;
  handle: FileSystemDirectoryHandle | null;
  folderName: string | null;
  error: string | null;
  bootstrapped: boolean;

  bootstrap: () => Promise<void>;
  pick: () => Promise<void>;
  reconnect: () => Promise<void>;
  disconnect: () => Promise<void>;
}

export const useFolderMode = create<FolderModeState>((set, get) => ({
  status: "unset",
  handle: null,
  folderName: null,
  error: null,
  bootstrapped: false,

  bootstrap: async () => {
    if (get().bootstrapped) return;
    set({ bootstrapped: true });
    if (!isFileSystemAccessSupported()) {
      set({ status: "unsupported" });
      return;
    }
    const handle = await restoreHandle();
    if (!handle) {
      set({ status: "unset" });
      return;
    }
    set({ status: "reconnecting", handle, folderName: handle.name });
    try {
      const perm = await verifyPermission(handle, { request: false });
      if (perm === "granted") {
        set({ status: "connected", error: null });
        if (onConnectedCallback) await onConnectedCallback(handle, "bootstrap");
      } else {
        set({ status: "denied" });
      }
    } catch (e) {
      set({ status: "error", error: errorMessage(e) });
    }
  },

  pick: async () => {
    if (!isFileSystemAccessSupported()) {
      set({ status: "unsupported" });
      return;
    }
    try {
      const handle = await pickDirectory();
      const perm = await verifyPermission(handle, { request: true });
      if (perm !== "granted") {
        set({ status: "denied", handle, folderName: handle.name });
        return;
      }
      await persistHandle(handle);
      // Demande de stockage persistant : protège le handle IDB de l'éviction navigateur
      void requestPersistentStorage();
      set({ status: "connected", handle, folderName: handle.name, error: null });
      if (onConnectedCallback) await onConnectedCallback(handle, "pick");
    } catch (e) {
      const msg = errorMessage(e);
      // Le user a fermé le picker sans choisir : pas une erreur.
      if (/aborted|user activation|cancel|dismiss/i.test(msg)) return;
      set({ status: "error", error: msg });
    }
  },

  reconnect: async () => {
    const { handle } = get();
    if (!handle) {
      await get().pick();
      return;
    }
    try {
      const perm = await verifyPermission(handle, { request: true });
      if (perm === "granted") {
        set({ status: "connected", error: null });
      } else {
        set({ status: "denied" });
      }
    } catch (e) {
      set({ status: "error", error: errorMessage(e) });
    }
  },

  disconnect: async () => {
    await forgetHandle();
    set({ status: "unset", handle: null, folderName: null, error: null });
  },
}));

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
