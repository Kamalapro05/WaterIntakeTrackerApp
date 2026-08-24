export default function ProgressBar({
  value,
  max,
  className = "",
}: {
  value: number;
  max: number;
  className?: string;
}) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  const reached = max > 0 && value >= max;

  return (
    <div className={`progress-track ${className}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div
        className={`progress-fill ${reached ? "bg-aqua" : "bg-tide"}`}
        style={{ width: `${pct}%`, backgroundImage: reached ? "linear-gradient(90deg,#22AEBF,#35C4D7)" : undefined }}
      />
    </div>
  );
}
