import re
import sympy as sp
from sympy.parsing.sympy_parser import (
    parse_expr,
    standard_transformations,
    implicit_multiplication_application,
    convert_xor,
)

MAX_EXPRESSION_LENGTH = 500
MAX_MATRIX_DIM = 20

FORBIDDEN_TOKENS = [
    "__", "import", "exec", "eval", "open", "os.", "sys.", "subprocess",
    "lambda", "getattr", "setattr", "delattr", "globals", "locals", "compile",
]

SAFE_SYMBOLS = {
    "x": sp.Symbol("x"),
    "y": sp.Symbol("y"),
    "z": sp.Symbol("z"),
    "t": sp.Symbol("t"),
    "n": sp.Symbol("n"),
    "k": sp.Symbol("k"),
    "a": sp.Symbol("a"),
    "b": sp.Symbol("b"),
    "c": sp.Symbol("c"),
    "r": sp.Symbol("r"),
    "theta": sp.Symbol("theta"),
    "pi": sp.pi,
    "e": sp.E,
    "E": sp.E,
    "i": sp.I,
    "I": sp.I,
    "phi": sp.GoldenRatio,
    "oo": sp.oo,
    "inf": sp.oo,
    "infinity": sp.oo,
}


def make_safe_locals(angle_mode: str = "rad") -> dict:
    factor = sp.Integer(1)
    if angle_mode == "deg":
        factor = sp.pi / 180
    elif angle_mode == "grad":
        factor = sp.pi / 200

    inv_factor = 1 / factor

    def _sin(v):
        return sp.sin(v * factor)

    def _cos(v):
        return sp.cos(v * factor)

    def _tan(v):
        return sp.tan(v * factor)

    def _asin(v):
        return sp.asin(v) * inv_factor

    def _acos(v):
        return sp.acos(v) * inv_factor

    def _atan(v):
        return sp.atan(v) * inv_factor

    def _log(v, base=None):
        if base is None:
            return sp.log(v, 10)
        return sp.log(v, base)

    def _ncr(n, r):
        return sp.binomial(n, r)

    def _npr(n, r):
        return sp.factorial(n) / sp.factorial(n - r)

    def _cbrt(v):
        return sp.cbrt(v)

    def _nthroot(v, n):
        return sp.real_root(v, n)

    env = dict(SAFE_SYMBOLS)
    env.update({
        "sin": _sin if angle_mode != "rad" else sp.sin,
        "cos": _cos if angle_mode != "rad" else sp.cos,
        "tan": _tan if angle_mode != "rad" else sp.tan,
        "asin": _asin if angle_mode != "rad" else sp.asin,
        "acos": _acos if angle_mode != "rad" else sp.acos,
        "atan": _atan if angle_mode != "rad" else sp.atan,
        "arcsin": _asin if angle_mode != "rad" else sp.asin,
        "arccos": _acos if angle_mode != "rad" else sp.acos,
        "arctan": _atan if angle_mode != "rad" else sp.atan,
        "sinh": sp.sinh,
        "cosh": sp.cosh,
        "tanh": sp.tanh,
        "asinh": sp.asinh,
        "acosh": sp.acosh,
        "atanh": sp.atanh,
        "sqrt": sp.sqrt,
        "cbrt": _cbrt,
        "nthroot": _nthroot,
        "abs": sp.Abs,
        "exp": sp.exp,
        "ln": sp.log,
        "log": _log,
        "log10": lambda v: sp.log(v, 10),
        "log2": lambda v: sp.log(v, 2),
        "floor": sp.floor,
        "ceil": sp.ceiling,
        "ceiling": sp.ceiling,
        "round": lambda v, n=0: round(float(sp.N(v)), int(n)),
        "factorial": sp.factorial,
        "gamma": sp.gamma,
        "gcd": sp.gcd,
        "lcm": sp.lcm,
        "nCr": _ncr,
        "ncr": _ncr,
        "nPr": _npr,
        "npr": _npr,
        "comb": _ncr,
        "perm": _npr,
        "binomial": sp.binomial,
        "re": sp.re,
        "im": sp.im,
        "conjugate": sp.conjugate,
        "arg": sp.arg,
        "sign": sp.sign,
        "Mod": sp.Mod,
        "mod": sp.Mod,
    })
    return env


def validate_expression_safety(expr: str) -> str:
    if not isinstance(expr, str):
        raise ValueError("Expression must be a string.")
    cleaned = expr.strip()
    if not cleaned:
        raise ValueError("Expression cannot be empty.")
    if len(cleaned) > MAX_EXPRESSION_LENGTH:
        raise ValueError(f"Expression exceeds maximum length of {MAX_EXPRESSION_LENGTH} characters.")
    lowered = cleaned.lower()
    for token in FORBIDDEN_TOKENS:
        if token in lowered:
            raise ValueError(f"Forbidden token '{token}' in expression.")
    # Allow math chars, identifiers, brackets, basic punctuation
    if re.search(r"[;`@\$\\]", cleaned):
        raise ValueError("Unsupported character in expression.")
    return cleaned


def normalize_math_text(expr: str) -> str:
    s = expr.replace("×", "*").replace("÷", "/").replace("−", "-").replace("π", "pi").replace("√", "sqrt")
    # Convert trailing factorials like 5! or (3+2)!
    s = re.sub(r"(\d+|\))\s*!", r"factorial(\1)", s)
    # Convert percentages like 15% of 240 -> (15/100)*(240)
    s = re.sub(r"(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)", r"((\1/100)*(\2))", s, flags=re.IGNORECASE)
    return s


TRANSFORMATIONS = standard_transformations + (
    implicit_multiplication_application,
    convert_xor,
)


def safe_parse_expr(expr: str, angle_mode: str = "rad") -> sp.Expr:
    cleaned = validate_expression_safety(expr)
    normalized = normalize_math_text(cleaned)
    local_dict = make_safe_locals(angle_mode)
    try:
        parsed = parse_expr(
            normalized,
            local_dict=local_dict,
            transformations=TRANSFORMATIONS,
            evaluate=True,
        )
    except Exception as exc:
        raise ValueError(f"Could not parse expression '{expr}': {exc}") from exc
    return parsed


def format_sympy_result(value: sp.Expr, precision: int = 10) -> tuple[str, str, str]:
    """Return (exact_str, approx_str, latex_str)."""
    exact_str = str(value)
    latex_str = sp.latex(value)
    try:
        approx_val = sp.N(value, precision)
        if approx_val.is_real:
            f = float(approx_val)
            if f == int(f) and abs(f) < 1e15:
                approx_str = str(int(f))
            else:
                approx_str = f"{f:.{min(precision, 15)}g}"
        else:
            approx_str = str(approx_val)
    except Exception:
        approx_str = exact_str
    return exact_str, approx_str, latex_str


def validate_matrix(mat: list, name: str = "Matrix") -> list[list[float]]:
    if not isinstance(mat, list) or len(mat) == 0:
        raise ValueError(f"{name} must be a non-empty 2D array.")
    if len(mat) > MAX_MATRIX_DIM:
        raise ValueError(f"{name} row count exceeds limit ({MAX_MATRIX_DIM}).")
    cols = None
    out = []
    for row in mat:
        if not isinstance(row, list) or len(row) == 0:
            raise ValueError(f"{name} rows must be non-empty arrays.")
        if len(row) > MAX_MATRIX_DIM:
            raise ValueError(f"{name} column count exceeds limit ({MAX_MATRIX_DIM}).")
        if cols is None:
            cols = len(row)
        elif len(row) != cols:
            raise ValueError(f"{name} rows must all have the same length.")
        out.append([float(v) for v in row])
    return out
