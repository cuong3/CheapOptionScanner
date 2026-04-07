import os
import sqlite3

DB_PATH = os.getenv("DB_PATH", "./data/scanner.db")

_connection: sqlite3.Connection | None = None


def get_connection() -> sqlite3.Connection:
    global _connection
    if _connection is None:
        os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
        _connection = sqlite3.connect(DB_PATH, check_same_thread=False)
        _connection.row_factory = sqlite3.Row
        _connection.execute("PRAGMA journal_mode=WAL")
        _connection.execute("PRAGMA foreign_keys=ON")
        _migrate(_connection)
    return _connection


def _migrate(conn: sqlite3.Connection) -> None:
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS watchlist (
            symbol TEXT PRIMARY KEY,
            target_price REAL,
            max_allocation REAL,
            tags TEXT DEFAULT '[]',
            active INTEGER DEFAULT 1,
            notes TEXT DEFAULT '',
            created_at TEXT DEFAULT (datetime('now')),
            updated_at TEXT DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS signals (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            symbol TEXT NOT NULL,
            signal_type TEXT NOT NULL,
            price REAL NOT NULL,
            day_change_pct REAL,
            week_change_pct REAL,
            hv_30 REAL,
            hv_rank REAL,
            scanned_at TEXT DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS opportunities (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            signal_id INTEGER REFERENCES signals(id),
            symbol TEXT NOT NULL,
            expiration TEXT NOT NULL,
            strike REAL NOT NULL,
            bid REAL,
            ask REAL,
            mid REAL,
            delta REAL,
            iv REAL,
            open_interest INTEGER,
            volume INTEGER,
            annual_return_pct REAL,
            days_to_exp INTEGER,
            collateral_required REAL,
            premium_received REAL,
            score REAL,
            created_at TEXT DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS iv_history (
            symbol TEXT NOT NULL,
            date TEXT NOT NULL,
            hv_30 REAL,
            iv_atm REAL,
            PRIMARY KEY (symbol, date)
        );

        CREATE INDEX IF NOT EXISTS idx_signals_date ON signals(scanned_at);
        CREATE INDEX IF NOT EXISTS idx_opportunities_date ON opportunities(created_at);
        CREATE INDEX IF NOT EXISTS idx_opportunities_symbol ON opportunities(symbol);
    """)
    conn.commit()
