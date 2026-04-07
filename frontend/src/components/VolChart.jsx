import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";

export default function VolChart({ data, currentRank }) {
  if (!data || data.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-text-secondary text-sm">
        No volatility data available
      </div>
    );
  }

  const sorted = [...data]
    .filter((d) => d.hv_30 != null)
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div>
      {currentRank != null && (
        <div className="mb-3 flex items-center gap-3">
          <span className="text-text-secondary text-xs uppercase tracking-wider">
            HV Rank
          </span>
          <HvGauge value={currentRank} />
        </div>
      )}
      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={sorted}>
          <defs>
            <linearGradient id="hvGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4a9eff" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#4a9eff" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="date"
            tick={{ fill: "#6b6b80", fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => v.slice(5)}
          />
          <YAxis
            tick={{ fill: "#6b6b80", fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            width={40}
            tickFormatter={(v) => `${v}%`}
          />
          <Tooltip
            contentStyle={{
              background: "#12121a",
              border: "1px solid #1e1e2e",
              borderRadius: "6px",
              fontSize: "12px",
            }}
            formatter={(v) => [`${v.toFixed(1)}%`, "HV30"]}
          />
          <Area
            type="monotone"
            dataKey="hv_30"
            stroke="#4a9eff"
            fill="url(#hvGrad)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function HvGauge({ value }) {
  // Semicircle gauge
  const angle = (value / 100) * 180;
  const rad = (angle * Math.PI) / 180;
  const r = 40;
  const cx = 50;
  const cy = 45;
  const x = cx - r * Math.cos(rad);
  const y = cy - r * Math.sin(rad);
  const largeArc = angle > 180 ? 1 : 0;

  let color;
  if (value >= 70) color = "#00d4aa";
  else if (value >= 40) color = "#eab308";
  else color = "#ff4757";

  return (
    <div className="flex items-center gap-2">
      <svg width="100" height="55" viewBox="0 0 100 55">
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="#1e1e2e"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 ${largeArc} 1 ${x} ${y}`}
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
        />
        <text
          x={cx}
          y={cy - 5}
          textAnchor="middle"
          fill={color}
          fontSize="14"
          fontFamily="JetBrains Mono"
          fontWeight="bold"
        >
          {Math.round(value)}%
        </text>
      </svg>
    </div>
  );
}
