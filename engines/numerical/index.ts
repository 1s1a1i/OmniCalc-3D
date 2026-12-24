import { math, normalizeExprForMathjs } from "@/engines/basic";

export interface NumericalRow {
  iteration: number;
  x: number;
  fx: number;
  error: number;
}

export function makeCompiledFn(expr: string): (x: number) => number {
  const compiled = math.compile(normalizeExprForMathjs(expr));
  return (x: number) => Number(compiled.evaluate({ x, pi: Math.PI, e: Math.E }));
}

export function bisectionMethod(expr: string, a: number, b: number, tol = 1e-6, maxIter = 50) {
  const f = makeCompiledFn(expr);
  let lo = a;
  let hi = b;
  if (f(lo) * f(hi) > 0) {
    throw new Error("f(a) and f(b) must have opposite signs for Bisection.");
  }
  const rows: NumericalRow[] = [];
  let root = lo;
  for (let i = 1; i <= maxIter; i++) {
    const mid = (lo + hi) / 2;
    const fm = f(mid);
    const err = Math.abs(hi - lo) / 2;
    rows.push({ iteration: i, x: mid, fx: fm, error: err });
    root = mid;
    if (Math.abs(fm) < tol || err < tol) break;
    if (f(lo) * fm < 0) hi = mid;
    else lo = mid;
  }
  return { root, rows, converged: rows.length > 0 && rows[rows.length - 1].error < tol * 10 };
}

export function newtonRaphsonMethod(expr: string, x0: number, tol = 1e-6, maxIter = 50) {
  const f = makeCompiledFn(expr);
  const h = 1e-7;
  let xn = x0;
  const rows: NumericalRow[] = [];
  let converged = false;
  for (let i = 1; i <= maxIter; i++) {
    const fx = f(xn);
    const dfx = (f(xn + h) - f(xn - h)) / (2 * h);
    if (Math.abs(dfx) < 1e-14) throw new Error("Derivative near zero encountered.");
    const xNext = xn - fx / dfx;
    const err = Math.abs(xNext - xn);
    rows.push({ iteration: i, x: xNext, fx: f(xNext), error: err });
    xn = xNext;
    if (err < tol) {
      converged = true;
      break;
    }
  }
  return { root: xn, rows, converged };
}

export function numericalIntegral(expr: string, a: number, b: number, n = 10, rule: "trapezoidal" | "simpson13" = "simpson13") {
  const f = makeCompiledFn(expr);
  const steps = rule === "simpson13" && n % 2 !== 0 ? n + 1 : Math.max(2, n);
  const h = (b - a) / steps;
  let sum = f(a) + f(b);
  for (let i = 1; i < steps; i++) {
    const x = a + i * h;
    if (rule === "trapezoidal") sum += 2 * f(x);
    else sum += (i % 2 === 0 ? 2 : 4) * f(x);
  }
  return {
    integral: rule === "trapezoidal" ? (h / 2) * sum : (h / 3) * sum,
    subintervals: steps,
  };
}
