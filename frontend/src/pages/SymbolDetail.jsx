import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  getOpportunitiesBySymbol,
  getHistory,
  getSignals,
  getWatchlist,
  updateWatchlistItem,
} from "../api";
import ScoreBadge from "../components/ScoreBadge";
import PriceChart from "../components/PriceChart";
import VolChart from "../components/VolChart";

export default function SymbolDetail() {
  const { symbol } = useParams();
  const [opportunities, setOpportunities] = useState([]);
  const [history, setHistory] = useState([]);
  const [signal, setSignal] = useState(null);
  const [watchItem, setWatchItem] = useState(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getOpportunitiesBySymbol(symbol).then(setOpportunities).catch(() => {});
    getHistory(symbol).then(setHistory).catch(() => {});
    getSignals().then((sigs) => {
      const s = sigs.find((x) => x.symbol === symbol);
      if (s) setSignal(s);
    }).catch(() => {});
    getWatchlist().then((wl) => {
      const item = wl.find((x) => x.symbol === symbol);
      if (item) {
        setWatchItem(item);
        setNotes(item.notes || "");
      }
    }).catch(() => {});
  }, [symbol]);

  const saveNotes = async () => {
    setSaving(true);
    try {
      await updateWatchlistItem(symbol, { notes });
    } catch {
      // ignore
    }
    setSaving(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          to="/"
          className="text-text-secondary hover:text-text-primary transition-colors"
        >
          &larr; Back
        </Link>
        <h1 className="text-xl font-mono font-bold">{symbol}</h1>
        {signal && (
          <>
            <span className="font-mono text-lg">
              ${signal.price.toFixed(2)}
            </span>
            <span
              className={`font-mono text-sm ${
                signal.day_change_pct < 0 ? "text-loss" : "text-profit"
              }`}
            >
              {signal.day_change_pct > 0 ? "+" : ""}
              {signal.day_change_pct.toFixed(1)}%
            </span>
          </>
        )}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-surface border border-border rounded-lg p-4">
          <h3 className="text-xs uppercase tracking-wider text-text-secondary mb-3">
            Price History
          </h3>
          <PriceChart data={history} />
        </div>
        <div className="bg-surface border border-border rounded-lg p-4">
          <h3 className="text-xs uppercase tracking-wider text-text-secondary mb-3">
            Volatility
          </h3>
          <VolChart data={history} currentRank={signal?.hv_rank} />
        </div>
      </div>

      {/* Watchlist parameters */}
      {watchItem && (
        <div className="bg-surface border border-border rounded-lg p-4">
          <h3 className="text-xs uppercase tracking-wider text-text-secondary mb-3">
            Your Parameters
          </h3>
          <div className="flex gap-6 text-sm">
            <div>
              <span className="text-text-secondary">Target price: </span>
              <span className="font-mono">
                {watchItem.target_price
                  ? `$${watchItem.target_price.toFixed(0)}`
                  : "--"}
              </span>
            </div>
            <div>
              <span className="text-text-secondary">Max allocation: </span>
              <span className="font-mono">
                {watchItem.max_allocation
                  ? `$${watchItem.max_allocation.toLocaleString()}`
                  : "--"}
              </span>
            </div>
            {watchItem.tags.length > 0 && (
              <div>
                <span className="text-text-secondary">Tags: </span>
                <span className="font-mono">{watchItem.tags.join(", ")}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Options table */}
      <div className="bg-surface border border-border rounded-lg p-4">
        <h3 className="text-xs uppercase tracking-wider text-text-secondary mb-3">
          Put Options
        </h3>
        {opportunities.length === 0 ? (
          <div className="text-center py-6 text-text-secondary text-sm">
            No options data. Run a scan to pull chains from IBKR.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-text-secondary text-xs uppercase tracking-wider border-b border-border">
                  <th className="text-left py-2 px-2">Exp</th>
                  <th className="text-right py-2 px-2">Strike</th>
                  <th className="text-right py-2 px-2">Bid</th>
                  <th className="text-right py-2 px-2">Ask</th>
                  <th className="text-right py-2 px-2">Mid</th>
                  <th className="text-right py-2 px-2">Delta</th>
                  <th className="text-right py-2 px-2">OI</th>
                  <th className="text-right py-2 px-2">Ann%</th>
                  <th className="text-right py-2 px-2">Score</th>
                </tr>
              </thead>
              <tbody>
                {opportunities.map((opp, i) => (
                  <tr
                    key={opp.id || i}
                    className="border-b border-border/50 hover:bg-bg/50 transition-colors"
                  >
                    <td className="py-2 px-2 font-mono text-text-secondary">
                      {opp.expiration.slice(5)}
                    </td>
                    <td className="py-2 px-2 text-right font-mono">
                      ${opp.strike.toFixed(0)}
                    </td>
                    <td className="py-2 px-2 text-right font-mono">
                      {opp.bid?.toFixed(2) ?? "--"}
                    </td>
                    <td className="py-2 px-2 text-right font-mono">
                      {opp.ask?.toFixed(2) ?? "--"}
                    </td>
                    <td className="py-2 px-2 text-right font-mono">
                      {opp.mid?.toFixed(2) ?? "--"}
                    </td>
                    <td className="py-2 px-2 text-right font-mono text-text-secondary">
                      {opp.delta?.toFixed(2) ?? "--"}
                    </td>
                    <td className="py-2 px-2 text-right font-mono text-text-secondary">
                      {opp.open_interest ?? "--"}
                    </td>
                    <td className="py-2 px-2 text-right font-mono text-accent">
                      {opp.annual_return_pct?.toFixed(1)}%
                    </td>
                    <td className="py-2 px-2 text-right">
                      <ScoreBadge score={opp.score} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Notes */}
      <div className="bg-surface border border-border rounded-lg p-4">
        <h3 className="text-xs uppercase tracking-wider text-text-secondary mb-3">
          Notes
        </h3>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full bg-bg border border-border rounded p-3 text-sm text-text-primary resize-y min-h-[80px] focus:outline-none focus:border-accent"
          placeholder="Add your notes here..."
        />
        <button
          onClick={saveNotes}
          disabled={saving}
          className="mt-2 px-3 py-1.5 bg-accent/20 text-accent rounded text-sm hover:bg-accent/30 transition-colors"
        >
          {saving ? "Saving..." : "Save Notes"}
        </button>
      </div>
    </div>
  );
}
