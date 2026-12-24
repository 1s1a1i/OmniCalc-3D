"use client";

import React, { useEffect, useState } from "react";
import { Delete, Equal, RotateCcw, Undo2, Redo2, ArrowLeftRight } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { executeCalculation } from "@/lib/processing/router";
import { ResultPanel } from "@/components/results/ResultPanel";
import { UNIT_CATEGORIES, convertUnit } from "@/engines/units";
import type { AngleMode, CalculationResult, ComparisonResult } from "@/types/calc";

const BASIC_KEYS = [
  ["(", ")", "%", "÷"],
  ["7", "8", "9", "×"],
  ["4", "5", "6", "−"],
  ["1", "2", "3", "+"],
  ["0", ".", "!", "^"],
];

const SCI_FUNCS = [
  "sin(", "cos(", "tan(", "asin(", "acos(", "atan(",
  "sinh(", "cosh(", "tanh(", "ln(", "log10(", "log2(",
  "sqrt(", "cbrt(", "abs(", "exp(", "gamma(", "nCr(",
  "nPr(", "gcd(", "lcm(", "pi", "e", "phi",
];

export default function CalculatorPage() {
  const { processingMode, settings, updateSettings, recordCalculation, setActiveModule, setLastComparison, notify } = useApp();
  const [tab, setTab] = useState<"basic" | "scientific" | "units">("basic");
  const [expr, setExpr] = useState("2 + 3 * 4");
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);
  const [memory, setMemory] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [comparison, setComparison] = useState<ComparisonResult | null>(null);

  // Unit converter state
  const [unitCat, setUnitCat] = useState(UNIT_CATEGORIES[0].id);
  const currentCat = UNIT_CATEGORIES.find((c) => c.id === unitCat) ?? UNIT_CATEGORIES[0];
  const [fromUnit, setFromUnit] = useState(currentCat.units[0].id);
  const [toUnit, setToUnit] = useState(currentCat.units[1].id);
  const [unitVal, setUnitVal] = useState("100");

  useEffect(() => {
    setActiveModule(tab === "units" ? "units" : tab);
  }, [tab, setActiveModule]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("tab");
      if (p === "scientific" || p === "units") setTab(p);
    }
  }, []);

  const updateExpr = (next: string) => {
    setUndoStack((s) => [...s.slice(-20), expr]);
    setRedoStack([]);
    setExpr(next);
  };

  const handleCalculate = async () => {
    if (!expr.trim()) return;
    setLoading(true);
    try {
      const { primary, comparison: cmp } = await executeCalculation(
        {
          module: tab === "scientific" ? "scientific" : "basic",
          operation: "evaluate",
          expression: expr,
          precision: settings.decimalPrecision,
          angle_mode: settings.angleMode,
        },
        processingMode
      );
      setResult(primary);
      setComparison(cmp ?? null);
      setLastComparison(cmp ?? null);
      await recordCalculation(primary);
    } finally {
      setLoading(false);
    }
  };

  const convertedValue = (() => {
    const n = Number(unitVal);
    if (Number.isNaN(n)) return "Invalid number";
    try {
      const out = convertUnit(unitCat, fromUnit, toUnit, n);
      return Number(out.toPrecision(Math.min(settings.decimalPrecision, 12))).toString();
    } catch {
      return "—";
    }
  })();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold glow-text">
            {tab === "basic" ? "Basic Calculator" : tab === "scientific" ? "Scientific Calculator" : "Unit Converter"}
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            {tab === "units" ? "19 SI & imperial unit categories with instant conversion." : "Safe expression parser with memory, undo/redo, and multi-engine evaluation."}
          </p>
        </div>

        <div className="flex gap-1 p-1 rounded-xl bg-black/40 border border-white/10">
          {(["basic", "scientific", "units"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize transition ${
                tab === t ? "bg-purple-600 text-white" : "text-[var(--text-secondary)] hover:text-white"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab !== "units" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 glass-panel rounded-2xl p-4 space-y-3">
            {/* Mode bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1">
                {(["deg", "rad", "grad"] as AngleMode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => updateSettings({ angleMode: m })}
                    className={`px-2 py-1 rounded-md uppercase font-semibold transition ${
                      settings.angleMode === m ? "bg-cyan-500/25 text-cyan-300 border border-cyan-400/40" : "bg-white/5 text-[var(--text-muted)]"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[var(--text-muted)] font-mono">M={memory}</span>
                <button onClick={() => setMemory((m) => m + (Number(result?.result) || 0))} className="px-2 py-1 rounded bg-white/5 hover:bg-white/10">M+</button>
                <button onClick={() => setMemory((m) => m - (Number(result?.result) || 0))} className="px-2 py-1 rounded bg-white/5 hover:bg-white/10">M−</button>
                <button onClick={() => updateExpr(expr + String(memory))} className="px-2 py-1 rounded bg-white/5 hover:bg-white/10">MR</button>
                <button onClick={() => { setMemory(0); notify("Memory cleared", "info"); }} className="px-2 py-1 rounded bg-white/5 hover:bg-white/10">MC</button>
              </div>
            </div>

            {/* Expression Input */}
            <div className="space-y-2">
              <textarea
                rows={2}
                value={expr}
                onChange={(e) => updateExpr(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleCalculate();
                  }
                }}
                className="w-full rounded-xl bg-black/50 border border-white/15 focus:border-cyan-400 outline-none p-3.5 font-mono text-lg text-white resize-none"
                placeholder="Enter expression..."
              />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      if (undoStack.length === 0) return;
                      const prev = undoStack[undoStack.length - 1];
                      setRedoStack((r) => [...r, expr]);
                      setUndoStack((u) => u.slice(0, -1));
                      setExpr(prev);
                    }}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-[var(--text-secondary)]"
                    title="Undo"
                  >
                    <Undo2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      if (redoStack.length === 0) return;
                      const nxt = redoStack[redoStack.length - 1];
                      setUndoStack((u) => [...u, expr]);
                      setRedoStack((r) => r.slice(0, -1));
                      setExpr(nxt);
                    }}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-[var(--text-secondary)]"
                    title="Redo"
                  >
                    <Redo2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => updateExpr(expr.slice(0, -1))} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-[var(--text-secondary)]" title="Backspace">
                    <Delete className="w-4 h-4" />
                  </button>
                  <button onClick={() => updateExpr("")} className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-xs text-rose-300 inline-flex items-center gap-1">
                    <RotateCcw className="w-3.5 h-3.5" /> Clear
                  </button>
                </div>
                <button
                  onClick={handleCalculate}
                  disabled={loading}
                  className="btn-primary-glow rounded-xl px-5 py-2 text-sm font-semibold inline-flex items-center gap-2"
                >
                  <Equal className="w-4 h-4" /> Calculate
                </button>
              </div>
            </div>

            {/* Scientific Pad */}
            {tab === "scientific" && (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 pt-2 border-t border-white/10">
                {SCI_FUNCS.map((fn) => (
                  <button
                    key={fn}
                    onClick={() => updateExpr(expr + fn)}
                    className="rounded-lg bg-purple-500/10 hover:bg-purple-500/25 border border-purple-400/20 py-2 text-xs font-mono text-purple-200 transition"
                  >
                    {fn}
                  </button>
                ))}
              </div>
            )}

            {/* Numeric Keypad */}
            <div className="grid grid-cols-4 gap-2 pt-2">
              {BASIC_KEYS.flat().map((k) => (
                <button
                  key={k}
                  onClick={() => updateExpr(expr + k)}
                  className={`rounded-xl py-3 text-base font-mono font-semibold border transition active:scale-95 ${
                    ["÷", "×", "−", "+", "^"].includes(k)
                      ? "bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-400/30 text-cyan-200"
                      : "bg-white/[0.04] hover:bg-white/10 border-white/10 text-white"
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <ResultPanel result={result} comparison={comparison} loading={loading} />
            <div className="glass-panel rounded-2xl p-4 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">Quick Examples</h3>
              <div className="flex flex-wrap gap-1.5">
                {(tab === "scientific"
                  ? ["sin(30)", "cos(60)", "log(1000, 10)", "gamma(6)", "nCr(10, 3)", "gcd(48, 18)"]
                  : ["2 + 3 * 4", "sqrt(144)", "15% of 240", "5! + 2^8", "cbrt(27)", "abs(-42.5)"]
                ).map((s) => (
                  <button
                    key={s}
                    onClick={() => updateExpr(s)}
                    className="text-xs font-mono px-2.5 py-1 rounded-lg bg-white/5 hover:bg-cyan-500/20 border border-white/10 text-[var(--text-secondary)] hover:text-white"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="glass-panel glow-border rounded-2xl p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <label className="space-y-1.5 text-xs">
              <span className="text-[var(--text-secondary)]">Category</span>
              <select
                value={unitCat}
                onChange={(e) => {
                  const next = UNIT_CATEGORIES.find((c) => c.id === e.target.value) ?? UNIT_CATEGORIES[0];
                  setUnitCat(next.id);
                  setFromUnit(next.units[0].id);
                  setToUnit(next.units[1]?.id ?? next.units[0].id);
                }}
                className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 text-sm text-white outline-none"
              >
                {UNIT_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-[var(--text-secondary)]">Value</span>
              <input
                type="number"
                value={unitVal}
                onChange={(e) => setUnitVal(e.target.value)}
                className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 font-mono text-sm text-white outline-none"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-[var(--text-secondary)]">From</span>
              <select
                value={fromUnit}
                onChange={(e) => setFromUnit(e.target.value)}
                className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 text-sm text-white outline-none"
              >
                {currentCat.units.map((u) => (
                  <option key={u.id} value={u.id}>{u.label}</option>
                ))}
              </select>
            </label>

            <div className="flex gap-2 items-end">
              <label className="space-y-1.5 text-xs flex-1">
                <span className="text-[var(--text-secondary)]">To</span>
                <select
                  value={toUnit}
                  onChange={(e) => setToUnit(e.target.value)}
                  className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 text-sm text-white outline-none"
                >
                  {currentCat.units.map((u) => (
                    <option key={u.id} value={u.id}>{u.label}</option>
                  ))}
                </select>
              </label>
              <button
                onClick={() => { setFromUnit(toUnit); setToUnit(fromUnit); }}
                className="p-2.5 rounded-xl bg-white/10 hover:bg-purple-500/25 border border-white/15 text-cyan-300"
                title="Swap units"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-black/40 border border-cyan-400/25 p-5 flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-sm text-[var(--text-secondary)]">
              {unitVal} {currentCat.units.find((u) => u.id === fromUnit)?.label} =
            </span>
            <span className="text-3xl font-mono font-bold glow-text">
              {convertedValue} <span className="text-base text-cyan-200">{currentCat.units.find((u) => u.id === toUnit)?.label}</span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
