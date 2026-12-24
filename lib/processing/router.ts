import { evaluateBasicClient } from "@/engines/basic";
import { evaluateMatrixClient } from "@/engines/matrix";
import type { CalculationRequest, CalculationResult, ComparisonResult, ModuleId, ProcessingMode } from "@/types/calc";

const SERVER_PREFERRED_MODULES = new Set<ModuleId>(["algebra", "calculus", "linear-algebra"]);

export function decideAutoEngine(req: CalculationRequest): { target: "client" | "server"; reason: string } {
  if (SERVER_PREFERRED_MODULES.has(req.module)) {
    return {
      target: "server",
      reason: `Module '${req.module}' uses symbolic mathematics best handled by Python SymPy.`,
    };
  }
  if ((req.precision ?? 10) > 15) {
    return {
      target: "server",
      reason: `Requested precision (${req.precision} digits) exceeds IEEE 754 float64 limits — routing to mpmath.`,
    };
  }
  const expr = (req.expression ?? "").toLowerCase();
  if (/\b(diff|integrate|limit|factor|expand|solve|taylor|ode|svd|rref|lu|qr)\b/.test(expr)) {
    return {
      target: "server",
      reason: "Symbolic or decomposition keyword detected — routing to SymPy/NumPy/SciPy.",
    };
  }
  if (req.module === "matrix" && ["svd", "lu", "qr", "cholesky", "rref", "pseudoinverse", "nullspace", "columnspace", "rank"].includes(req.operation)) {
    return {
      target: "server",
      reason: `Matrix operation '${req.operation}' uses exact/LAPACK routines on the Python backend.`,
    };
  }
  return {
    target: "client",
    reason: "Lightweight numerical/local calculation — instant offline execution in browser.",
  };
}

export function getApiBaseUrl(): string {
  if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_API_BASE_URL) {
    return process.env.NEXT_PUBLIC_API_BASE_URL.replace(/\/$/, "");
  }
  return "";
}

export async function runServerCalculation(req: CalculationRequest, signal?: AbortSignal): Promise<CalculationResult> {
  const base = getApiBaseUrl();
  const url = `${base}/api/calculate/${req.module}`;
  const t0 = performance.now();

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        operation: req.operation,
        expression: req.expression,
        payload: req.payload ?? {},
        precision: req.precision ?? 10,
        angle_mode: req.angle_mode ?? "deg",
      }),
      signal,
    });
    const latency = Number((performance.now() - t0).toFixed(2));
    if (!res.ok) {
      const errText = await res.text();
      return {
        success: false,
        module: req.module,
        operation: req.operation,
        result: null,
        engine: "sympy",
        processing_mode: "server",
        execution_time_ms: 0,
        latency_ms: latency,
        steps: [],
        warnings: [],
        error: `Server HTTP ${res.status}: ${errText.slice(0, 200)}`,
      };
    }
    const data = (await res.json()) as CalculationResult;
    return {
      ...data,
      processing_mode: "server",
      latency_ms: latency,
    };
  } catch (err) {
    const latency = Number((performance.now() - t0).toFixed(2));
    return {
      success: false,
      module: req.module,
      operation: req.operation,
      result: null,
      engine: "sympy",
      processing_mode: "server",
      execution_time_ms: 0,
      latency_ms: latency,
      steps: [],
      warnings: [],
      error: err instanceof Error ? `Server unreachable (${err.message}). Start FastAPI or switch to Client Mode.` : "Server unreachable.",
    };
  }
}

export function runClientCalculation(req: CalculationRequest): CalculationResult {
  if (req.module === "matrix" || req.module === "linear-algebra") {
    const p = req.payload ?? {};
    return evaluateMatrixClient(
      req.operation,
      (p.matrixA as number[][]) ?? [[1, 0], [0, 1]],
      p.matrixB as number[][] | undefined,
      Number(p.scalar ?? 2),
      Number(p.power ?? 2),
      p.vectorB as number[] | undefined,
      req.precision ?? 10,
      req.module
    );
  }
  return evaluateBasicClient(
    req.expression ?? "",
    req.angle_mode ?? "deg",
    req.precision ?? 10,
    req.module === "scientific" ? "scientific" : "basic"
  );
}

export async function executeCalculation(
  req: CalculationRequest,
  mode: ProcessingMode
): Promise<{ primary: CalculationResult; comparison?: ComparisonResult }> {
  if (mode === "client") {
    return { primary: { ...runClientCalculation(req), processing_mode: "client" } };
  }
  if (mode === "server") {
    return { primary: await runServerCalculation(req) };
  }
  if (mode === "auto") {
    const decision = decideAutoEngine(req);
    if (decision.target === "client") {
      const clientRes = runClientCalculation(req);
      return {
        primary: {
          ...clientRes,
          processing_mode: "auto",
          selected_reason: decision.reason,
        },
      };
    }
    const serverRes = await runServerCalculation(req);
    return {
      primary: {
        ...serverRes,
        processing_mode: "auto",
        selected_reason: decision.reason,
      },
    };
  }

  // Compare Mode: run both engines in parallel!
  const clientRes = runClientCalculation(req);
  const serverRes = await runServerCalculation(req);

  let absolute_error: number | null = null;
  let relative_error: number | null = null;
  let agreement: ComparisonResult["agreement"] = "single-engine";

  if (clientRes.success && serverRes.success) {
    const cNum = Number(clientRes.result);
    const sNum = Number(serverRes.result);
    if (Number.isFinite(cNum) && Number.isFinite(sNum)) {
      absolute_error = Math.abs(cNum - sNum);
      relative_error = absolute_error / Math.max(Math.abs(sNum), 1e-15);
      agreement = absolute_error === 0 ? "exact" : absolute_error < 1e-6 || relative_error < 1e-6 ? "close" : "mismatch";
    } else if (String(clientRes.result).trim() === String(serverRes.result).trim()) {
      absolute_error = 0;
      relative_error = 0;
      agreement = "exact";
    } else {
      agreement = "mismatch";
    }
  } else if (!clientRes.success && !serverRes.success) {
    agreement = "error";
  }

  const primary = serverRes.success ? serverRes : clientRes;
  return {
    primary: { ...primary, processing_mode: "compare" },
    comparison: {
      compatible: clientRes.success && serverRes.success,
      client: clientRes,
      server: serverRes,
      absolute_error,
      relative_error,
      agreement,
      precision_note: serverRes.success
        ? `Server (${serverRes.engine}) computed with ${req.precision ?? 10}-digit target; Client (${clientRes.engine}) uses IEEE 754 float64.`
        : "Server unavailable — showing Client result only.",
    },
  };
}
