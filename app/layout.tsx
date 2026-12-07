import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Inter, Manrope, Noto_Sans_Bengali } from "next/font/google";
import "./globals.css";
import BottomNav from "@/src/components/BottomNav";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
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
  themeColor: "#0B1220",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${manrope.variable} ${bengali.variable}`}>
      <body>
        <header className="topbar">
          <div className="topbar-inner">
            <img
              src="/mascot/master-anchor.webp"
              alt="Kayes — KAYES AI mascot"
              className="topbar-avatar"
              width={44}
              height={44}
            />
            <div>
              <div className="topbar-wordmark">
                KAYES <span>AI</span>
              </div>
              <div className="topbar-sub">Learning Vault · Senapati</div>
            </div>
          </div>
        </header>
        <main className="shell">{children}</main>
        <BottomNav />
      </body>
    </html>
  );
}
