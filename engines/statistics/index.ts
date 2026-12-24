export interface DescriptiveStats {
  count: number;
  sum: number;
  mean: number;
  median: number;
  mode: number[];
  min: number;
  max: number;
  range: number;
  variancePop: number;
  varianceSample: number;
  stdPop: number;
  stdSample: number;
  q1: number;
  q3: number;
  iqr: number;
  geometricMean: number | null;
  harmonicMean: number | null;
}

export function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export function computeDescriptiveStats(data: number[]): DescriptiveStats {
  if (data.length === 0) throw new Error("Provide at least one numeric value.");
  const sorted = [...data].sort((a, b) => a - b);
  const n = sorted.length;
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;
  const median = percentile(sorted, 50);
  const q1 = percentile(sorted, 25);
  const q3 = percentile(sorted, 75);

  const freq = new Map<number, number>();
  let maxFreq = 0;
  for (const v of sorted) {
    const f = (freq.get(v) ?? 0) + 1;
    freq.set(v, f);
    if (f > maxFreq) maxFreq = f;
  }
  const mode = Array.from(freq.entries())
    .filter(([, f]) => f === maxFreq)
    .map(([v]) => v);

  const sqDiffSum = sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0);
  const variancePop = sqDiffSum / n;
  const varianceSample = n > 1 ? sqDiffSum / (n - 1) : 0;

  const allPos = sorted.every((v) => v > 0);
  const geometricMean = allPos ? Math.exp(sorted.reduce((acc, v) => acc + Math.log(v), 0) / n) : null;
  const harmonicMean = sorted.every((v) => v !== 0) ? n / sorted.reduce((acc, v) => acc + 1 / v, 0) : null;

  return {
    count: n,
    sum,
    mean,
    median,
    mode,
    min: sorted[0],
    max: sorted[n - 1],
    range: sorted[n - 1] - sorted[0],
    variancePop,
    varianceSample,
    stdPop: Math.sqrt(variancePop),
    stdSample: Math.sqrt(varianceSample),
    q1,
    q3,
    iqr: q3 - q1,
    geometricMean,
    harmonicMean,
  };
}

export function linearRegression(xs: number[], ys: number[]) {
  if (xs.length !== ys.length || xs.length < 2) {
    throw new Error("Provide matching X and Y series with at least 2 points.");
  }
  const n = xs.length;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const slope = denX === 0 ? 0 : num / denX;
  const intercept = meanY - slope * meanX;
  const r = denX === 0 || denY === 0 ? 0 : num / Math.sqrt(denX * denY);
  return { slope, intercept, r, rSquared: r * r };
}

export function normalPDF(x: number, mean = 0, std = 1): number {
  const z = (x - mean) / std;
  return (1 / (std * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * z * z);
}

export function erf(x: number): number {
  const sign = x >= 0 ? 1 : -1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
  return sign * y;
}

export function normalCDF(x: number, mean = 0, std = 1): number {
  return 0.5 * (1 + erf((x - mean) / (std * Math.SQRT2)));
}
