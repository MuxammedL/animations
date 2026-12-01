import { useSyncExternalStore } from "react";

const KEY = "aoc-favorites";
const listeners = new Set<() => void>();

function read(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

// useSyncExternalStore her seferinde aynı referansı beklediği için önbellek tutuyoruz
let cache = read();

function emit(next: string[]) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // localStorage yoksa sadece bellekte kalır
  }
  listeners.forEach((l) => l());
}

export function toggleFavorite(slug: string) {
  emit(cache.includes(slug) ? cache.filter((s) => s !== slug) : [...cache, slug]);
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

export function useFavorites() {
  return useSyncExternalStore(subscribe, () => cache);
}
