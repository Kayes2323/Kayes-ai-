// Single source of truth for navigation. Only REAL routes (see app/).
export type IconName =
  | "home" | "book" | "video" | "calendar" | "flame" | "headphones" | "sun" | "more" | "target" | "shield" | "chat";

export type NavItem = { href: string; label: string; icon: IconName; primary: boolean };

export const NAV: NavItem[] = [
  { href: "/", label: "Home", icon: "home", primary: true },
  { href: "/books", label: "Books", icon: "book", primary: true },
  { href: "/videos", label: "Videos", icon: "video", primary: true },
  { href: "/days", label: "Days", icon: "calendar", primary: true },
  { href: "/habits", label: "Habits", icon: "flame", primary: true },
  { href: "/podcasts", label: "Podcasts", icon: "headphones", primary: false },
  { href: "/chat", label: "AI Chat", icon: "chat", primary: false },
  { href: "/missions", label: "Missions", icon: "target", primary: false },
  { href: "/briefing", label: "Briefing", icon: "sun", primary: false },
  { href: "/security", label: "Security", icon: "shield", primary: false },
];

export function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}
