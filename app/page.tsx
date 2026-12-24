"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Play, Sparkles, Zap, Cpu, Server, ShieldCheck } from "lucide-react";
import { MODULES } from "@/lib/registry/modules";
import { useApp } from "@/components/providers/AppProvider";
import { executeCalculation } from "@/lib/processing/router";
import { ResultPanel } from "@/components/results/ResultPanel";
import type { CalculationResult, ComparisonResult } from "@/types/calc";

export default function DashboardPage() {
  const { processingMode, settings, serverStatus, recordCalculation, setActiveModule, setLastComparison } = useApp();
  const [expr, setExpr] = useState("2 + 3 * 5");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [comparison, setComparison] = useState<ComparisonResult | null>(null);

  const runQuickCalc = async (inputExpr?: string) => {
    const target = (inputExpr ?? expr).trim();
    if (!target) return;
    setLoading(true);
    try {
      const isSym = /\b(diff|integrate|limit|factor|expand|solve)\b/.test(target.toLowerCase());
      const mod = target.includes("det(") ? "matrix" : isSym ? (target.includes("diff(") || target.includes("integrate(") || target.includes("limit(") ? "calculus" : "algebra") : "scientific";
      const { primary, comparison: cmp } = await executeCalculation(
        {
          module: mod,
          operation: "evaluate",
          expression: target,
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

  const featuredModules = MODULES.filter((m) => m.category !== "system" && m.id !== "dashboard");

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel glow-border rounded-3xl p-6 md:p-8 space-y-5 relative overflow-hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/15 border border-purple-400/30 text-[11px] font-semibold text-purple-200 uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" /> Universal Computational Platform
            </div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
              <span className="glow-text">OmniCalc 3D</span>
            </h1>
            <p className="text-sm md:text-base text-[var(--text-secondary)]">
              One Platform. Every Calculation. Switch seamlessly between instant offline browser math and high-precision Python SymPy/NumPy/SciPy engines.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
            <div className="rounded-xl bg-black/35 border border-white/10 px-3.5 py-2.5">
              <Cpu className="w-4 h-4 text-cyan-400 mx-auto mb-1" />
              <div className="font-bold text-white">18</div>
              <div className="text-[10px] text-[var(--text-muted)]">Modules</div>
            </div>
            <div className="rounded-xl bg-black/35 border border-white/10 px-3.5 py-2.5">
              <Server className="w-4 h-4 text-purple-400 mx-auto mb-1" />
              <div className="font-bold text-white capitalize">{serverStatus}</div>
              <div className="text-[10px] text-[var(--text-muted)]">FastAPI</div>
            </div>
            <div className="rounded-xl bg-black/35 border border-white/10 px-3.5 py-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
              <div className="font-bold text-white">Safe</div>
              <div className="text-[10px] text-[var(--text-muted)]">No eval()</div>
            </div>
          </div>
        </div>

        {/* Universal Expression Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runQuickCalc();
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            placeholder="Try: 2 + 3 * 5, sin(30), sqrt(144), diff(x^3 + 2*x, x), det([[1,2],[3,4]])"
            className="flex-1 rounded-xl bg-black/50 border border-white/15 focus:border-cyan-400 outline-none px-4 py-3 font-mono text-sm text-white placeholder:text-[var(--text-muted)]"
          />
          <button
            type="submit"
            disabled={loading}
            className="btn-primary-glow rounded-xl px-5 py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0"
          >
            <Play className="w-4 h-4" /> Compute
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {["2 + 3 * 4", "sqrt(144)", "sin(30)", "log(1000, 10)", "diff(x^3, x)", "integrate(x^2, x)", "x^2 + 5*x + 6 = 0"].map((sample) => (
            <button
              key={sample}
              onClick={() => {
                setExpr(sample);
                runQuickCalc(sample);
              }}
              className="text-xs font-mono px-2.5 py-1 rounded-lg bg-white/5 hover:bg-purple-500/20 border border-white/10 text-[var(--text-secondary)] hover:text-cyan-200 transition"
            >
              {sample}
            </button>
          ))}
        </div>
      </motion.section>

      <ResultPanel result={result} comparison={comparison} loading={loading} />

      {/* Module Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-2">
            <Zap className="w-4 h-4 text-cyan-400" /> Computational Modules
          </h2>
          <span className="text-xs text-[var(--text-muted)]">Press Ctrl+K to jump anywhere</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {featuredModules.map((mod) => (
            <Link
              key={mod.id}
              href={mod.route}
              onClick={() => setActiveModule(mod.id)}
              className="glass-panel card-3d rounded-2xl p-4 flex flex-col justify-between gap-3 group"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-sm text-[var(--text-primary)] group-hover:text-cyan-300 transition">
                    {mod.name}
                  </h3>
                  <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/5 text-[var(--text-muted)]">
                    {mod.defaultMode}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-1.5 line-clamp-2">{mod.description}</p>
              </div>
              <div className="flex items-center justify-between text-[11px] text-purple-300">
                <span className="font-mono truncate max-w-[180px] text-[var(--text-muted)]">{mod.sampleExpressions[0] || mod.category}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition text-cyan-400" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
