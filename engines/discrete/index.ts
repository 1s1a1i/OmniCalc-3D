export function setOperations(aItems: string[], bItems: string[]) {
  const A = new Set(aItems.map((s) => s.trim()).filter(Boolean));
  const B = new Set(bItems.map((s) => s.trim()).filter(Boolean));
  const union = Array.from(new Set([...A, ...B]));
  const intersection = Array.from(A).filter((x) => B.has(x));
  const diffAB = Array.from(A).filter((x) => !B.has(x));
  const diffBA = Array.from(B).filter((x) => !A.has(x));
  const symDiff = [...diffAB, ...diffBA];
  return {
    A: Array.from(A),
    B: Array.from(B),
    union,
    intersection,
    diffAB,
    diffBA,
    symDiff,
    cartesianCount: A.size * B.size,
  };
}

export function fibonacciSequence(n: number): number[] {
  const count = Math.min(Math.max(1, Math.trunc(n)), 50);
  const seq = [0, 1];
  for (let i = 2; i < count; i++) seq.push(seq[i - 1] + seq[i - 2]);
  return seq.slice(0, count);
}

export function factorial(n: number): bigint {
  const k = Math.min(Math.max(0, Math.trunc(n)), 100);
  let res = 1n;
  for (let i = 2n; i <= BigInt(k); i++) res *= i;
  return res;
}

export function combinations(n: number, r: number): string {
  if (r < 0 || r > n) return "0";
  return (factorial(n) / (factorial(r) * factorial(n - r))).toString();
}

export function permutations(n: number, r: number): string {
  if (r < 0 || r > n) return "0";
  return (factorial(n) / factorial(n - r)).toString();
}
