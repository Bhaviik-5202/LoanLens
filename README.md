# LoanLens — Loan Default Prediction & Credit Risk Intelligence

> **Academic Project Notice:** LoanLens is an educational demonstration of credit risk modeling on public Kaggle data. Risk scores and model classifications are statistical outputs for educational, evaluative, and simulation purposes only — they do not constitute actual commercial lending decisions or professional financial advice.

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org)
[![Flask](https://img.shields.io/badge/Flask-2.2%2B-000000?style=flat-square&logo=flask&logoColor=white)](https://flask.palletsprojects.com)
[![scikit-learn](https://img.shields.io/badge/scikit--learn-1.6.1-F7931E?style=flat-square&logo=scikit-learn&logoColor=white)](https://scikit-learn.org)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=flat-square&logo=docker&logoColor=white)](https://www.docker.com)
[![Vercel](https://img.shields.io/badge/Vercel-Ready-000000?style=flat-square&logo=vercel&logoColor=white)](https://vercel.com)
[![Render](https://img.shields.io/badge/Deployed-Render-46E3B7?style=flat-square&logo=render&logoColor=white)](https://render.com)

**LoanLens** is an end-to-end Machine Learning web application that evaluates consumer loan default risk across **255,347 historical lending records**. It pairs a calibrated **L2-Regularized Logistic Regression** inference engine with an interactive **3D introduction page**, a dual-theme (**Light / Dark**) institutional credit risk workbench, multi-model benchmarking, stress-test simulation, and exploratory data analysis.

**Live Demo:** [https://loanlens-hynm.onrender.com](https://loanlens-hynm.onrender.com)

---

## Table of Contents

1. [Architecture](#1-architecture)
2. [Key Features](#2-key-features)
3. [Frontend Pages & Routes](#3-frontend-pages--routes)
4. [Machine Learning Models & Evaluation](#4-machine-learning-models--evaluation)
5. [Dataset & Preprocessing](#5-dataset--preprocessing)
6. [Risk Scoring & Mathematical Methodology](#6-risk-scoring--mathematical-methodology)
7. [API Endpoints & Examples](#7-api-endpoints--examples)
8. [Project Structure](#8-project-structure)
9. [Environment Variables](#9-environment-variables)
10. [Local Development Setup](#10-local-development-setup)
11. [Deployment](#11-deployment)
12. [Tech Stack](#12-tech-stack)

---

## 1. Architecture

LoanLens uses a decoupled two-tier architecture managed automatically by Express during local and Docker runs:

- **Web & Presentation Layer**: Express.js (Node.js / TypeScript) serving server-side rendered (SSR) EJS views, a self-contained HTML5 Canvas 3D introduction engine (`public/js/intro3d.js`), dual-theme CSS design system (`public/css/app.css`, `public/css/intro.css`), and interactive Chart.js visualizations.
- **ML Inference Engine**: Python Flask API loading pre-trained `scikit-learn==1.6.1` pipelines and serialized `.pkl` models once into memory at startup.
- **Automatic Process Management**: When `VERCEL` is not set, Express checks `FLASK_BACKEND_URL/api/health` and automatically spawns `flask_backend/app.py` using the first available Python executable (`PYTHON_PATH` → local `.venv` → system `python`/`python3`).

```text
Browser Client
      │
      │ HTTP :3000  (UI + proxied /api/*)
      ▼
Express.js (TypeScript) ────── EJS SSR Pages, 3D Intro & Static Assets
      │
      │ /api/predict
      │ /api/models
      │ /api/data/insights
      ▼
Flask ML Engine ────────────── HTTP :5001 (Internal API only)
      │
      ▼
Scikit-Learn Artifacts
  ├── artifacts/preprocessing/preprocessor.pkl
  ├── artifacts/models/logistic_regression.pkl   <-- Production Model
  ├── artifacts/models/knn.pkl
  ├── artifacts/models/naive_bayes.pkl
  └── artifacts/models/decision_tree.pkl
```

---

## 2. Key Features

| Feature | Description |
|---|---|
| **Interactive 3D Introduction Page (`/`)** | Full-screen landing experience powered by a zero-dependency HTML5 Canvas 3D engine (`intro3d.js`) with drag-to-orbit inertia, mouse parallax, floating 3D-projected telemetry pills, and **3 switchable modes**: *Scoring Core*, *Decision Plane*, and *Pipeline*. |
| **Dual-Theme Institutional UI** | Restrained monochrome Light (`#F6F7F8`) and Obsidian Dark (`#09090B`) workbench with sticky glass topbar, responsive slide-over mobile drawer, `prefers-color-scheme` detection, `localStorage` persistence, and **live theme re-rendering** for all Chart.js, SVG, and 3D canvas visuals. |
| **Borrower Risk Assessment (`/assess`)** | Split underwriting desk with 16 validated borrower inputs, sample presets (*Prime*, *Moderate*, *Subprime*), a **sticky Derived Ratios panel** (amortized monthly payment, total interest, Loan-to-Income, Payment-to-Income, credit band), horizontal probability threshold gauge, and signed factor attribution. |
| **Sensitivity Simulator (`/simulator`)** | Real-time what-if stress testing with sliders, one-click shock buttons (`Baseline`, `+4% APR`, `Income -20%`, `Score -80`, `DTI +0.15`), linear threshold scale (28% / 50%), live delta tracking, and payment/LTI readouts. |
| **Model Comparison Matrix (`/model/comparison`)** | Right-aligned benchmark matrix with inline Recall and ROC-AUC spark bars, interactive ROC Curve and F1 comparison charts, and a first-principles **Scratch NumPy vs. Scikit-Learn** convergence audit table. |
| **Model Specifications (`/model/details`)** | Underline tab switcher across all 4 estimators with KPI strip, hyperparameter sheet, axis-labeled 2×2 confusion matrix (`Actual` vs. `Predicted`), and diverging feature weight chart. |
| **Data Insights & EDA (`/data/insights`)** | Target imbalance proportion bar, Pearson correlation chart, categorical distribution charts, numerical summary table with mean-position range bars, and a **tabbed Diagnostic Plots viewer** (*EDA*, *Evaluation*, *Distributions*) displaying pre-rendered training plots. |
| **Assessment History (`/predictions`)** | Searchable, filterable, sortable session ledger with live filtered KPI summary strip, pagination range readout, and client-side **Export CSV**. |

---

## 3. Frontend Pages & Routes

| Route | Page | Description |
|---|---|---|
| `/` | 3D Introduction | Interactive 3D landing page with module links and *Enter Website* CTA |
| `/overview`, `/dashboard` | Credit Risk Overview | Executive KPI strip, assessment trend, 4-model ROC-AUC bars, risk mix, recent ledger |
| `/assess`, `/predict` | Borrower Assessment | 16-feature underwriting form, live derived ratios, and explainable risk score output |
| `/model/context` | Model Context | Problem formulation, 80/20 stratified split bar, preprocessing spec, and feature dictionary |
| `/model/comparison`, `/model/analytics` | Model Comparison | Full benchmark matrix, ROC/F1 charts, and Scratch vs. Sklearn audit |
| `/model/details?model=<id>` | Model Details | Hyperparameters, 2×2 confusion matrix, and feature importance weights per estimator |
| `/data/insights`, `/dataset/explorer` | Data Insights | Dataset profiling, correlations, numerical bounds, and notebook plot gallery |
| `/simulator` | Sensitivity Simulator | Real-time parameter perturbation and shock scenario stress tester |
| `/predictions` | Assessment History | Filterable session prediction ledger with CSV export |

---

## 4. Machine Learning Models & Evaluation

Evaluated on **51,070 stratified holdout test records** (from 255,347 total loans; 11.61% default rate) alongside 5-fold stratified cross-validation:

| Model ID | Algorithm | Accuracy | Precision | Recall | F1-Score | ROC-AUC | PR-AUC | 5-Fold CV AUC | Status |
|---|---|---|---|---|---|---|---|---|---|
| **logistic-regression** | L2 Logistic Regression (`C=0.1`, `balanced`) | 67.64% | 21.96% | **69.95%** | **0.3342** | **0.7532** | **0.3104** | **0.7426 ± 0.0063** | Production |
| **naive-bayes** | Gaussian Naive Bayes (`var_smoothing=1e-5`) | 88.49% | 60.80% | 2.56% | 0.0492 | 0.7499 | 0.3070 | 0.7396 ± 0.0044 | Benchmark |
| **decision-tree** | Decision Tree (`entropy`, `max_depth=6`) | 88.49% | 58.88% | 3.02% | 0.0574 | 0.7254 | 0.2836 | 0.7036 ± 0.0057 | Benchmark |
| **knn** | Distance-Weighted KNN (`n_neighbors=25`) | 88.51% | 54.55% | 0.70% | 0.0137 | 0.6927 | 0.2494 | 0.6753 ± 0.0068 | Benchmark |
| *scratch-logistic* | Mini-Batch Gradient Descent (Pure NumPy) | 88.52% | — | 3.44% | — | 0.7530 | — | — | Reference Audit |

### Why Logistic Regression Was Selected

1. **Highest Ranking Discrimination (0.7532 ROC-AUC)**: Outperforms tree, distance, and Naive Bayes baselines across thresholds.
2. **Superior Default Recall (69.95%)**: With `class_weight='balanced'`, the model captures **4,149 of 5,931** test defaults instead of collapsing to the majority non-default class.
3. **Full Auditability**: Standardized log-odds coefficients directly power per-borrower factor attribution.
4. **First-Principles Verification**: Matches the pure-NumPy unweighted scratch implementation within **0.0001 ROC-AUC** (`r = 0.9946` weight correlation).

---

## 5. Dataset & Preprocessing

| Property | Value |
|---|---|
| **Source** | Kaggle — `nikhil1e9/loan-default` |
| **Total Observations** | 255,347 clean consumer credit records (204,277 train / 51,070 test) |
| **Missing / Duplicate Rows** | 0 / 0 |
| **Class Distribution** | Non-Default: 225,694 (88.39%) \| Default: 29,653 (11.61%) |
| **Raw Input Features** | 16 (9 numerical, 7 categorical) |
| **Encoded Feature Space** | 24 continuous dimensions (`StandardScaler` + `OneHotEncoder(drop='first')`) |

- **Numerical Features (`StandardScaler`)**: `Age`, `Income`, `LoanAmount`, `CreditScore`, `MonthsEmployed`, `NumCreditLines`, `InterestRate`, `LoanTerm`, `DTIRatio`.
- **Categorical Features (`OneHotEncoder(drop='first')`)**: `Education`, `EmploymentType`, `MaritalStatus`, `HasMortgage`, `HasDependents`, `LoanPurpose`, `HasCoSigner`.

---

## 6. Risk Scoring & Mathematical Methodology

### Step 1 — Calibrated Default Probability

The Logistic Regression estimator computes default probability through the sigmoid link:

$$P(\text{Default}=1 \mid X) = \sigma(w^T X + b) = \frac{1}{1 + e^{-(w^T X + b)}}$$

### Step 2 — Institutional Risk Score (0–100)

Higher scores indicate stronger creditworthiness and lower default risk:

$$\text{RiskScore} = \text{round}\Big((1.0 - P(\text{Default})) \times 100\Big) \in [0, 100]$$

### Thresholds (`flask_backend/app.py`)

| Default Probability | Risk Score | Risk Level | Model Classification |
|---|---|---|---|
| `< 0.28` | `73 – 100` | Low | No Default (`0`) |
| `0.28 – 0.4999` | `51 – 72` | Medium | No Default (`0`) |
| `>= 0.50` | `0 – 50` | High | Default (`1`) |

---

## 7. API Endpoints & Examples

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Service health check and active model name |
| `POST` | `/api/predict` | Full 16-feature loan default risk inference |
| `POST` | `/api/simulate` | Instant parameter sensitivity simulation |
| `GET` | `/api/models` | Metadata and metrics for all 4 benchmark models |
| `GET` | `/api/models/comparison` | Full comparison matrix, CV stats, and ROC curves |
| `GET` | `/api/models/:modelId` | Hyperparameters, confusion matrix, and feature weights |
| `GET` | `/api/data/insights` | EDA distributions, correlations, and summary stats |

### Example: `POST /api/predict`

```bash
curl -X POST http://localhost:3000/api/predict \
  -H "Content-Type: application/json" \
  -d '{
    "Age": 42,
    "Income": 115000,
    "LoanAmount": 25000,
    "CreditScore": 780,
    "MonthsEmployed": 64,
    "NumCreditLines": 3,
    "InterestRate": 6.8,
    "LoanTerm": 36,
    "DTIRatio": 0.22,
    "Education": "Master'\''s",
    "EmploymentType": "Full-time",
    "MaritalStatus": "Married",
    "HasMortgage": "Yes",
    "HasDependents": "No",
    "LoanPurpose": "Home",
    "HasCoSigner": "No"
  }'
```

**Sample Response (`200 OK`):**

```json
{
  "success": true,
  "prediction": 0,
  "label": "No Default",
  "probability": 0.1148,
  "confidence": 0.8852,
  "risk_score": 89,
  "risk_level": "Low",
  "model_used": "Logistic Regression"
}
```

---

## 8. Project Structure

```text
LoanLens App/
├── api/
│   └── index.ts                          # Vercel serverless Express entrypoint
├── artifacts/
│   ├── metadata/                         # model_context.json, selected_model.json, feature_metadata.json
│   ├── metrics/                          # evaluation_results.json, model_comparison.json, dataset_insights.json
│   ├── models/                           # Serialized scikit-learn 1.6.1 models (.pkl)
│   └── preprocessing/
│       └── preprocessor.pkl              # Fitted ColumnTransformer pipeline
├── data/
│   ├── Loan_Default.csv                  # Kaggle source dataset (255,347 records)
│   └── metadata.json                     # Schema definitions
├── flask_backend/
│   ├── app.py                            # Flask ML microservice
│   └── requirements.txt                  # Python dependencies (pinned scikit-learn==1.6.1)
├── notebooks/
│   ├── Loan_Default_Prediction.ipynb     # EDA, modeling & evaluation notebook
│   └── Loan_Default_Prediction.pdf       # Exported notebook report
├── public/
│   ├── artifacts/plots/                  # Pre-rendered matplotlib diagnostic plots
│   ├── css/
│   │   ├── app.css                       # Dual-theme institutional design system
│   │   └── intro.css                     # 3D introduction page styles
│   └── js/
│       ├── app.js                        # Theme manager, mobile drawer, live API status
│       ├── charts.js                     # Theme-reactive SVG trend chart
│       ├── history.js                    # Filtering, pagination & CSV export
│       ├── intro3d.js                    # Self-contained HTML5 Canvas 3D engine
│       ├── predict.js                    # Live ratios, validation & attribution UI
│       └── simulator.js                  # Real-time slider & shock stress-tester
├── scripts/
│   └── build_artifacts.py                # Automated training & artifact export
├── src/
│   ├── lib/                              # Constants, icons, metricsData, mlService, store
│   ├── services/                         # predictionService, modelService, analyticsService
│   └── types/                            # TypeScript interfaces
├── views/
│   ├── components/                       # model_card.ejs, risk_result_card.ejs
│   ├── pages/                            # intro, dashboard, predict, simulator, history, model_*, data_insights
│   ├── partials/                         # header.ejs, footer.ejs
│   └── 404.ejs
├── Dockerfile                            # Unified Node.js 20 + Python 3.11 container
├── render.yaml                           # Render deployment blueprint
├── vercel.json                           # Vercel routing & build configuration
├── .env.example
├── package.json
├── server.ts                             # Express server, routes & Flask process manager
└── tsconfig.json
```

---

## 9. Environment Variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | Express web server port | `3000` |
| `HOST` | Express bind address | `0.0.0.0` |
| `NODE_ENV` | Runtime environment | `development` |
| `USE_REMOTE_BACKEND` | Proxy ML requests to Flask backend | `true` |
| `FLASK_BACKEND_URL` | Flask service URL | `http://127.0.0.1:5001` |
| `FLASK_PORT` | Flask listening port | `5001` |
| `FLASK_HOST` | Flask bind host | `127.0.0.1` |
| `ALLOWED_ORIGINS` | CORS allowed origins for Flask `/api/*` | `*` |
| `PYTHON_PATH` | Optional explicit path to Python executable for spawning Flask | Auto-detected (`.venv` → `python`/`python3`) |
| `VERCEL` | Automatically set on Vercel (disables spawning Flask & `app.listen`) | Unset locally |

---

## 10. Local Development Setup

### Prerequisites

- **Node.js** `>= 18.0.0` and **npm** `>= 9.0.0`
- **Python 3.11** (recommended to match `scikit-learn==1.6.1` serialized `.pkl` artifacts; newer Python/scikit-learn versions such as 3.14+/1.9 may fail to unpickle `preprocessor.pkl`)

### Step 1 — Install Dependencies

```bash
git clone https://github.com/Bhaviik-5202/LoanLens.git
cd LoanLens

# Node.js dependencies
npm install

# Create a local Python 3.11 virtual environment (.venv)
python3.11 -m venv .venv
# Or with Conda:
# conda create -p .\.venv python=3.11 -y

# Activate and install Python ML dependencies
# Windows (venv):   .venv\Scripts\activate
# Windows (conda):  conda activate .\.venv
# macOS / Linux:    source .venv/bin/activate
pip install -r flask_backend/requirements.txt
```

> **Automatic Python Detection:** On startup, [server.ts](server.ts) automatically checks `PYTHON_PATH`, then `.venv\Scripts\python.exe` / `.venv\python.exe` (Windows) or `.venv/bin/python` (Unix), before falling back to system `python`/`python3`.

### Step 2 — Run the Application

```bash
# Development server
npm run dev

# Or build and run compiled output
npm run build
npm start
```

> **Open `http://localhost:3000`** in your browser. Port `5001` (`http://127.0.0.1:5001`) is only the internal Python Flask API and returns `404` for `/`.

### NPM Scripts

| Script | Command | Description |
|---|---|---|
| `npm run dev` | `tsx server.ts` | Start full-stack dev server |
| `npm run build` | `tsc` | Compile `server.ts`, `src/`, and `api/` into `dist/` |
| `npm start` | `node dist/server.js` | Run compiled server |
| `npm run lint` | `tsc --noEmit` | Type-check without emitting files |

---

## 11. Deployment

### Option A — Unified Docker Container (Recommended)

```bash
docker build -t loanlens .
docker run -p 3000:3000 \
  -e NODE_ENV=production \
  -e PORT=3000 \
  -e USE_REMOTE_BACKEND=true \
  loanlens
```

### Option B — Render (Docker Blueprint)

1. Connect the repository to Render.
2. Render automatically detects `render.yaml` and builds using `Dockerfile`.
3. Health check endpoint: `/api/health`.

### Option C — Vercel (Serverless Web Layer)

`vercel.json` and `api/index.ts` configure Express to run as a serverless function with static assets served from `public/`. When `VERCEL` is set, Express skips spawning local Flask and falls back to `FLASK_BACKEND_URL` (if configured to a remote Flask host) or the embedded metrics/JS inference layer.

---

## 12. Tech Stack

| Layer | Technology | Version / Notes |
|---|---|---|
| **Web Server** | Express.js | `4.21+` |
| **Language (Web)** | TypeScript | `5.7+` |
| **Templating** | EJS (SSR) | `3.1+` |
| **Styling & Theme** | Vanilla CSS3 | Custom dual-theme design system (Light / Dark) |
| **3D Graphics** | HTML5 Canvas 2D | Custom zero-dependency 3D projection engine (`intro3d.js`) |
| **Charts** | Chart.js + Inline SVG | `4.4.1`, live theme-reactive |
| **ML API** | Python Flask + Flask-CORS | `2.2+` / `4.0+` |
| **ML & Data** | scikit-learn, pandas, NumPy, SciPy, joblib | `scikit-learn==1.6.1` |
| **Deployment** | Docker, Render, Vercel | `python:3.11-slim` + Node.js 20 |

---

## License & Credits

- **Author**: Bhavik Parmar
- **Academic Context**: Machine Learning (CSE Sem-5) Credit Risk Assessment Project
- **Dataset**: Kaggle — `nikhil1e9/loan-default`
