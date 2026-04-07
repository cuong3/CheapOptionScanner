import json
import logging
import os
from datetime import datetime

import numpy as np

from db import get_connection

logger = logging.getLogger(__name__)

RED_DAY_THRESHOLD = -2.0
HV_SPIKE_THRESHOLD = 70.0


def fetch_bars_alpaca(symbol: str, limit: int = 252) -> list[dict]:
    """Fetch daily bars from Alpaca. Returns list of {date, open, high, low, close, volume}."""
    from alpaca.data.historical import StockHistoricalDataClient
    from alpaca.data.requests import StockBarsRequest
    from alpaca.data.timeframe import TimeFrame

    client = StockHistoricalDataClient(
        api_key=os.getenv("ALPACA_API_KEY"),
        secret_key=os.getenv("ALPACA_SECRET_KEY"),
    )
    request = StockBarsRequest(
        symbol_or_symbols=symbol,
        timeframe=TimeFrame.Day,
        limit=limit,
        feed="iex",
    )
    barset = client.get_stock_bars(request)
    bars = barset[symbol]
    return [
        {
            "date": bar.timestamp.strftime("%Y-%m-%d"),
            "open": float(bar.open),
            "high": float(bar.high),
            "low": float(bar.low),
            "close": float(bar.close),
            "volume": int(bar.volume),
        }
        for bar in bars
    ]


def compute_signals(bars: list[dict]) -> dict:
    """Compute day change, week change, HV30, and HV rank from daily bars."""
    if len(bars) < 31:
        return None

    closes = np.array([b["close"] for b in bars])
    log_returns = np.diff(np.log(closes))

    # Day change
    day_change_pct = (closes[-1] - closes[-2]) / closes[-2] * 100

    # Week change (5 trading days)
    week_change_pct = None
    if len(closes) >= 6:
        week_change_pct = (closes[-1] - closes[-6]) / closes[-6] * 100

    # 30-day historical volatility (annualized)
    hv_30 = float(np.std(log_returns[-30:]) * np.sqrt(252) * 100)

    # HV rank: percentile of current HV30 vs rolling HV30 over the past year
    rolling_hvs = []
    for i in range(30, len(log_returns)):
        window = log_returns[i - 30 : i]
        rolling_hvs.append(float(np.std(window) * np.sqrt(252) * 100))

    if rolling_hvs:
        hv_rank = float(
            np.sum(np.array(rolling_hvs) <= hv_30) / len(rolling_hvs) * 100
        )
    else:
        hv_rank = 50.0

    return {
        "price": closes[-1],
        "day_change_pct": round(day_change_pct, 2),
        "week_change_pct": round(week_change_pct, 2) if week_change_pct is not None else None,
        "hv_30": round(hv_30, 2),
        "hv_rank": round(hv_rank, 1),
    }


def determine_signal_type(day_change_pct: float, hv_rank: float) -> str | None:
    red_day = day_change_pct <= RED_DAY_THRESHOLD
    hv_spike = hv_rank >= HV_SPIKE_THRESHOLD
    if red_day and hv_spike:
        return "both"
    if red_day:
        return "red_day"
    if hv_spike:
        return "hv_spike"
    return None


def scan_signals() -> list[dict]:
    """Run signal scan for all active watchlist symbols. Returns list of triggered signals."""
    conn = get_connection()
    rows = conn.execute(
        "SELECT symbol, target_price FROM watchlist WHERE active = 1"
    ).fetchall()

    triggered = []

    for row in rows:
        symbol = row["symbol"]
        try:
            bars = fetch_bars_alpaca(symbol)
            signals = compute_signals(bars)
            if signals is None:
                logger.warning(f"Not enough data for {symbol}")
                continue

            # Store to iv_history
            today = datetime.utcnow().strftime("%Y-%m-%d")
            conn.execute(
                """INSERT OR REPLACE INTO iv_history (symbol, date, hv_30)
                   VALUES (?, ?, ?)""",
                (symbol, today, signals["hv_30"]),
            )
            conn.commit()

            signal_type = determine_signal_type(
                signals["day_change_pct"], signals["hv_rank"]
            )
            if signal_type:
                cursor = conn.execute(
                    """INSERT INTO signals (symbol, signal_type, price, day_change_pct, week_change_pct, hv_30, hv_rank)
                       VALUES (?, ?, ?, ?, ?, ?, ?)""",
                    (
                        symbol,
                        signal_type,
                        signals["price"],
                        signals["day_change_pct"],
                        signals["week_change_pct"],
                        signals["hv_30"],
                        signals["hv_rank"],
                    ),
                )
                conn.commit()
                triggered.append(
                    {
                        "signal_id": cursor.lastrowid,
                        "symbol": symbol,
                        "target_price": row["target_price"],
                        **signals,
                        "signal_type": signal_type,
                    }
                )
                logger.info(f"Signal triggered for {symbol}: {signal_type}")
            else:
                logger.info(f"No signal for {symbol}")

        except Exception as e:
            logger.error(f"Error scanning {symbol}: {e}")

    return triggered
