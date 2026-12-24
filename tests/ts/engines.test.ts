import { describe, expect, it } from "vitest";
import { evaluateBasicClient } from "@/engines/basic";
import { evaluateMatrixClient } from "@/engines/matrix";
import { evaluateProgrammingOp } from "@/engines/programming";
import { convertBase } from "@/engines/number-system";
import { computeDescriptiveStats } from "@/engines/statistics";
import { generateTruthTable } from "@/engines/boolean";
import { convertUnit } from "@/engines/units";
import { eulerTotient, gcd, lcm, primeFactorization } from "@/engines/number-theory";
import { bisectionMethod, newtonRaphsonMethod } from "@/engines/numerical";
import { decideAutoEngine } from "@/lib/processing/router";

describe("OmniCalc 3D Client Engines", () => {
  it("evaluates basic arithmetic and precedence", () => {
    expect(evaluateBasicClient("2 + 3 * 4").result).toBe(14);
    expect(evaluateBasicClient("sqrt(144)").result).toBe(12);
    expect(evaluateBasicClient("5!").result).toBe(120);
  });

  it("handles trigonometric angle modes", () => {
    expect(Number(evaluateBasicClient("sin(30)", "deg").result)).toBeCloseTo(0.5, 6);
    expect(Number(evaluateBasicClient("cos(0)", "rad").result)).toBeCloseTo(1, 6);
  });

  it("rejects unsafe tokens and invalid expressions", () => {
    const res = evaluateBasicClient("window.alert(1)");
    expect(res.success).toBe(false);
  });

  it("computes matrix determinant and rejects singular inverse", () => {
    const det = evaluateMatrixClient("determinant", [[1, 2], [3, 4]]);
    expect(det.success).toBe(true);
    expect(det.result).toBe(-2);

    const sing = evaluateMatrixClient("inverse", [[1, 2], [2, 4]]);
    expect(sing.success).toBe(false);
  });

  it("computes programming bitwise and language-specific division", () => {
    expect(evaluateProgrammingOp("10", "12", "and", "python", 32, true).result).toBe("8");
    expect(evaluateProgrammingOp("-7", "2", "int_div", "python", 32, true).result).toBe("-4");
    expect(evaluateProgrammingOp("-7", "2", "int_div", "c", 32, true).result).toBe("-3");
  });

  it("converts number bases accurately", () => {
    expect(convertBase("1010", 2, 10)).toBe("10");
    expect(convertBase("FF", 16, 10)).toBe("255");
    expect(convertBase("10", 10, 2)).toBe("1010");
  });

  it("computes descriptive statistics", () => {
    const stats = computeDescriptiveStats([10, 20, 30]);
    expect(stats.mean).toBe(20);
    expect(stats.median).toBe(20);
    expect(stats.sum).toBe(60);
  });

  it("generates boolean truth tables safely", () => {
    const tt = generateTruthTable("A && B");
    expect(tt.rows.length).toBe(4);
    expect(tt.minterms).toEqual([3]);
  });

  it("converts temperature and length units", () => {
    expect(convertUnit("temperature", "c", "f", 100)).toBeCloseTo(212, 6);
    expect(convertUnit("length", "km", "m", 2.5)).toBeCloseTo(2500, 6);
  });

  it("computes number theory functions", () => {
    expect(gcd(48, 18)).toBe(6);
    expect(lcm(12, 18)).toBe(36);
    expect(primeFactorization(360)).toEqual({ 2: 3, 3: 2, 5: 1 });
    expect(eulerTotient(12)).toBe(4);
  });

  it("converges on root finding with Newton-Raphson and Bisection", () => {
    const nr = newtonRaphsonMethod("x^2 - 4", 3);
    expect(nr.converged).toBe(true);
    expect(nr.root).toBeCloseTo(2, 5);

    const bi = bisectionMethod("x^2 - 4", 0, 3);
    expect(bi.root).toBeCloseTo(2, 4);
  });

  it("routes symbolic/high-precision operations to server in Auto Mode", () => {
    expect(decideAutoEngine({ module: "basic", operation: "evaluate", expression: "2+2" }).target).toBe("client");
    expect(decideAutoEngine({ module: "calculus", operation: "derivative", expression: "x^3" }).target).toBe("server");
    expect(decideAutoEngine({ module: "scientific", operation: "evaluate", expression: "pi", precision: 50 }).target).toBe("server");
  });
});
