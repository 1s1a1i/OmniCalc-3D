import type { AppSettings } from "@/types/calc";

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "dark",
  accentColor: "purple",
  animationIntensity: "full",
  reducedMotion: false,
  enable3DBackground: true,
  defaultProcessingMode: "auto",
  decimalPrecision: 10,
  angleMode: "deg",
  numberFormat: "standard",
  matrixDisplayFormat: "decimal",
  integerBitWidth: 32,
  programmingLanguage: "python",
  saveHistory: true,
  graphResolution: 200,
};

const STORAGE_KEY = "omnicalc3d_settings_v1";

export function loadSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}
