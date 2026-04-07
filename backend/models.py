from pydantic import BaseModel


class WatchlistItem(BaseModel):
    symbol: str
    target_price: float | None = None
    max_allocation: float | None = None
    tags: list[str] = []
    active: bool = True
    notes: str = ""


class WatchlistUpdate(BaseModel):
    target_price: float | None = None
    max_allocation: float | None = None
    tags: list[str] | None = None
    active: bool | None = None
    notes: str | None = None


class WatchlistResponse(BaseModel):
    symbol: str
    target_price: float | None
    max_allocation: float | None
    tags: list[str]
    active: bool
    notes: str
    created_at: str
    updated_at: str


class SignalResponse(BaseModel):
    id: int
    symbol: str
    signal_type: str
    price: float
    day_change_pct: float | None
    week_change_pct: float | None
    hv_30: float | None
    hv_rank: float | None
    scanned_at: str


class OpportunityResponse(BaseModel):
    id: int
    signal_id: int | None
    symbol: str
    expiration: str
    strike: float
    bid: float | None
    ask: float | None
    mid: float | None
    delta: float | None
    iv: float | None
    open_interest: int | None
    volume: int | None
    annual_return_pct: float | None
    days_to_exp: int | None
    collateral_required: float | None
    premium_received: float | None
    score: float | None
    created_at: str


class ScanStatus(BaseModel):
    running: bool
    last_run: str | None
    symbols_scanned: int


class HistoryPoint(BaseModel):
    date: str
    close: float | None = None
    hv_30: float | None = None
    iv_atm: float | None = None
