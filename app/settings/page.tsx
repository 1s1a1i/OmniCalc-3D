"use client";

import React, { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import type { AngleMode, ProcessingMode, ProgrammingLang } from "@/types/calc";

export default function SettingsPage() {
  const { settings, updateSettings, resetSettings, setProcessingMode, setActiveModule } = useApp();

  useEffect(() => {
    setActiveModule("settings");
  }, [setActiveModule]);

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold glow-text">Settings</h1>
          <p className="text-xs text-[var(--text-secondary)]">Preferences persist locally in your browser.</p>
        </div>
        <button onClick={resetSettings} className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs inline-flex items-center gap-1.5">
          <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
        </button>
      </div>

      <div className="glass-panel rounded-2xl p-5 space-y-5 text-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1.5 text-xs">
            <span className="text-[var(--text-secondary)]">Theme</span>
            <select value={settings.theme} onChange={(e) => updateSettings({ theme: e.target.value as "dark" | "light" | "system" })} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 text-white">
              <option value="dark">Dark (Deep Black)</option>
              <option value="light">Light</option>
              <option value="system">System</option>
            </select>
          </label>

          <label className="space-y-1.5 text-xs">
            <span className="text-[var(--text-secondary)]">Accent Color</span>
            <select value={settings.accentColor} onChange={(e) => updateSettings({ accentColor: e.target.value as "purple" | "blue" | "cyan" | "emerald" })} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 text-white">
              <option value="purple">Electric Purple</option>
              <option value="blue">Neon Blue</option>
              <option value="cyan">Cyber Cyan</option>
              <option value="emerald">Emerald</option>
            </select>
          </label>

          <label className="space-y-1.5 text-xs">
            <span className="text-[var(--text-secondary)]">Default Processing Mode</span>
            <select
              value={settings.defaultProcessingMode}
              onChange={(e) => {
                const m = e.target.value as ProcessingMode;
                updateSettings({ defaultProcessingMode: m });
                setProcessingMode(m);
              }}
              className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 text-white"
            >
              <option value="auto">Auto (Recommended)</option>
              <option value="client">Client Only (Offline)</option>
              <option value="server">Server Only (Python API)</option>
              <option value="compare">Compare Both Engines</option>
            </select>
          </label>

          <label className="space-y-1.5 text-xs">
            <span className="text-[var(--text-secondary)]">Angle Mode</span>
            <select value={settings.angleMode} onChange={(e) => updateSettings({ angleMode: e.target.value as AngleMode })} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 text-white">
              <option value="deg">Degrees (DEG)</option>
              <option value="rad">Radians (RAD)</option>
              <option value="grad">Gradians (GRAD)</option>
            </select>
          </label>

          <label className="space-y-1.5 text-xs">
            <span className="text-[var(--text-secondary)]">Decimal Precision ({settings.decimalPrecision} digits)</span>
            <input type="range" min={2} max={50} value={settings.decimalPrecision} onChange={(e) => updateSettings({ decimalPrecision: Number(e.target.value) })} className="w-full accent-purple-500" />
          </label>

          <label className="space-y-1.5 text-xs">
            <span className="text-[var(--text-secondary)]">Graph Resolution ({settings.graphResolution} samples)</span>
            <input type="range" min={80} max={400} step={20} value={settings.graphResolution} onChange={(e) => updateSettings({ graphResolution: Number(e.target.value) })} className="w-full accent-cyan-400" />
          </label>

          <label className="space-y-1.5 text-xs">
            <span className="text-[var(--text-secondary)]">Programming Language</span>
            <select value={settings.programmingLanguage} onChange={(e) => updateSettings({ programmingLanguage: e.target.value as ProgrammingLang })} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 text-white">
              <option value="python">Python</option>
              <option value="javascript">JavaScript</option>
              <option value="java">Java</option>
              <option value="c">C</option>
            </select>
          </label>

          <label className="space-y-1.5 text-xs">
            <span className="text-[var(--text-secondary)]">Integer Bit Width</span>
            <select value={settings.integerBitWidth} onChange={(e) => updateSettings({ integerBitWidth: Number(e.target.value) as 8 | 16 | 32 | 64 })} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 text-white">
              {[8, 16, 32, 64].map((b) => <option key={b} value={b}>{b}-bit</option>)}
            </select>
          </label>
        </div>

        <div className="pt-4 border-t border-white/10 space-y-3 text-xs">
          {[
            ["enable3DBackground", "Enable interactive 3D Three.js background"],
            ["reducedMotion", "Reduced motion (disable animations)"],
            ["saveHistory", "Automatically save calculations to IndexedDB history"],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center justify-between cursor-pointer">
              <span className="text-[var(--text-primary)]">{label}</span>
              <input
                type="checkbox"
                checked={Boolean(settings[key as keyof typeof settings])}
                onChange={(e) => updateSettings({ [key]: e.target.checked })}
                className="w-4 h-4 accent-purple-500"
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
