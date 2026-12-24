import pytest
from fastapi.testclient import TestClient
from api.index import app

client = TestClient(app)


def test_health():
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_capabilities():
    r = client.get("/api/capabilities")
    assert r.status_code == 200
    assert "sympy" in r.json()["engines"]


def test_basic_arithmetic_and_trig():
    r = client.post("/api/calculate/basic", json={"expression": "2 + 3 * 4"})
    assert r.status_code == 200
    assert r.json()["result"] == 14

    r2 = client.post("/api/calculate/scientific", json={"expression": "sin(30)", "angle_mode": "deg"})
    assert r2.status_code == 200
    assert abs(float(r2.json()["result"]) - 0.5) < 1e-6


def test_algebra_roots():
    r = client.post("/api/calculate/algebra", json={"operation": "solve", "expression": "x^2 + 5*x + 6 = 0"})
    assert r.status_code == 200
    assert sorted(r.json()["result"]) == [-3, -2]


def test_calculus_derivative_and_integral():
    d = client.post("/api/calculate/calculus", json={"operation": "derivative", "expression": "x^3"})
    assert d.status_code == 200
    assert d.json()["exact_result"] == "3*x**2"

    integ = client.post("/api/calculate/calculus", json={"operation": "integral", "expression": "x^2"})
    assert integ.status_code == 200
    assert "x**3/3" in integ.json()["exact_result"]


def test_matrix_determinant_and_singular():
    r = client.post("/api/calculate/matrix", json={"operation": "determinant", "payload": {"matrixA": [[1, 2], [3, 4]]}})
    assert r.status_code == 200
    assert r.json()["result"] == -2

    sing = client.post("/api/calculate/matrix", json={"operation": "inverse", "payload": {"matrixA": [[1, 2], [2, 4]]}})
    assert sing.status_code == 200
    assert sing.json()["success"] is False
    assert "singular" in sing.json()["error"].lower()


def test_statistics_summary():
    r = client.post("/api/calculate/statistics", json={"operation": "summary", "payload": {"data": [10, 20, 30]}})
    assert r.status_code == 200
    assert r.json()["result"]["mean"] == 20


def test_number_theory():
    r = client.post("/api/calculate/number-theory", json={"operation": "totient", "payload": {"n": 12}})
    assert r.status_code == 200
    assert r.json()["result"] == 4


def test_security_blocks_forbidden_tokens():
    r = client.post("/api/calculate/basic", json={"expression": "__import__('os').system('ls')"})
    assert r.status_code == 200
    assert r.json()["success"] is False
