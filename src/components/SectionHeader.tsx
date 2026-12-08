// Page header: title + subtitle. (The back link is gone: nav is always visible.)
type SectionHeaderProps = { title: string; sub: string };

export default function SectionHeader({ title, sub }: SectionHeaderProps) {
  return (
    <header className="page-head">
      <h1 className="page-title">{title}</h1>
      <p className="page-sub">{sub}</p>
    </header>
  );
}
