"use client";

import React, { useEffect, useState } from "react";
import { Download, Play, Plus, Minus, Shuffle } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { executeCalculation } from "@/lib/processing/router";
import { matrixToCSV, parseCSVToMatrix } from "@/engines/matrix";
import { ResultPanel } from "@/components/results/ResultPanel";
import type { CalculationResult, ComparisonResult } from "@/types/calc";

const OPS = [
  { id: "determinant", label: "Determinant" },
  { id: "inverse", label: "Inverse" },
  { id: "transpose", label: "Transpose" },
  { id: "rank", label: "Rank (API)" },
  { id: "trace", label: "Trace" },
  { id: "add", label: "A + B" },
  { id: "subtract", label: "A − B" },
  { id: "multiply", label: "A × B" },
  { id: "elem_mul", label: "A ⊙ B" },
  { id: "scalar_mul", label: "k · A" },
  { id: "power", label: "A^n" },
  { id: "eigenvalues", label: "Eigenvalues" },
  { id: "svd", label: "SVD (API)" },
  { id: "lu", label: "LU (API)" },
  { id: "qr", label: "QR (API)" },
  { id: "rref", label: "RREF (API)" },
  { id: "norm", label: "Norms" },
  { id: "solve", label: "Solve AX = B" },
];

export default function MatrixPage() {
  const { processingMode, settings, recordCalculation, setActiveModule, setLastComparison, notify } = useApp();
  const [size, setSize] = useState(2);
  const [matA, setMatA] = useState<number[][]>([[1, 2], [3, 4]]);
  const [matB, setMatB] = useState<number[][]>([[5, 6], [7, 8]]);
  const [vecB, setVecB] = useState<number[]>([5, 7]);
  const [scalar, setScalar] = useState(2);
  const [power, setPower] = useState(2);
  const [operation, setOperation] = useState("determinant");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [comparison, setComparison] = useState<ComparisonResult | null>(null);

  useEffect(() => {
    setActiveModule("matrix");
  }, [setActiveModule]);

  const resize = (next: number) => {
    const clamped = Math.min(Math.max(next, 1), 6);
    setSize(clamped);
    const reshape = (m: number[][], fill: (r: number, c: number) => number) =>
      Array.from({ length: clamped }, (_, r) =>
        Array.from({ length: clamped }, (_, c) => m[r]?.[c] ?? fill(r, c))
      );
    setMatA((prev) => reshape(prev, (r, c) => (r === c ? 1 : 0)));
    setMatB((prev) => reshape(prev, (r, c) => r + c + 1));
    setVecB((prev) => Array.from({ length: clamped }, (_, r) => prev[r] ?? 1));
  };

  const applyPreset = (type: "identity" | "zero" | "random") => {
    setMatA(
      Array.from({ length: size }, (_, r) =>
        Array.from({ length: size }, (_, c) =>
          type === "identity" ? (r === c ? 1 : 0) : type === "zero" ? 0 : Math.floor(Math.random() * 19) - 9
        )
      )
    );
  };

  const runOp = async (op = operation) => {
    setOperation(op);
    setLoading(true);
    try {
      const { primary, comparison: cmp } = await executeCalculation(
        {
          module: "matrix",
          operation: op,
          expression: `${op}(Matrix A)`,
          payload: { matrixA: matA, matrixB: matB, vectorB: vecB, scalar, power },
          precision: settings.decimalPrecision,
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

  const updateCell = (which: "A" | "B", r: number, c: number, val: string) => {
    const num = Number(val);
    const setter = which === "A" ? setMatA : setMatB;
    setter((prev) => prev.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? (Number.isNaN(num) ? 0 : num) : cell)) : row)));
  };

  const exportCSV = () => {
    const blob = new Blob([matrixToCSV(matA)], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "matrix-a.csv";
    a.click();
    notify("Exported matrix-a.csv", "success");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold glow-text">Matrix & Linear Algebra</h1>
          <p className="text-xs text-[var(--text-secondary)]">Dynamic matrix editor with CSV support, exact determinants, decompositions & AX=B solver.</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <button onClick={() => resize(size - 1)} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10"><Minus className="w-3.5 h-3.5" /></button>
          <span className="font-mono px-2">{size}×{size}</span>
          <button onClick={() => resize(size + 1)} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10"><Plus className="w-3.5 h-3.5" /></button>
          <button onClick={() => applyPreset("identity")} className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10">I</button>
          <button onClick={() => applyPreset("zero")} className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10">0</button>
          <button onClick={() => applyPreset("random")} className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 inline-flex items-center gap-1"><Shuffle className="w-3 h-3" /> Rnd</button>
          <button onClick={exportCSV} className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 inline-flex items-center gap-1"><Download className="w-3 h-3" /> CSV</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {(["A", "B"] as const).map((label) => {
          const mat = label === "A" ? matA : matB;
          return (
            <div key={label} className="glass-panel rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-cyan-300">Matrix {label}</h2>
                {label === "A" && (
                  <label className="text-[11px] text-purple-300 cursor-pointer hover:underline">
                    Import CSV
                    <input
                      type="file"
                      accept=".csv,.txt"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const text = await file.text();
                          const parsed = parseCSVToMatrix(text);
                          setSize(parsed.length);
                          setMatA(parsed);
                          notify("Imported CSV into Matrix A", "success");
                        } catch (err) {
                          notify(err instanceof Error ? err.message : "CSV parse error", "error");
                        }
                      }}
                    />
                  </label>
                )}
              </div>
              <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
                {mat.map((row, r) =>
                  row.map((cell, c) => (
                    <input
                      key={`${r}-${c}`}
                      type="number"
                      step="any"
                      value={cell}
                      onChange={(e) => updateCell(label, r, c, e.target.value)}
                      className="w-full rounded-lg bg-black/50 border border-white/15 focus:border-cyan-400 outline-none px-2 py-2 text-center font-mono text-sm text-white"
                    />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Extra Controls */}
      <div className="glass-panel rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-2">
            <span className="text-[var(--text-muted)]">Scalar k:</span>
            <input type="number" value={scalar} onChange={(e) => setScalar(Number(e.target.value))} className="w-16 rounded-lg bg-black/50 border border-white/15 px-2 py-1 font-mono text-white" />
          </label>
          <label className="flex items-center gap-2">
            <span className="text-[var(--text-muted)]">Power n:</span>
            <input type="number" value={power} onChange={(e) => setPower(Number(e.target.value))} className="w-16 rounded-lg bg-black/50 border border-white/15 px-2 py-1 font-mono text-white" />
          </label>
          <div className="flex items-center gap-1.5">
            <span className="text-[var(--text-muted)]">Vector b:</span>
            {vecB.map((v, i) => (
              <input
                key={i}
                type="number"
                value={v}
                onChange={(e) => setVecB((prev) => prev.map((x, idx) => (idx === i ? Number(e.target.value) : x)))}
                className="w-12 rounded-lg bg-black/50 border border-white/15 px-1.5 py-1 text-center font-mono text-white"
              />
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {OPS.map((o) => (
            <button
              key={o.id}
              onClick={() => runOp(o.id)}
              disabled={loading}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                operation === o.id
                  ? "bg-purple-600/40 border-cyan-400/50 text-white"
                  : "bg-white/5 hover:bg-white/10 border-white/10 text-[var(--text-secondary)]"
              }`}
            >
              {o.label}
            </button>
          ))}
          <button onClick={() => runOp(operation)} className="btn-primary-glow ml-auto px-4 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5">
            <Play className="w-3.5 h-3.5" /> Compute
          </button>
        </div>
      </div>

      <ResultPanel result={result} comparison={comparison} loading={loading} />
    </div>
  );
}
