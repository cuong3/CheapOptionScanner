import asyncio
import logging
import os
import time
from datetime import datetime, timedelta

from db import get_connection

logger = logging.getLogger(__name__)

IB_HOST = os.getenv("IB_GATEWAY_HOST", "localhost")
IB_PORT = int(os.getenv("IB_GATEWAY_PORT", "4001"))

MIN_DTE = 14
MAX_DTE = 56
MIN_OPEN_INTEREST = 50
MAX_SPREAD_RATIO = 0.30


def scan_options_for_signals(signals: list[dict]) -> list[dict]:
    """Connect to IB Gateway and pull put chains for triggered signals."""
    from ib_insync import IB, Stock, Option

    ib = IB()
    try:
        ib.connect(IB_HOST, IB_PORT, clientId=1, timeout=10)
    except Exception as e:
        logger.error(f"Cannot connect to IB Gateway: {e}")
        return []

    conn = get_connection()
    all_opportunities = []

    try:
        for sig in signals:
            symbol = sig["symbol"]
            try:
                opportunities = _scan_symbol(ib, conn, sig)
                all_opportunities.extend(opportunities)
                time.sleep(0.5)  # rate limit between symbols
            except Exception as e:
                logger.error(f"Error scanning options for {symbol}: {e}")
    finally:
        ib.disconnect()

    return all_opportunities


def _scan_symbol(ib, conn, sig: dict) -> list[dict]:
    from ib_insync import Stock, Option

    symbol = sig["symbol"]
    signal_id = sig["signal_id"]
    current_price = sig["price"]
    target_price = sig.get("target_price")

    stock = Stock(symbol, "SMART", "USD")
    ib.qualifyContracts(stock)

    # Get option chain parameters
    chains = ib.reqSecDefOptParams(stock.symbol, "", stock.secType, stock.conId)
    if not chains:
        logger.warning(f"No option chains for {symbol}")
        return []

    # Use SMART exchange chain
    chain = next((c for c in chains if c.exchange == "SMART"), chains[0])

    today = datetime.now().date()
    min_exp = today + timedelta(days=MIN_DTE)
    max_exp = today + timedelta(days=MAX_DTE)

    valid_expirations = [
        exp
        for exp in sorted(chain.expirations)
        if min_exp <= datetime.strptime(exp, "%Y%m%d").date() <= max_exp
    ]

    opportunities = []

    for exp_str in valid_expirations:
        exp_date = datetime.strptime(exp_str, "%Y%m%d").date()
        days_to_exp = (exp_date - today).days

        # Filter OTM puts
        strikes = [s for s in sorted(chain.strikes) if s < current_price]
        if target_price:
            strikes = [s for s in strikes if s <= target_price]

        # Limit to reasonable range (within 15% of current price)
        min_strike = current_price * 0.85
        strikes = [s for s in strikes if s >= min_strike]

        if not strikes:
            continue

        contracts = [
            Option(symbol, exp_str, strike, "P", "SMART") for strike in strikes
        ]
        ib.qualifyContracts(*contracts)
        time.sleep(0.2)

        for contract in contracts:
            if not contract.conId:
                continue

            ticker = ib.reqMktData(contract, genericTickList="", snapshot=True)
            ib.sleep(1)

            bid = ticker.bid if ticker.bid and ticker.bid > 0 else None
            ask = ticker.ask if ticker.ask and ticker.ask > 0 else None

            if bid is None or bid == 0:
                ib.cancelMktData(contract)
                continue

            mid = (bid + ask) / 2 if ask else bid

            # Spread filter
            if ask and mid > 0 and (ask - bid) / mid > MAX_SPREAD_RATIO:
                ib.cancelMktData(contract)
                continue

            delta = ticker.modelGreeks.delta if ticker.modelGreeks else None
            iv = ticker.modelGreeks.impliedVol if ticker.modelGreeks else None
            oi = ticker.callOpenInterest if hasattr(ticker, "putOpenInterest") else None

            # Try to get open interest from generic ticks
            if oi is None or oi < 0:
                oi = 0

            if oi < MIN_OPEN_INTEREST and oi != 0:
                ib.cancelMktData(contract)
                continue

            strike = contract.strike
            collateral_required = strike * 100
            premium_received = mid * 100
            annual_return_pct = (mid / strike) * (365 / days_to_exp) * 100

            opp = {
                "signal_id": signal_id,
                "symbol": symbol,
                "expiration": exp_date.isoformat(),
                "strike": strike,
                "bid": round(bid, 2) if bid else None,
                "ask": round(ask, 2) if ask else None,
                "mid": round(mid, 2),
                "delta": round(delta, 4) if delta else None,
                "iv": round(iv, 4) if iv else None,
                "open_interest": oi,
                "volume": int(ticker.volume) if ticker.volume and ticker.volume >= 0 else 0,
                "annual_return_pct": round(annual_return_pct, 2),
                "days_to_exp": days_to_exp,
                "collateral_required": collateral_required,
                "premium_received": round(premium_received, 2),
            }
            opportunities.append(opp)
            ib.cancelMktData(contract)

    return opportunities
