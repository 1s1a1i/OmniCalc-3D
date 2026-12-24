"use client";

import React, { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { executeCalculation } from "@/lib/processing/router";
import { bisectionMethod, newtonRaphsonMethod, numericalIntegral, type NumericalRow } from "@/engines/numerical";
import { ResultPanel } from "@/components/results/ResultPanel";
import { PlotlyChart } from "@/components/graphs/PlotlyChart";
import type { CalculationResult } from "@/types/calc";

export default function CalculusPage() {
  const { processingMode, settings, recordCalculation, setActiveModule } = useApp();
  const [tab, setTab] = useState<"calculus" | "algebra" | "numerical" | "complex">("calculus");
  const [expr, setExpr] = useState("x^3 + 2*x");
  const [calcOp, setCalcOp] = useState("derivative");
  const [algOp, setAlgOp] = useState("solve");
  const [variable, setVariable] = useState("x");
  const [lower, setLower] = useState("");
  const [upper, setUpper] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CalculationResult | null>(null);

  // Numerical state
  const [numMethod, setNumMethod] = useState<"bisection" | "newton" | "trapezoidal" | "simpson13">("newton");
  const [numA, setNumA] = useState("1");
  const [numB, setNumB] = useState("2");
  const [numRows, setNumRows] = useState<NumericalRow[]>([]);
  const [numSummary, setNumSummary] = useState<string>("");

  // Complex state
  const [re, setRe] = useState("3");
  const [im, setIm] = useState("4");

  useEffect(() => {
    setActiveModule(tab);
  }, [tab, setActiveModule]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("tab");
      if (p === "algebra" || p === "numerical" || p === "complex") {
        setTab(p);
        if (p === "algebra") setExpr("x^2 + 5*x + 6 = 0");
        if (p === "numerical") setExpr("x^3 - x - 2");
        if (p === "complex") setExpr("(3+4*i)*(1-2*i)");
      }
    }
  }, []);

  const runSymbolic = async () => {
    setLoading(true);
    try {
      const mod = tab === "algebra" ? "algebra" : tab === "complex" ? "complex" : "calculus";
      const op = tab === "algebra" ? algOp : tab === "complex" ? "evaluate" : calcOp;
      const { primary } = await executeCalculation(
        {
          module: mod,
          operation: op,
          expression: expr,
          payload: { variable, lower, upper },
          precision: settings.decimalPrecision,
          angle_mode: settings.angleMode,
        },
        processingMode === "client" ? "server" : processingMode
      );
      setResult(primary);
      await recordCalculation(primary);
    } finally {
      setLoading(false);
    }
  };

  const runNumerical = () => {
    try {
      if (numMethod === "bisection") {
        const out = bisectionMethod(expr, Number(numA), Number(numB));
        setNumRows(out.rows);
        setNumSummary(`Root ≈ ${out.root.toPrecision(10)} (${out.rows.length} iterations, converged: ${out.converged})`);
      } else if (numMethod === "newton") {
        const out = newtonRaphsonMethod(expr, Number(numA));
        setNumRows(out.rows);
        setNumSummary(`Root ≈ ${out.root.toPrecision(10)} (${out.rows.length} iterations, converged: ${out.converged})`);
      } else {
        const out = numericalIntegral(expr, Number(numA), Number(numB), 10, numMethod);
        setNumRows([]);
        setNumSummary(`Integral ≈ ${out.integral.toPrecision(10)} (${out.subintervals} subintervals)`);
      }
    } catch (err) {
      setNumSummary(err instanceof Error ? err.message : String(err));
      setNumRows([]);
    }
  };

  const cRe = Number(re) || 0;
  const cIm = Number(im) || 0;
  const cMod = Math.hypot(cRe, cIm);
  const cArg = (Math.atan2(cIm, cRe) * 180) / Math.PI;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold glow-text">
            {tab === "calculus" ? "Calculus" : tab === "algebra" ? "Algebra" : tab === "numerical" ? "Numerical Methods" : "Complex Numbers"}
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">Symbolic SymPy computation, root finding, convergence charts, and Argand plane.</p>
        </div>
        <div className="flex gap-1 p-1 rounded-xl bg-black/40 border border-white/10">
          {(["calculus", "algebra", "numerical", "complex"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition ${
                tab === t ? "bg-purple-600 text-white" : "text-[var(--text-secondary)] hover:text-white"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {(tab === "calculus" || tab === "algebra") && (
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            {(tab === "calculus"
              ? ["derivative", "integral", "limit", "taylor", "maclaurin", "gradient", "critical_points"]
              : ["solve", "simplify", "expand", "factor", "partial_fractions"]
            ).map((o) => {
              const active = tab === "calculus" ? calcOp === o : algOp === o;
              return (
                <button
                  key={o}
                  onClick={() => (tab === "calculus" ? setCalcOp(o) : setAlgOp(o))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize border transition ${
                    active ? "bg-cyan-500/20 border-cyan-400/50 text-cyan-200" : "bg-white/5 border-white/10 text-[var(--text-secondary)]"
                  }`}
                >
                  {o.replace("_", " ")}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <input
              value={expr}
              onChange={(e) => setExpr(e.target.value)}
              placeholder={tab === "algebra" ? "x^2 + 5*x + 6 = 0" : "x^3 + 2*x"}
              className="md:col-span-6 rounded-xl bg-black/50 border border-white/15 px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-cyan-400"
            />
            <input
              value={variable}
              onChange={(e) => setVariable(e.target.value)}
              placeholder="var (x)"
              className="md:col-span-2 rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 font-mono text-sm text-white outline-none"
            />
            {tab === "calculus" && calcOp === "integral" && (
              <>
                <input value={lower} onChange={(e) => setLower(e.target.value)} placeholder="lower" className="md:col-span-2 rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 font-mono text-sm text-white" />
                <input value={upper} onChange={(e) => setUpper(e.target.value)} placeholder="upper" className="md:col-span-2 rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 font-mono text-sm text-white" />
              </>
            )}
          </div>

          <button onClick={runSymbolic} disabled={loading} className="btn-primary-glow rounded-xl px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2">
            <Play className="w-4 h-4" /> Compute ({processingMode === "client" ? "Server" : processingMode})
          </button>
        </div>
      )}

      {tab === "numerical" && (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <select value={numMethod} onChange={(e) => setNumMethod(e.target.value as typeof numMethod)} className="rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 text-sm text-white">
                <option value="newton">Newton-Raphson</option>
                <option value="bisection">Bisection</option>
                <option value="trapezoidal">Trapezoidal Rule</option>
                <option value="simpson13">Simpson&apos;s 1/3 Rule</option>
              </select>
              <input value={expr} onChange={(e) => setExpr(e.target.value)} placeholder="f(x) = x^3 - x - 2" className="md:col-span-2 rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 font-mono text-sm text-white" />
              <input value={numA} onChange={(e) => setNumA(e.target.value)} placeholder={numMethod === "newton" ? "x0" : "a"} className="rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 font-mono text-sm text-white" />
              {numMethod !== "newton" && (
                <input value={numB} onChange={(e) => setNumB(e.target.value)} placeholder="b" className="rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 font-mono text-sm text-white" />
              )}
            </div>
            <button onClick={runNumerical} className="btn-primary-glow rounded-xl px-5 py-2 text-sm font-semibold">Run Numerical Method</button>
            {numSummary && <div className="rounded-xl bg-black/40 border border-cyan-400/30 p-3 font-mono text-sm text-cyan-300">{numSummary}</div>}
          </div>

          {numRows.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="glass-panel rounded-2xl p-4 overflow-x-auto max-h-[340px]">
                <table className="w-full text-xs font-mono">
                  <thead className="text-[var(--text-muted)] border-b border-white/10">
                    <tr><th className="py-1.5 text-left">#</th><th className="text-right">x</th><th className="text-right">f(x)</th><th className="text-right">error</th></tr>
                  </thead>
                  <tbody>
                    {numRows.map((r) => (
                      <tr key={r.iteration} className="border-b border-white/5">
                        <td className="py-1">{r.iteration}</td>
                        <td className="text-right text-cyan-300">{r.x.toFixed(7)}</td>
                        <td className="text-right text-purple-300">{r.fx.toExponential(2)}</td>
                        <td className="text-right text-[var(--text-secondary)]">{r.error.toExponential(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="glass-panel rounded-2xl p-3">
                <PlotlyChart
                  height={300}
                  data={[{ type: "scatter", mode: "lines+markers", x: numRows.map((r) => r.iteration), y: numRows.map((r) => Math.max(r.error, 1e-16)), line: { color: "#22d3ee" }, name: "Error" }]}
                  layout={{ title: { text: "Convergence Error (log)" }, yaxis: { type: "log", gridcolor: "rgba(148,163,184,0.12)" }, xaxis: { title: { text: "Iteration" } } }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "complex" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="glass-panel rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-cyan-300">Argand Plane Vector</h2>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs">
                <span className="text-[var(--text-muted)]">Real (a)</span>
                <input type="number" value={re} onChange={(e) => setRe(e.target.value)} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--text-muted)]">Imaginary (b)</span>
                <input type="number" value={im} onChange={(e) => setIm(e.target.value)} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
              </label>
            </div>
            <div className="space-y-1.5 text-xs font-mono bg-black/40 rounded-xl p-3.5 border border-white/10">
              <div>Rectangular: <span className="text-cyan-300">{cRe} {cIm >= 0 ? "+" : "−"} {Math.abs(cIm)}i</span></div>
              <div>Modulus |z|: <span className="text-purple-300">{cMod.toFixed(6)}</span></div>
              <div>Argument θ: <span className="text-blue-300">{cArg.toFixed(4)}° ({((cArg * Math.PI) / 180).toFixed(4)} rad)</span></div>
              <div>Euler Form: <span className="text-emerald-300">{cMod.toFixed(3)}·e^({((cArg * Math.PI) / 180).toFixed(3)}i)</span></div>
              <div>Conjugate: <span className="text-amber-300">{cRe} {cIm >= 0 ? "−" : "+"} {Math.abs(cIm)}i</span></div>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-3">
            <PlotlyChart
              height={320}
              data={[
                { type: "scatter", mode: "lines+markers", x: [0, cRe], y: [0, cIm], line: { color: "#22d3ee", width: 3 }, marker: { size: 9, color: "#a855f7" }, name: "z" },
                { type: "scatter", mode: "lines+markers", x: [0, cRe], y: [0, -cIm], line: { color: "#a855f7", dash: "dash", width: 2 }, marker: { size: 6 }, name: "z̄" },
              ]}
              layout={{ title: { text: "Argand Plane" }, xaxis: { title: { text: "Re" }, scaleanchor: "y" }, yaxis: { title: { text: "Im" } } }}
            />
          </div>
        </div>
      )}

      {(tab === "calculus" || tab === "algebra") && <ResultPanel result={result} loading={loading} />}
    </div>
  );
}
