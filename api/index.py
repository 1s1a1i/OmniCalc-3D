import os
import time
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from api.schemas.models import CalculationRequest, CalculationResponse, CompareRequest, GraphEvaluateRequest
from api.engines.math_engines import evaluate_graph, handle_generic_module

app = FastAPI(
    title="OmniCalc 3D API",
    description="High-precision symbolic, numerical, matrix, and scientific computation backend for OmniCalc 3D.",
    version="1.0.0",
)

allowed_origins_env = os.environ.get("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
allowed_origins = [o.strip() for o in allowed_origins_env.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "omnicalc-3d-api",
        "version": "1.0.0",
        "timestamp": int(time.time()),
        "engines": ["sympy", "numpy", "scipy", "mpmath"],
    }


@app.get("/api/capabilities")
def capabilities():
    return {
        "engines": {
            "sympy": "Symbolic algebra, calculus, limits, series, ODEs, exact matrices, number theory",
            "numpy": "Vectorized linear algebra, SVD, QR, eigenvalues, FFT, numerical arrays",
            "scipy": "Statistical distributions, hypothesis tests, regression, LU decomposition",
            "mpmath": "Arbitrary-precision floating-point arithmetic up to 200 digits",
        },
        "modules": [
            "basic", "scientific", "algebra", "matrix", "calculus", "statistics",
            "probability", "numerical", "complex", "programming", "boolean",
            "number-system", "units", "geometry", "linear-algebra", "discrete",
            "finance", "number-theory",
        ],
        "limits": {
            "max_expression_length": 500,
            "max_matrix_dim": 20,
            "max_precision": 200,
        },
    }


@app.post("/api/calculate/{module}", response_model=CalculationResponse)
def calculate(module: str, req: CalculationRequest):
    allowed = {
        "basic", "scientific", "algebra", "matrix", "calculus", "statistics",
        "probability", "numerical", "complex", "programming", "boolean",
        "number-system", "units", "geometry", "linear-algebra", "discrete",
        "finance", "number-theory",
    }
    if module not in allowed:
        raise HTTPException(status_code=404, detail=f"Unknown module '{module}'.")
    return handle_generic_module(module, req)


@app.post("/api/graph/evaluate")
def graph_evaluate(req: GraphEvaluateRequest):
    try:
        return evaluate_graph(req)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/compare")
def compare(req: CompareRequest):
    calc_req = CalculationRequest(
        operation=req.operation,
        expression=req.expression,
        payload=req.payload,
        precision=req.precision,
        angle_mode=req.angle_mode,
    )
    server_res = handle_generic_module(req.module, calc_req)
    abs_err = None
    rel_err = None
    agreement = "single-engine"

    if server_res.success and req.client_result is not None:
        try:
            c_num = float(req.client_result)
            s_num = float(server_res.result)
            abs_err = abs(c_num - s_num)
            rel_err = abs_err / max(abs(s_num), 1e-15)
            if abs_err == 0:
                agreement = "exact"
            elif abs_err < 1e-6 or rel_err < 1e-6:
                agreement = "close"
            else:
                agreement = "mismatch"
        except Exception:
            if str(req.client_result).strip() == str(server_res.exact_result or server_res.result).strip():
                agreement = "exact"
                abs_err = 0.0
                rel_err = 0.0
            else:
                agreement = "mismatch"

    return {
        "server": server_res,
        "absolute_error": abs_err,
        "relative_error": rel_err,
        "agreement": agreement,
    }
