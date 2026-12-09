// Opening welcome: ~30s, 6 scenes. Uses ONLY the approved mascot stills
// (never edited or overlaid on the figure): motion = transform on the image,
// plus separate decorative layers around it. Skippable, once per Dhaka day,
// reduced-motion = one static card. No audio, no network, no dependencies.
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import "./mascot-intro.css";
import { dhakaToday } from "@/src/lib/dhaka";

type SceneId = "walk" | "hi" | "breathe" | "music" | "work" | "finale";
type Scene = { id: SceneId; img: string; ms: number; title: string; sub: string };

const SCENES: Scene[] = [
  { id: "walk", img: "/mascot/master-anchor.webp", ms: 5000, title: "Walking in with a clear mind", sub: "মাথা পরিষ্কার, মন শান্ত।" },
  { id: "hi", img: "/mascot/poses/welcome.webp", ms: 5000, title: "Hi, Kayes!", sub: "আজ আবার নতুন করে শুরু করি।" },
  { id: "breathe", img: "/mascot/master-anchor.webp", ms: 6000, title: "Breathe in… breathe out…", sub: "এক মিনিট থামো, তারপর শেখো।" },
  { id: "music", img: "/mascot/expressions/listening.webp", ms: 5000, title: "Music on. Focus mode.", sub: "গান চলছে, মনে ফোকাস।" },
  { id: "work", img: "/mascot/poses/working.webp", ms: 5000, title: "Laptop open. Let's build.", sub: "আজকের কাজ, আজই।" },
  { id: "finale", img: "/mascot/poses/welcome.webp", ms: 4000, title: "", sub: "স্বাগতম! তোমার Vault তৈরি।" },
];
const STORAGE_KEY = "kayes-intro-seen";

function greeting(): string {
  const h = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", hour12: false }).format(new Date()),
  );
  if (h >= 5 && h < 12) return "Good morning";
  if (h >= 12 && h < 17) return "Good afternoon";
  if (h >= 17 && h < 21) return "Good evening";
  return "Hello";
}

function Effects({ id }: { id: SceneId }) {
  switch (id) {
    case "walk":
      return (
        <>
          <div className="fx fx-far" />
          <div className="fx fx-ground" />
        </>
      );
    case "hi":
    case "finale":
      return (
        <div className="fx fx-bubble" aria-hidden="true">
          {id === "hi" ? "Hi, Kayes!" : "Welcome back!"}
        </div>
      );
    case "breathe":
      return (
        <>
          <div className="fx fx-rings" aria-hidden="true"><i /><i /><i /></div>
          <div className="fx fx-breath" aria-hidden="true"><span>in</span><span>out</span></div>
        </>
      );
    case "music":
      return (
        <>
          <div className="fx fx-eq" aria-hidden="true"><i /><i /><i /><i /><i /></div>
          <div className="fx fx-notes" aria-hidden="true"><b>♪</b><b>♫</b><b>♪</b><b>♫</b></div>
        </>
      );
    case "work":
      return (
        <div className="fx fx-code" aria-hidden="true"><i /><i /><i /><i /><u /></div>
      );
  }
}

export default function MascotIntro() {
  const [open, setOpen] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [i, setI] = useState(0);
  const skipRef = useRef<HTMLButtonElement>(null);
  const hello = useRef("Hello");

  const finish = useCallback(() => {
    try { localStorage.setItem(STORAGE_KEY, dhakaToday()); } catch { /* private mode */ }
    setOpen(false);
  }, []);

  const start = useCallback(() => {
    hello.current = greeting();
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(rm);
    setI(rm ? SCENES.length - 1 : 0);
    setOpen(true);
  }, []);

  // Decide on mount (once per Dhaka day) + replay event
  useEffect(() => {
    let seen: string | null = null;
    try { seen = localStorage.getItem(STORAGE_KEY); } catch { /* ignore */ }
    if (seen !== dhakaToday()) start();
    window.addEventListener("kayes:replay-intro", start);
    return () => window.removeEventListener("kayes:replay-intro", start);
  }, [start]);

  // Scene timer
  useEffect(() => {
    if (!open || reduced || i >= SCENES.length - 1) return;
    const t = setTimeout(() => setI((n) => n + 1), SCENES[i].ms);
    return () => clearTimeout(t);
  }, [open, reduced, i]);

  // Preload next image
  useEffect(() => {
    if (!open) return;
    SCENES.slice(i, i + 2).forEach((s) => { const im = new Image(); im.src = s.img; });
  }, [open, i]);

  // Modal behaviour: focus, Esc, inert background
  useEffect(() => {
    if (!open) return;
    const bg = Array.from(document.querySelectorAll<HTMLElement>(".sidebar, .topbar, #main, .bottom-nav"));
    bg.forEach((el) => el.setAttribute("inert", ""));
    skipRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") finish(); };
    window.addEventListener("keydown", onKey);
    return () => {
      bg.forEach((el) => el.removeAttribute("inert"));
      window.removeEventListener("keydown", onKey);
    };
  }, [open, finish]);

  // Keep keyboard focus inside the dialog when Skip is replaced by Enter
  useEffect(() => {
    if (open && i === SCENES.length - 1) skipRef.current?.focus();
  }, [open, i]);

  if (!open) return null;
  const s = SCENES[i];
  const last = i === SCENES.length - 1;
  const title = last ? `${hello.current}, Kayes.` : s.title;

  return (
    <div className="intro" role="dialog" aria-modal="true" aria-label="Welcome to KAYES AI">
      <div className="intro-top">
        <ol className="intro-progress" aria-hidden="true">
          {SCENES.map((sc, n) => (
            <li key={sc.id} className={n < i ? "done" : n === i ? "now" : ""}>
              <span style={n === i && !reduced && !last ? { animationDuration: `${sc.ms}ms` } : undefined} />
            </li>
          ))}
        </ol>
        {!last && (
          <button ref={skipRef} type="button" className="btn btn-ghost btn-sm intro-skip" onClick={finish}>
            Skip
          </button>
        )}
      </div>

      <div className={`intro-stage s-${s.id}`} key={s.id}>
        <div className="intro-figure">
          <img src={s.img} alt="" className="intro-img" width={1376} height={1824} draggable={false} />
        </div>
        <Effects id={s.id} />
        <div className="fx fx-vignette" />
      </div>

      <div className="intro-caption" role="status" aria-live="polite">
        <h2>{title}</h2>
        <p lang="bn">{s.sub}</p>
      </div>

      {last && (
        <button ref={skipRef} type="button" className="btn btn-block intro-enter" onClick={finish}>
          Enter your Vault
        </button>
      )}
    </div>
  );
}
