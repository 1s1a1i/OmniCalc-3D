import { math, formatNumberResult } from "@/engines/basic";
import type { CalculationResult } from "@/types/calc";

export function evaluateMatrixClient(
  operation: string,
  matrixA: number[][],
  matrixB?: number[][],
  scalar = 2,
  power = 2,
  vectorB?: number[],
  precision = 8,
  module: "matrix" | "linear-algebra" = "matrix"
): CalculationResult {
  const t0 = performance.now();
  try {
    const op = operation.toLowerCase();
    const rows = matrixA.length;
    const cols = matrixA[0]?.length ?? 0;
    let res: unknown;

    const clean = (m: number[][] | number[]) =>
      Array.isArray(m[0])
        ? (m as number[][]).map((r) => r.map((v) => (Math.abs(v) < 1e-12 ? 0 : Number(v.toPrecision(Math.min(precision, 12))))))
        : (m as number[]).map((v) => (Math.abs(v) < 1e-12 ? 0 : Number(v.toPrecision(Math.min(precision, 12)))));

    if (op === "add") {
      if (!matrixB) throw new Error("Matrix B is required.");
      res = clean(math.add(matrixA, matrixB) as number[][]);
    } else if (op === "subtract") {
      if (!matrixB) throw new Error("Matrix B is required.");
      res = clean(math.subtract(matrixA, matrixB) as number[][]);
    } else if (op === "multiply") {
      if (!matrixB) throw new Error("Matrix B is required.");
      res = clean(math.multiply(matrixA, matrixB) as number[][]);
    } else if (op === "elem_mul") {
      if (!matrixB) throw new Error("Matrix B is required.");
      res = clean(math.dotMultiply(matrixA, matrixB) as number[][]);
    } else if (op === "elem_div") {
      if (!matrixB) throw new Error("Matrix B is required.");
      if (matrixB.some((r) => r.some((v) => v === 0))) throw new Error("Division by zero in Matrix B.");
      res = clean(math.dotDivide(matrixA, matrixB) as number[][]);
    } else if (op === "scalar_mul") {
      res = clean(math.multiply(scalar, matrixA) as number[][]);
    } else if (op === "det" || op === "determinant") {
      if (rows !== cols) throw new Error(`Determinant requires a square matrix, got ${rows}×${cols}.`);
      const d = Number(math.det(matrixA));
      res = Math.abs(d) < 1e-12 ? 0 : Number(d.toPrecision(Math.min(precision, 12)));
    } else if (op === "inv" || op === "inverse") {
      if (rows !== cols) throw new Error(`Inverse requires a square matrix, got ${rows}×${cols}.`);
      if (Math.abs(Number(math.det(matrixA))) < 1e-12) throw new Error("Matrix is singular and cannot be inverted.");
      res = clean(math.inv(matrixA) as number[][]);
    } else if (op === "transpose") {
      res = clean(math.transpose(matrixA) as number[][]);
    } else if (op === "trace") {
      if (rows !== cols) throw new Error("Trace requires a square matrix.");
      res = Number(math.trace(matrixA));
    } else if (op === "power") {
      if (rows !== cols) throw new Error("Matrix power requires a square matrix.");
      res = clean(math.pow(matrixA, power) as number[][]);
    } else if (op === "solve") {
      if (!vectorB) throw new Error("Vector B is required.");
      const sol = math.lusolve(matrixA, vectorB) as number[][];
      res = clean(sol.map((r) => r[0]));
    } else if (op === "eig" || op === "eigenvalues") {
      if (rows !== cols) throw new Error("Eigenvalues require a square matrix.");
      const eigs = math.eigs(matrixA);
      res = {
        eigenvalues: (eigs.values as unknown[]).map((v) => formatNumberResult(v, precision)),
      };
    } else if (op === "norm") {
      res = {
        frobenius: Number(math.norm(matrixA, "fro")),
        l1: Number(math.norm(matrixA, 1)),
        inf: Number(math.norm(matrixA, Infinity)),
      };
    } else {
      throw new Error(`Operation '${op}' requires Server Mode (SymPy/NumPy/SciPy).`);
    }

    return {
      success: true,
      module,
      operation: op,
      result: res,
      exact_result: typeof res === "object" ? JSON.stringify(res) : String(res),
      engine: "mathjs",
      processing_mode: "client",
      execution_time_ms: Number((performance.now() - t0).toFixed(3)),
      precision,
      steps: [{ title: `Client Matrix ${op}`, expression: `${rows}×${cols} Matrix A` }],
      warnings: [],
    };
  } catch (err) {
    return {
      success: false,
      module,
      operation,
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

export function matrixToCSV(mat: number[][]): string {
  return mat.map((r) => r.join(",")).join("\n");
}

export function parseCSVToMatrix(csv: string): number[][] {
  return csv
    .trim()
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0)
    .map((line) => line.split(/[\s,;]+/).map((v) => {
      const n = Number(v);
      if (Number.isNaN(n)) throw new Error(`Invalid number '${v}' in CSV.`);
      return n;
    }));
}
