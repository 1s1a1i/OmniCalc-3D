# OmniCalc 3D – Universal Computational Platform

> **One Platform. Every Calculation.**

A futuristic, multi-engine computational platform combining **Next.js (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Three.js / React Three Fiber**, **Plotly.js**, **KaTeX**, and **Math.js** on the frontend with **Python**, **FastAPI**, **SymPy**, **NumPy**, **SciPy**, and **mpmath** on the backend.

## Features

- **4 Processing Modes**:
  - **Client Mode** — Instant offline browser calculation via Math.js, TypeScript, and BigInt.
  - **Server Mode** — Symbolic math, exact matrices, decompositions, statistics, and arbitrary-precision arithmetic via Python FastAPI.
  - **Auto Mode** — Automatically routes lightweight math locally and symbolic/high-precision math to Python, explaining its choice.
  - **Compare Mode** — Runs both engines side-by-side and reports agreement, absolute/relative error, execution time, and network latency.
- **Interactive Modules**: Dashboard, Basic & Scientific Calculators (memory, undo/redo, deg/rad/grad), Algebra, Matrix & Linear Algebra (CSV import/export, presets, SVD/LU/QR/RREF/AX=B), Calculus, Statistics & Probability, Numerical Methods (with convergence charts), Complex Numbers (Argand plane), Programming Calculator (Python/Java/C/JS semantics, 8/16/32/64-bit, two's complement, IEEE 754), Boolean Algebra (truth tables, SOP/POS, minterms/maxterms), Number Systems (base 2–36, ASCII/Unicode/UTF-8), Unit Converter (19 categories), 3D Geometry Studio (Three.js interactive solids), 2D/3D/Polar Graph Plotter (Plotly.js), Discrete Math, Financial Math (estimates), Number Theory, Persistent IndexedDB History, and Settings.
- **UX**: Deep-black glassmorphic UI, optional Three.js wireframe background with reduced-motion & WebGL fallback, `Ctrl+K` / `Cmd+K` Command Palette, KaTeX rendering, toast notifications, responsive mobile drawer.

## Local Setup (Windows PowerShell)

```powershell
# 1. Install frontend dependencies
npm install --legacy-peer-deps

# 2. Install Python backend dependencies
python -m pip install -r api/requirements.txt pytest httpx uvicorn

# 3. Start Python FastAPI backend (Terminal 1)
npm run api:dev

# 4. Start Next.js frontend (Terminal 2)
npm run dev
```

Open `http://localhost:3000`. In development, Next.js proxies `/api/*` to `http://127.0.0.1:8000` (configured in `next.config.ts`).

## Testing & Verification

```powershell
# TypeScript type-checking
npm run typecheck

# Client-side unit tests (Vitest)
npm test

# Python backend API tests (Pytest)
npm run test:py

# Production build
npm run build
```

## API Endpoints

- `GET /api/health` — Backend status & active engines
- `GET /api/capabilities` — Supported modules & resource limits
- `POST /api/calculate/{module}` — Unified calculation endpoint (`basic`, `scientific`, `algebra`, `matrix`, `calculus`, `statistics`, `probability`, `numerical`, `complex`, `number-theory`, etc.)
- `POST /api/graph/evaluate` — Server-side 2D/3D/polar curve & surface evaluation
- `POST /api/compare` — Server vs client numerical comparison

## Vercel Deployment

The repository includes `vercel.json` configured for Next.js + Python Serverless Functions (`api/index.py`).

1. Push the repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Leave `NEXT_PUBLIC_API_BASE_URL` empty so the frontend uses same-origin `/api/*` requests.
4. Click **Deploy**.

## Security Notes

- No unrestricted `eval` or `exec` is used on either client or server.
- All expressions pass allowlist validation, length limits, and restricted parsing.
- Matrix dimensions and integer sizes are bounded for serverless safety.
