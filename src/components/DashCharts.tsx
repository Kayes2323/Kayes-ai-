// Small dependency-free SVG charts for the Home dashboard (Canva "Commander Dashboard").
type Pt = { date: string; n: number };

export function WeekChart({ data }: { data: Pt[] }) {
  const W = 320, H = 130, P = 22;
  const max = Math.max(3, ...data.map((d) => d.n));
  const x = (i: number) => P + (i * (W - 2 * P)) / Math.max(1, data.length - 1);
  const y = (n: number) => H - P - (n / max) * (H - 2 * P);
  const path = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d.n).toFixed(1)}`).join(" ");
  const total = data.reduce((s, d) => s + d.n, 0);
  const label = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });
  return (
    <figure className="chart" aria-label={`Activity in the last 7 days: ${total} actions`}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" width="100%">
        {[0, 0.5, 1].map((f) => (
          <line key={f} x1={P} x2={W - P} y1={H - P - f * (H - 2 * P)} y2={H - P - f * (H - 2 * P)} stroke="#E2E8F0" strokeWidth="1" />
        ))}
        <path d={`${path} L${x(data.length - 1)},${H - P} L${x(0)},${H - P} Z`} fill="#2F5BD0" opacity="0.08" />
        <path d={path} fill="none" stroke="#2F5BD0" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {data.map((d, i) => <circle key={d.date} cx={x(i)} cy={y(d.n)} r="3.5" fill="#2F5BD0" />)}
        {data.map((d, i) => (
          <text key={d.date} x={x(i)} y={H - 6} textAnchor="middle" fontSize="10" fill="#64748B">{label(d.date)}</text>
        ))}
      </svg>
      <figcaption className="small">{total === 0 ? "No activity yet this week — save one thing today." : `${total} actions in the last 7 days`}</figcaption>
    </figure>
  );
}

const SEG = [
  ["DONE", "Done", "#2F5BD0"],
  ["IN_PROGRESS", "Active", "#0F766E"],
  ["REVIEW", "Review", "#D97706"],
  ["QUEUED", "Queued", "#CBD5E1"],
] as const;

export function MissionDonut({ counts }: { counts: Record<string, number> }) {
  const total = SEG.reduce((s, [k]) => s + (counts[k] ?? 0), 0);
  const R = 42, C = 2 * Math.PI * R;
  let off = 0;
  return (
    <figure className="chart donut" aria-label={`Missions: ${total} in total`}>
      <svg viewBox="0 0 120 120" width="120" height="120" role="img">
        <circle cx="60" cy="60" r={R} fill="none" stroke="#EEF2F7" strokeWidth="16" />
        {total > 0 && SEG.map(([k, , color]) => {
          const len = ((counts[k] ?? 0) / total) * C;
          const el = <circle key={k} cx="60" cy="60" r={R} fill="none" stroke={color} strokeWidth="16"
            strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} transform="rotate(-90 60 60)" />;
          off += len;
          return el;
        })}
        <text x="60" y="58" textAnchor="middle" fontSize="22" fontWeight="800" fill="#0F172A">{total}</text>
        <text x="60" y="74" textAnchor="middle" fontSize="9" fill="#64748B">missions</text>
      </svg>
      <ul className="legend">
        {SEG.map(([k, name, color]) => (
          <li key={k}><i style={{ background: color }} />{name} <b>{counts[k] ?? 0}</b></li>
        ))}
      </ul>
    </figure>
  );
}
