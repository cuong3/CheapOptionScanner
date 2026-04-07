import json
from datetime import datetime

from fastapi import APIRouter, Query

from db import get_connection
from models import SignalResponse, OpportunityResponse, HistoryPoint

router = APIRouter(tags=["opportunities"])


@router.get("/signals", response_model=list[SignalResponse])
def get_signals(date: str | None = Query(None, description="YYYY-MM-DD")):
    conn = get_connection()
    if date:
        rows = conn.execute(
            "SELECT * FROM signals WHERE date(scanned_at) = ? ORDER BY hv_rank DESC",
            (date,),
        ).fetchall()
    else:
        rows = conn.execute(
            "SELECT * FROM signals WHERE date(scanned_at) = date('now') ORDER BY hv_rank DESC"
        ).fetchall()
    return [dict(r) for r in rows]


@router.get("/opportunities", response_model=list[OpportunityResponse])
def get_opportunities(date: str | None = Query(None, description="YYYY-MM-DD")):
    conn = get_connection()
    if date:
        rows = conn.execute(
            "SELECT * FROM opportunities WHERE date(created_at) = ? ORDER BY score DESC",
            (date,),
        ).fetchall()
    else:
        rows = conn.execute(
            "SELECT * FROM opportunities WHERE date(created_at) = date('now') ORDER BY score DESC"
        ).fetchall()
    return [dict(r) for r in rows]


@router.get("/opportunities/{symbol}", response_model=list[OpportunityResponse])
def get_opportunities_by_symbol(symbol: str):
    conn = get_connection()
    symbol = symbol.upper().strip()
    rows = conn.execute(
        """SELECT * FROM opportunities WHERE symbol = ?
           ORDER BY created_at DESC, score DESC LIMIT 100""",
        (symbol,),
    ).fetchall()
    return [dict(r) for r in rows]


@router.get("/history/{symbol}", response_model=list[HistoryPoint])
def get_history(symbol: str):
    conn = get_connection()
    symbol = symbol.upper().strip()
    rows = conn.execute(
        """SELECT date, hv_30, iv_atm FROM iv_history
           WHERE symbol = ? ORDER BY date DESC LIMIT 252""",
        (symbol,),
    ).fetchall()
    return [dict(r) for r in rows]
