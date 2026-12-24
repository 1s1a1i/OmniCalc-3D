"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useApp } from "@/components/providers/AppProvider";
import { evaluateProgrammingOp } from "@/engines/programming";
import { generateTruthTable } from "@/engines/boolean";
import { convertBase, textToEncoding } from "@/engines/number-system";
import { combinations, fibonacciSequence, permutations, setOperations } from "@/engines/discrete";
import { eulerTotient, extendedGcd, isPrime, lcm, modInverse, modPow, primeFactorization } from "@/engines/number-theory";
import { ResultPanel } from "@/components/results/ResultPanel";
import type { CalculationResult, ProgrammingLang } from "@/types/calc";

export default function ProgrammingPage() {
  const { settings, setActiveModule, recordCalculation } = useApp();
  const [tab, setTab] = useState<"programming" | "boolean" | "bases" | "discrete" | "number-theory">("programming");

  // Programming state
  const [aStr, setAStr] = useState("10");
  const [bStr, setBStr] = useState("12");
  const [progOp, setProgOp] = useState("and");
  const [lang, setLang] = useState<ProgrammingLang>(settings.programmingLanguage);
  const [bits, setBits] = useState<8 | 16 | 32 | 64>(settings.integerBitWidth);
  const [signed, setSigned] = useState(true);
  const [progResult, setProgResult] = useState<CalculationResult | null>(null);

  // Boolean state
  const [boolExpr, setBoolExpr] = useState("(A && B) || (!A && C)");

  // Base converter state
  const [baseInput, setBaseInput] = useState("1010");
  const [fromBase, setFromBase] = useState(2);
  const [asciiText, setAsciiText] = useState("OmniCalc");

  // Discrete state
  const [setA, setSetA] = useState("1, 2, 3, 4");
  const [setB, setSetB] = useState("3, 4, 5, 6");
  const [combN, setCombN] = useState(10);
  const [combR, setCombR] = useState(3);

  // Number theory state
  const [ntN, setNtN] = useState(360);
  const [ntA, setNtA] = useState(48);
  const [ntB, setNtB] = useState(18);
  const [ntM, setNtM] = useState(11);

  useEffect(() => {
    setActiveModule(tab === "bases" ? "number-system" : tab);
  }, [tab, setActiveModule]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("tab");
      if (p === "boolean" || p === "bases" || p === "discrete" || p === "number-theory") setTab(p);
    }
  }, []);

  const runProg = async (op = progOp) => {
    setProgOp(op);
    const res = evaluateProgrammingOp(aStr, bStr, op, lang, bits, signed);
    setProgResult(res);
    await recordCalculation(res);
  };

  const truthTable = useMemo(() => {
    try {
      return { ok: true as const, data: generateTruthTable(boolExpr) };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) };
    }
  }, [boolExpr]);

  const baseConversions = useMemo(() => {
    try {
      return {
        bin: convertBase(baseInput, fromBase, 2),
        oct: convertBase(baseInput, fromBase, 8),
        dec: convertBase(baseInput, fromBase, 10),
        hex: convertBase(baseInput, fromBase, 16),
      };
    } catch (e) {
      return { error: e instanceof Error ? e.message : String(e) };
    }
  }, [baseInput, fromBase]);

  const encoding = useMemo(() => textToEncoding(asciiText), [asciiText]);
  const sets = useMemo(() => setOperations(setA.split(","), setB.split(",")), [setA, setB]);

  const ntFactors = useMemo(() => {
    try {
      return Object.entries(primeFactorization(ntN))
        .map(([p, e]) => (e > 1 ? `${p}^${e}` : p))
        .join(" × ");
    } catch (e) {
      return e instanceof Error ? e.message : "Error";
    }
  }, [ntN]);

  const egcd = useMemo(() => extendedGcd(ntA, ntB), [ntA, ntB]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold glow-text">Computing & Discrete Workbench</h1>
          <p className="text-xs text-[var(--text-secondary)]">Bitwise semantics, truth tables, base conversions, sets, and number theory.</p>
        </div>
        <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-black/40 border border-white/10">
          {([
            ["programming", "Bitwise"],
            ["boolean", "Boolean"],
            ["bases", "Bases"],
            ["discrete", "Discrete"],
            ["number-theory", "Num. Theory"],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                tab === id ? "bg-purple-600 text-white" : "text-[var(--text-secondary)] hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === "programming" && (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-[var(--text-muted)]">Operand A</span>
                <input value={aStr} onChange={(e) => setAStr(e.target.value)} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
              </label>
              <label className="space-y-1">
                <span className="text-[var(--text-muted)]">Operand B</span>
                <input value={bStr} onChange={(e) => setBStr(e.target.value)} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
              </label>
              <label className="space-y-1">
                <span className="text-[var(--text-muted)]">Language</span>
                <select value={lang} onChange={(e) => setLang(e.target.value as ProgrammingLang)} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 text-white">
                  <option value="python">Python</option>
                  <option value="javascript">JavaScript</option>
                  <option value="java">Java</option>
                  <option value="c">C</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[var(--text-muted)]">Bit Width</span>
                <select value={bits} onChange={(e) => setBits(Number(e.target.value) as 8 | 16 | 32 | 64)} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 text-white">
                  {[8, 16, 32, 64].map((b) => (
                    <option key={b} value={b}>{b}-bit</option>
                  ))}
                </select>
              </label>
              <label className="flex items-end pb-2 gap-2 cursor-pointer">
                <input type="checkbox" checked={signed} onChange={(e) => setSigned(e.target.checked)} />
                <span className="text-[var(--text-secondary)]">Signed</span>
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              {[["and", "AND"], ["or", "OR"], ["xor", "XOR"], ["not", "NOT A"], ["shl", "A << B"], ["shr", "A >> B"], ["ushr", "A >>> B"], ["add", "ADD"], ["sub", "SUB"], ["mul", "MUL"], ["int_div", "INT DIV"], ["mod", "MOD"]].map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => runProg(id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition ${
                    progOp === id ? "bg-cyan-500/25 border-cyan-400 text-cyan-200" : "bg-white/5 border-white/10 text-[var(--text-secondary)] hover:bg-white/10"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <ResultPanel result={progResult} />
          {progResult?.metadata && (
            <div className="glass-panel rounded-2xl p-4 space-y-2 text-xs font-mono">
              <div>HEX: <span className="text-purple-300">{String(progResult.metadata.hex)}</span> | OCT: <span className="text-blue-300">{String(progResult.metadata.octal)}</span></div>
              <div className="break-all">BIN ({bits}-bit): <span className="text-cyan-300">{String(progResult.metadata.binary)}</span></div>
            </div>
          )}
        </div>
      )}

      {tab === "boolean" && (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl p-4 space-y-2">
            <input value={boolExpr} onChange={(e) => setBoolExpr(e.target.value)} className="w-full rounded-xl bg-black/50 border border-white/15 px-3.5 py-2.5 font-mono text-sm text-white" placeholder="(A && B) || (!A && C)" />
            <p className="text-[11px] text-[var(--text-muted)]">Supports AND/&&, OR/||, NOT/!, XOR/^, NAND, NOR, XNOR (max 5 variables).</p>
          </div>
          {truthTable.ok ? (
            <div className="space-y-3">
              <div className="glass-panel rounded-2xl p-4 text-xs font-mono space-y-1">
                <div>Minterms Σm: <span className="text-cyan-300">({truthTable.data.minterms.join(", ")})</span></div>
                <div>Maxterms ΠM: <span className="text-purple-300">({truthTable.data.maxterms.join(", ")})</span></div>
                <div className="break-all">SOP: <span className="text-emerald-300">{truthTable.data.sop}</span></div>
                <div className="break-all">POS: <span className="text-blue-300">{truthTable.data.pos}</span></div>
              </div>
              <div className="glass-panel rounded-2xl p-4 overflow-x-auto">
                <table className="w-full text-xs font-mono">
                  <thead className="border-b border-white/10 text-[var(--text-muted)]">
                    <tr>
                      {truthTable.data.variables.map((v) => <th key={v} className="py-1.5 px-2">{v}</th>)}
                      <th className="py-1.5 px-2 text-cyan-300">OUT</th>
                    </tr>
                  </thead>
                  <tbody>
                    {truthTable.data.rows.map((r, i) => (
                      <tr key={i} className="border-b border-white/5 text-center">
                        {truthTable.data.variables.map((v) => <td key={v} className="py-1">{r.inputs[v]}</td>)}
                        <td className={`py-1 font-bold ${r.output ? "text-emerald-400" : "text-rose-400"}`}>{r.output}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="text-xs text-rose-300">{truthTable.error}</div>
          )}
        </div>
      )}

      {tab === "bases" && (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl p-5 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <label className="space-y-1 md:col-span-2">
              <span className="text-[var(--text-muted)]">Input Value</span>
              <input value={baseInput} onChange={(e) => setBaseInput(e.target.value)} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">From Base (2–36)</span>
              <input type="number" min={2} max={36} value={fromBase} onChange={(e) => setFromBase(Number(e.target.value))} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
            </label>
          </div>
          {"error" in baseConversions ? (
            <div className="text-xs text-rose-300">{baseConversions.error}</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono">
              {[["Binary (2)", baseConversions.bin], ["Octal (8)", baseConversions.oct], ["Decimal (10)", baseConversions.dec], ["Hex (16)", baseConversions.hex]].map(([label, val]) => (
                <div key={label} className="glass-panel rounded-xl p-3.5">
                  <div className="text-[var(--text-muted)]">{label}</div>
                  <div className="text-cyan-300 font-bold text-base mt-1 break-all">{val}</div>
                </div>
              ))}
            </div>
          )}
          <div className="glass-panel rounded-2xl p-4 space-y-2 text-xs">
            <input value={asciiText} onChange={(e) => setAsciiText(e.target.value)} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" placeholder="ASCII / Unicode text" />
            <div className="font-mono space-y-1 text-[var(--text-secondary)]">
              <div>ASCII: <span className="text-cyan-300">{encoding.ascii}</span></div>
              <div>Unicode: <span className="text-purple-300">{encoding.unicode}</span></div>
              <div>UTF-8 Hex: <span className="text-emerald-300">{encoding.utf8Hex}</span></div>
            </div>
          </div>
        </div>
      )}

      {tab === "discrete" && (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl p-5 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">Set A</span>
              <input value={setA} onChange={(e) => setSetA(e.target.value)} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--text-muted)]">Set B</span>
              <input value={setB} onChange={(e) => setSetB(e.target.value)} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" />
            </label>
          </div>
          <div className="glass-panel rounded-2xl p-4 text-xs font-mono space-y-1.5">
            <div>A ∪ B: <span className="text-cyan-300">{`{${sets.union.join(", ")}}`}</span></div>
            <div>A ∩ B: <span className="text-purple-300">{`{${sets.intersection.join(", ")}}`}</span></div>
            <div>A − B: <span className="text-emerald-300">{`{${sets.diffAB.join(", ")}}`}</span></div>
            <div>A △ B: <span className="text-blue-300">{`{${sets.symDiff.join(", ")}}`}</span></div>
            <div>|A × B|: <span className="text-amber-300">{sets.cartesianCount}</span></div>
          </div>
          <div className="glass-panel rounded-2xl p-4 text-xs space-y-2">
            <div className="flex gap-3 items-center">
              <label>n: <input type="number" value={combN} onChange={(e) => setCombN(Number(e.target.value))} className="w-16 rounded bg-black/50 border border-white/15 px-2 py-1 font-mono" /></label>
              <label>r: <input type="number" value={combR} onChange={(e) => setCombR(Number(e.target.value))} className="w-16 rounded bg-black/50 border border-white/15 px-2 py-1 font-mono" /></label>
            </div>
            <div className="font-mono">nCr = <span className="text-cyan-300">{combinations(combN, combR)}</span> | nPr = <span className="text-purple-300">{permutations(combN, combR)}</span></div>
            <div className="font-mono text-[var(--text-secondary)]">Fibonacci(12): {fibonacciSequence(12).join(", ")}</div>
          </div>
        </div>
      )}

      {tab === "number-theory" && (
        <div className="glass-panel rounded-2xl p-5 space-y-4 text-xs">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <label className="space-y-1"><span>n</span><input type="number" value={ntN} onChange={(e) => setNtN(Number(e.target.value))} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" /></label>
            <label className="space-y-1"><span>a</span><input type="number" value={ntA} onChange={(e) => setNtA(Number(e.target.value))} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" /></label>
            <label className="space-y-1"><span>b</span><input type="number" value={ntB} onChange={(e) => setNtB(Number(e.target.value))} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" /></label>
            <label className="space-y-1"><span>mod m</span><input type="number" value={ntM} onChange={(e) => setNtM(Math.max(2, Number(e.target.value)))} className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2 font-mono text-white" /></label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono bg-black/35 rounded-xl p-4 border border-white/10">
            <div>Prime Factors({ntN}): <span className="text-cyan-300">{ntFactors || "—"}</span></div>
            <div>isPrime({ntN}): <span className="text-purple-300">{String(isPrime(ntN))}</span></div>
            <div>Euler Totient φ({ntN}): <span className="text-emerald-300">{eulerTotient(ntN)}</span></div>
            <div>GCD / LCM: <span className="text-blue-300">{egcd.gcd} / {lcm(ntA, ntB)}</span></div>
            <div>Bézout: <span className="text-amber-300">{ntA}({egcd.x}) + {ntB}({egcd.y}) = {egcd.gcd}</span></div>
            <div>a^b mod m: <span className="text-cyan-300">{modPow(ntA, Math.max(0, ntB), ntM)}</span> | a⁻¹ mod m: <span className="text-purple-300">{modInverse(ntA, ntM) ?? "None"}</span></div>
          </div>
        </div>
      )}
    </div>
  );
}
