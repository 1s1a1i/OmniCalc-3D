import { create, all } from "mathjs";
import type { AngleMode, CalculationResult } from "@/types/calc";

export const math = create(all, {
  number: "number",
  precision: 64,
});

const FORBIDDEN = ["__", "import", "createUnit", "evaluate", "parse", "simplify", "derivative", "resolve", "compile", "window", "document", "process", "globalThis", "fetch"];

export function sanitizeExpression(expr: string): string {
  const s = expr.trim();
  if (!s) throw new Error("Expression cannot be empty.");
  if (s.length > 500) throw new Error("Expression is too long (max 500 characters).");
  for (const tok of FORBIDDEN) {
    if (tok === "evaluate" || tok === "parse") continue;
    if (s.toLowerCase().includes(tok.toLowerCase())) {
      throw new Error(`Unsafe token '${tok}' detected in expression.`);
    }
  }
  return s;
}

export function normalizeExprForMathjs(expr: string): string {
  return expr
    .replaceAll("×", "*")
    .replaceAll("÷", "/")
    .replaceAll("−", "-")
    .replaceAll("π", "pi")
    .replaceAll("√", "sqrt")
    .replace(/(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)/gi, "(($1/100)*($2))");
}

function buildScope(angleMode: AngleMode): Record<string, unknown> {
  const toRad = angleMode === "deg" ? Math.PI / 180 : angleMode === "grad" ? Math.PI / 200 : 1;
  const fromRad = 1 / toRad;

  return {
    pi: Math.PI,
    e: Math.E,
    phi: (1 + Math.sqrt(5)) / 2,
    sin: (x: number) => Math.sin(x * toRad),
    cos: (x: number) => Math.cos(x * toRad),
    tan: (x: number) => Math.tan(x * toRad),
    asin: (x: number) => Math.asin(x) * fromRad,
    acos: (x: number) => Math.acos(x) * fromRad,
    atan: (x: number) => Math.atan(x) * fromRad,
    arcsin: (x: number) => Math.asin(x) * fromRad,
    arccos: (x: number) => Math.acos(x) * fromRad,
    arctan: (x: number) => Math.atan(x) * fromRad,
    ln: (x: number) => Math.log(x),
    log: (x: number, base = 10) => Math.log(x) / Math.log(base),
    log10: (x: number) => Math.log10(x),
    log2: (x: number) => Math.log2(x),
    cbrt: (x: number) => Math.cbrt(x),
    nthroot: (x: number, n: number) => (x < 0 && n % 2 === 1 ? -Math.pow(-x, 1 / n) : Math.pow(x, 1 / n)),
    nCr: (n: number, r: number) => math.combinations(n, r),
    nPr: (n: number, r: number) => math.permutations(n, r),
    gamma: (x: number) => math.gamma(x),
    gcd: (a: number, b: number) => math.gcd(a, b),
    lcm: (a: number, b: number) => math.lcm(a, b),
    mod: (a: number, b: number) => ((a % b) + b) % b,
    factorial: (n: number) => math.factorial(n),
    percent: (x: number) => x / 100,
  };
}

export function formatNumberResult(val: unknown, precision = 10): string {
  if (typeof val === "number") {
    if (!Number.isFinite(val)) return String(val);
    if (Math.abs(val) < 1e-12 && val !== 0) return val.toExponential(Math.min(precision, 8));
    const rounded = Number(val.toPrecision(Math.min(Math.max(precision, 1), 15)));
    if (Object.is(rounded, -0)) return "0";
    return String(rounded);
  }
  if (typeof val === "bigint") return val.toString();
  if (val && typeof val === "object" && "re" in val && "im" in val) {
    const c = val as { re: number; im: number };
    const re = Number(c.re.toPrecision(Math.min(precision, 12)));
    const im = Number(c.im.toPrecision(Math.min(precision, 12)));
    if (Math.abs(im) < 1e-12) return String(re);
    return `${re} ${im >= 0 ? "+" : "-"} ${Math.abs(im)}i`;
  }
  return math.format(val, { precision: Math.min(precision, 14) });
}

export function evaluateBasicClient(
  expression: string,
  angleMode: AngleMode = "deg",
  precision = 10,
  module: "basic" | "scientific" = "basic"
): CalculationResult {
  const t0 = performance.now();
  try {
    const cleaned = sanitizeExpression(expression);
    const normalized = normalizeExprForMathjs(cleaned);
    const scope = buildScope(angleMode);
    const raw = math.evaluate(normalized, scope);
    const formatted = formatNumberResult(raw, precision);
    const numVal = typeof raw === "number" ? (Object.is(Number(raw.toPrecision(Math.min(precision, 15))), -0) ? 0 : Number(raw.toPrecision(Math.min(precision, 15)))) : formatted;

    return {
      success: true,
      module,
      operation: "evaluate",
      input: expression,
      result: numVal,
      exact_result: formatted,
      approx_result: formatted,
      engine: "mathjs",
      processing_mode: "client",
      execution_time_ms: Number((performance.now() - t0).toFixed(3)),
      precision,
      steps: [
        { title: "Input Expression", expression },
        { title: "Normalized", expression: normalized },
        { title: "Client Evaluation (Math.js)", expression: formatted, explanation: `Angle mode: ${angleMode.toUpperCase()}` },
      ],
      warnings: [],
    };
  } catch (err) {
    return {
      success: false,
      module,
      operation: "evaluate",
      input: expression,
      result: null,
      engine: "mathjs",
      processing_mode: "client",
      execution_time_ms: Number((performance.now() - t0).toFixed(3)),
      precision,
      steps: [],
      warnings: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
