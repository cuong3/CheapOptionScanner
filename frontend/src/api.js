const BASE = "/api";

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

// Watchlist
export const getWatchlist = () => request("/watchlist");
export const addWatchlistItem = (item) =>
  request("/watchlist", { method: "POST", body: JSON.stringify(item) });
export const updateWatchlistItem = (symbol, data) =>
  request(`/watchlist/${symbol}`, { method: "PUT", body: JSON.stringify(data) });
export const deleteWatchlistItem = (symbol) =>
  request(`/watchlist/${symbol}`, { method: "DELETE" });

// Scan
export const triggerScan = () => request("/scan", { method: "POST" });
export const getScanStatus = () => request("/scan/status");

// Data
export const getSignals = (date) =>
  request(`/signals${date ? `?date=${date}` : ""}`);
export const getOpportunities = (date) =>
  request(`/opportunities${date ? `?date=${date}` : ""}`);
export const getOpportunitiesBySymbol = (symbol) =>
  request(`/opportunities/${symbol}`);
export const getHistory = (symbol) => request(`/history/${symbol}`);
