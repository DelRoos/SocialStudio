"use client";
import type { StateStorage } from "zustand/middleware";

const DB_NAME = "socialstudio-store";
const STORE = "keyval";

const isBrowser = typeof window !== "undefined" && typeof indexedDB !== "undefined";

let opening: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!isBrowser) return Promise.reject(new Error("SSR"));
  if (opening) return opening;
  opening = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      opening = null;
      reject(req.error);
    };
  });
  return opening;
}

async function idbGet(key: string): Promise<string | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).get(key);
    req.onsuccess = () => resolve((req.result as string | undefined) ?? null);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet(key: string, value: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbDel(key: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export const idbStorage: StateStorage = {
  getItem: async (name) => {
    if (!isBrowser) return null;
    try {
      const fromIdb = await idbGet(name);
      if (fromIdb !== null) return fromIdb;
      const legacy = localStorage.getItem(name);
      if (legacy !== null) {
        await idbSet(name, legacy);
        localStorage.removeItem(name);
        return legacy;
      }
      return null;
    } catch (e) {
      console.error("[idb-storage] getItem failed", e);
      return typeof localStorage !== "undefined" ? localStorage.getItem(name) : null;
    }
  },
  setItem: async (name, value) => {
    if (!isBrowser) return;
    try {
      await idbSet(name, value);
    } catch (e) {
      console.error("[idb-storage] setItem failed, falling back to localStorage", e);
      localStorage.setItem(name, value);
    }
  },
  removeItem: async (name) => {
    if (!isBrowser) return;
    try {
      await idbDel(name);
    } catch (e) {
      console.error("[idb-storage] removeItem failed", e);
    }
    localStorage.removeItem(name);
  },
};
