// Desktop (>=1024px): full sidebar. Tablet (768-1023px): compact rail.
// Both are this one <nav>; CSS switches the layout. Hidden on mobile.
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "./Icon";
import { NAV, isActive } from "@/src/lib/nav";

export default function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="sidebar">
      <Link href="/" className="brand" aria-label="KAYES AI — Home">
        <img src="/mascot/master-anchor.webp" alt="" className="brand-avatar" width={44} height={44} />
        <span className="brand-text">
          <span className="brand-name">KAYES <span>AI</span></span>
          <span className="brand-sub">Learning Vault</span>
        </span>
      </Link>
      <nav aria-label="Main">
        <ul className="side-list">
          {NAV.map((n) => {
            const active = isActive(pathname, n.href);
            return (
              <li key={n.href}>
                <Link href={n.href} className={`side-item${active ? " active" : ""}`}
                  aria-current={active ? "page" : undefined}>
                  <Icon name={n.icon} />
                  <span>{n.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
