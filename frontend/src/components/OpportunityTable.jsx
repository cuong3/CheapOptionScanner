import { useNavigate } from "react-router-dom";
import ScoreBadge from "./ScoreBadge";

export default function OpportunityTable({ opportunities, signals }) {
  const navigate = useNavigate();

  const signalMap = {};
  (signals || []).forEach((s) => {
    signalMap[s.symbol] = s;
  });

  if (!opportunities || opportunities.length === 0) {
    return (
      <div className="text-center py-12 text-text-secondary">
        No opportunities found. Add symbols to your watchlist and run a scan.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-text-secondary text-xs uppercase tracking-wider border-b border-border">
            <th className="text-left py-3 px-3">Symbol</th>
            <th className="text-right py-3 px-3">Price</th>
            <th className="text-right py-3 px-3">Chg%</th>
            <th className="text-right py-3 px-3">Strike</th>
            <th className="text-right py-3 px-3">Exp</th>
            <th className="text-right py-3 px-3">Mid</th>
            <th className="text-right py-3 px-3">Delta</th>
            <th className="text-right py-3 px-3">Ann%</th>
            <th className="text-right py-3 px-3">Score</th>
          </tr>
        </thead>
        <tbody>
          {opportunities.map((opp, i) => {
            const sig = signalMap[opp.symbol];
            const dayChange = sig?.day_change_pct;
            return (
              <tr
                key={opp.id || i}
                onClick={() => navigate(`/symbol/${opp.symbol}`)}
                className="border-b border-border/50 hover:bg-surface cursor-pointer transition-colors"
              >
                <td className="py-3 px-3 font-mono font-semibold">
                  {opp.symbol}
                </td>
                <td className="py-3 px-3 text-right font-mono">
                  {sig ? `$${sig.price.toFixed(2)}` : "--"}
                </td>
                <td
                  className={`py-3 px-3 text-right font-mono ${
                    dayChange != null && dayChange < 0
                      ? "text-loss"
                      : "text-profit"
                  }`}
                >
                  {dayChange != null ? `${dayChange.toFixed(1)}%` : "--"}
                </td>
                <td className="py-3 px-3 text-right font-mono">
                  ${opp.strike.toFixed(0)}
                </td>
                <td className="py-3 px-3 text-right font-mono text-text-secondary">
                  {opp.expiration.slice(5)}
                </td>
                <td className="py-3 px-3 text-right font-mono">
                  ${opp.mid?.toFixed(2) ?? "--"}
                </td>
                <td className="py-3 px-3 text-right font-mono text-text-secondary">
                  {opp.delta != null ? opp.delta.toFixed(2) : "--"}
                </td>
                <td className="py-3 px-3 text-right font-mono text-accent">
                  {opp.annual_return_pct?.toFixed(1)}%
                </td>
                <td className="py-3 px-3 text-right">
                  <ScoreBadge score={opp.score} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
