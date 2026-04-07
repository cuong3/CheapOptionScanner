import json
from datetime import datetime

from fastapi import APIRouter, HTTPException

from db import get_connection
from models import WatchlistItem, WatchlistUpdate, WatchlistResponse

router = APIRouter(tags=["watchlist"])


def _row_to_response(row) -> WatchlistResponse:
    return WatchlistResponse(
        symbol=row["symbol"],
        target_price=row["target_price"],
        max_allocation=row["max_allocation"],
        tags=json.loads(row["tags"]) if row["tags"] else [],
        active=bool(row["active"]),
        notes=row["notes"] or "",
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


@router.get("/watchlist", response_model=list[WatchlistResponse])
def list_watchlist():
    conn = get_connection()
    rows = conn.execute("SELECT * FROM watchlist ORDER BY symbol").fetchall()
    return [_row_to_response(r) for r in rows]


@router.post("/watchlist", response_model=WatchlistResponse, status_code=201)
def add_watchlist(item: WatchlistItem):
    conn = get_connection()
    symbol = item.symbol.upper().strip()
    existing = conn.execute(
        "SELECT 1 FROM watchlist WHERE symbol = ?", (symbol,)
    ).fetchone()
    if existing:
        raise HTTPException(400, f"{symbol} already in watchlist")
    now = datetime.utcnow().isoformat(timespec="seconds")
    conn.execute(
        """INSERT INTO watchlist (symbol, target_price, max_allocation, tags, active, notes, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
        (
            symbol,
            item.target_price,
            item.max_allocation,
            json.dumps(item.tags),
            int(item.active),
            item.notes,
            now,
            now,
        ),
    )
    conn.commit()
    row = conn.execute(
        "SELECT * FROM watchlist WHERE symbol = ?", (symbol,)
    ).fetchone()
    return _row_to_response(row)


@router.put("/watchlist/{symbol}", response_model=WatchlistResponse)
def update_watchlist(symbol: str, update: WatchlistUpdate):
    conn = get_connection()
    symbol = symbol.upper().strip()
    existing = conn.execute(
        "SELECT * FROM watchlist WHERE symbol = ?", (symbol,)
    ).fetchone()
    if not existing:
        raise HTTPException(404, f"{symbol} not found")

    fields = []
    values = []
    if update.target_price is not None:
        fields.append("target_price = ?")
        values.append(update.target_price)
    if update.max_allocation is not None:
        fields.append("max_allocation = ?")
        values.append(update.max_allocation)
    if update.tags is not None:
        fields.append("tags = ?")
        values.append(json.dumps(update.tags))
    if update.active is not None:
        fields.append("active = ?")
        values.append(int(update.active))
    if update.notes is not None:
        fields.append("notes = ?")
        values.append(update.notes)

    if fields:
        fields.append("updated_at = ?")
        values.append(datetime.utcnow().isoformat(timespec="seconds"))
        values.append(symbol)
        conn.execute(
            f"UPDATE watchlist SET {', '.join(fields)} WHERE symbol = ?", values
        )
        conn.commit()

    row = conn.execute(
        "SELECT * FROM watchlist WHERE symbol = ?", (symbol,)
    ).fetchone()
    return _row_to_response(row)


@router.delete("/watchlist/{symbol}")
def delete_watchlist(symbol: str):
    conn = get_connection()
    symbol = symbol.upper().strip()
    result = conn.execute("DELETE FROM watchlist WHERE symbol = ?", (symbol,))
    conn.commit()
    if result.rowcount == 0:
        raise HTTPException(404, f"{symbol} not found")
    return {"deleted": symbol}
