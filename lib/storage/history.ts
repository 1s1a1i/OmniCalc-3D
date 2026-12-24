import type { HistoryEntry } from "@/types/calc";

const DB_NAME = "omnicalc3d_db";
const DB_VERSION = 1;
const STORE_NAME = "history";
const FALLBACK_KEY = "omnicalc3d_history_fallback_v1";

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("timestamp", "timestamp", { unique: false });
        store.createIndex("module", "module", { unique: false });
        store.createIndex("favorite", "favorite", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Failed to open IndexedDB"));
  });
}

function readFallback(): HistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(FALLBACK_KEY);
    return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

function writeFallback(entries: HistoryEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FALLBACK_KEY, JSON.stringify(entries.slice(0, 500)));
  } catch {
    // Ignore quota errors
  }
}

export async function addHistoryEntry(entry: Omit<HistoryEntry, "id" | "timestamp" | "favorite"> & Partial<Pick<HistoryEntry, "id" | "timestamp" | "favorite">>): Promise<HistoryEntry> {
  const full: HistoryEntry = {
    id: entry.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    timestamp: entry.timestamp ?? Date.now(),
    favorite: entry.favorite ?? false,
    module: entry.module,
    operation: entry.operation,
    expression: entry.expression,
    result: entry.result,
    exact_result: entry.exact_result,
    engine: entry.engine,
    processing_mode: entry.processing_mode,
    execution_time_ms: entry.execution_time_ms,
    precision: entry.precision,
    angle_mode: entry.angle_mode,
    payload: entry.payload,
  };

  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(full);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const existing = readFallback();
    writeFallback([full, ...existing.filter((e) => e.id !== full.id)]);
  }
  return full;
}

export async function listHistoryEntries(): Promise<HistoryEntry[]> {
  try {
    const db = await openDB();
    const entries = await new Promise<HistoryEntry[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as HistoryEntry[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return entries.sort((a, b) => b.timestamp - a.timestamp);
  } catch {
    return readFallback().sort((a, b) => b.timestamp - a.timestamp);
  }
}

export async function toggleFavoriteEntry(id: string): Promise<HistoryEntry | null> {
  const all = await listHistoryEntries();
  const target = all.find((e) => e.id === id);
  if (!target) return null;
  const updated = { ...target, favorite: !target.favorite };
  await addHistoryEntry(updated);
  return updated;
}

export async function deleteHistoryEntry(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    writeFallback(readFallback().filter((e) => e.id !== id));
  }
}

export async function clearHistoryEntries(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    writeFallback([]);
  }
}

export async function importHistoryEntries(entries: HistoryEntry[]): Promise<number> {
  let count = 0;
  for (const raw of entries) {
    if (!raw || typeof raw.expression !== "string" || typeof raw.module !== "string") continue;
    await addHistoryEntry({
      id: raw.id || undefined,
      timestamp: typeof raw.timestamp === "number" ? raw.timestamp : Date.now(),
      module: raw.module,
      operation: raw.operation || "evaluate",
      expression: raw.expression,
      result: String(raw.result ?? ""),
      exact_result: raw.exact_result,
      engine: raw.engine || "imported",
      processing_mode: raw.processing_mode || "client",
      execution_time_ms: Number(raw.execution_time_ms) || 0,
      precision: Number(raw.precision) || 10,
      favorite: Boolean(raw.favorite),
    });
    count++;
  }
  return count;
}

export function exportHistoryAsJSON(entries: HistoryEntry[]): string {
  return JSON.stringify(entries, null, 2);
}

export function exportHistoryAsCSV(entries: HistoryEntry[]): string {
  const header = ["id", "timestamp", "module", "operation", "expression", "result", "engine", "mode", "execution_time_ms", "precision", "favorite"];
  const escape = (v: unknown) => {
    const s = String(v ?? "");
    if (s.includes(",") || s.includes('"') || s.includes("\n")) {
      return `"${s.replaceAll('"', '""')}"`;
    }
    return s;
  };
  const rows = entries.map((e) =>
    [e.id, new Date(e.timestamp).toISOString(), e.module, e.operation, e.expression, e.result, e.engine, e.processing_mode, e.execution_time_ms, e.precision, e.favorite]
      .map(escape)
      .join(",")
  );
  return [header.join(","), ...rows].join("\n");
}
