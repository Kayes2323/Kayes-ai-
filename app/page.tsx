// Home dashboard — UI REDESIGN (2026-12-08).
// Real app home, mobile-first: mascot greeting, search on top, quick capture,
// today's snapshot stats, nav cards to every section, grouped search results.
// Same API calls as before — /api/capture (PRIVATE), /api/search, and read-only
// counts from /api/books, /api/videos, /api/podcasts, /api/habits, /api/days.
// Nothing about the APIs changed; only the presentation did.
"use client";

import { dhakaToday } from "@/src/lib/dhaka";
import Link from "next/link";
import { useEffect, useState } from "react";
import Icon from "@/src/components/Icon";
import EmptyState from "@/src/components/EmptyState";
import { apiFetch } from "@/src/lib/api";

type SearchResults = {
  inbox: { id: string; rawText: string; source: string; createdAt: string }[];
  books: { id: string; title: string; author: string | null; currentPage: number; status: string }[];
  notes: { id: string; bookId: string; page: number; text: string; createdAt: string }[];
  days: { id: string; date: string; diary: string | null; createdAt: string }[];
  ideas: { id: string; text: string; createdAt: string }[];
  videos: { id: string; url: string; title: string; channel: string | null; createdAt: string }[];
  podcasts: { id: string; show: string; episode: string; createdAt: string }[];
};

function todayKey(): string {
  return dhakaToday(); // Asia/Dhaka day, not UTC
}

function dhakaDate(): string {
  return new Date().toLocaleDateString("en-GB", {
    timeZone: "Asia/Dhaka",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function Home() {
  const [text, setText] = useState("");
  const [saveMsg, setSaveMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState("");
  const [level, setLevel] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);

  // Today's snapshot — read-only counts, fail soft (show "—" if offline).
  const [pagesToday, setPagesToday] = useState<number | null>(null);
  const [bestStreak, setBestStreak] = useState<number | null>(null);
  const [bookCount, setBookCount] = useState<number | null>(null);
  const [videoCount, setVideoCount] = useState<number | null>(null);
  const [podcastCount, setPodcastCount] = useState<number | null>(null);
  const [habitCount, setHabitCount] = useState<number | null>(null);
  const [lib, setLib] = useState<{ books: number; notes: number; videos: number; diary: number } | null>(null);

  useEffect(() => {
    async function loadStats() {
      const [books, videos, podcasts, habits, day] = await Promise.allSettled([
        apiFetch("/api/books").then((r) => r.json()),
        apiFetch("/api/videos").then((r) => r.json()),
        apiFetch("/api/podcasts").then((r) => r.json()),
        apiFetch("/api/habits").then((r) => r.json()),
        apiFetch(`/api/days?date=${todayKey()}`).then((r) => r.json()),
      ]);
      if (books.status === "fulfilled" && Array.isArray(books.value.books)) {
        setBookCount(books.value.books.length);
      }
      if (videos.status === "fulfilled" && Array.isArray(videos.value.videos)) {
        setVideoCount(videos.value.videos.length);
      }
      if (podcasts.status === "fulfilled" && Array.isArray(podcasts.value.podcasts)) {
        setPodcastCount(podcasts.value.podcasts.length);
      }
      if (habits.status === "fulfilled" && Array.isArray(habits.value.habits)) {
        const hs = habits.value.habits as { streak: number }[];
        setHabitCount(hs.length);
        setBestStreak(hs.reduce((m, h) => Math.max(m, h.streak ?? 0), 0));
      }
      if (day.status === "fulfilled" && day.value.day) {
        setPagesToday(day.value.day.pagesRead ?? 0);
      } else if (day.status === "fulfilled") {
        setPagesToday(0);
      }
    }
    loadStats();
    apiFetch("/api/stats").then((r) => (r.ok ? r.json() : null)).then((d) => { if (d?.stats) setLib(d.stats); }).catch(() => {});
  }, []);

  async function save() {
    if (!text.trim()) return;
    setSaving(true);
    setSaveMsg("");
    try {
      const res = await apiFetch("/api/capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Dashboard capture is PRIVATE by default — diary / book notes never
        // go through Telegram. Change to PUBLIC only for a public link/idea.
        body: JSON.stringify({ text, source: "DASHBOARD", privacyClass: "PRIVATE" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveMsg(`Could not save: ${data.error ?? res.status}`);
      } else {
        setSaveMsg(`Saved ✓ at ${new Date(data.createdAt).toLocaleString()}`);
        setText("");
      }
    } catch {
      setSaveMsg("Could not save — check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  async function search() {
    if (!q.trim()) return;
    setSearching(true);
    setResults(null);
    setSearched(false);
    try {
      const res = await apiFetch(`/api/search?q=${encodeURIComponent(q.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        setLevel(`Error: ${data.error ?? res.status}`);
      } else {
        setLevel(`Search level: ${data.level}`);
        setResults(data.results as SearchResults);
      }
    } catch {
      setLevel("Search failed — check your connection and try again.");
    } finally {
      setSearching(false);
      setSearched(true);
    }
  }

  const total =
    (results?.inbox.length ?? 0) +
    (results?.books.length ?? 0) +
    (results?.notes.length ?? 0) +
    (results?.days.length ?? 0) +
    (results?.ideas.length ?? 0) +
    (results?.videos.length ?? 0) +
    (results?.podcasts.length ?? 0);

  return (
    <>
      {/* ---- Hero: mascot greeting ---- */}
      <section className="hero">
        <img
          src="/mascot/master-anchor.webp"
          alt="Kayes — your KAYES AI mascot"
          className="hero-mascot"
          width={96}
          height={96}
        />
        <div>
          <h1 className="hero-greeting">Welcome back, Kayes</h1>
          <p className="hero-date">{dhakaDate()}</p>
          <p className="hero-line">What did you learn today? Save it before it slips away.</p>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.dispatchEvent(new Event("kayes:replay-intro"))}>
            Replay welcome
          </button>
        </div>
      </section>

      {/* ---- Search on top ---- */}
      <section className="card">
        <div className="search-row">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && search()}
            placeholder="Search your vault — a word, a book, a page..."
            className="input"
            aria-label="Search the vault"
          />
          <button onClick={search} disabled={searching || !q.trim()} className="btn btn-teal">
            {searching ? "…" : "Search"}
          </button>
        </div>
        {level && <p className="small" style={{ marginTop: 8, marginBottom: 0 }}>{level}</p>}

        {searched && results && total === 0 && (
          <EmptyState
            title={`Nothing found for “${q}”`}
            text="Try a different word — or save it first with the box below."
          />
        )}

        {results && total > 0 && (
          <div>
            <p style={{ fontWeight: 700, margin: "12px 0 0" }}>
              {total} result{total === 1 ? "" : "s"}
            </p>
            {results.inbox.length > 0 && (
              <div className="result-group">
                <h3>Inbox captures</h3>
                <ul>
                  {results.inbox.map((r) => (
                    <li key={r.id}>
                      {r.rawText} <span className="small">({r.source})</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {results.books.length > 0 && (
              <div className="result-group">
                <h3>Books</h3>
                <ul>
                  {results.books.map((b) => (
                    <li key={b.id}>
                      {b.title}
                      {b.author ? ` — ${b.author}` : ""} (page {b.currentPage}, {b.status})
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {results.notes.length > 0 && (
              <div className="result-group">
                <h3>Book notes</h3>
                <ul>
                  {results.notes.map((n) => (
                    <li key={n.id}>
                      Page {n.page}: {n.text}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {results.days.length > 0 && (
              <div className="result-group">
                <h3>Days / diary</h3>
                <ul>
                  {results.days.map((d) => (
                    <li key={d.id}>
                      {new Date(d.date).toLocaleDateString()}: {d.diary}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {results.ideas.length > 0 && (
              <div className="result-group">
                <h3>Ideas</h3>
                <ul>
                  {results.ideas.map((i) => (
                    <li key={i.id}>{i.text}</li>
                  ))}
                </ul>
              </div>
            )}
            {results.videos.length > 0 && (
              <div className="result-group">
                <h3>Videos</h3>
                <ul>
                  {results.videos.map((v) => (
                    <li key={v.id}>
                      <a href={v.url} target="_blank" rel="noreferrer">
                        {v.title}
                      </a>
                      {v.channel ? ` — ${v.channel}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {results.podcasts.length > 0 && (
              <div className="result-group">
                <h3>Podcasts</h3>
                <ul>
                  {results.podcasts.map((p) => (
                    <li key={p.id}>
                      {p.show} — {p.episode}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ---- Quick capture ---- */}
      <section className="card">
        <h2 className="card-title">Save something — in seconds</h2>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          placeholder="A thought, a book page (e.g. 48 Laws page 112...), a video link, a diary line..."
          className="textarea"
          aria-label="Save something to the vault"
        />
        <p className="small">
          Saved as <strong>PRIVATE</strong> from this dashboard. Telegram capture is PUBLIC only —
          never send private diary or book notes there.
        </p>
        <button onClick={save} disabled={saving || !text.trim()} className="btn btn-block">
          {saving ? "Saving…" : "Save to vault"}
        </button>
        {saveMsg && <p className="msg" style={{ marginBottom: 0 }}>{saveMsg}</p>}
      </section>

      {/* ---- Today's snapshot ---- */}
      <div className="stat-grid" aria-label="Today's snapshot">
        <div className="stat">
          <div className="stat-num">{pagesToday ?? "—"}</div>
          <div className="stat-label">pages read today</div>
        </div>
        <div className="stat">
          <div className="stat-num teal">{bestStreak ?? "—"}</div>
          <div className="stat-label">best habit streak (days)</div>
        </div>
        <div className="stat">
          <div className="stat-num blue">{bookCount ?? "—"}</div>
          <div className="stat-label">books in the vault</div>
        </div>
      </div>

      {/* ---- Knowledge Library (counts from your own data) ---- */}
      <section className="card" aria-label="Knowledge Library">
        <h2 className="card-title">Knowledge Library</h2>
        <p className="small" style={{ marginTop: 0 }}>Books, notes, videos and diary entries in one searchable layer.</p>
        <div className="stat-grid">
          {([["Books", lib?.books], ["Notes", lib?.notes], ["Videos", lib?.videos], ["Diary", lib?.diary]] as const).map(([label, n]) => (
            <div className="stat" key={label}>
              <div className="stat-num blue">{n ?? "—"}</div>
              <div className="stat-label">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ---- Nav cards ---- */}
      <nav className="nav-cards" aria-label="Vault sections">
        <Link href="/books" className="nav-card">
          <div className="nav-card-icon"><Icon name="book" /></div>
          <div className="nav-card-title">Books</div>
          <div className="nav-card-count">{bookCount === null ? "—" : `${bookCount} saved`}</div>
          <div className="nav-card-sub">Page-wise notes &amp; sessions</div>
        </Link>
        <Link href="/videos" className="nav-card">
          <div className="nav-card-icon"><Icon name="video" /></div>
          <div className="nav-card-title">Videos</div>
          <div className="nav-card-count">{videoCount === null ? "—" : `${videoCount} saved`}</div>
          <div className="nav-card-sub">Never lose a good video</div>
        </Link>
        <Link href="/days" className="nav-card">
          <div className="nav-card-icon"><Icon name="calendar" /></div>
          <div className="nav-card-title">Days &amp; Diary</div>
          <div className="nav-card-count">{pagesToday === null ? "—" : `${pagesToday} pages today`}</div>
          <div className="nav-card-sub">What you learned today</div>
        </Link>
        <Link href="/podcasts" className="nav-card">
          <div className="nav-card-icon"><Icon name="headphones" /></div>
          <div className="nav-card-title">Podcasts</div>
          <div className="nav-card-count">{podcastCount === null ? "—" : `${podcastCount} episodes`}</div>
          <div className="nav-card-sub">Learnings you will live</div>
        </Link>
        <Link href="/habits" className="nav-card nav-card-wide">
          <div className="nav-card-icon"><Icon name="flame" /></div>
          <div className="nav-card-title">Habits</div>
          <div className="nav-card-count">
            {habitCount === null ? "—" : `${habitCount} habit${habitCount === 1 ? "" : "s"} · best streak ${bestStreak ?? "—"} days`}
          </div>
          <div className="nav-card-sub">Change one habit at a time — check today.</div>
        </Link>
        <Link href="/briefing" className="nav-card nav-card-wide">
          <div className="nav-card-icon"><Icon name="sun" /></div>
          <div className="nav-card-title">Morning Briefing</div>
          <div className="nav-card-count">7:30 AM Dhaka, every day</div>
          <div className="nav-card-sub">Habits due, books in progress, yesterday&apos;s learnings.</div>
        </Link>
      </nav>

      <p className="foot-note">
        Voice transcription — <span className="dot">●</span> coming later (local Whisper).
        Semantic search (pgvector) also comes later.
      </p>
    </>
  );
}
