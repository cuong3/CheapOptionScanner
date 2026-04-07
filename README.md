# CheapOptionScanner

A local-first options research tool for screening cash-secured put opportunities. It watches your personal watchlist for red days and elevated volatility, pulls live options chains from IBKR, scores OTM puts by annualized return, and surfaces the best opportunities in a web dashboard.

**Decision-support only — no order placement.**

## Prerequisites

- Python 3.12+
- Node.js 20+
- Docker & Docker Compose (for IB Gateway)
- [Alpaca](https://alpaca.markets/) account (free tier works — uses IEX feed)
- [Interactive Brokers](https://www.interactivebrokers.com/) account (paper or live)

## Quick Start

### 1. Clone and configure

```bash
git clone <repo-url> && cd CheapOptionScanner
cp .env.example .env
```

Edit `.env` with your credentials:

```bash
ALPACA_API_KEY=your_key
ALPACA_SECRET_KEY=your_secret
IBKR_USER=your_username
IBKR_PASS=your_password
```

### 2. Run with Docker Compose (recommended)

```bash
docker compose up --build
```

This starts:
- **IB Gateway** on ports 4001/4002 (auto-login via IBC)
- **App** on [http://localhost:8080](http://localhost:8080)

### 3. Run locally (development)

**Backend:**

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8080 --reload
```

**Frontend (separate terminal):**

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:5173` and proxies `/api/*` to the backend at `localhost:8080`.

## Usage

### 1. Add symbols to your watchlist

Go to the **Watchlist** tab and add ticker symbols with optional parameters:

| Field | Description |
|-------|-------------|
| Symbol | Ticker (e.g., AAPL, MSFT, QQQ) |
| Target $ | Max strike price you'd accept assignment at |
| Max Alloc | Max cash you'd tie up for this position |
| Tags | Comma-separated labels (e.g., tech, etf, dividend) |

### 2. Run a scan

Click **Scan Now** on the Dashboard. The scan:

1. Pulls 1 year of daily bars from Alpaca for each active watchlist symbol
2. Computes day change %, HV30 (30-day historical volatility), and HV rank (percentile)
3. Triggers signals when: day change ≤ -2% (red day), HV rank ≥ 70 (vol spike), or both
4. For triggered symbols, connects to IB Gateway and pulls OTM put chains (14-56 DTE)
5. Filters for liquidity (OI ≥ 50, bid > 0, spread ≤ 30%)
6. Scores each opportunity 0-10 based on annualized return, delta, vol rank, and day drop

### 3. Review opportunities

- **Dashboard** — Top opportunities sorted by score with stat cards
- **Symbol Detail** — Click any row to see price chart, HV gauge, full options chain, and your notes
- **Score badges** — Green (7+) = attractive, Yellow (4-6) = moderate, Red (0-3) = weak

## Scoring Formula

| Component | Weight | Logic |
|-----------|--------|-------|
| Annual Return | 40% | Higher annualized premium = better. 20%+ → max score |
| Delta Sweet Spot | 30% | Prefers delta near -0.175 (between -0.15 and -0.20) |
| HV Rank | 20% | Higher vol rank = selling premium at elevated prices |
| Day Drop | 10% | Bigger red day = more fear premium captured |

## Signal Thresholds

| Signal | Condition | Default |
|--------|-----------|---------|
| Red Day | Day change % ≤ threshold | -2.0% |
| HV Spike | HV rank ≥ threshold | 70th percentile |
| Both | Both conditions met simultaneously | — |

## API Endpoints

```
GET    /api/health                    → Health check
GET    /api/watchlist                 → List watchlist
POST   /api/watchlist                 → Add symbol
PUT    /api/watchlist/{symbol}        → Update symbol
DELETE /api/watchlist/{symbol}        → Remove symbol
POST   /api/scan                     → Trigger scan
GET    /api/scan/status              → Scan status
GET    /api/signals?date=YYYY-MM-DD  → Signals for date
GET    /api/opportunities?date=...   → Opportunities for date
GET    /api/opportunities/{symbol}   → Opportunities by symbol
GET    /api/history/{symbol}         → Price + vol history
```

## Project Structure

```
├── backend/
│   ├── main.py              # FastAPI app, CORS, static serving
│   ├── db.py                # SQLite + WAL mode, auto-migration
│   ├── models.py            # Pydantic request/response models
│   ├── scanner/
│   │   ├── signals.py       # Alpaca bars, HV calc, signal triggers
│   │   ├── options.py       # IBKR put chain pulls via ib_insync
│   │   └── scoring.py       # Composite scoring formula
│   └── routers/
│       ├── watchlist.py     # CRUD endpoints
│       ├── scan.py          # Scan trigger + status
│       └── opportunities.py # Data query endpoints
├── frontend/
│   ├── src/
│   │   ├── pages/           # Dashboard, SymbolDetail, Watchlist
│   │   ├── components/      # OpportunityTable, Charts, ScoreBadge
│   │   └── api.js           # Fetch wrapper for all endpoints
│   └── ...                  # Vite, Tailwind, PostCSS config
├── docker-compose.yml       # IB Gateway + app services
├── Dockerfile               # Multi-stage build
└── .env.example             # Environment template
```

## Notes

- **Alpaca free tier** uses IEX feed with 15-min delayed quotes. Fine for end-of-day screening.
- **IB Gateway** must be running for options data. Signal scanning works without it (partial results).
- **SQLite** stores everything in `./data/scanner.db`. The `data/` directory is gitignored.
- **IB Gateway auto-auth** is handled by IBC inside the Docker container — no manual login needed.
- Set `TRADING_MODE=paper` in `.env` for paper trading, `live` for real data.
