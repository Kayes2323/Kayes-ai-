// Mobile bottom navigation (<768px): 5 primary routes + "More" for the rest.
// Every real route is reachable (Podcasts and Briefing were not, before).
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Icon from "./Icon";
import { NAV, isActive } from "@/src/lib/nav";

export default function BottomNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const primary = NAV.filter((n) => n.primary);
  const more = NAV.filter((n) => !n.primary);
  const moreActive = more.some((n) => isActive(pathname, n.href));

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <nav className="bottom-nav" aria-label="Mobile">
      {open && (
        <ul className="more-menu" id="more-menu">
          {more.map((n) => (
            <li key={n.href}>
              <Link href={n.href} className={`more-item${isActive(pathname, n.href) ? " active" : ""}`}
                aria-current={isActive(pathname, n.href) ? "page" : undefined}>
                <Icon name={n.icon} />
                {n.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="bottom-nav-inner">
        {primary.map((n) => {
          const active = isActive(pathname, n.href);
          return (
            <Link key={n.href} href={n.href} className={`bottom-nav-item${active ? " active" : ""}`}
              aria-current={active ? "page" : undefined}>
              <Icon name={n.icon} />
              {n.label}
            </Link>
          );
        })}
        <button type="button" className={`bottom-nav-item${moreActive || open ? " active" : ""}`}
          aria-expanded={open} aria-controls="more-menu" onClick={() => setOpen((v) => !v)}>
          <Icon name="more" />
          More
        </button>
      </div>
    </nav>
  );
}
