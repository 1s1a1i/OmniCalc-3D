"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Download, Search, Star, Trash2, Upload } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import {
  clearHistoryEntries,
  deleteHistoryEntry,
  exportHistoryAsCSV,
  exportHistoryAsJSON,
  importHistoryEntries,
  toggleFavoriteEntry,
} from "@/lib/storage/history";

export default function HistoryPage() {
  const { history, refreshHistory, setActiveModule, notify } = useApp();
  const [query, setQuery] = useState("");
  const [modFilter, setModFilter] = useState("all");
  const [onlyFav, setOnlyFav] = useState(false);

  useEffect(() => {
    setActiveModule("history");
  }, [setActiveModule]);

  const filtered = useMemo(() => {
    return history.filter((item) => {
      if (onlyFav && !item.favorite) return false;
      if (modFilter !== "all" && item.module !== modFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          item.expression.toLowerCase().includes(q) ||
          item.result.toLowerCase().includes(q) ||
          item.module.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [history, query, modFilter, onlyFav]);

  const modulesList = useMemo(() => Array.from(new Set(history.map((h) => h.module))), [history]);

  const downloadFile = (content: string, name: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    notify(`Exported ${name}`, "success");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold glow-text">Calculation History</h1>
          <p className="text-xs text-[var(--text-secondary)]">Stored persistently in IndexedDB (offline-capable).</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button onClick={() => downloadFile(exportHistoryAsJSON(history), "omnicalc-history.json", "application/json")} className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 inline-flex items-center gap-1.5"><Download className="w-3.5 h-3.5" /> JSON</button>
          <button onClick={() => downloadFile(exportHistoryAsCSV(history), "omnicalc-history.csv", "text/csv")} className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 inline-flex items-center gap-1.5"><Download className="w-3.5 h-3.5" /> CSV</button>
          <label className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Import
            <input
              type="file"
              accept=".json"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  const data = JSON.parse(await file.text());
                  const count = await importHistoryEntries(Array.isArray(data) ? data : []);
                  await refreshHistory();
                  notify(`Imported ${count} entries`, "success");
                } catch {
                  notify("Invalid JSON file", "error");
                }
              }}
            />
          </label>
          <button
            onClick={async () => {
              if (!window.confirm("Clear all calculation history?")) return;
              await clearHistoryEntries();
              await refreshHistory();
              notify("History cleared", "info");
            }}
            className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-300 inline-flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear All
          </button>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-4 flex flex-wrap gap-3 items-center text-xs">
        <div className="flex-1 min-w-[200px] flex items-center gap-2 rounded-xl bg-black/50 border border-white/15 px-3 py-2">
          <Search className="w-3.5 h-3.5 text-cyan-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search expressions or results..." className="flex-1 bg-transparent outline-none text-white" />
        </div>
        <select value={modFilter} onChange={(e) => setModFilter(e.target.value)} className="rounded-xl bg-black/50 border border-white/15 px-3 py-2 text-white">
          <option value="all">All Modules</option>
          {modulesList.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <button onClick={() => setOnlyFav((v) => !v)} className={`px-3 py-2 rounded-xl border inline-flex items-center gap-1.5 ${onlyFav ? "bg-amber-500/20 border-amber-400 text-amber-300" : "bg-white/5 border-white/10 text-[var(--text-secondary)]"}`}>
          <Star className="w-3.5 h-3.5" /> Favorites
        </button>
      </div>

      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="glass-panel rounded-2xl p-10 text-center text-sm text-[var(--text-muted)]">
            No history entries match your filters. Run a calculation to save it automatically.
          </div>
        ) : (
          filtered.map((item) => (
            <div key={item.id} className="glass-panel rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center gap-2 text-[10px] text-[var(--text-muted)]">
                  <span className="uppercase px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300">{item.module}</span>
                  <span>{item.engine}</span>
                  <span>{item.processing_mode}</span>
                  <span>{new Date(item.timestamp).toLocaleString()}</span>
                </div>
                <div className="font-mono text-xs text-[var(--text-secondary)] truncate">{item.expression}</div>
                <div className="font-mono text-sm font-semibold text-cyan-300 truncate">= {item.result}</div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={async () => {
                    await toggleFavoriteEntry(item.id);
                    await refreshHistory();
                  }}
                  className={`p-2 rounded-lg hover:bg-white/10 ${item.favorite ? "text-amber-400" : "text-[var(--text-muted)]"}`}
                  title="Toggle favorite"
                >
                  <Star className="w-4 h-4" fill={item.favorite ? "currentColor" : "none"} />
                </button>
                <button
                  onClick={async () => {
                    await deleteHistoryEntry(item.id);
                    await refreshHistory();
                  }}
                  className="p-2 rounded-lg hover:bg-rose-500/15 text-[var(--text-muted)] hover:text-rose-300"
                  title="Delete entry"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
