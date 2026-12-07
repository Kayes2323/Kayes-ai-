// Daily Briefing page — /briefing.
// Mobile-first, uses the design-system classes from app/globals.css
// (.page-head, .hero, .card, .badge, .progress, .btn, .list-row, .empty).
// The root layout already provides the topbar, the .shell wrapper and the
// bottom nav — this page only renders its own content inside it.
//
// Fetches /api/briefing?view=1 — view mode needs NO cron secret and NEVER
// sends Telegram (see app/api/briefing/route.ts). Habit check buttons reuse
// the existing POST /api/habits/[id]/check API, then reload the briefing.
"use client";

import { useCallback, useEffect, useState } from "react";

type BriefingHabit = {
  id: string;
  name: string;
  why: string | null;
  replacement: string | null;
  streak: number;
  checkedToday: boolean;
  todayDone: boolean | null;
};

type BriefingBook = {
  id: string;
  title: string;
  author: string | null;
  currentPage: number;
  totalPages: number | null;
  progressPct: number | null;
  lastNote: { page: number; text: string; createdAt: string } | null;
};

type BriefingDay = {
  date: string;
  learnings: string[];
  skillsImproved: string[];
  pagesRead: number;
  mood: string | null;
  bookTitle: string | null;
} | null;

type BriefingInboxItem = {
  id: string;
  rawText: string;
  source: string;
  privacyClass: string;
  createdAt: string;
};

type Briefing = {
  date: string;
  habits: BriefingHabit[];
  books: BriefingBook[];
  yesterday: BriefingDay;
  today: BriefingDay;
  inbox: BriefingInboxItem[];
};

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function prettyDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00.000Z`);
  return d.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });
}

export default function BriefingPage() {
  const [briefing, setBriefing] = useState<Briefing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/briefing?view=1");
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Briefing load korte parlam na.");
      setLoading(false);
      return;
    }
    setBriefing(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function checkHabit(id: string, done: boolean) {
    const res = await fetch(`/api/habits/${id}/check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done }),
    });
    if (res.ok) {
      setMsg(done ? "Habit done — bhalo! ✓" : "Missed hishebe mark kora holo.");
      load();
    } else {
      setMsg("Check save korte parlam na.");
    }
  }

  if (loading) {
    return (
      <>
        <div className="page-head">
          <h1 className="page-title">Morning Briefing</h1>
          <p className="page-sub">Ajker briefing ready hocche…</p>
        </div>
      </>
    );
  }

  if (error || !briefing) {
    return (
      <>
        <div className="page-head">
          <h1 className="page-title">Morning Briefing</h1>
          <p className="page-sub">{error || "Kichu ekta bhul hoyeche."}</p>
        </div>
        <div className="card">
          <button className="btn btn-block" onClick={() => { setLoading(true); setError(""); load(); }}>
            Abar try koro
          </button>
        </div>
      </>
    );
  }

  const doneCount = briefing.habits.filter((h) => h.todayDone === true).length;

  return (
    <>
      <section className="hero">
        <img
          src="/mascot/master-anchor.webp"
          alt="Kayes — KAYES AI mascot"
          className="hero-mascot"
          width={96}
          height={96}
        />
        <div>
          <h1 className="hero-greeting">{greeting()}, Kayes</h1>
          <p className="hero-date">{prettyDate(briefing.date)}</p>
          <p className="hero-line">
            {briefing.habits.length > 0
              ? `Ajke ${doneCount}/${briefing.habits.length} ta habit done.`
              : "Ajker briefing — Vault theke, shudhu tomar jonno."}
          </p>
        </div>
      </section>

      {msg && <p className="msg">{msg}</p>}

      {/* (1) Habits due today */}
      <section className="card">
        <h2 className="card-title">Ajker habits</h2>
        {briefing.habits.length === 0 && (
          <div className="empty">
            <p className="empty-title">Kono habit set kora nai ekhono</p>
            <p className="empty-text">Habits page-e giye prothom habit ta add koro.</p>
          </div>
        )}
        <ul className="list">
          {briefing.habits.map((h) => (
            <li key={h.id} className="list-row">
              <div className="row-title">{h.name}</div>
              <div className="row-meta">
                <span className="badge badge-amber">🔥 {h.streak} day streak</span>{" "}
                {h.replacement && <span className="small">Instead: {h.replacement}</span>}
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 10, alignItems: "center" }}>
                <button
                  className={`btn btn-sm ${h.todayDone === true ? "btn-teal" : "btn-ghost"}`}
                  onClick={() => checkHabit(h.id, true)}
                >
                  Done ✓
                </button>
                <button
                  className={`btn btn-sm ${h.todayDone === false ? "btn-danger" : "btn-ghost"}`}
                  onClick={() => checkHabit(h.id, false)}
                >
                  Missed ✗
                </button>
                {h.checkedToday && <span className="small">Ajke check kora hoyeche.</span>}
              </div>
            </li>
          ))}
        </ul>
        {briefing.habits.length > 0 && (
          <p className="small" style={{ marginTop: 12 }}>
            <a href="/habits">Habits page →</a>
          </p>
        )}
      </section>

      {/* (2) Books in progress */}
      <section className="card">
        <h2 className="card-title teal">Boi porchho</h2>
        {briefing.books.length === 0 && (
          <div className="empty">
            <p className="empty-title">Ekhon kono boi reading-e nai</p>
            <p className="empty-text">Books page-e giye ekta boi READING koro.</p>
          </div>
        )}
        <ul className="list">
          {briefing.books.map((b) => (
            <li key={b.id} className="list-row">
              <div className="row-title">{b.title}</div>
              <div className="row-meta">
                {b.author ? `${b.author} · ` : ""}
                {b.totalPages !== null
                  ? `Page ${b.currentPage} / ${b.totalPages}`
                  : `Page ${b.currentPage}`}
                {b.progressPct !== null && ` · ${b.progressPct}%`}
              </div>
              {b.progressPct !== null && (
                <div className="progress" aria-label={`${b.progressPct}% complete`}>
                  <div className="progress-fill" style={{ width: `${b.progressPct}%` }} />
                </div>
              )}
              {b.lastNote && (
                <p className="small" style={{ marginTop: 8 }}>
                  Shesh note (p. {b.lastNote.page}): “{b.lastNote.text.slice(0, 140)}
                  {b.lastNote.text.length > 140 ? "…" : ""}”
                </p>
              )}
            </li>
          ))}
        </ul>
        {briefing.books.length > 0 && (
          <p className="small" style={{ marginTop: 12 }}>
            <a href="/books">Books page →</a>
          </p>
        )}
      </section>

      {/* (3) Yesterday's learnings */}
      <section className="card">
        <h2 className="card-title">Gotokal ki shikhle</h2>
        {!briefing.yesterday && (
          <div className="empty">
            <p className="empty-title">Gotokal er kono entry nai</p>
            <p className="empty-text">Days page-e giye gotokal ta likhe felo — 2 minute.</p>
          </div>
        )}
        {briefing.yesterday && (
          <>
            <p className="muted">
              {briefing.yesterday.pagesRead} page pora hoyeche
              {briefing.yesterday.bookTitle ? ` · ${briefing.yesterday.bookTitle}` : ""}
              {briefing.yesterday.mood ? ` · Mood: ${briefing.yesterday.mood}` : ""}
            </p>
            {briefing.yesterday.learnings.length > 0 && (
              <>
                <h3 style={{ fontSize: 15, margin: "12px 0 4px" }}>Learnings</h3>
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  {briefing.yesterday.learnings.map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ul>
              </>
            )}
            {briefing.yesterday.skillsImproved.length > 0 && (
              <>
                <h3 style={{ fontSize: 15, margin: "12px 0 4px" }}>Skills improved</h3>
                <p style={{ margin: 0 }}>
                  {briefing.yesterday.skillsImproved.map((s) => (
                    <span key={s} className="badge badge-teal" style={{ margin: "0 6px 6px 0" }}>
                      {s}
                    </span>
                  ))}
                </p>
              </>
            )}
          </>
        )}
      </section>

      {/* (4) Today's DayEntry, if it exists */}
      {briefing.today && (
        <section className="card">
          <h2 className="card-title">Ajke ekhono porjonto</h2>
          <p className="muted">
            {briefing.today.pagesRead} page pora hoyeche
            {briefing.today.learnings.length > 0 && ` · ${briefing.today.learnings.length} ta learning`}
          </p>
          <p className="small">
            <a href="/days">Days page-e ajker entry dekho →</a>
          </p>
        </section>
      )}

      {/* (5) Last 5 inbox items */}
      <section className="card">
        <h2 className="card-title">Inbox — shesh 5 ta</h2>
        {briefing.inbox.length === 0 && (
          <div className="empty">
            <p className="empty-title">Inbox khali</p>
            <p className="empty-text">Telegram-e kichu pathalei ekhane ashbe.</p>
          </div>
        )}
        <ul className="list">
          {briefing.inbox.map((e) => (
            <li key={e.id} className="list-row">
              <div className="row-title" style={{ fontWeight: 500, fontSize: 15 }}>
                {e.rawText}
              </div>
              <div className="row-meta">
                {e.source} · {e.privacyClass}
                {e.privacyClass === "PRIVATE" ? " 🔒" : ""}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <p className="foot-note">
        Briefing ta Vault theke toiri — kono external news ba paid service na <span className="dot">·</span>{" "}
        Telegram-e pathano hoy shokal 7:30-e
      </p>
      <a className="back-link" href="/">
        ← Vault home
      </a>
    </>
  );
}
