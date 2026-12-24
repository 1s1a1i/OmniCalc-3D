"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useApp } from "@/components/providers/AppProvider";
import { PlotlyChart } from "@/components/graphs/PlotlyChart";
import { math, normalizeExprForMathjs } from "@/engines/basic";
import { computeGeometry, type ShapeId } from "@/engines/geometry";

const GeometryModel3D = dynamic(
  () => import("@/components/three/GeometryModel3D").then((m) => m.GeometryModel3D),
  { ssr: false, loading: () => <div className="h-[290px] rounded-xl bg-black/40 border border-white/10 flex items-center justify-center text-xs text-[var(--text-muted)]">Loading 3D viewport...</div> }
);

const SHAPES: ShapeId[] = ["sphere", "cube", "cuboid", "cylinder", "cone", "pyramid", "hemisphere", "circle", "triangle", "rectangle", "square", "trapezoid"];

export default function GraphsPage() {
  const { settings, setActiveModule } = useApp();
  const [tab, setTab] = useState<"2d" | "3d" | "polar" | "geometry">("2d");
  const [fn1, setFn1] = useState("sin(x) * cos(x/2)");
  const [fn2, setFn2] = useState("0.5 * sin(x)");
  const [fn3D, setFn3D] = useState("sin(sqrt(x^2 + y^2))");
  const [polarFn, setPolarFn] = useState("2 + cos(5*t)");
  const [range, setRange] = useState(10);

  // Geometry state
  const [shape, setShape] = useState<ShapeId>("sphere");
  const [r, setR] = useState(4);
  const [h, setH] = useState(6);
  const [a, setA] = useState(4);
  const [b, setB] = useState(3);

  useEffect(() => {
    setActiveModule(tab === "geometry" ? "geometry" : "graphs");
  }, [tab, setActiveModule]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("tab");
      if (p === "geometry" || p === "3d" || p === "polar") setTab(p);
    }
  }, []);

  const traces2D = useMemo(() => {
    const n = Math.min(Math.max(settings.graphResolution, 80), 400);
    const xs = Array.from({ length: n }, (_, i) => -range + (i / (n - 1)) * 2 * range);
    const evalFn = (expr: string, color: string) => {
      try {
        const compiled = math.compile(normalizeExprForMathjs(expr));
        const ys = xs.map((x) => {
          const v = Number(compiled.evaluate({ x, pi: Math.PI, e: Math.E }));
          return Number.isFinite(v) && Math.abs(v) < 1e4 ? v : null;
        });
        return { type: "scatter", mode: "lines", x: xs, y: ys, line: { color, width: 2.5 }, name: expr };
      } catch {
        return null;
      }
    };
    return [evalFn(fn1, "#22d3ee"), fn2.trim() ? evalFn(fn2, "#a855f7") : null].filter(Boolean) as Record<string, unknown>[];
  }, [fn1, fn2, range, settings.graphResolution]);

  const trace3D = useMemo(() => {
    try {
      const compiled = math.compile(normalizeExprForMathjs(fn3D));
      const res = 42;
      const xs = Array.from({ length: res }, (_, i) => -range + (i / (res - 1)) * 2 * range);
      const ys = [...xs];
      const z = ys.map((y) =>
        xs.map((x) => {
          const v = Number(compiled.evaluate({ x, y, pi: Math.PI, e: Math.E }));
          return Number.isFinite(v) ? v : 0;
        })
      );
      return [{ type: "surface", x: xs, y: ys, z, colorscale: "Electric", showscale: false }];
    } catch {
      return [];
    }
  }, [fn3D, range]);

  const tracePolar = useMemo(() => {
    try {
      const compiled = math.compile(normalizeExprForMathjs(polarFn));
      const ts = Array.from({ length: 360 }, (_, i) => (i / 359) * Math.PI * 2);
      const rs = ts.map((t) => Number(compiled.evaluate({ t, theta: t, pi: Math.PI, e: Math.E })));
      return [{ type: "scatterpolar", mode: "lines", r: rs, theta: ts.map((t) => (t * 180) / Math.PI), line: { color: "#22d3ee", width: 2.5 }, name: polarFn }];
    } catch {
      return [];
    }
  }, [polarFn]);

  const geoMetrics = useMemo(() => computeGeometry(shape, { r, h, a, b }), [shape, r, h, a, b]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold glow-text">{tab === "geometry" ? "3D Geometry Studio" : "Graph Plotter"}</h1>
          <p className="text-xs text-[var(--text-secondary)]">Interactive Plotly 2D/3D/polar graphs and Three.js geometric solids.</p>
        </div>
        <div className="flex gap-1 p-1 rounded-xl bg-black/40 border border-white/10">
          {(["2d", "3d", "polar", "geometry"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium uppercase transition ${
                tab === t ? "bg-purple-600 text-white" : "text-[var(--text-secondary)] hover:text-white"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === "2d" && (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
            <input value={fn1} onChange={(e) => setFn1(e.target.value)} placeholder="f(x)" className="md:col-span-5 rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
            <input value={fn2} onChange={(e) => setFn2(e.target.value)} placeholder="g(x) (optional)" className="md:col-span-5 rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
            <input type="number" min={1} max={100} value={range} onChange={(e) => setRange(Math.max(1, Number(e.target.value)))} className="md:col-span-2 rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
          </div>
          <div className="glass-panel rounded-2xl p-3">
            <PlotlyChart height={440} data={traces2D} layout={{ title: { text: "2D Function Plot" } }} />
          </div>
        </div>
      )}

      {tab === "3d" && (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl p-4 flex gap-3 text-xs">
            <input value={fn3D} onChange={(e) => setFn3D(e.target.value)} placeholder="z = f(x, y)" className="flex-1 rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
            <input type="number" min={2} max={30} value={range} onChange={(e) => setRange(Math.max(2, Number(e.target.value)))} className="w-24 rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
          </div>
          <div className="glass-panel rounded-2xl p-3">
            <PlotlyChart height={460} data={trace3D} layout={{ title: { text: `z = ${fn3D}` } }} />
          </div>
        </div>
      )}

      {tab === "polar" && (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl p-4 text-xs">
            <input value={polarFn} onChange={(e) => setPolarFn(e.target.value)} placeholder="r(t) = 2 + cos(5*t)" className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
          </div>
          <div className="glass-panel rounded-2xl p-3">
            <PlotlyChart height={440} data={tracePolar} layout={{ title: { text: `Polar: r(θ) = ${polarFn}` }, polar: { bgcolor: "rgba(8,10,24,0.65)" } }} />
          </div>
        </div>
      )}

      {tab === "geometry" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 glass-panel rounded-2xl p-4 space-y-4 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {SHAPES.map((s) => (
                <button
                  key={s}
                  onClick={() => setShape(s)}
                  className={`px-2.5 py-1 rounded-lg capitalize border transition ${
                    shape === s ? "bg-purple-600/40 border-cyan-400 text-white" : "bg-white/5 border-white/10 text-[var(--text-secondary)]"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1"><span>Radius (r)</span><input type="number" step="0.5" min="0.5" value={r} onChange={(e) => setR(Math.max(0.5, Number(e.target.value)))} className="w-full rounded-lg bg-black/50 border border-white/15 px-2.5 py-1.5 font-mono text-white" /></label>
              <label className="space-y-1"><span>Height (h)</span><input type="number" step="0.5" min="0.5" value={h} onChange={(e) => setH(Math.max(0.5, Number(e.target.value)))} className="w-full rounded-lg bg-black/50 border border-white/15 px-2.5 py-1.5 font-mono text-white" /></label>
              <label className="space-y-1"><span>Side / Base (a)</span><input type="number" step="0.5" min="0.5" value={a} onChange={(e) => setA(Math.max(0.5, Number(e.target.value)))} className="w-full rounded-lg bg-black/50 border border-white/15 px-2.5 py-1.5 font-mono text-white" /></label>
              <label className="space-y-1"><span>Width / Top (b)</span><input type="number" step="0.5" min="0.5" value={b} onChange={(e) => setB(Math.max(0.5, Number(e.target.value)))} className="w-full rounded-lg bg-black/50 border border-white/15 px-2.5 py-1.5 font-mono text-white" /></label>
            </div>
            <div className="space-y-2 pt-2 border-t border-white/10">
              {geoMetrics.map((m) => (
                <div key={m.label} className="flex items-center justify-between bg-black/35 rounded-lg px-3 py-2">
                  <div>
                    <div className="text-[var(--text-primary)] font-medium">{m.label}</div>
                    <div className="text-[10px] text-[var(--text-muted)] font-mono">{m.formula}</div>
                  </div>
                  <div className="font-mono font-bold text-cyan-300 text-sm">{m.value.toFixed(4)}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-7 glass-panel rounded-2xl p-4 space-y-2">
            <div className="text-xs text-[var(--text-secondary)]">Interactive 3D Model (drag to rotate, scroll to zoom)</div>
            <GeometryModel3D shape={shape} params={{ r, h, a, b }} />
          </div>
        </div>
      )}
    </div>
  );
}
