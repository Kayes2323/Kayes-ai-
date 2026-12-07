// Minimal Job 1 dashboard — API-first, no heavy UI lib.
// Two things only: (1) a capture box that saves a PRIVATE note via /api/capture,
// (2) a search box that queries /api/search and shows grouped results.
// Colours from kayes-ai-design-tokens.css: Blue #2457C5, Teal #0F766E,
// Amber #F4B740, dark KAYES AI #0B1220.
"use client";

import { useState } from "react";

const BLUE = "#2457C5";
const TEAL = "#0F766E";
const AMBER = "#F4B740";
const DARK = "#0B1220";

type SearchResults = {
  inbox: { id: string; rawText: string; source: string; createdAt: string }[];
  books: { id: string; title: string; author: string | null; currentPage: number; status: string }[];
  notes: { id: string; bookId: string; page: number; text: string; createdAt: string }[];
  days: { id: string; date: string; diary: string | null; createdAt: string }[];
  ideas: { id: string; text: string; createdAt: string }[];
  videos: { id: string; url: string; title: string; channel: string | null; createdAt: string }[];
  podcasts: { id: string; show: string; episode: string; createdAt: string }[];
};

const box: React.CSSProperties = {
  border: "1px solid #d7dee8",
  borderRadius: 12,
  padding: 16,
  marginBottom: 20,
  background: "#fff",
};

const input: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: 10,
  borderRadius: 8,
  border: "1px solid #c3ccd9",
  fontSize: 15,
};

export default function Home() {
  const [text, setText] = useState("");
  const [saveMsg, setSaveMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState("");
  const [level, setLevel] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [searching, setSearching] = useState(false);

  async function save() {
    if (!text.trim()) return;
    setSaving(true);
    setSaveMsg("");
    try {
      const res = await fetch("/api/capture", {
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
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q.trim())}`);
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
    <main style={{ maxWidth: 720, margin: "0 auto", padding: 20, background: "#f6f8fb", minHeight: "100vh" }}>
      <h1 style={{ color: DARK, margin: "8px 0 4px" }}>Learning Vault</h1>
      <p style={{ color: "#5b6b7f", marginTop: 0 }}>
        Capture in seconds. Find it forever. Jobs 1–5 — Capture, Books, Videos, Days, Podcasts &amp; Habits.
      </p>

      <nav style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
        {[
          ["/books", "Books"],
          ["/videos", "Videos"],
          ["/days", "Days & Diary"],
          ["/podcasts", "Podcasts"],
          ["/habits", "Habits"],
        ].map(([href, label]) => (
          <a
            key={href}
            href={href}
            style={{
              background: TEAL,
              color: "#fff",
              borderRadius: 8,
              padding: "8px 14px",
              fontSize: 14,
              textDecoration: "none",
              fontWeight: 600,
            }}
          >
            {label}
          </a>
        ))}
      </nav>

      <section style={box}>
        <h2 style={{ marginTop: 0, color: BLUE }}>Save something</h2>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          placeholder="A thought, a book page (e.g. 48 Laws page 112...), a video link, a diary line..."
          style={{ ...input, resize: "vertical" }}
        />
        <p style={{ fontSize: 13, color: "#5b6b7f" }}>
          Saved as <strong>PRIVATE</strong> from this dashboard. Telegram capture is PUBLIC only —
          never send private diary or book notes there.
        </p>
        <button
          onClick={save}
          disabled={saving || !text.trim()}
          style={{
            background: saving ? "#9db6e8" : BLUE,
            color: "#fff",
            border: "none",
            borderRadius: 8,
            padding: "10px 20px",
            fontSize: 15,
            cursor: saving ? "wait" : "pointer",
          }}
        >
          {saving ? "Saving..." : "Save to vault"}
        </button>
        {saveMsg && <p style={{ color: TEAL }}>{saveMsg}</p>}
      </section>

      <section style={box}>
        <h2 style={{ marginTop: 0, color: TEAL }}>Search the vault</h2>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && search()}
            placeholder="Try: a word you wrote, a book title, a page number..."
            style={input}
          />
          <button
            onClick={search}
            disabled={searching || !q.trim()}
            style={{
              background: TEAL,
              color: "#fff",
              border: "none",
              borderRadius: 8,
              padding: "10px 18px",
              fontSize: 15,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            {searching ? "..." : "Search"}
          </button>
        </div>
        {level && <p style={{ color: "#5b6b7f" }}>{level}</p>}

        {results && (
          <div>
            <p style={{ fontWeight: 600 }}>
              {total === 0 ? "Nothing found yet — save something first." : `${total} result${total === 1 ? "" : "s"}`}
            </p>

            {results.inbox.length > 0 && (
              <section>
                <h3 style={{ color: BLUE }}>Inbox captures</h3>
                <ul>
                  {results.inbox.map((r) => (
                    <li key={r.id}>
                      {r.rawText} <small style={{ color: "#5b6b7f" }}>({r.source})</small>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {results.books.length > 0 && (
              <section>
                <h3 style={{ color: BLUE }}>Books</h3>
                <ul>
                  {results.books.map((b) => (
                    <li key={b.id}>
                      {b.title}
                      {b.author ? ` — ${b.author}` : ""} (page {b.currentPage}, {b.status})
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {results.notes.length > 0 && (
              <section>
                <h3 style={{ color: BLUE }}>Book notes</h3>
                <ul>
                  {results.notes.map((n) => (
                    <li key={n.id}>
                      Page {n.page}: {n.text}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {results.days.length > 0 && (
              <section>
                <h3 style={{ color: BLUE }}>Days / diary</h3>
                <ul>
                  {results.days.map((d) => (
                    <li key={d.id}>
                      {new Date(d.date).toLocaleDateString()}: {d.diary}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {results.ideas.length > 0 && (
              <section>
                <h3 style={{ color: BLUE }}>Ideas</h3>
                <ul>
                  {results.ideas.map((i) => (
                    <li key={i.id}>{i.text}</li>
                  ))}
                </ul>
              </section>
            )}

            {results.videos.length > 0 && (
              <section>
                <h3 style={{ color: BLUE }}>Videos</h3>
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
              </section>
            )}

            {results.podcasts.length > 0 && (
              <section>
                <h3 style={{ color: BLUE }}>Podcasts</h3>
                <ul>
                  {results.podcasts.map((p) => (
                    <li key={p.id}>
                      {p.show} — {p.episode}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </section>

      <p style={{ fontSize: 13, color: "#5b6b7f" }}>
        Voice transcription is not in Job 1 — <span style={{ color: AMBER, fontWeight: 700 }}>●</span> coming
        later (local Whisper). Semantic search (pgvector) also comes later.
      </p>
    </main>
  );
}
