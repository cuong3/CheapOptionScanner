import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export default function PriceChart({ data }) {
  if (!data || data.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-text-secondary text-sm">
        No price data available
      </div>
    );
  }

  const sorted = [...data].sort((a, b) => a.date.localeCompare(b.date));
  const isUp =
    sorted.length >= 2 &&
    sorted[sorted.length - 1].close >= sorted[0].close;

  return (
    <ResponsiveContainer width="100%" height={200}>
      <AreaChart data={sorted}>
        <defs>
          <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor={isUp ? "#00d4aa" : "#ff4757"}
              stopOpacity={0.3}
            />
            <stop
              offset="100%"
              stopColor={isUp ? "#00d4aa" : "#ff4757"}
              stopOpacity={0}
            />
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
          domain={["auto", "auto"]}
          tick={{ fill: "#6b6b80", fontSize: 10 }}
          tickLine={false}
          axisLine={false}
          width={50}
          tickFormatter={(v) => `$${v}`}
        />
        <Tooltip
          contentStyle={{
            background: "#12121a",
            border: "1px solid #1e1e2e",
            borderRadius: "6px",
            fontSize: "12px",
          }}
          labelStyle={{ color: "#6b6b80" }}
          formatter={(v) => [`$${v.toFixed(2)}`, "Close"]}
        />
        <Area
          type="monotone"
          dataKey="close"
          stroke={isUp ? "#00d4aa" : "#ff4757"}
          fill="url(#priceGrad)"
          strokeWidth={2}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
