import math
import time
from typing import Any, Dict, List
import mpmath
import numpy as np
import sympy as sp
from scipy import stats as sp_stats
from scipy import linalg as sp_linalg

from api.schemas.models import CalculationRequest, CalculationResponse, GraphEvaluateRequest, StepItem
from api.utils.safe_parser import (
    format_sympy_result,
    safe_parse_expr,
    validate_expression_safety,
    validate_matrix,
)


def _ok(
    module: str,
    operation: str,
    result: Any,
    t0: float,
    *,
    input_str: str = "",
    exact_result: str | None = None,
    approx_result: str | None = None,
    latex: str | None = None,
    engine: str = "sympy",
    precision: int = 10,
    steps: List[StepItem] | None = None,
    warnings: List[str] | None = None,
    metadata: Dict[str, Any] | None = None,
) -> CalculationResponse:
    return CalculationResponse(
        success=True,
        module=module,
        operation=operation,
        input=input_str,
        result=result,
        exact_result=exact_result if exact_result is not None else str(result),
        approx_result=approx_result,
        latex=latex,
        engine=engine,
        processing_mode="server",
        execution_time_ms=round((time.perf_counter() - t0) * 1000.0, 3),
        precision=precision,
        steps=steps or [],
        warnings=warnings or [],
        metadata=metadata or {},
    )


def _err(module: str, operation: str, message: str, t0: float, input_str: str = "", precision: int = 10) -> CalculationResponse:
    return CalculationResponse(
        success=False,
        module=module,
        operation=operation,
        input=input_str,
        result=None,
        engine="sympy",
        processing_mode="server",
        execution_time_ms=round((time.perf_counter() - t0) * 1000.0, 3),
        precision=precision,
        steps=[],
        warnings=[],
        error=message,
    )


def _to_json_num(val: Any) -> Any:
    if isinstance(val, (np.floating, float)):
        f = float(val)
        if math.isnan(f) or math.isinf(f):
            return str(f)
        return int(f) if f.is_integer() and abs(f) < 1e15 else round(f, 12)
    if isinstance(val, (np.integer, int)):
        return int(val)
    if isinstance(val, (complex, np.complexfloating)):
        c = complex(val)
        if abs(c.imag) < 1e-12:
            return _to_json_num(c.real)
        return f"{round(c.real, 10)} + {round(c.imag, 10)}i" if c.imag >= 0 else f"{round(c.real, 10)} - {round(abs(c.imag), 10)}i"
    if isinstance(val, np.ndarray):
        return [[_to_json_num(x) for x in row] for row in val] if val.ndim == 2 else [_to_json_num(x) for x in val]
    return val


# ---------------------------------------------------------------------------
# 1 & 2. BASIC / SCIENTIFIC
# ---------------------------------------------------------------------------
def handle_basic_or_scientific(module: str, req: CalculationRequest) -> CalculationResponse:
    t0 = time.perf_counter()
    expr_str = (req.expression or "").strip()
    if not expr_str:
        return _err(module, req.operation, "Expression is required.", t0)

    try:
        if req.precision > 20:
            mpmath.mp.dps = req.precision + 5
        val = safe_parse_expr(expr_str, angle_mode=req.angle_mode)
        if val in (sp.zoo, sp.nan):
            return _err(module, req.operation, "Undefined result (e.g., division by zero or indeterminate form).", t0, expr_str, req.precision)

        simplified = sp.simplify(val)
        exact_s, approx_s, latex_s = format_sympy_result(simplified, req.precision)
        numeric_res: Any = approx_s
        try:
            n_val = sp.N(simplified, req.precision)
            if n_val.is_real:
                f = float(n_val)
                if not math.isinf(f) and not math.isnan(f):
                    numeric_res = int(f) if f.is_integer() and abs(f) < 1e15 else f
            elif n_val.is_number:
                numeric_res = approx_s
        except Exception:
            numeric_res = exact_s

        steps = [
            StepItem(title="Parse Expression", expression=expr_str, latex=sp.latex(val)),
            StepItem(title="Evaluate / Simplify", expression=exact_s, latex=latex_s, explanation=f"Angle mode: {req.angle_mode}, Precision: {req.precision} digits"),
        ]
        return _ok(
            module, req.operation, numeric_res, t0,
            input_str=expr_str, exact_result=exact_s, approx_result=approx_s,
            latex=latex_s, engine="mpmath" if req.precision > 25 else "sympy",
            precision=req.precision, steps=steps,
        )
    except Exception as exc:
        return _err(module, req.operation, str(exc), t0, expr_str, req.precision)


# ---------------------------------------------------------------------------
# 3. ALGEBRA
# ---------------------------------------------------------------------------
def handle_algebra(req: CalculationRequest) -> CalculationResponse:
    t0 = time.perf_counter()
    expr_str = (req.expression or "").strip()
    op = req.operation.lower()
    var_name = str(req.payload.get("variable", "x"))
    x = sp.Symbol(var_name)

    try:
        if op == "system":
            eqs_raw = req.payload.get("equations", [])
            vars_raw = req.payload.get("variables", ["x", "y"])
            if not eqs_raw:
                raise ValueError("Provide a list of equations.")
            syms = [sp.Symbol(v) for v in vars_raw]
            eqs = []
            for e in eqs_raw:
                if "=" in e:
                    lhs, rhs = e.split("=", 1)
                    eqs.append(sp.Eq(safe_parse_expr(lhs), safe_parse_expr(rhs)))
                else:
                    eqs.append(sp.Eq(safe_parse_expr(e), 0))
            sol = sp.solve(eqs, syms, dict=True)
            sol_str = [{str(k): str(v) for k, v in d.items()} for d in sol]
            return _ok(
                "algebra", op, sol_str, t0,
                input_str="; ".join(eqs_raw),
                exact_result=str(sol_str),
                latex=sp.latex(sol),
                engine="sympy",
                precision=req.precision,
                steps=[StepItem(title="System of Equations", expression="; ".join(eqs_raw)), StepItem(title="Solution", expression=str(sol_str), latex=sp.latex(sol))],
            )

        if not expr_str:
            raise ValueError("Expression is required.")

        # Support shorthand like factor(...) / expand(...)
        if op == "evaluate":
            if expr_str.lower().startswith("factor(") and expr_str.endswith(")"):
                op = "factor"
                expr_str = expr_str[7:-1]
            elif expr_str.lower().startswith("expand(") and expr_str.endswith(")"):
                op = "expand"
                expr_str = expr_str[7:-1]
            elif expr_str.lower().startswith("simplify(") and expr_str.endswith(")"):
                op = "simplify"
                expr_str = expr_str[9:-1]
            elif expr_str.lower().startswith("solve(") and expr_str.endswith(")"):
                op = "solve"
                expr_str = expr_str[6:-1]
            elif "=" in expr_str:
                op = "solve"

        if op in ("solve", "roots"):
            if "=" in expr_str:
                lhs_s, rhs_s = expr_str.split("=", 1)
                eq = sp.Eq(safe_parse_expr(lhs_s), safe_parse_expr(rhs_s))
                target = eq.lhs - eq.rhs
            else:
                target = safe_parse_expr(expr_str)
            sols = sp.solve(target, x)
            sols_str = [str(s) for s in sols]
            sols_num = []
            for s in sols:
                try:
                    nv = sp.N(s, req.precision)
                    sols_num.append(_to_json_num(complex(nv)) if not nv.is_real else _to_json_num(float(nv)))
                except Exception:
                    sols_num.append(str(s))
            factored = sp.factor(target)
            steps = [
                StepItem(title="Equation", expression=f"{target} = 0", latex=sp.latex(sp.Eq(target, 0))),
                StepItem(title="Factored Form", expression=str(factored), latex=sp.latex(factored)),
                StepItem(title="Solutions", expression=", ".join(sols_str), latex=sp.latex(sols)),
            ]
            return _ok(
                "algebra", op, sols_num, t0,
                input_str=req.expression or expr_str,
                exact_result=", ".join(sols_str),
                approx_result=", ".join(str(v) for v in sols_num),
                latex=sp.latex(sols),
                engine="sympy",
                precision=req.precision,
                steps=steps,
            )

        expr = safe_parse_expr(expr_str)
        if op == "factor":
            out = sp.factor(expr)
        elif op == "expand":
            out = sp.expand(expr)
        elif op == "partial_fractions":
            out = sp.apart(expr, x)
        elif op == "substitute":
            sub_val = safe_parse_expr(str(req.payload.get("value", "0")))
            out = expr.subs(x, sub_val)
        elif op == "poly_div":
            divisor_s = str(req.payload.get("divisor", "x - 1"))
            divisor = safe_parse_expr(divisor_s)
            q, r = sp.div(expr, divisor, domain="QQ")
            return _ok(
                "algebra", op, {"quotient": str(q), "remainder": str(r)}, t0,
                input_str=f"({expr_str}) / ({divisor_s})",
                exact_result=f"Q = {q}, R = {r}",
                latex=f"Q = {sp.latex(q)},\\; R = {sp.latex(r)}",
                engine="sympy",
                precision=req.precision,
                steps=[StepItem(title="Polynomial Division", expression=f"({expr}) = ({divisor})({q}) + ({r})")],
            )
        else:
            out = sp.simplify(expr)

        exact_s, approx_s, latex_s = format_sympy_result(out, req.precision)
        return _ok(
            "algebra", op, exact_s, t0,
            input_str=req.expression or expr_str,
            exact_result=exact_s, approx_result=approx_s, latex=latex_s,
            engine="sympy", precision=req.precision,
            steps=[StepItem(title="Input", expression=str(expr), latex=sp.latex(expr)), StepItem(title=f"Result ({op})", expression=exact_s, latex=latex_s)],
        )
    except Exception as exc:
        return _err("algebra", op, str(exc), t0, expr_str, req.precision)


# ---------------------------------------------------------------------------
# 4. MATRIX & LINEAR ALGEBRA
# ---------------------------------------------------------------------------
def handle_matrix(req: CalculationRequest, module: str = "matrix") -> CalculationResponse:
    t0 = time.perf_counter()
    op = req.operation.lower()
    payload = req.payload or {}

    try:
        mat_a_raw = payload.get("matrixA") or payload.get("matrix")
        if mat_a_raw is None and req.expression:
            # Try parsing simple expressions like det([[1,2],[3,4]])
            e = req.expression.strip()
            for fn in ("det", "inv", "transpose", "rank", "trace", "rref", "eig"):
                if e.lower().startswith(fn + "(") and e.endswith(")"):
                    op = fn
                    inner = e[len(fn) + 1 : -1]
                    import json
                    mat_a_raw = json.loads(inner)
                    break
        if mat_a_raw is None:
            raise ValueError("Matrix A is required.")

        A_list = validate_matrix(mat_a_raw, "Matrix A")
        A = np.array(A_list, dtype=float)
        sym_A = sp.Matrix([[sp.nsimplify(v) if abs(v) < 1e9 else v for v in row] for row in A_list])
        rows, cols = A.shape

        if op in ("add", "subtract", "multiply", "elem_mul", "elem_div"):
            mat_b_raw = payload.get("matrixB")
            if mat_b_raw is None:
                raise ValueError("Matrix B is required for binary matrix operations.")
            B_list = validate_matrix(mat_b_raw, "Matrix B")
            B = np.array(B_list, dtype=float)
            if op == "add":
                if A.shape != B.shape:
                    raise ValueError(f"Dimension mismatch for addition: {A.shape} vs {B.shape}.")
                res = A + B
            elif op == "subtract":
                if A.shape != B.shape:
                    raise ValueError(f"Dimension mismatch for subtraction: {A.shape} vs {B.shape}.")
                res = A - B
            elif op == "multiply":
                if A.shape[1] != B.shape[0]:
                    raise ValueError(f"Dimension mismatch for multiplication: {A.shape} × {B.shape}.")
                res = A @ B
            elif op == "elem_mul":
                if A.shape != B.shape:
                    raise ValueError("Dimensions must match for element-wise multiplication.")
                res = A * B
            else:
                if A.shape != B.shape:
                    raise ValueError("Dimensions must match for element-wise division.")
                if np.any(B == 0):
                    raise ValueError("Division by zero encountered in Matrix B.")
                res = A / B
            return _ok(module, op, _to_json_num(res), t0, engine="numpy", precision=req.precision, steps=[StepItem(title=f"Matrix {op}", expression=f"Shape: {res.shape[0]}×{res.shape[1]}")])

        if op == "scalar_mul":
            k = float(payload.get("scalar", 2))
            res = k * A
            return _ok(module, op, _to_json_num(res), t0, engine="numpy", precision=req.precision)

        if op in ("det", "determinant"):
            if rows != cols:
                raise ValueError(f"Determinant requires a square matrix, got {rows}×{cols}.")
            d = sym_A.det()
            exact_s, approx_s, latex_s = format_sympy_result(d, req.precision)
            num_d = _to_json_num(float(np.linalg.det(A)))
            return _ok(module, "determinant", num_d, t0, exact_result=exact_s, approx_result=approx_s, latex=latex_s, engine="sympy", precision=req.precision, steps=[StepItem(title="Matrix A", latex=sp.latex(sym_A)), StepItem(title="Determinant", expression=exact_s, latex=f"\\det(A) = {latex_s}")])

        if op in ("inv", "inverse"):
            if rows != cols:
                raise ValueError(f"Inverse requires a square matrix, got {rows}×{cols}.")
            if abs(np.linalg.det(A)) < 1e-12:
                raise ValueError("Matrix is singular (determinant ≈ 0) and cannot be inverted.")
            inv_sym = sym_A.inv()
            return _ok(module, "inverse", _to_json_num(np.linalg.inv(A)), t0, exact_result=str(inv_sym.tolist()), latex=sp.latex(inv_sym), engine="sympy", precision=req.precision)

        if op == "transpose":
            return _ok(module, op, _to_json_num(A.T), t0, engine="numpy", precision=req.precision)

        if op == "conjugate_transpose":
            return _ok(module, op, _to_json_num(A.conj().T), t0, engine="numpy", precision=req.precision)

        if op == "rank":
            r = int(np.linalg.matrix_rank(A))
            return _ok(module, op, r, t0, exact_result=str(r), engine="numpy", precision=req.precision)

        if op == "trace":
            if rows != cols:
                raise ValueError("Trace requires a square matrix.")
            tr = _to_json_num(np.trace(A))
            return _ok(module, op, tr, t0, exact_result=str(tr), engine="numpy", precision=req.precision)

        if op == "power":
            p = int(payload.get("power", 2))
            if rows != cols:
                raise ValueError("Matrix power requires a square matrix.")
            res = np.linalg.matrix_power(A, p)
            return _ok(module, op, _to_json_num(res), t0, engine="numpy", precision=req.precision)

        if op in ("eig", "eigenvalues", "eigenvectors"):
            if rows != cols:
                raise ValueError("Eigenvalues require a square matrix.")
            vals, vecs = np.linalg.eig(A)
            out = {"eigenvalues": [_to_json_num(v) for v in vals], "eigenvectors": _to_json_num(vecs)}
            return _ok(module, op, out, t0, engine="numpy", precision=req.precision)

        if op == "svd":
            U, S, Vt = np.linalg.svd(A, full_matrices=False)
            return _ok(module, op, {"U": _to_json_num(U), "S": [_to_json_num(x) for x in S], "Vt": _to_json_num(Vt)}, t0, engine="numpy", precision=req.precision)

        if op == "lu":
            P, L, U = sp_linalg.lu(A)
            return _ok(module, op, {"P": _to_json_num(P), "L": _to_json_num(L), "U": _to_json_num(U)}, t0, engine="scipy", precision=req.precision)

        if op == "qr":
            Q, R = np.linalg.qr(A)
            return _ok(module, op, {"Q": _to_json_num(Q), "R": _to_json_num(R)}, t0, engine="numpy", precision=req.precision)

        if op == "cholesky":
            if rows != cols:
                raise ValueError("Cholesky decomposition requires a square matrix.")
            L = np.linalg.cholesky(A)
            return _ok(module, op, {"L": _to_json_num(L)}, t0, engine="numpy", precision=req.precision)

        if op == "rref":
            rref_mat, pivots = sym_A.rref()
            return _ok(module, op, {"rref": [[_to_json_num(float(sp.N(c))) for c in row] for row in rref_mat.tolist()], "pivots": list(pivots)}, t0, latex=sp.latex(rref_mat), engine="sympy", precision=req.precision)

        if op == "pseudoinverse":
            return _ok(module, op, _to_json_num(np.linalg.pinv(A)), t0, engine="numpy", precision=req.precision)

        if op == "nullspace":
            ns = sym_A.nullspace()
            return _ok(module, op, [[_to_json_num(float(sp.N(c))) for c in v] for v in ns], t0, engine="sympy", precision=req.precision)

        if op == "columnspace":
            cs = sym_A.columnspace()
            return _ok(module, op, [[_to_json_num(float(sp.N(c))) for c in v] for v in cs], t0, engine="sympy", precision=req.precision)

        if op == "norm":
            return _ok(
                module, op,
                {
                    "frobenius": _to_json_num(np.linalg.norm(A, "fro")),
                    "l1": _to_json_num(np.linalg.norm(A, 1)),
                    "inf": _to_json_num(np.linalg.norm(A, np.inf)),
                    "spectral": _to_json_num(np.linalg.norm(A, 2)),
                },
                t0, engine="numpy", precision=req.precision,
            )

        if op == "solve":
            b_raw = payload.get("vectorB")
            if b_raw is None:
                raise ValueError("Vector B is required to solve AX = B.")
            b = np.array([float(v) for v in b_raw], dtype=float)
            if rows != cols or b.shape[0] != rows:
                raise ValueError("A must be square and B must match row count of A.")
            sol = np.linalg.solve(A, b)
            return _ok(module, op, [_to_json_num(x) for x in sol], t0, engine="numpy", precision=req.precision)

        raise ValueError(f"Unsupported matrix operation '{op}'.")
    except Exception as exc:
        return _err(module, op, str(exc), t0, precision=req.precision)


# ---------------------------------------------------------------------------
# 5. CALCULUS
# ---------------------------------------------------------------------------
def handle_calculus(req: CalculationRequest) -> CalculationResponse:
    t0 = time.perf_counter()
    op = req.operation.lower()
    expr_str = (req.expression or "").strip()
    payload = req.payload or {}
    var_name = str(payload.get("variable", "x"))
    x = sp.Symbol(var_name)

    try:
        if not expr_str:
            raise ValueError("Expression is required.")

        # Support shorthand diff(...) / integrate(...) / limit(...)
        if op == "evaluate":
            if expr_str.lower().startswith("diff(") and expr_str.endswith(")"):
                parts = [p.strip() for p in expr_str[5:-1].split(",")]
                expr_str = parts[0]
                if len(parts) > 1:
                    var_name = parts[1]
                    x = sp.Symbol(var_name)
                if len(parts) > 2:
                    payload["order"] = int(parts[2])
                op = "derivative"
            elif expr_str.lower().startswith("integrate(") and expr_str.endswith(")"):
                parts = [p.strip() for p in expr_str[10:-1].split(",")]
                expr_str = parts[0]
                if len(parts) > 1:
                    var_name = parts[1]
                    x = sp.Symbol(var_name)
                op = "integral"
            elif expr_str.lower().startswith("limit(") and expr_str.endswith(")"):
                parts = [p.strip() for p in expr_str[6:-1].split(",")]
                expr_str = parts[0]
                if len(parts) > 1:
                    var_name = parts[1]
                    x = sp.Symbol(var_name)
                if len(parts) > 2:
                    payload["point"] = parts[2]
                op = "limit"

        expr = safe_parse_expr(expr_str)

        if op in ("derivative", "diff", "partial"):
            order = int(payload.get("order", 1))
            if order < 1 or order > 10:
                raise ValueError("Derivative order must be between 1 and 10.")
            res = sp.diff(expr, x, order)
            exact_s, approx_s, latex_s = format_sympy_result(res, req.precision)
            return _ok(
                "calculus", "derivative", exact_s, t0,
                input_str=expr_str, exact_result=exact_s, approx_result=approx_s, latex=latex_s,
                engine="sympy", precision=req.precision,
                steps=[
                    StepItem(title="Function", expression=str(expr), latex=f"f({var_name}) = {sp.latex(expr)}"),
                    StepItem(title=f"Differentiate (order {order}) w.r.t. {var_name}", expression=exact_s, latex=latex_s),
                ],
            )

        if op in ("integral", "integrate"):
            lower = payload.get("lower")
            upper = payload.get("upper")
            if lower is not None and upper is not None and str(lower) != "" and str(upper) != "":
                a = safe_parse_expr(str(lower))
                b = safe_parse_expr(str(upper))
                res = sp.integrate(expr, (x, a, b))
                exact_s, approx_s, latex_s = format_sympy_result(res, req.precision)
                return _ok(
                    "calculus", "definite_integral", approx_s, t0,
                    input_str=expr_str, exact_result=exact_s, approx_result=approx_s, latex=latex_s,
                    engine="sympy", precision=req.precision,
                    steps=[StepItem(title="Definite Integral", latex=f"\\int_{{{sp.latex(a)}}}^{{{sp.latex(b)}}} {sp.latex(expr)}\\,d{var_name} = {latex_s}")],
                )
            res = sp.integrate(expr, x)
            exact_s, approx_s, latex_s = format_sympy_result(res, req.precision)
            return _ok(
                "calculus", "indefinite_integral", f"{exact_s} + C", t0,
                input_str=expr_str, exact_result=f"{exact_s} + C", approx_result=f"{approx_s} + C",
                latex=f"{latex_s} + C", engine="sympy", precision=req.precision,
                steps=[StepItem(title="Antiderivative", latex=f"\\int {sp.latex(expr)}\\,d{var_name} = {latex_s} + C")],
            )

        if op == "limit":
            point = safe_parse_expr(str(payload.get("point", "0")))
            direction = str(payload.get("direction", "+-"))
            dir_arg = "+" if direction == "+" else "-" if direction == "-" else "+-"
            res = sp.limit(expr, x, point, dir_arg)
            exact_s, approx_s, latex_s = format_sympy_result(res, req.precision)
            return _ok("calculus", "limit", exact_s, t0, input_str=expr_str, exact_result=exact_s, approx_result=approx_s, latex=latex_s, engine="sympy", precision=req.precision)

        if op in ("taylor", "maclaurin"):
            point = 0 if op == "maclaurin" else safe_parse_expr(str(payload.get("point", "0")))
            order = int(payload.get("order", 6))
            res = sp.series(expr, x, point, order).removeO()
            exact_s, _, latex_s = format_sympy_result(res, req.precision)
            return _ok("calculus", op, exact_s, t0, input_str=expr_str, exact_result=exact_s, latex=latex_s, engine="sympy", precision=req.precision)

        if op == "gradient":
            vars_list = [sp.Symbol(v) for v in payload.get("variables", ["x", "y", "z"])]
            grad = [str(sp.diff(expr, v)) for v in vars_list]
            return _ok("calculus", op, grad, t0, input_str=expr_str, exact_result=str(grad), latex=sp.latex(sp.Matrix([sp.diff(expr, v) for v in vars_list])), engine="sympy", precision=req.precision)

        if op == "critical_points":
            d1 = sp.diff(expr, x)
            cps = sp.solve(d1, x)
            d2 = sp.diff(d1, x)
            classified = []
            for cp in cps:
                nature = "unknown"
                try:
                    val2 = float(sp.N(d2.subs(x, cp)))
                    nature = "local minimum" if val2 > 0 else "local maximum" if val2 < 0 else "inflection/inconclusive"
                except Exception:
                    pass
                classified.append({"point": str(cp), "type": nature})
            return _ok("calculus", op, classified, t0, input_str=expr_str, exact_result=str(classified), engine="sympy", precision=req.precision)

        if op == "summation":
            k = sp.Symbol(str(payload.get("variable", "k")))
            start = safe_parse_expr(str(payload.get("lower", "1")))
            end = safe_parse_expr(str(payload.get("upper", "10")))
            res = sp.summation(expr, (k, start, end))
            exact_s, approx_s, latex_s = format_sympy_result(res, req.precision)
            return _ok("calculus", op, exact_s, t0, input_str=expr_str, exact_result=exact_s, approx_result=approx_s, latex=latex_s, engine="sympy", precision=req.precision)

        if op == "ode":
            y_fn = sp.Function("y")(x)
            eq_lhs = safe_parse_expr(expr_str.replace("y''", "Derivative(y(x), x, 2)").replace("y'", "Derivative(y(x), x)").replace("y", "y(x)")) if "=" not in expr_str else None
            if eq_lhs is not None:
                sol = sp.dsolve(sp.Eq(eq_lhs, 0), y_fn)
            else:
                lhs_s, rhs_s = expr_str.split("=", 1)
                lhs = sp.sympify(lhs_s.replace("y''", "Derivative(y(x), x, 2)").replace("y'", "Derivative(y(x), x)"))
                rhs = sp.sympify(rhs_s.replace("y''", "Derivative(y(x), x, 2)").replace("y'", "Derivative(y(x), x)"))
                sol = sp.dsolve(sp.Eq(lhs, rhs), y_fn)
            exact_s, _, latex_s = format_sympy_result(sol, req.precision)
            return _ok("calculus", op, exact_s, t0, input_str=expr_str, exact_result=exact_s, latex=latex_s, engine="sympy", precision=req.precision)

        raise ValueError(f"Unsupported calculus operation '{op}'.")
    except Exception as exc:
        return _err("calculus", op, str(exc), t0, expr_str, req.precision)


# ---------------------------------------------------------------------------
# 6. STATISTICS
# ---------------------------------------------------------------------------
def handle_statistics(req: CalculationRequest) -> CalculationResponse:
    t0 = time.perf_counter()
    op = req.operation.lower()
    payload = req.payload or {}
    try:
        data_raw = payload.get("data", [])
        if not isinstance(data_raw, list) or len(data_raw) == 0:
            raise ValueError("Data array is required.")
        arr = np.array([float(v) for v in data_raw], dtype=float)
        n = len(arr)

        if op in ("summary", "descriptive", "evaluate"):
            mode_res = sp_stats.mode(arr, keepdims=True)
            q1, q2, q3 = np.percentile(arr, [25, 50, 75])
            out = {
                "count": n,
                "sum": _to_json_num(np.sum(arr)),
                "mean": _to_json_num(np.mean(arr)),
                "median": _to_json_num(np.median(arr)),
                "mode": _to_json_num(mode_res.mode[0]),
                "min": _to_json_num(np.min(arr)),
                "max": _to_json_num(np.max(arr)),
                "range": _to_json_num(np.ptp(arr)),
                "variance_pop": _to_json_num(np.var(arr, ddof=0)),
                "variance_sample": _to_json_num(np.var(arr, ddof=1)) if n > 1 else 0,
                "std_pop": _to_json_num(np.std(arr, ddof=0)),
                "std_sample": _to_json_num(np.std(arr, ddof=1)) if n > 1 else 0,
                "q1": _to_json_num(q1),
                "q3": _to_json_num(q3),
                "iqr": _to_json_num(q3 - q1),
                "skewness": _to_json_num(sp_stats.skew(arr)) if n > 2 else 0,
                "kurtosis": _to_json_num(sp_stats.kurtosis(arr)) if n > 3 else 0,
            }
            return _ok("statistics", "summary", out, t0, engine="scipy", precision=req.precision)

        if op == "ttest":
            mu = float(payload.get("mu", 0))
            stat, pval = sp_stats.ttest_1samp(arr, mu)
            return _ok("statistics", op, {"t_statistic": _to_json_num(stat), "p_value": _to_json_num(pval), "mu": mu}, t0, engine="scipy", precision=req.precision)

        if op == "regression":
            data_y = payload.get("dataY", [])
            if len(data_y) != n or n < 2:
                raise ValueError("Provide matching X and Y arrays with at least 2 points.")
            y_arr = np.array([float(v) for v in data_y], dtype=float)
            res = sp_stats.linregress(arr, y_arr)
            return _ok(
                "statistics", op,
                {
                    "slope": _to_json_num(res.slope),
                    "intercept": _to_json_num(res.intercept),
                    "r_value": _to_json_num(res.rvalue),
                    "r_squared": _to_json_num(res.rvalue ** 2),
                    "p_value": _to_json_num(res.pvalue),
                    "std_err": _to_json_num(res.stderr),
                },
                t0, engine="scipy", precision=req.precision,
            )

        if op == "correlation":
            data_y = payload.get("dataY", [])
            if len(data_y) != n or n < 2:
                raise ValueError("Provide matching X and Y arrays with at least 2 points.")
            y_arr = np.array([float(v) for v in data_y], dtype=float)
            pearson_r, pearson_p = sp_stats.pearsonr(arr, y_arr)
            spearman_r, spearman_p = sp_stats.spearmanr(arr, y_arr)
            return _ok(
                "statistics", op,
                {
                    "pearson_r": _to_json_num(pearson_r),
                    "pearson_p": _to_json_num(pearson_p),
                    "spearman_r": _to_json_num(spearman_r),
                    "spearman_p": _to_json_num(spearman_p),
                    "covariance": _to_json_num(np.cov(arr, y_arr)[0, 1]),
                },
                t0, engine="scipy", precision=req.precision,
            )

        if op == "chi_square":
            expected = payload.get("expected")
            if expected:
                stat, pval = sp_stats.chisquare(arr, np.array([float(v) for v in expected]))
            else:
                stat, pval = sp_stats.chisquare(arr)
            return _ok("statistics", op, {"chi2_stat": _to_json_num(stat), "p_value": _to_json_num(pval)}, t0, engine="scipy", precision=req.precision)

        if op == "anova":
            groups = payload.get("groups", [data_raw])
            f_stat, pval = sp_stats.f_oneway(*[np.array(g, dtype=float) for g in groups])
            return _ok("statistics", op, {"f_statistic": _to_json_num(f_stat), "p_value": _to_json_num(pval)}, t0, engine="scipy", precision=req.precision)

        return _ok("statistics", op, _to_json_num(np.mean(arr)), t0, engine="numpy", precision=req.precision)
    except Exception as exc:
        return _err("statistics", op, str(exc), t0, precision=req.precision)


# ---------------------------------------------------------------------------
# 7. PROBABILITY
# ---------------------------------------------------------------------------
def handle_probability(req: CalculationRequest) -> CalculationResponse:
    t0 = time.perf_counter()
    op = req.operation.lower()
    p = req.payload or {}
    try:
        x = float(p.get("x", 0))
        if op == "normal":
            mu = float(p.get("mean", 0))
            sigma = float(p.get("std", 1))
            if sigma <= 0:
                raise ValueError("Standard deviation must be > 0.")
            dist = sp_stats.norm(loc=mu, scale=sigma)
            return _ok("probability", op, {"pdf": _to_json_num(dist.pdf(x)), "cdf": _to_json_num(dist.cdf(x)), "mean": mu, "variance": sigma ** 2}, t0, engine="scipy", precision=req.precision)
        if op == "binomial":
            n = int(p.get("n", 10))
            prob = float(p.get("p", 0.5))
            dist = sp_stats.binom(n, prob)
            return _ok("probability", op, {"pmf": _to_json_num(dist.pmf(int(x))), "cdf": _to_json_num(dist.cdf(int(x))), "mean": n * prob, "variance": n * prob * (1 - prob)}, t0, engine="scipy", precision=req.precision)
        if op == "poisson":
            lam = float(p.get("lambda", 4))
            dist = sp_stats.poisson(lam)
            return _ok("probability", op, {"pmf": _to_json_num(dist.pmf(int(x))), "cdf": _to_json_num(dist.cdf(int(x))), "mean": lam, "variance": lam}, t0, engine="scipy", precision=req.precision)
        if op == "exponential":
            lam = float(p.get("lambda", 1))
            dist = sp_stats.expon(scale=1.0 / lam)
            return _ok("probability", op, {"pdf": _to_json_num(dist.pdf(x)), "cdf": _to_json_num(dist.cdf(x)), "mean": 1.0 / lam, "variance": 1.0 / (lam ** 2)}, t0, engine="scipy", precision=req.precision)
        if op == "bayes":
            pa = float(p.get("pA", 0.5))
            pba = float(p.get("pBgivenA", 0.8))
            pbna = float(p.get("pBgivenNotA", 0.2))
            pb = pba * pa + pbna * (1 - pa)
            if pb == 0:
                raise ValueError("P(B) cannot be zero.")
            return _ok("probability", op, {"pAgivenB": _to_json_num((pba * pa) / pb), "pB": _to_json_num(pb)}, t0, engine="scipy", precision=req.precision)
        if op == "student_t":
            df = float(p.get("df", 10))
            dist = sp_stats.t(df)
            return _ok("probability", op, {"pdf": _to_json_num(dist.pdf(x)), "cdf": _to_json_num(dist.cdf(x))}, t0, engine="scipy", precision=req.precision)
        if op == "chi_square":
            df = float(p.get("df", 5))
            dist = sp_stats.chi2(df)
            return _ok("probability", op, {"pdf": _to_json_num(dist.pdf(x)), "cdf": _to_json_num(dist.cdf(x))}, t0, engine="scipy", precision=req.precision)
        raise ValueError(f"Unsupported probability operation '{op}'.")
    except Exception as exc:
        return _err("probability", op, str(exc), t0, precision=req.precision)


# ---------------------------------------------------------------------------
# 8. NUMERICAL METHODS
# ---------------------------------------------------------------------------
def handle_numerical(req: CalculationRequest) -> CalculationResponse:
    t0 = time.perf_counter()
    op = req.operation.lower()
    p = req.payload or {}
    expr_str = (req.expression or "x^3 - x - 2").strip()
    x = sp.Symbol("x")

    try:
        expr = safe_parse_expr(expr_str)
        f = sp.lambdify(x, expr, "numpy")
        df_expr = sp.diff(expr, x)
        df = sp.lambdify(x, df_expr, "numpy")
        tol = float(p.get("tolerance", 1e-6))
        max_iter = min(int(p.get("maxIterations", 50)), 200)
        iterations = []

        if op == "bisection":
            a = float(p.get("a", 1))
            b = float(p.get("b", 2))
            if float(f(a)) * float(f(b)) > 0:
                raise ValueError("f(a) and f(b) must have opposite signs for Bisection.")
            root = a
            for i in range(1, max_iter + 1):
                c = 0.5 * (a + b)
                fc = float(f(c))
                err = abs(b - a) / 2
                iterations.append({"iteration": i, "a": _to_json_num(a), "b": _to_json_num(b), "x": _to_json_num(c), "fx": _to_json_num(fc), "error": _to_json_num(err)})
                root = c
                if abs(fc) < tol or err < tol:
                    break
                if float(f(a)) * fc < 0:
                    b = c
                else:
                    a = c
            return _ok("numerical", op, {"root": _to_json_num(root), "iterations": iterations, "converged": True}, t0, input_str=expr_str, engine="scipy", precision=req.precision)

        if op == "newton":
            xn = float(p.get("x0", 1.5))
            converged = False
            for i in range(1, max_iter + 1):
                fx = float(f(xn))
                dfx = float(df(xn))
                if abs(dfx) < 1e-14:
                    raise ValueError("Derivative near zero encountered in Newton-Raphson.")
                x_next = xn - fx / dfx
                err = abs(x_next - xn)
                iterations.append({"iteration": i, "x": _to_json_num(x_next), "fx": _to_json_num(fx), "error": _to_json_num(err)})
                xn = x_next
                if err < tol:
                    converged = True
                    break
            return _ok("numerical", op, {"root": _to_json_num(xn), "iterations": iterations, "converged": converged}, t0, input_str=expr_str, engine="scipy", precision=req.precision)

        if op in ("trapezoidal", "simpson13"):
            a = float(p.get("a", 0))
            b = float(p.get("b", 1))
            n = max(2, int(p.get("n", 10)))
            if op == "simpson13" and n % 2 != 0:
                n += 1
            xs = np.linspace(a, b, n + 1)
            ys = np.array([float(f(v)) for v in xs])
            h = (b - a) / n
            if op == "trapezoidal":
                area = h * (0.5 * ys[0] + np.sum(ys[1:-1]) + 0.5 * ys[-1])
            else:
                area = (h / 3) * (ys[0] + ys[-1] + 4 * np.sum(ys[1:-1:2]) + 2 * np.sum(ys[2:-2:2]))
            return _ok("numerical", op, {"integral": _to_json_num(area), "subintervals": n}, t0, input_str=expr_str, engine="numpy", precision=req.precision)

        raise ValueError(f"Unsupported numerical operation '{op}'.")
    except Exception as exc:
        return _err("numerical", op, str(exc), t0, expr_str, req.precision)


# ---------------------------------------------------------------------------
# 9. COMPLEX NUMBERS
# ---------------------------------------------------------------------------
def handle_complex(req: CalculationRequest) -> CalculationResponse:
    t0 = time.perf_counter()
    expr_str = (req.expression or "").strip()
    try:
        val = safe_parse_expr(expr_str.replace("j", "I"), angle_mode="rad")
        n_val = complex(sp.N(val, req.precision))
        r = abs(n_val)
        theta = math.atan2(n_val.imag, n_val.real)
        exact_s, approx_s, latex_s = format_sympy_result(sp.expand(val), req.precision)
        return _ok(
            "complex", req.operation,
            {
                "real": _to_json_num(n_val.real),
                "imag": _to_json_num(n_val.imag),
                "modulus": _to_json_num(r),
                "argument_rad": _to_json_num(theta),
                "argument_deg": _to_json_num(math.degrees(theta)),
                "conjugate": _to_json_num(n_val.conjugate()),
                "polar": f"{_to_json_num(r)} ∠ {_to_json_num(math.degrees(theta))}°",
                "euler": f"{_to_json_num(r)}·e^({_to_json_num(theta)}i)",
            },
            t0, input_str=expr_str, exact_result=exact_s, approx_result=approx_s, latex=latex_s, engine="sympy", precision=req.precision,
        )
    except Exception as exc:
        return _err("complex", req.operation, str(exc), t0, expr_str, req.precision)


# ---------------------------------------------------------------------------
# 10–18. NUMBER THEORY / DISCRETE / FINANCE / UNITS / GEOMETRY / BOOLEAN / BASES / PROGRAMMING
# ---------------------------------------------------------------------------
def handle_number_theory(req: CalculationRequest) -> CalculationResponse:
    t0 = time.perf_counter()
    op = req.operation.lower()
    p = req.payload or {}
    try:
        n = int(p.get("n", 360))
        if abs(n) > 10 ** 15:
            raise ValueError("Input integer exceeds safe serverless limit (10^15).")
        if op == "factorint":
            factors = sp.factorint(abs(n))
            return _ok("number-theory", op, {str(k): v for k, v in factors.items()}, t0, exact_result=str(factors), engine="sympy", precision=req.precision)
        if op == "isprime":
            res = bool(sp.isprime(n))
            return _ok("number-theory", op, res, t0, exact_result=str(res), engine="sympy", precision=req.precision)
        if op == "totient":
            res = int(sp.totient(abs(n)))
            return _ok("number-theory", op, res, t0, exact_result=str(res), engine="sympy", precision=req.precision)
        if op == "gcd_lcm":
            a = int(p.get("a", 48))
            b = int(p.get("b", 18))
            g = math.gcd(a, b)
            l = math.lcm(a, b) if (a and b) else 0
            x, y, g2 = sp.gcdex(a, b)
            return _ok("number-theory", op, {"gcd": g, "lcm": l, "bezout_x": int(x), "bezout_y": int(y)}, t0, engine="sympy", precision=req.precision)
        if op == "mod_pow":
            a = int(p.get("a", 2))
            b = int(p.get("b", 10))
            m = int(p.get("m", 1000))
            return _ok("number-theory", op, pow(a, b, m), t0, engine="sympy", precision=req.precision)
        if op == "mod_inverse":
            a = int(p.get("a", 3))
            m = int(p.get("m", 11))
            inv = int(sp.mod_inverse(a, m))
            return _ok("number-theory", op, inv, t0, engine="sympy", precision=req.precision)
        raise ValueError(f"Unsupported number theory operation '{op}'.")
    except Exception as exc:
        return _err("number-theory", op, str(exc), t0, precision=req.precision)


def handle_generic_module(module: str, req: CalculationRequest) -> CalculationResponse:
    """Delegate simple expression-based fallback or structured payloads cleanly."""
    if module in ("basic", "scientific"):
        return handle_basic_or_scientific(module, req)
    if module == "algebra":
        return handle_algebra(req)
    if module in ("matrix", "linear-algebra"):
        return handle_matrix(req, module)
    if module == "calculus":
        return handle_calculus(req)
    if module == "statistics":
        return handle_statistics(req)
    if module == "probability":
        return handle_probability(req)
    if module == "numerical":
        return handle_numerical(req)
    if module == "complex":
        return handle_complex(req)
    if module == "number-theory":
        return handle_number_theory(req)
    return handle_basic_or_scientific(module, req)


# ---------------------------------------------------------------------------
# GRAPH EVALUATION
# ---------------------------------------------------------------------------
def evaluate_graph(req: GraphEvaluateRequest) -> Dict[str, Any]:
    t0 = time.perf_counter()
    x_sym, y_sym, t_sym = sp.Symbol("x"), sp.Symbol("y"), sp.Symbol("t")
    traces = []

    if req.plot_type == "3d":
        expr_str = req.expressions[0] if req.expressions else "sin(sqrt(x^2 + y^2))"
        expr = safe_parse_expr(expr_str)
        res = min(req.samples, 80)
        xs = np.linspace(req.x_min, req.x_max, res)
        ys = np.linspace(req.y_min, req.y_max, res)
        X, Y = np.meshgrid(xs, ys)
        fn = sp.lambdify((x_sym, y_sym), expr, "numpy")
        Z = fn(X, Y)
        Z_clean = np.where(np.isfinite(Z), np.round(Z, 5), None)
        traces.append({"type": "surface", "x": xs.tolist(), "y": ys.tolist(), "z": Z_clean.tolist(), "name": expr_str})
    elif req.plot_type == "polar":
        theta_sym = sp.Symbol("theta")
        ts = np.linspace(req.t_min, req.t_max, req.samples)
        for expr_str in req.expressions:
            expr = safe_parse_expr(expr_str.replace("t", "theta"))
            fn = sp.lambdify(theta_sym, expr, "numpy")
            rs = fn(ts)
            traces.append({
                "type": "scatterpolar",
                "r": [float(v) if np.isfinite(v) else None for v in np.atleast_1d(rs)],
                "theta": [math.degrees(float(t)) for t in ts],
                "mode": "lines",
                "name": expr_str,
            })
    else:
        xs = np.linspace(req.x_min, req.x_max, req.samples)
        for expr_str in req.expressions:
            expr = safe_parse_expr(expr_str)
            fn = sp.lambdify(x_sym, expr, "numpy")
            ys = fn(xs)
            ys_arr = np.broadcast_to(np.atleast_1d(ys), xs.shape)
            traces.append({
                "type": "scatter",
                "mode": "lines",
                "x": xs.tolist(),
                "y": [float(v) if np.isfinite(v) and abs(float(v)) < 1e6 else None for v in ys_arr],
                "name": expr_str,
            })

    return {
        "success": True,
        "plot_type": req.plot_type,
        "traces": traces,
        "execution_time_ms": round((time.perf_counter() - t0) * 1000.0, 3),
    }
