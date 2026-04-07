from db import get_connection


def score_opportunity(opp: dict, signal: dict) -> float:
    """
    Score 0-10. Higher = more attractive CSP.

    Components:
    - annual_return (40%): Higher annualized premium = better
    - delta_sweet_spot (30%): Prefer delta around -0.15 to -0.20
    - hv_rank (20%): Higher vol rank = selling premium at better prices
    - day_drop (10%): Bigger red day = more fear premium
    """
    annual_score = min(opp["annual_return_pct"] / 2.0, 10.0)

    delta_val = abs(opp["delta"]) if opp.get("delta") else 0.175
    delta_score = max(0, 10 - abs(delta_val - 0.175) * 100)

    hv_score = (signal.get("hv_rank") or 50) / 10.0

    day_change = abs(signal.get("day_change_pct") or 0)
    drop_score = min(day_change * 2.0, 10.0)

    return round(
        annual_score * 0.4 + delta_score * 0.3 + hv_score * 0.2 + drop_score * 0.1,
        1,
    )


def score_and_store(opportunities: list[dict], signals: list[dict]) -> list[dict]:
    """Score all opportunities and store to DB. Returns scored opportunities."""
    conn = get_connection()
    signal_map = {s["signal_id"]: s for s in signals}
    scored = []

    for opp in opportunities:
        signal = signal_map.get(opp["signal_id"], {})
        opp["score"] = score_opportunity(opp, signal)

        conn.execute(
            """INSERT INTO opportunities
               (signal_id, symbol, expiration, strike, bid, ask, mid, delta, iv,
                open_interest, volume, annual_return_pct, days_to_exp,
                collateral_required, premium_received, score)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                opp["signal_id"],
                opp["symbol"],
                opp["expiration"],
                opp["strike"],
                opp["bid"],
                opp["ask"],
                opp["mid"],
                opp["delta"],
                opp["iv"],
                opp["open_interest"],
                opp["volume"],
                opp["annual_return_pct"],
                opp["days_to_exp"],
                opp["collateral_required"],
                opp["premium_received"],
                opp["score"],
            ),
        )
        scored.append(opp)

    conn.commit()
    return scored
