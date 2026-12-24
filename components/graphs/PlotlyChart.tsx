"use client";

import React, { useEffect, useRef } from "react";

interface PlotlyChartProps {
  data: Record<string, unknown>[];
  layout?: Record<string, unknown>;
  className?: string;
  height?: number;
}

export function PlotlyChart({ data, layout = {}, className = "", height = 340 }: PlotlyChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    let plotlyInstance: { newPlot: Function; purge: Function } | null = null;

    async function render() {
      if (!containerRef.current) return;
      const Plotly = (await import("plotly.js-dist-min")).default as unknown as {
        newPlot: Function;
        purge: Function;
      };
      if (!mounted || !containerRef.current) return;
      plotlyInstance = Plotly;

      const defaultLayout = {
        autosize: true,
        height,
        margin: { l: 48, r: 22, t: 32, b: 42 },
        paper_bgcolor: "rgba(0,0,0,0)",
        plot_bgcolor: "rgba(8,10,24,0.65)",
        font: { color: "#cbd5e1", family: "Inter, system-ui, sans-serif", size: 11 },
        xaxis: { gridcolor: "rgba(148,163,184,0.12)", zerolinecolor: "rgba(34,211,238,0.35)" },
        yaxis: { gridcolor: "rgba(148,163,184,0.12)", zerolinecolor: "rgba(34,211,238,0.35)" },
        scene: {
          bgcolor: "rgba(5,6,16,0.8)",
          xaxis: { gridcolor: "rgba(139,92,246,0.2)", color: "#94a3b8" },
          yaxis: { gridcolor: "rgba(139,92,246,0.2)", color: "#94a3b8" },
          zaxis: { gridcolor: "rgba(34,211,238,0.2)", color: "#94a3b8" },
        },
        ...layout,
      };

      const config = {
        responsive: true,
        displaylogo: false,
        modeBarButtonsToRemove: ["lasso2d", "select2d"],
      };

      await Plotly.newPlot(containerRef.current, data, defaultLayout, config);
    }

    render();
    return () => {
      mounted = false;
      if (plotlyInstance && containerRef.current) {
        try {
          plotlyInstance.purge(containerRef.current);
        } catch {
          // ignore
        }
      }
    };
  }, [data, layout, height]);

  return <div ref={containerRef} className={`w-full rounded-xl overflow-hidden ${className}`} style={{ minHeight: height }} />;
}
