// Shared empty state — mascot + friendly line, never a blank section.
// The mascot image is decorative here (alt=""), the title carries the meaning.
type EmptyStateProps = {
  title: string;
  text?: string;
};

export default function EmptyState({ title, text }: EmptyStateProps) {
  return (
    <div className="empty">
      <img src="/mascot/master-anchor.webp" alt="" className="empty-mascot" width={88} height={88} />
      <div className="empty-title">{title}</div>
      {text ? <p className="empty-text">{text}</p> : null}
    </div>
  );
}
