from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class StepItem(BaseModel):
    title: str
    expression: Optional[str] = None
    latex: Optional[str] = None
    explanation: Optional[str] = None


class CalculationRequest(BaseModel):
    operation: str = Field(default="evaluate", max_length=64)
    expression: Optional[str] = Field(default=None, max_length=2000)
    payload: Dict[str, Any] = Field(default_factory=dict)
    precision: int = Field(default=10, ge=1, le=200)
    angle_mode: str = Field(default="deg", pattern="^(deg|rad|grad)$")


class CalculationResponse(BaseModel):
    success: bool
    module: str
    operation: str
    input: Optional[str] = None
    result: Any = None
    exact_result: Optional[str] = None
    approx_result: Optional[str] = None
    latex: Optional[str] = None
    engine: str = "sympy"
    processing_mode: str = "server"
    execution_time_ms: float = 0.0
    precision: int = 10
    steps: List[StepItem] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)
    error: Optional[str] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)


class GraphEvaluateRequest(BaseModel):
    expressions: List[str] = Field(default_factory=list, max_length=8)
    plot_type: str = Field(default="2d", pattern="^(2d|3d|polar|parametric|contour)$")
    x_min: float = -10.0
    x_max: float = 10.0
    y_min: float = -10.0
    y_max: float = 10.0
    samples: int = Field(default=200, ge=20, le=1000)
    t_min: float = 0.0
    t_max: float = 6.283185307179586
    params: Dict[str, float] = Field(default_factory=dict)


class CompareRequest(BaseModel):
    module: str = Field(max_length=64)
    operation: str = Field(default="evaluate", max_length=64)
    expression: Optional[str] = Field(default=None, max_length=2000)
    payload: Dict[str, Any] = Field(default_factory=dict)
    precision: int = Field(default=10, ge=1, le=100)
    angle_mode: str = Field(default="deg", pattern="^(deg|rad|grad)$")
    client_result: Any = None
