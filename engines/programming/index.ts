import type { CalculationResult, ProgrammingLang } from "@/types/calc";

export function toTwosComplementBinary(value: bigint, bits: 8 | 16 | 32 | 64): string {
  const mask = (1n << BigInt(bits)) - 1n;
  const masked = value & mask;
  return masked.toString(2).padStart(bits, "0");
}

export function ieee754Float32(value: number): { sign: string; exponent: string; mantissa: string; hex: string; binary: string } {
  const buf = new ArrayBuffer(4);
  const view = new DataView(buf);
  view.setFloat32(0, value, false);
  const intVal = view.getUint32(0, false);
  const bin = intVal.toString(2).padStart(32, "0");
  return {
    sign: bin.slice(0, 1),
    exponent: bin.slice(1, 9),
    mantissa: bin.slice(9),
    hex: "0x" + intVal.toString(16).toUpperCase().padStart(8, "0"),
    binary: bin,
  };
}

export function evaluateProgrammingOp(
  aStr: string,
  bStr: string,
  op: string,
  lang: ProgrammingLang = "python",
  bits: 8 | 16 | 32 | 64 = 32,
  signed = true
): CalculationResult {
  const t0 = performance.now();
  try {
    const parseIntInput = (s: string) => {
      const trimmed = s.trim().toLowerCase();
      if (trimmed.startsWith("0b")) return BigInt(trimmed);
      if (trimmed.startsWith("0x")) return BigInt(trimmed);
      if (trimmed.startsWith("0o")) return BigInt(trimmed);
      return BigInt(Math.trunc(Number(trimmed)));
    };

    const a = parseIntInput(aStr);
    const b = bStr.trim() === "" ? 0n : parseIntInput(bStr);
    const mask = (1n << BigInt(bits)) - 1n;
    const signBit = 1n << BigInt(bits - 1);

    const clamp = (v: bigint): bigint => {
      const wrapped = v & mask;
      if (signed && (wrapped & signBit) !== 0n) {
        return wrapped - (1n << BigInt(bits));
      }
      return wrapped;
    };

    const minVal = signed ? -(1n << BigInt(bits - 1)) : 0n;
    const maxVal = signed ? (1n << BigInt(bits - 1)) - 1n : mask;

    let rawResult = 0n;
    let explanation = "";

    switch (op) {
      case "add":
        rawResult = a + b;
        break;
      case "sub":
        rawResult = a - b;
        break;
      case "mul":
        rawResult = a * b;
        break;
      case "int_div":
        if (b === 0n) throw new Error("Integer division by zero.");
        if (lang === "python") {
          // Python floor division
          const q = a / b;
          const r = a % b;
          rawResult = r !== 0n && ((r < 0n) !== (b < 0n)) ? q - 1n : q;
          explanation = "Python uses floor division (rounds toward −∞).";
        } else {
          // C/Java/JS truncating division
          rawResult = a / b;
          explanation = `${lang.toUpperCase()} uses truncating integer division (rounds toward 0).`;
        }
        break;
      case "mod":
        if (b === 0n) throw new Error("Modulo by zero.");
        if (lang === "python") {
          rawResult = ((a % b) + b) % b;
          explanation = "Python modulo takes the sign of the divisor.";
        } else {
          rawResult = a % b;
          explanation = `${lang.toUpperCase()} remainder takes the sign of the dividend.`;
        }
        break;
      case "and":
        rawResult = a & b;
        break;
      case "or":
        rawResult = a | b;
        break;
      case "xor":
        rawResult = a ^ b;
        break;
      case "not":
        rawResult = ~a;
        break;
      case "shl":
        rawResult = a << b;
        break;
      case "shr":
        rawResult = a >> b;
        break;
      case "ushr":
        rawResult = (a & mask) >> b;
        explanation = "Unsigned logical right shift (fills high bits with 0).";
        break;
      default:
        throw new Error(`Unsupported programming operator '${op}'.`);
    }

    const overflow = lang !== "python" && (rawResult < minVal || rawResult > maxVal);
    const finalVal = lang === "python" ? rawResult : clamp(rawResult);
    const bin = toTwosComplementBinary(finalVal, bits);

    return {
      success: true,
      module: "programming",
      operation: op,
      input: op === "not" ? `~${a}` : `${a} ${op} ${b}`,
      result: finalVal.toString(),
      exact_result: finalVal.toString(),
      engine: "bigint",
      processing_mode: "client",
      execution_time_ms: Number((performance.now() - t0).toFixed(3)),
      steps: [
        { title: `Language Semantics: ${lang.toUpperCase()} (${bits}-bit ${signed ? "signed" : "unsigned"})`, explanation: explanation || "Standard bitwise/arithmetic operation." },
        { title: "Binary (Two's Complement)", expression: bin },
      ],
      warnings: overflow ? [`Overflow detected for ${bits}-bit ${signed ? "signed" : "unsigned"} integer! Wrapped to ${finalVal}.`] : [],
      metadata: {
        binary: bin,
        hex: "0x" + (finalVal & mask).toString(16).toUpperCase(),
        octal: "0o" + (finalVal & mask).toString(8),
        overflow,
        ieee754: ieee754Float32(Number(finalVal)),
      },
    };
  } catch (err) {
    return {
      success: false,
      module: "programming",
      operation: op,
      result: null,
      engine: "bigint",
      processing_mode: "client",
      execution_time_ms: Number((performance.now() - t0).toFixed(3)),
      steps: [],
      warnings: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
