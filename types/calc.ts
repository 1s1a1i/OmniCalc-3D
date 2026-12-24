export type ProcessingMode = "client" | "server" | "auto" | "compare";

export type EngineName =
  | "mathjs"
  | "typescript"
  | "bigint"
  | "sympy"
  | "numpy"
  | "scipy"
  | "mpmath"
  | "hybrid";

export type AngleMode = "deg" | "rad" | "grad";

export type ProgrammingLang = "python" | "java" | "c" | "javascript";

export type ModuleId =
  | "dashboard"
  | "basic"
  | "scientific"
  | "algebra"
  | "matrix"
  | "calculus"
  | "statistics"
  | "probability"
  | "numerical"
  | "complex"
  | "programming"
  | "boolean"
  | "number-system"
  | "units"
  | "geometry"
  | "linear-algebra"
  | "graphs"
  | "discrete"
  | "finance"
  | "number-theory"
  | "history"
  | "settings";

export interface StepItem {
  title: string;
  expression?: string;
  latex?: string;
  explanation?: string;
}

export interface GraphTraceData {
  type: "2d" | "3d" | "histogram" | "box" | "scatter" | "heatmap" | "bar" | "polar" | "parametric" | "contour" | "vector";
  title?: string;
  data: Record<string, unknown>[];
  layout?: Record<string, unknown>;
}

export interface CalculationRequest {
  module: ModuleId;
  operation: string;
  expression?: string;
  payload?: Record<string, unknown>;
  mode?: ProcessingMode;
  precision?: number;
  angle_mode?: AngleMode;
}

export interface CalculationResult {
  success: boolean;
  module: ModuleId;
  operation: string;
  input?: string;
  result: unknown;
  exact_result?: string;
  approx_result?: string;
  latex?: string;
  engine: EngineName | string;
  processing_mode: ProcessingMode;
  selected_reason?: string;
  execution_time_ms: number;
  latency_ms?: number;
  precision?: number;
  steps: StepItem[];
  warnings: string[];
  error?: string;
  graph?: GraphTraceData;
  metadata?: Record<string, unknown>;
}

export interface ComparisonResult {
  compatible: boolean;
  reason?: string;
  client?: CalculationResult;
  server?: CalculationResult;
  absolute_error?: number | null;
  relative_error?: number | null;
  agreement: "exact" | "close" | "mismatch" | "single-engine" | "error";
  precision_note?: string;
}

export interface HistoryEntry {
  id: string;
  timestamp: number;
  module: ModuleId;
  operation: string;
  expression: string;
  result: string;
  exact_result?: string;
  engine: string;
  processing_mode: ProcessingMode;
  execution_time_ms: number;
  precision: number;
  angle_mode?: AngleMode;
  favorite: boolean;
  payload?: Record<string, unknown>;
}

export interface AppSettings {
  theme: "dark" | "light" | "system";
  accentColor: "purple" | "blue" | "cyan" | "emerald";
  animationIntensity: "full" | "subtle" | "off";
  reducedMotion: boolean;
  enable3DBackground: boolean;
  defaultProcessingMode: ProcessingMode;
  decimalPrecision: number;
  angleMode: AngleMode;
  numberFormat: "standard" | "scientific" | "engineering";
  matrixDisplayFormat: "decimal" | "fraction";
  integerBitWidth: 8 | 16 | 32 | 64;
  programmingLanguage: ProgrammingLang;
  saveHistory: boolean;
  graphResolution: number;
}

export interface ModuleDefinition {
  id: ModuleId;
  name: string;
  shortName: string;
  description: string;
  category: "core" | "math" | "computing" | "applied" | "system";
  icon: string;
  supportedModes: ProcessingMode[];
  defaultMode: ProcessingMode;
  route: string;
  sampleExpressions: string[];
  formulas: { label: string; latex: string }[];
  keywords: string[];
}
