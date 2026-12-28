"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { StoredAttempt } from "./types";

const ATTEMPTS = "mockzen:attempts";
const listeners = new Set<() => void>();

export function readJson<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
}

/** Returns false when the browser refuses to store it (full or disabled). */
export function writeJson(key: string, value: unknown): boolean {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return false;
  }
  listeners.forEach((f) => f());
  return true;
}

function subscribe(f: () => void) {
  listeners.add(f);
  addEventListener("storage", f);
  return () => {
    listeners.delete(f);
    removeEventListener("storage", f);
  };
}
function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** undefined while rendering on the server, null when nothing is stored. */
export function useStored<T>(key: string): T | null | undefined {
  const raw = useSyncExternalStore<string | null | undefined>(subscribe, () => read(key), () => undefined);
  return useMemo(() => {
    if (raw === undefined || raw === null) return raw;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }, [raw]);
}
export const useAttempts = () => useStored<StoredAttempt[]>(ATTEMPTS);

/** Newest first. Old attempts are dropped if the browser runs out of room. */
export function saveAttempt(a: StoredAttempt): boolean {
  let list = [a, ...(readJson<StoredAttempt[]>(ATTEMPTS) ?? [])].slice(0, 15);
  while (list.length) {
    if (writeJson(ATTEMPTS, list)) return true;
    list = list.slice(0, -1);
  }
  return false;
}
