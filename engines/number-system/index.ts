export function convertBase(input: string, fromBase: number, toBase: number): string {
  const clean = input.trim().toUpperCase().replace(/^0[BXO]/, "");
  if (!clean) throw new Error("Enter a number to convert.");
  if (fromBase < 2 || fromBase > 36 || toBase < 2 || toBase > 36) {
    throw new Error("Base must be between 2 and 36.");
  }
  const negative = clean.startsWith("-");
  const body = negative ? clean.slice(1) : clean;
  const digits = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let value = 0n;
  for (const ch of body) {
    const idx = digits.indexOf(ch);
    if (idx < 0 || idx >= fromBase) {
      throw new Error(`Invalid digit '${ch}' for base ${fromBase}.`);
    }
    value = value * BigInt(fromBase) + BigInt(idx);
  }
  const out = value.toString(toBase).toUpperCase();
  return negative && value !== 0n ? "-" + out : out;
}

export function textToEncoding(text: string): { ascii: string; unicode: string; utf8Hex: string; binary: string } {
  const chars = Array.from(text);
  const encoder = new TextEncoder();
  const bytes = Array.from(encoder.encode(text));
  return {
    ascii: chars.map((c) => (c.charCodeAt(0) < 128 ? String(c.charCodeAt(0)) : "?")).join(" "),
    unicode: chars.map((c) => "U+" + (c.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")).join(" "),
    utf8Hex: bytes.map((b) => b.toString(16).toUpperCase().padStart(2, "0")).join(" "),
    binary: bytes.map((b) => b.toString(2).padStart(8, "0")).join(" "),
  };
}
