export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(Math.trunc(a) * Math.trunc(b)) / gcd(a, b);
}

export function extendedGcd(a: number, b: number): { gcd: number; x: number; y: number } {
  if (b === 0) return { gcd: a, x: 1, y: 0 };
  const res = extendedGcd(b, a % b);
  return { gcd: res.gcd, x: res.y, y: res.x - Math.floor(a / b) * res.y };
}

export function isPrime(n: number): boolean {
  const num = Math.trunc(n);
  if (num < 2) return false;
  if (num <= 3) return true;
  if (num % 2 === 0 || num % 3 === 0) return false;
  for (let i = 5; i * i <= num; i += 6) {
    if (num % i === 0 || num % (i + 2) === 0) return false;
  }
  return true;
}

export function primeFactorization(n: number): Record<number, number> {
  let num = Math.abs(Math.trunc(n));
  if (num < 2) return {};
  if (num > 1e12) throw new Error("Use Server Mode for integers larger than 10¹².");
  const factors: Record<number, number> = {};
  for (let d = 2; d * d <= num; d++) {
    while (num % d === 0) {
      factors[d] = (factors[d] ?? 0) + 1;
      num /= d;
    }
  }
  if (num > 1) factors[num] = (factors[num] ?? 0) + 1;
  return factors;
}

export function eulerTotient(n: number): number {
  let num = Math.abs(Math.trunc(n));
  if (num <= 1) return num;
  const factors = primeFactorization(num);
  let result = num;
  for (const pStr of Object.keys(factors)) {
    const p = Number(pStr);
    result -= result / p;
  }
  return Math.round(result);
}

export function modPow(base: number, exp: number, mod: number): number {
  if (mod === 1) return 0;
  let result = 1n;
  let b = ((BigInt(Math.trunc(base)) % BigInt(mod)) + BigInt(mod)) % BigInt(mod);
  let e = BigInt(Math.trunc(exp));
  const m = BigInt(Math.trunc(mod));
  while (e > 0n) {
    if (e % 2n === 1n) result = (result * b) % m;
    e >>= 1n;
    b = (b * b) % m;
  }
  return Number(result);
}

export function modInverse(a: number, m: number): number | null {
  const res = extendedGcd(((a % m) + m) % m, m);
  if (res.gcd !== 1) return null;
  return ((res.x % m) + m) % m;
}
