"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Search, ArrowRight, Sparkles } from "lucide-react";
import { MODULES } from "@/lib/registry/modules";
import { useApp } from "@/components/providers/AppProvider";

export function CommandPalette() {
  const { commandPaletteOpen, setCommandPaletteOpen, setActiveModule } = useApp();
  const [query, setQuery] = useState("");
  const router = useRouter();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MODULES;
    return MODULES.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }, [query]);

  const navigate = (route: string, id: (typeof MODULES)[number]["id"]) => {
    setActiveModule(id);
    setCommandPaletteOpen(false);
    setQuery("");
    router.push(route);
  };

  return (
    <AnimatePresence>
      {commandPaletteOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-start justify-center pt-[12vh] px-4"
          onClick={() => setCommandPaletteOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            className="glass-panel glow-border rounded-2xl w-full max-w-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
              <Search className="w-4 h-4 text-cyan-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search calculators, operations, or modules..."
                className="flex-1 bg-transparent outline-none text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
              <kbd className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-[var(--text-muted)]">ESC</kbd>
            </div>
            <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1">
              {filtered.length === 0 ? (
                <div className="py-8 text-center text-sm text-[var(--text-muted)]">No matching modules found.</div>
              ) : (
                filtered.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => navigate(m.route, m.id)}
                    className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-purple-500/15 transition flex items-center justify-between group"
                  >
                    <div>
                      <div className="text-sm font-medium text-[var(--text-primary)] flex items-center gap-2">
                        <Sparkles className="w-3.5 h-3.5 text-purple-400 opacity-70" />
                        {m.name}
                        <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/5 text-[var(--text-muted)]">
                          {m.category}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5 line-clamp-1">{m.description}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-cyan-400 opacity-0 group-hover:opacity-100 transition" />
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
