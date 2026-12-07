// Shared section page header — back link + title + subtitle, using the
// .page-head / .page-title / .page-sub classes from globals.css.
import Link from "next/link";

type SectionHeaderProps = {
  title: string;
  sub: string;
};

export default function SectionHeader({ title, sub }: SectionHeaderProps) {
  return (
    <>
      <Link href="/" className="back-link">
        ← Vault home
      </Link>
      <header className="page-head">
        <h1 className="page-title">{title}</h1>
        <p className="page-sub">{sub}</p>
      </header>
    </>
  );
}
