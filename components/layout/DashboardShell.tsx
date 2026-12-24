"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Axis3D,
  BarChart3,
  Binary,
  Box,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Dices,
  FlaskConical,
  Grid3X3,
  Hash,
  History,
  Infinity as InfinityIcon,
  IterationCcw,
  LayoutDashboard,
  LineChart,
  Menu,
  Network,
  Orbit,
  PanelRightClose,
  PanelRightOpen,
  RefreshCw,
  Ruler,
  Search,
  Settings,
  Sigma,
  TrendingUp,
  Variable,
  X,
  Zap,
} from "lucide-react";
import { MODULES, getModuleById } from "@/lib/registry/modules";
import { useApp } from "@/components/providers/AppProvider";
import { SceneBackground } from "@/components/three/SceneBackground";
import { CommandPalette } from "@/components/ui/CommandPalette";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { MathLatex } from "@/components/ui/MathLatex";
import type { ModuleId, ProcessingMode } from "@/types/calc";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  Calculator,
  FlaskConical,
  Variable,
  Grid3X3,
  Sigma,
  BarChart3,
  Dices,
  IterationCcw,
  Orbit,
  Binary,
  Cpu,
  Hash,
  Ruler,
  Box,
  Axis3D,
  LineChart,
  Network,
  TrendingUp,
  Infinity: InfinityIcon,
  History,
  Settings,
};

const MODES: { id: ProcessingMode; label: string; desc: string }[] = [
  { id: "client", label: "Client", desc: "Browser offline (Math.js / BigInt)" },
  { id: "server", label: "Server", desc: "Python (SymPy / NumPy / SciPy)" },
  { id: "auto", label: "Auto", desc: "Optimal engine selection" },
  { id: "compare", label: "Compare", desc: "Dual-engine verification" },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    activeModule,
    setActiveModule,
    processingMode,
    setProcessingMode,
    settings,
    serverStatus,
    serverLatencyMs,
    checkServerHealth,
    history,
    lastResult,
    lastComparison,
    setCommandPaletteOpen,
  } = useApp();

  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightOpen, setRightOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentMod = getModuleById(activeModule);
  const recentHistory = history.slice(0, 6);

  const isNavActive = (modId: ModuleId, route: string) => {
    if (activeModule === modId) return true;
    const baseRoute = route.split("?")[0];
    return baseRoute === pathname && !route.includes("?");
  };

  const renderNavItems = (onClick?: () => void) => (
    <nav className="space-y-1 px-2 py-2 overflow-y-auto flex-1">
      {MODULES.map((mod) => {
        const Icon = ICONS[mod.icon] ?? Calculator;
        const active = isNavActive(mod.id, mod.route);
        return (
          <Link
            key={mod.id}
            href={mod.route}
            onClick={() => {
              setActiveModule(mod.id);
              onClick?.();
            }}
            className={`group flex items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-medium transition-all duration-150 ${
              active
                ? "bg-gradient-to-r from-purple-600/30 via-blue-600/20 to-cyan-500/15 text-white border border-cyan-400/30 shadow-[0_0_16px_rgba(34,211,238,0.12)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5 border border-transparent"
            }`}
            title={leftCollapsed ? mod.name : undefined}
          >
            <Icon className={`w-4 h-4 shrink-0 ${active ? "text-cyan-300" : "text-purple-400/80 group-hover:text-cyan-300"}`} />
            {!leftCollapsed && <span className="truncate">{mod.name}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col relative">
      <SceneBackground />
      <CommandPalette />
      <ToastContainer />

      {/* Top Command Bar */}
      <header className="sticky top-0 z-30 h-14 glass-panel border-x-0 border-t-0 flex items-center justify-between px-3 md:px-4 gap-3">
        <div className="flex items-center gap-2.5">
          <button
            className="lg:hidden p-2 rounded-lg hover:bg-white/10 text-[var(--text-secondary)]"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <Link href="/" onClick={() => setActiveModule("dashboard")} className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 via-blue-500 to-cyan-400 flex items-center justify-center shadow-[0_0_18px_rgba(139,92,246,0.5)]">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <div className="leading-tight hidden sm:block">
              <div className="font-bold text-sm tracking-tight glow-text">OmniCalc 3D</div>
              <div className="text-[10px] text-[var(--text-muted)] tracking-wide">One Platform. Every Calculation.</div>
            </div>
          </Link>
        </div>

        {/* Center Processing Mode Selector */}
        <div className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-black/40 border border-white/10">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setProcessingMode(m.id)}
              title={m.desc}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                processingMode === m.id
                  ? "bg-gradient-to-r from-purple-600 to-cyan-500 text-white shadow-[0_0_12px_rgba(34,211,238,0.35)]"
                  : "text-[var(--text-secondary)] hover:text-white"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Right Quick Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCommandPaletteOpen(true)}
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-[var(--text-secondary)] transition"
          >
            <Search className="w-3.5 h-3.5 text-cyan-400" />
            <span>Search...</span>
            <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-black/40 text-[var(--text-muted)]">Ctrl+K</kbd>
          </button>

          <button
            onClick={() => checkServerHealth()}
            title="Refresh backend status"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/5 border border-white/10 text-[11px]"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                serverStatus === "online"
                  ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                  : serverStatus === "checking"
                  ? "bg-amber-400 animate-pulse"
                  : "bg-rose-400"
              }`}
            />
            <span className="hidden xl:inline text-[var(--text-secondary)]">
              {serverStatus === "online" ? `API ${serverLatencyMs ?? ""}ms` : serverStatus === "checking" ? "API..." : "Offline"}
            </span>
          </button>

          <button
            onClick={() => setRightOpen((v) => !v)}
            className="hidden xl:flex p-2 rounded-lg hover:bg-white/10 text-[var(--text-secondary)]"
            title={rightOpen ? "Collapse telemetry sidebar" : "Expand telemetry sidebar"}
          >
            {rightOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 top-14 z-40 bg-black/75 backdrop-blur-sm flex" onClick={() => setMobileMenuOpen(false)}>
          <aside className="w-72 glass-panel h-full flex flex-col border-l-0 border-y-0" onClick={(e) => e.stopPropagation()}>
            <div className="p-3 border-b border-white/10 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Modules</span>
              <div className="flex gap-1">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setProcessingMode(m.id)}
                    className={`px-1.5 py-0.5 rounded text-[10px] ${
                      processingMode === m.id ? "bg-purple-600 text-white" : "bg-white/5 text-[var(--text-muted)]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            {renderNavItems(() => setMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      {/* Main 3-Panel Body */}
      <div className="flex-1 flex min-h-[calc(100vh-3.5rem)]">
        {/* Left Navigation Sidebar */}
        <aside
          className={`hidden lg:flex flex-col glass-panel border-y-0 border-l-0 sticky top-14 h-[calc(100vh-3.5rem)] transition-all duration-200 ${
            leftCollapsed ? "w-[62px]" : "w-[238px]"
          }`}
        >
          <div className="px-3 py-2.5 border-b border-white/10 flex items-center justify-between">
            {!leftCollapsed && <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Modules</span>}
            <button
              onClick={() => setLeftCollapsed((v) => !v)}
              className="p-1 rounded-lg hover:bg-white/10 text-[var(--text-muted)] hover:text-white ml-auto"
              title={leftCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {leftCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
          {renderNavItems()}
        </aside>

        {/* Center Workspace */}
        <main className="flex-1 min-w-0 p-4 md:p-6 overflow-x-hidden">
          <div className="max-w-[1160px] mx-auto">{children}</div>
        </main>

        {/* Right Telemetry Sidebar */}
        {rightOpen && (
          <aside className="hidden xl:flex flex-col w-[290px] glass-panel border-y-0 border-r-0 sticky top-14 h-[calc(100vh-3.5rem)] p-4 gap-4 overflow-y-auto">
            {/* Engine Status */}
            <section className="rounded-xl bg-black/30 border border-white/10 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5" /> Engine Telemetry
                </h3>
                <button onClick={() => checkServerHealth()} className="text-[var(--text-muted)] hover:text-cyan-300">
                  <RefreshCw className="w-3 h-3" />
                </button>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Client (Math.js)</span>
                  <span className="text-emerald-400 font-medium">Ready (Offline)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Server (FastAPI)</span>
                  <span className={serverStatus === "online" ? "text-emerald-400 font-medium" : "text-amber-400 font-medium"}>
                    {serverStatus === "online" ? "Online" : "Offline"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Active Mode</span>
                  <span className="text-purple-300 uppercase font-semibold">{processingMode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Precision / Angle</span>
                  <span className="text-[var(--text-primary)]">{settings.decimalPrecision} sig / {settings.angleMode.toUpperCase()}</span>
                </div>
                {lastResult && (
                  <div className="flex justify-between pt-1 border-t border-white/5">
                    <span className="text-[var(--text-muted)]">Last Exec Time</span>
                    <span className="text-cyan-300 font-mono">{lastResult.execution_time_ms} ms</span>
                  </div>
                )}
              </div>
            </section>

            {/* Compare Summary */}
            {lastComparison && (
              <section className="rounded-xl bg-purple-950/25 border border-purple-500/25 p-3 space-y-1.5 text-xs">
                <h3 className="font-semibold text-purple-300 uppercase tracking-wider text-[11px]">Engine Comparison</h3>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Agreement</span>
                  <span className={lastComparison.agreement === "exact" || lastComparison.agreement === "close" ? "text-emerald-400 font-semibold" : "text-amber-400 font-semibold"}>
                    {lastComparison.agreement.toUpperCase()}
                  </span>
                </div>
                {lastComparison.absolute_error !== null && lastComparison.absolute_error !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Abs Error</span>
                    <span className="font-mono text-cyan-300">{lastComparison.absolute_error.toExponential(2)}</span>
                  </div>
                )}
              </section>
            )}

            {/* Key Formulas */}
            {currentMod.formulas.length > 0 && (
              <section className="rounded-xl bg-black/30 border border-white/10 p-3 space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-purple-300">Key Formulas</h3>
                <div className="space-y-2.5">
                  {currentMod.formulas.map((f, i) => (
                    <div key={i} className="rounded-lg bg-white/[0.03] border border-white/5 p-2">
                      <div className="text-[10px] text-[var(--text-muted)] mb-1">{f.label}</div>
                      <div className="overflow-x-auto text-cyan-100">
                        <MathLatex latex={f.latex} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Recent Calculations */}
            <section className="rounded-xl bg-black/30 border border-white/10 p-3 space-y-2 flex-1">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-blue-300">Recent</h3>
                <Link href="/history" onClick={() => setActiveModule("history")} className="text-[10px] text-cyan-400 hover:underline">
                  View all
                </Link>
              </div>
              {recentHistory.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No calculations yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {recentHistory.map((item) => (
                    <div key={item.id} className="rounded-lg bg-white/[0.03] border border-white/5 px-2.5 py-2 text-xs">
                      <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
                        <span className="uppercase">{item.module}</span>
                        <span>{item.engine}</span>
                      </div>
                      <div className="truncate text-[var(--text-secondary)] mt-0.5 font-mono">{item.expression}</div>
                      <div className="truncate text-cyan-300 font-mono font-medium">= {item.result}</div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </aside>
        )}
      </div>
    </div>
  );
}
