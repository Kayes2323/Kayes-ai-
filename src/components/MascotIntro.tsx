// Opening welcome (~30s). The mascot is a 2D cutout puppet rig cut from the
// approved master anchor: head / torso / 2 thighs / 2 shins over a background
// plate taken from the same photo. The approved files in /public/mascot are
// never edited; the rig lives in /public/mascot/rig. Legs are animated with a
// real walk cycle (hip swing + knee bend + foot lift). Props (mat, desk,
// laptop, notes) are drawn on the stage, never on the figure.
// Skippable, once per Dhaka day, reduced motion = one static card. No audio,
// no network, no dependencies.
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import "./mascot-intro.css";
import { dhakaToday } from "@/src/lib/dhaka";

type PhaseId = "walk" | "greet" | "sit" | "music" | "work" | "finale";
type Phase = {
  id: PhaseId;
  ms: number;
  title: string;
  sub: string;
  walking?: boolean;
  seated?: boolean;
  desk?: boolean;
  notes?: boolean;
};

const PHASES: Phase[] = [
  { id: "walk",   ms: 6000, walking: true,              title: "হাঁটতে হাঁটতে আসছি…", sub: "Walking in — one step at a time." },
  { id: "greet",  ms: 4500,                             title: "Hi, Kayes! 👋",        sub: "আজকের দিনটা শুরু করা যাক।" },
  { id: "sit",    ms: 6500, seated: true,               title: "একটু বসি, শ্বাস নিই…", sub: "Breathe in… breathe out." },
  { id: "music",  ms: 5000, seated: true, notes: true,  title: "গান চলছে, ফোকাস অন।",  sub: "Music on. Focus mode." },
  { id: "work",   ms: 5000, seated: true, desk: true,   title: "ল্যাপটপ খুলে কাজ শুরু।", sub: "Laptop open. Let's build." },
  { id: "finale", ms: 3000,                             title: "",                      sub: "তোমার Vault তৈরি।" },
];

const STORAGE_KEY = "kayes-intro-seen";
const RIG = "/mascot/rig";
const PARTS = [
  { k: "upper",  src: "upper.webp"  },
  { k: "thighL", src: "thighL.webp" },
  { k: "thighR", src: "thighR.webp" },
  { k: "shinL",  src: "shinL.webp"  },
  { k: "shinR",  src: "shinR.webp"  },
  { k: "head",   src: "head.webp"   },
] as const;

function greeting(): string {
  const h = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", hour12: false }).format(new Date()),
  );
  if (h >= 5 && h < 12) return "Good morning";
  if (h >= 12 && h < 17) return "Good afternoon";
  if (h >= 17 && h < 21) return "Good evening";
  return "Hello";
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
    setI(rm ? PHASES.length - 1 : 0);
    setOpen(true);
  }, []);

  useEffect(() => {
    let seen: string | null = null;
    try { seen = localStorage.getItem(STORAGE_KEY); } catch { /* ignore */ }
    if (seen !== dhakaToday()) start();
    window.addEventListener("kayes:replay-intro", start);
    return () => window.removeEventListener("kayes:replay-intro", start);
  }, [start]);

  useEffect(() => {
    if (!open || reduced || i >= PHASES.length - 1) return;
    const t = setTimeout(() => setI((n) => n + 1), PHASES[i].ms);
    return () => clearTimeout(t);
  }, [open, reduced, i]);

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

  useEffect(() => {
    if (open && i === PHASES.length - 1) skipRef.current?.focus();
  }, [open, i]);

  if (!open) return null;

  const p = PHASES[i];
  const last = i === PHASES.length - 1;
  const title = last ? `${hello.current}, Kayes.` : p.title;

  return (
    <div className="mi-overlay" role="dialog" aria-modal="true" aria-label="Welcome to KAYES AI">
      <div
        className="mi-stage"
        data-phase={p.id}
        data-walking={p.walking && !reduced ? "1" : undefined}
        data-breathe={!p.walking && !reduced ? "1" : undefined}
        data-seated={p.seated ? "1" : undefined}
        data-desk={p.desk ? "1" : undefined}
      >
        <div className="mi-rig">
          <img className="mi-plate" src={`${RIG}/plate.webp`} alt="" draggable={false} />
          <div className="mi-shadow" aria-hidden="true" />
          <div className="mi-body">
            {PARTS.map((part) => (
              <img
                key={part.k}
                className={`mi-part mi-${part.k}`}
                src={`${RIG}/${part.src}`}
                alt=""
                draggable={false}
              />
            ))}
          </div>
          <div className="mi-mat" aria-hidden="true" />
          <div className="mi-desk" aria-hidden="true"><div className="mi-laptop" /></div>
          {p.notes && !reduced && (
            <div className="mi-notes" aria-hidden="true">
              <span className="mi-note">♪</span>
              <span className="mi-note">♫</span>
              <span className="mi-note">♪</span>
            </div>
          )}
        </div>
      </div>

      <div className="mi-caption" role="status" aria-live="polite">
        <h2 className="mi-title" key={`t${i}`}>{title}</h2>
        <p className="mi-sub" key={`s${i}`} lang="bn">{p.sub}</p>
      </div>

      <ol className="mi-dots" aria-hidden="true">
        {PHASES.map((ph, n) => (
          <li key={ph.id} className={`mi-dot${n === i ? " is-on" : ""}`} />
        ))}
      </ol>

      <div className="mi-actions">
        {last ? (
          <button ref={skipRef} type="button" className="mi-enter" onClick={finish}>
            Enter your Vault
          </button>
        ) : (
          <button ref={skipRef} type="button" className="mi-skip" onClick={finish}>
            Skip
          </button>
        )}
      </div>
    </div>
  );
}
