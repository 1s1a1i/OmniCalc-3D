"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { AppSettings, CalculationResult, ComparisonResult, HistoryEntry, ModuleId, ProcessingMode } from "@/types/calc";
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from "@/lib/storage/settings";
import { addHistoryEntry, listHistoryEntries } from "@/lib/storage/history";

export interface ToastItem {
  id: string;
  message: string;
  type: "info" | "success" | "error";
}

interface AppContextValue {
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetSettings: () => void;
  processingMode: ProcessingMode;
  setProcessingMode: (mode: ProcessingMode) => void;
  activeModule: ModuleId;
  setActiveModule: (mod: ModuleId) => void;
  serverStatus: "checking" | "online" | "offline";
  serverLatencyMs: number | null;
  checkServerHealth: () => Promise<void>;
  history: HistoryEntry[];
  refreshHistory: () => Promise<void>;
  recordCalculation: (res: CalculationResult) => Promise<void>;
  lastResult: CalculationResult | null;
  setLastResult: (r: CalculationResult | null) => void;
  lastComparison: ComparisonResult | null;
  setLastComparison: (c: ComparisonResult | null) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  toasts: ToastItem[];
  notify: (message: string, type?: ToastItem["type"]) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [processingMode, setProcessingModeState] = useState<ProcessingMode>("auto");
  const [activeModule, setActiveModule] = useState<ModuleId>("dashboard");
  const [serverStatus, setServerStatus] = useState<"checking" | "online" | "offline">("checking");
  const [serverLatencyMs, setServerLatencyMs] = useState<number | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [lastResult, setLastResult] = useState<CalculationResult | null>(null);
  const [lastComparison, setLastComparison] = useState<ComparisonResult | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, type: ToastItem["type"] = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const applyThemeAttributes = useCallback((s: AppSettings) => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    const resolvedTheme =
      s.theme === "system"
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : s.theme;
    root.setAttribute("data-theme", resolvedTheme);
    root.setAttribute("data-accent", s.accentColor);
    root.setAttribute("data-reduced-motion", String(s.reducedMotion));
  }, []);

  useEffect(() => {
    const loaded = loadSettings();
    setSettings(loaded);
    setProcessingModeState(loaded.defaultProcessingMode);
    applyThemeAttributes(loaded);
  }, [applyThemeAttributes]);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        saveSettings(next);
        applyThemeAttributes(next);
        return next;
      });
    },
    [applyThemeAttributes]
  );

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    setProcessingModeState(DEFAULT_SETTINGS.defaultProcessingMode);
    saveSettings(DEFAULT_SETTINGS);
    applyThemeAttributes(DEFAULT_SETTINGS);
    notify("Settings reset to defaults", "info");
  }, [applyThemeAttributes, notify]);

  const setProcessingMode = useCallback((mode: ProcessingMode) => {
    setProcessingModeState(mode);
  }, []);

  const checkServerHealth = useCallback(async () => {
    setServerStatus("checking");
    const t0 = performance.now();
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (res.ok) {
        setServerStatus("online");
        setServerLatencyMs(Number((performance.now() - t0).toFixed(1)));
      } else {
        setServerStatus("offline");
        setServerLatencyMs(null);
      }
    } catch {
      setServerStatus("offline");
      setServerLatencyMs(null);
    }
  }, []);

  const refreshHistory = useCallback(async () => {
    const items = await listHistoryEntries();
    setHistory(items);
  }, []);

  const recordCalculation = useCallback(
    async (res: CalculationResult) => {
      setLastResult(res);
      if (!settings.saveHistory || !res.success) return;
      await addHistoryEntry({
        module: res.module,
        operation: res.operation,
        expression: res.input ?? res.operation,
        result: typeof res.result === "object" ? JSON.stringify(res.result) : String(res.result ?? ""),
        exact_result: res.exact_result,
        engine: String(res.engine),
        processing_mode: res.processing_mode,
        execution_time_ms: res.execution_time_ms,
        precision: res.precision ?? settings.decimalPrecision,
        angle_mode: settings.angleMode,
      });
      await refreshHistory();
    },
    [refreshHistory, settings.angleMode, settings.decimalPrecision, settings.saveHistory]
  );

  useEffect(() => {
    checkServerHealth();
    refreshHistory();
  }, [checkServerHealth, refreshHistory]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <AppContext.Provider
      value={{
        settings,
        updateSettings,
        resetSettings,
        processingMode,
        setProcessingMode,
        activeModule,
        setActiveModule,
        serverStatus,
        serverLatencyMs,
        checkServerHealth,
        history,
        refreshHistory,
        recordCalculation,
        lastResult,
        setLastResult,
        lastComparison,
        setLastComparison,
        commandPaletteOpen,
        setCommandPaletteOpen,
        toasts,
        notify,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
