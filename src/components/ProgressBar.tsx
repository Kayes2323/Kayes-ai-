// Shared progress bar — e.g. book page progress. Exposes the value to
// assistive tech via role="progressbar" + aria values.
type ProgressBarProps = {
  current: number;
  total: number;
  tone?: "teal" | "blue";
  label?: string;
};

export default function ProgressBar({ current, total, tone = "teal", label }: ProgressBarProps) {
  const pct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
  return (
    <div
      className="progress"
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? `Progress ${pct} percent`}
    >
      <div className={`progress-fill${tone === "blue" ? " blue" : ""}`} style={{ width: `${pct}%` }} />
    </div>
  );
}
