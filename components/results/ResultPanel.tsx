"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Check, Copy, AlertTriangle, ChevronDown, ChevronUp, Cpu, Clock, Layers } from "lucide-react";
import type { CalculationResult, ComparisonResult } from "@/types/calc";
import { MathLatex } from "@/components/ui/MathLatex";
import { useApp } from "@/components/providers/AppProvider";

interface ResultPanelProps {
  result: CalculationResult | null;
  comparison?: ComparisonResult | null;
  loading?: boolean;
}

export function ResultPanel({ result, comparison, loading = false }: ResultPanelProps) {
  const { notify } = useApp();
  const [copied, setCopied] = useState(false);
  const [showSteps, setShowSteps] = useState(true);

  if (loading) {
    return (
      <div className="glass-panel rounded-2xl p-5 flex items-center gap-3">
        <div className="w-5 h-5 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
        <span className="text-sm text-cyan-300">Computing result...</span>
      </div>
    );
  }

  if (!result) return null;

  const displayValue =
    result.result === null || result.result === undefined
      ? ""
      : typeof result.result === "object"
      ? JSON.stringify(result.result, null, 2)
      : String(result.result);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(result.exact_result || displayValue);
      setCopied(true);
      notify("Result copied to clipboard", "success");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      notify("Failed to copy", "error");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`glass-panel rounded-2xl p-5 space-y-4 ${result.success ? "glow-border" : "border-rose-500/40"}`}
    >
      {/* Header Metadata */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-400/30 font-medium">
            <Cpu className="w-3 h-3" /> {String(result.engine).toUpperCase()}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/25 uppercase">
            <Layers className="w-3 h-3" /> {result.processing_mode}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/5 text-[var(--text-secondary)] font-mono">
            <Clock className="w-3 h-3" /> {result.execution_time_ms} ms
            {result.latency_ms !== undefined && ` (+${result.latency_ms} ms net)`}
          </span>
        </div>

        {result.success && (
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[var(--text-secondary)] hover:text-white transition"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>

      {/* Auto Mode Decision Reason */}
      {result.selected_reason && (
        <div className="text-xs text-cyan-200/80 bg-cyan-500/10 border border-cyan-500/20 rounded-xl px-3 py-2">
          <span className="font-semibold text-cyan-300">Auto Router:</span> {result.selected_reason}
        </div>
      )}

      {/* Error State */}
      {!result.success && (
        <div className="flex items-start gap-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-sm text-rose-200">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{result.error || "Calculation failed."}</span>
        </div>
      )}

      {/* Main Output */}
      {result.success && (
        <div className="space-y-2">
          {result.input && <div className="text-xs font-mono text-[var(--text-muted)]">{result.input}</div>}
          {result.latex ? (
            <div className="p-3 rounded-xl bg-black/35 border border-white/5 overflow-x-auto text-lg text-white">
              <MathLatex latex={result.latex} displayMode />
            </div>
          ) : null}
          <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 overflow-x-auto">
            <pre className="text-lg md:text-xl font-mono font-semibold glow-text whitespace-pre-wrap break-all m-0">
              {result.exact_result && result.exact_result !== displayValue ? `${result.exact_result}` : displayValue}
            </pre>
            {result.approx_result && result.approx_result !== result.exact_result && (
              <div className="text-xs font-mono text-[var(--text-secondary)] mt-1.5">≈ {result.approx_result}</div>
            )}
          </div>
        </div>
      )}

      {/* Warnings */}
      {result.warnings.length > 0 && (
        <div className="space-y-1">
          {result.warnings.map((w, idx) => (
            <div key={idx} className="text-xs text-amber-200 bg-amber-500/10 border border-amber-500/25 rounded-lg px-3 py-2 flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {/* Engine Comparison View */}
      {comparison && (
        <div className="rounded-xl bg-black/35 border border-purple-500/30 p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-purple-300">Dual-Engine Comparison</span>
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                comparison.agreement === "exact" || comparison.agreement === "close"
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "bg-amber-500/20 text-amber-300"
              }`}
            >
              {comparison.agreement.toUpperCase()}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg bg-white/[0.03] border border-white/10 p-2.5">
              <div className="text-[var(--text-muted)] mb-1">Client ({comparison.client?.engine})</div>
              <div className="font-mono text-cyan-300 truncate">{String(comparison.client?.result ?? comparison.client?.error ?? "—")}</div>
              <div className="text-[10px] text-[var(--text-muted)] mt-1">{comparison.client?.execution_time_ms} ms</div>
            </div>
            <div className="rounded-lg bg-white/[0.03] border border-white/10 p-2.5">
              <div className="text-[var(--text-muted)] mb-1">Server ({comparison.server?.engine})</div>
              <div className="font-mono text-purple-300 truncate">{String(comparison.server?.result ?? comparison.server?.error ?? "—")}</div>
              <div className="text-[10px] text-[var(--text-muted)] mt-1">
                {comparison.server?.execution_time_ms} ms (+{comparison.server?.latency_ms ?? 0} ms net)
              </div>
            </div>
          </div>
          {comparison.precision_note && <p className="text-[11px] text-[var(--text-muted)]">{comparison.precision_note}</p>}
        </div>
      )}

      {/* Step-by-step Solution */}
      {result.steps.length > 0 && (
        <div className="border-t border-white/10 pt-3">
          <button
            onClick={() => setShowSteps((v) => !v)}
            className="flex items-center justify-between w-full text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] hover:text-white"
          >
            <span>Step-by-Step Solution ({result.steps.length})</span>
            {showSteps ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {showSteps && (
            <div className="mt-2.5 space-y-2">
              {result.steps.map((s, i) => (
                <div key={i} className="rounded-xl bg-white/[0.03] border border-white/5 px-3 py-2 text-xs space-y-1">
                  <div className="font-semibold text-cyan-300">
                    {i + 1}. {s.title}
                  </div>
                  {s.latex ? (
                    <div className="overflow-x-auto text-white">
                      <MathLatex latex={s.latex} />
                    </div>
                  ) : s.expression ? (
                    <div className="font-mono text-[var(--text-primary)]">{s.expression}</div>
                  ) : null}
                  {s.explanation && <div className="text-[var(--text-muted)]">{s.explanation}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
