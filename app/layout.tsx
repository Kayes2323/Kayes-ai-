import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Inter, Noto_Sans_Bengali } from "next/font/google";
import "./globals.css";
import BottomNav from "@/src/components/BottomNav";
import Sidebar from "@/src/components/Sidebar";
import MascotIntro from "@/src/components/MascotIntro";
import AuthGate from "@/src/components/AuthGate";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
const bengali = Noto_Sans_Bengali({
  subsets: ["bengali", "latin"],
  variable: "--font-bengali",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "KAYES AI — Learning Vault",
  description:
    "Personal Knowledge & Learning System. Capture in seconds, find it forever.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F7F9FC",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${bengali.variable}`}>
      <body>
        <AuthGate>
        <a href="#main" className="skip-link">Skip to content</a>
        <Sidebar />
        <header className="topbar">
          <Link href="/" className="topbar-inner" aria-label="KAYES AI — Home">
            <img src="/mascot/master-anchor.webp" alt="" className="topbar-avatar" width={40} height={40} />
            <span>
              <span className="topbar-wordmark">KAYES <span>AI</span></span>
              <span className="topbar-sub">Learning Vault</span>
            </span>
          </Link>
        </header>
        <main id="main" className="app-main">
          <div className="shell">{children}</div>
        </main>
        <BottomNav />
        <MascotIntro />
        </AuthGate>
      </body>
    </html>
  );
}
