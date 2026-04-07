import { useState, useEffect, useCallback } from "react";
import { getSignals, getOpportunities, getWatchlist } from "../api";
import ScanButton from "../components/ScanButton";
import StatusBar from "../components/StatusBar";
import OpportunityTable from "../components/OpportunityTable";

export default function Dashboard() {
  const [signals, setSignals] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [watchlistCount, setWatchlistCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sigs, opps, wl] = await Promise.all([
        getSignals(),
        getOpportunities(),
        getWatchlist(),
      ]);
      setSignals(sigs);
      setOpportunities(opps);
      setWatchlistCount(wl.length);
    } catch {
      // API might not be ready
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const topScore =
    opportunities.length > 0
      ? Math.max(...opportunities.map((o) => o.score || 0))
      : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Dashboard</h1>
        <div className="flex items-center gap-4">
          <StatusBar />
          <ScanButton onComplete={loadData} />
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Watchlist" value={watchlistCount} />
        <StatCard
          label="Signals"
          value={signals.length}
          accent={signals.length > 0 ? "loss" : null}
        />
        <StatCard
          label="Top Score"
          value={topScore != null ? topScore.toFixed(1) : "--"}
          accent={topScore >= 7 ? "profit" : topScore >= 4 ? "yellow" : null}
        />
        <StatCard label="Opportunities" value={opportunities.length} />
      </div>

      {/* Opportunities table */}
      <div className="bg-surface border border-border rounded-lg p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-text-secondary">
            Opportunities
          </h2>
        </div>
        {loading ? (
          <div className="text-center py-8 text-text-secondary">Loading...</div>
        ) : (
          <OpportunityTable opportunities={opportunities} signals={signals} />
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, accent }) {
  const colorMap = {
    loss: "text-loss",
    profit: "text-profit",
    yellow: "text-yellow-400",
  };
  const valueColor = accent ? colorMap[accent] : "text-text-primary";

  return (
    <div className="bg-surface border border-border rounded-lg p-4">
      <div className="text-xs uppercase tracking-wider text-text-secondary mb-1">
        {label}
      </div>
      <div className={`text-2xl font-mono font-bold ${valueColor}`}>
        {value}
      </div>
    </div>
  );
}
