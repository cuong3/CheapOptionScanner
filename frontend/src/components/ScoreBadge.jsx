export default function ScoreBadge({ score }) {
  if (score == null) return <span className="text-text-secondary">--</span>;

  let bg, text;
  if (score >= 7) {
    bg = "bg-profit/20";
    text = "text-profit";
  } else if (score >= 4) {
    bg = "bg-yellow-500/20";
    text = "text-yellow-400";
  } else {
    bg = "bg-loss/20";
    text = "text-loss";
  }

  return (
    <span
      className={`inline-block px-2 py-0.5 rounded font-mono font-semibold text-sm ${bg} ${text}`}
    >
      {score.toFixed(1)}
    </span>
  );
}
