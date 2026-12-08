// Empty state: only for genuinely empty data (never for errors — see ErrorNotice).
// Mascot is the unchanged master anchor, decorative only (alt="").
type EmptyStateProps = { title: string; text?: string };

export default function EmptyState({ title, text }: EmptyStateProps) {
  return (
    <div className="empty">
      <img src="/mascot/master-anchor.webp" alt="" className="empty-mascot" width={72} height={72} />
      <div className="empty-title">{title}</div>
      {text ? <p className="empty-text">{text}</p> : null}
    </div>
  );
}
