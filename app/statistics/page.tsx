"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useApp } from "@/components/providers/AppProvider";
import { computeDescriptiveStats, linearRegression, normalCDF, normalPDF } from "@/engines/statistics";
import { calculateFinance } from "@/engines/finance";
import { PlotlyChart } from "@/components/graphs/PlotlyChart";

export default function StatisticsPage() {
  const { setActiveModule } = useApp();
  const [tab, setTab] = useState<"statistics" | "probability" | "finance">("statistics");

  // Statistics
  const [dataStr, setDataStr] = useState("10, 20, 30, 40, 25, 35, 28, 30, 42, 18");
  const [dataYStr, setDataYStr] = useState("12, 22, 29, 39, 27, 34, 30, 31, 45, 20");

  // Probability
  const [mean, setMean] = useState(0);
  const [std, setStd] = useState(1);
  const [xVal, setXVal] = useState(1.96);

  // Finance
  const [principal, setPrincipal] = useState(100000);
  const [rate, setRate] = useState(8.5);
  const [years, setYears] = useState(10);
  const [sipMonthly, setSipMonthly] = useState(1000);

  useEffect(() => {
    setActiveModule(tab);
  }, [tab, setActiveModule]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("tab");
      if (p === "probability" || p === "finance") setTab(p);
    }
  }, []);

  const nums = useMemo(
    () =>
      dataStr
        .split(/[\s,;]+/)
        .map(Number)
        .filter((n) => !Number.isNaN(n)),
    [dataStr]
  );

  const numsY = useMemo(
    () =>
      dataYStr
        .split(/[\s,;]+/)
        .map(Number)
        .filter((n) => !Number.isNaN(n)),
    [dataYStr]
  );

  const stats = useMemo(() => {
    try {
      return computeDescriptiveStats(nums);
    } catch {
      return null;
    }
  }, [nums]);

  const reg = useMemo(() => {
    try {
      return linearRegression(nums, numsY);
    } catch {
      return null;
    }
  }, [nums, numsY]);

  const normalCurve = useMemo(() => {
    const s = Math.max(std, 0.1);
    const xs = Array.from({ length: 120 }, (_, i) => mean - 4 * s + (i / 119) * 8 * s);
    const ys = xs.map((x) => normalPDF(x, mean, s));
    return { xs, ys };
  }, [mean, std]);

  const fin = useMemo(
    () => calculateFinance(principal, rate, years, 12, sipMonthly),
    [principal, rate, years, sipMonthly]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold glow-text">
            {tab === "statistics" ? "Statistics" : tab === "probability" ? "Probability" : "Financial Mathematics"}
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            {tab === "finance" ? "Compound interest, Loan EMI, SIP & CAGR projections (estimates only)." : "Interactive distributions, descriptive metrics, regression, and visualizations."}
          </p>
        </div>
        <div className="flex gap-1 p-1 rounded-xl bg-black/40 border border-white/10">
          {(["statistics", "probability", "finance"] as const).map((t) => (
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

      {tab === "statistics" && (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs">
              <span className="text-[var(--text-secondary)]">Dataset X (comma or space separated)</span>
              <textarea rows={2} value={dataStr} onChange={(e) => setDataStr(e.target.value)} className="w-full rounded-xl bg-black/50 border border-white/15 p-2.5 font-mono text-sm text-white outline-none focus:border-cyan-400" />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[var(--text-secondary)]">Dataset Y (for regression)</span>
              <textarea rows={2} value={dataYStr} onChange={(e) => setDataYStr(e.target.value)} className="w-full rounded-xl bg-black/50 border border-white/15 p-2.5 font-mono text-sm text-white outline-none focus:border-cyan-400" />
            </label>
          </div>

          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {[
                ["Count", stats.count],
                ["Mean", stats.mean.toFixed(4)],
                ["Median", stats.median.toFixed(4)],
                ["Mode", stats.mode.join(", ")],
                ["Std (Sample)", stats.stdSample.toFixed(4)],
                ["Variance (S)", stats.varianceSample.toFixed(4)],
                ["Min", stats.min],
                ["Max", stats.max],
                ["Range", stats.range],
                ["Q1", stats.q1.toFixed(3)],
                ["Q3", stats.q3.toFixed(3)],
                ["IQR", stats.iqr.toFixed(3)],
              ].map(([label, val]) => (
                <div key={String(label)} className="glass-panel rounded-xl p-3 text-xs">
                  <div className="text-[var(--text-muted)]">{label}</div>
                  <div className="font-mono font-bold text-cyan-300 text-sm mt-0.5">{val}</div>
                </div>
              ))}
            </div>
          )}

          {reg && (
            <div className="glass-panel rounded-xl px-4 py-3 text-xs font-mono flex flex-wrap gap-5">
              <span>Regression: <strong className="text-purple-300">y = {reg.slope.toFixed(4)}x + {reg.intercept.toFixed(4)}</strong></span>
              <span>Pearson r: <strong className="text-cyan-300">{reg.r.toFixed(4)}</strong></span>
              <span>R²: <strong className="text-emerald-300">{reg.rSquared.toFixed(4)}</strong></span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="glass-panel rounded-2xl p-3">
              <PlotlyChart
                height={300}
                data={[{ type: "histogram", x: nums, marker: { color: "#8b5cf6", line: { color: "#22d3ee", width: 1 } }, name: "Frequency" }]}
                layout={{ title: { text: "Histogram" } }}
              />
            </div>
            <div className="glass-panel rounded-2xl p-3">
              <PlotlyChart
                height={300}
                data={[{ type: "box", y: nums, boxpoints: "all", jitter: 0.3, marker: { color: "#22d3ee" }, name: "Dataset X" }]}
                layout={{ title: { text: "Box Plot" } }}
              />
            </div>
          </div>
        </div>
      )}

      {tab === "probability" && (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <label className="space-y-1">
              <span className="text-[var(--text-secondary)]">Mean (μ)</span>
              <input type="number" step="0.1" value={mean} onChange={(e) => setMean(Number(e.target.value))} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-secondary)]">Std Dev (σ)</span>
              <input type="number" step="0.1" min="0.1" value={std} onChange={(e) => setStd(Math.max(0.1, Number(e.target.value)))} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-secondary)]">Query Point (x)</span>
              <input type="number" step="0.1" value={xVal} onChange={(e) => setXVal(Number(e.target.value))} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="glass-panel rounded-xl p-3">
              <div className="text-[var(--text-muted)]">PDF f(x)</div>
              <div className="font-mono font-bold text-cyan-300 text-base">{normalPDF(xVal, mean, std).toFixed(6)}</div>
            </div>
            <div className="glass-panel rounded-xl p-3">
              <div className="text-[var(--text-muted)]">CDF P(X ≤ x)</div>
              <div className="font-mono font-bold text-purple-300 text-base">{normalCDF(xVal, mean, std).toFixed(6)}</div>
            </div>
            <div className="glass-panel rounded-xl p-3">
              <div className="text-[var(--text-muted)]">Upper Tail P(X &gt; x)</div>
              <div className="font-mono font-bold text-blue-300 text-base">{(1 - normalCDF(xVal, mean, std)).toFixed(6)}</div>
            </div>
            <div className="glass-panel rounded-xl p-3">
              <div className="text-[var(--text-muted)]">Z-Score</div>
              <div className="font-mono font-bold text-emerald-300 text-base">{((xVal - mean) / std).toFixed(4)}</div>
            </div>
          </div>
          <div className="glass-panel rounded-2xl p-3">
            <PlotlyChart
              height={320}
              data={[
                { type: "scatter", mode: "lines", x: normalCurve.xs, y: normalCurve.ys, fill: "tozeroy", fillcolor: "rgba(139,92,246,0.22)", line: { color: "#22d3ee", width: 2.5 }, name: "Normal PDF" },
              ]}
              layout={{ title: { text: `Normal Distribution N(${mean}, ${std}²)` } }}
            />
          </div>
        </div>
      )}

      {tab === "finance" && (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl p-5 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-[var(--text-secondary)]">Principal</span>
              <input type="number" value={principal} onChange={(e) => setPrincipal(Number(e.target.value))} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-secondary)]">Annual Rate (%)</span>
              <input type="number" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-secondary)]">Years</span>
              <input type="number" value={years} onChange={(e) => setYears(Math.max(1, Number(e.target.value)))} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-secondary)]">Monthly SIP</span>
              <input type="number" value={sipMonthly} onChange={(e) => setSipMonthly(Number(e.target.value))} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
            </label>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="glass-panel rounded-xl p-3">
              <div className="text-[var(--text-muted)]">Compound Amount (Est.)</div>
              <div className="font-mono font-bold text-cyan-300 text-base">{fin.compoundAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
            </div>
            <div className="glass-panel rounded-xl p-3">
              <div className="text-[var(--text-muted)]">Loan EMI / mo (Est.)</div>
              <div className="font-mono font-bold text-purple-300 text-base">{fin.emi.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
            </div>
            <div className="glass-panel rounded-xl p-3">
              <div className="text-[var(--text-muted)]">SIP Future Value (Est.)</div>
              <div className="font-mono font-bold text-emerald-300 text-base">{fin.sipFutureValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
            </div>
            <div className="glass-panel rounded-xl p-3">
              <div className="text-[var(--text-muted)]">Effective CAGR</div>
              <div className="font-mono font-bold text-blue-300 text-base">{fin.cagr.toFixed(2)}%</div>
            </div>
          </div>
          <div className="glass-panel rounded-2xl p-3">
            <PlotlyChart
              height={300}
              data={[
                { type: "scatter", mode: "lines+markers", x: fin.schedule.map((s) => s.month), y: fin.schedule.map((s) => s.balance), line: { color: "#22d3ee" }, name: "Remaining Loan Balance" },
              ]}
              layout={{ title: { text: "Loan Amortization Balance (Estimate)" }, xaxis: { title: { text: "Month" } } }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
