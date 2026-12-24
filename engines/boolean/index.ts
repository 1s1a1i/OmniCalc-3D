export type BoolVars = Record<string, boolean>;

export function extractBoolVars(expr: string): string[] {
  const matches = expr.toUpperCase().match(/\b[A-Z]\b/g) ?? [];
  return Array.from(new Set(matches)).sort().slice(0, 5);
}

/**
 * Safe recursive-descent boolean parser (no eval!).
 * Supports: AND/&&/&, OR/||/|, NOT/!/~, XOR/^, NAND, NOR, XNOR, parentheses, 0/1/TRUE/FALSE, single-letter vars A-Z.
 */
export function evaluateBoolExpr(expr: string, vars: BoolVars): boolean {
  let s = expr
    .toUpperCase()
    .replaceAll("&&", " AND ")
    .replaceAll("||", " OR ")
    .replaceAll("&", " AND ")
    .replaceAll("|", " OR ")
    .replaceAll("^", " XOR ")
    .replaceAll("!", " NOT ")
    .replaceAll("~", " NOT ");

  const tokens = s.match(/\(|\)|AND|OR|XOR|NAND|NOR|XNOR|NOT|TRUE|FALSE|[01]|[A-Z]/g) ?? [];
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseOr(): boolean {
    let left = parseXor();
    while (peek() === "OR" || peek() === "NOR") {
      const op = consume();
      const right = parseXor();
      left = op === "OR" ? left || right : !(left || right);
    }
    return left;
  }

  function parseXor(): boolean {
    let left = parseAnd();
    while (peek() === "XOR" || peek() === "XNOR") {
      const op = consume();
      const right = parseAnd();
      left = op === "XOR" ? left !== right : left === right;
    }
    return left;
  }

  function parseAnd(): boolean {
    let left = parseNot();
    while (peek() === "AND" || peek() === "NAND") {
      const op = consume();
      const right = parseNot();
      left = op === "AND" ? left && right : !(left && right);
    }
    return left;
  }

  function parseNot(): boolean {
    if (peek() === "NOT") {
      consume();
      return !parseNot();
    }
    return parsePrimary();
  }

  function parsePrimary(): boolean {
    const tok = consume();
    if (!tok) throw new Error("Unexpected end of boolean expression.");
    if (tok === "(") {
      const v = parseOr();
      if (consume() !== ")") throw new Error("Missing closing parenthesis.");
      return v;
    }
    if (tok === "1" || tok === "TRUE") return true;
    if (tok === "0" || tok === "FALSE") return false;
    if (/^[A-Z]$/.test(tok)) return Boolean(vars[tok]);
    throw new Error(`Unexpected token '${tok}' in boolean expression.`);
  }

  const result = parseOr();
  if (pos < tokens.length) throw new Error(`Unexpected trailing token '${tokens[pos]}'.`);
  return result;
}

export interface TruthTableResult {
  variables: string[];
  rows: { inputs: Record<string, number>; output: number }[];
  minterms: number[];
  maxterms: number[];
  sop: string;
  pos: string;
}

export function generateTruthTable(expr: string): TruthTableResult {
  const variables = extractBoolVars(expr);
  if (variables.length === 0) throw new Error("Include at least one variable (A, B, C, ...).");
  const rowCount = 1 << variables.length;
  const rows: TruthTableResult["rows"] = [];
  const minterms: number[] = [];
  const maxterms: number[] = [];
  const sopTerms: string[] = [];
  const posTerms: string[] = [];

  for (let i = 0; i < rowCount; i++) {
    const inputs: Record<string, number> = {};
    const bools: BoolVars = {};
    variables.forEach((v, idx) => {
      const bit = (i >> (variables.length - 1 - idx)) & 1;
      inputs[v] = bit;
      bools[v] = bit === 1;
    });
    const out = evaluateBoolExpr(expr, bools) ? 1 : 0;
    rows.push({ inputs, output: out });
    if (out === 1) {
      minterms.push(i);
      sopTerms.push(variables.map((v) => (inputs[v] ? v : `${v}'`)).join(""));
    } else {
      maxterms.push(i);
      posTerms.push("(" + variables.map((v) => (inputs[v] ? `${v}'` : v)).join("+") + ")");
    }
  }

  return {
    variables,
    rows,
    minterms,
    maxterms,
    sop: sopTerms.length > 0 ? sopTerms.join(" + ") : "0",
    pos: posTerms.length > 0 ? posTerms.join(" · ") : "1",
  };
}
