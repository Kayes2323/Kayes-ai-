// Job 2 — Book Tracker page.
// List books with progress, open one to see page-wise notes + sessions,
// add a note (page + text) or log a reading session (start → end page).
// Colours from kayes-ai-design-tokens.css: Blue #2457C5, Teal #0F766E, Amber #F4B740.
"use client";

import { useEffect, useState } from "react";

const BLUE = "#2457C5";
const TEAL = "#0F766E";
const DARK = "#0B1220";

type Book = {
  id: string;
  title: string;
  author: string | null;
  edition: string | null;
  status: string;
  totalPages: number | null;
  currentPage: number;
  _count: { notes: number; sessions: number };
};

type BookDetail = {
  id: string;
  title: string;
  author: string | null;
  edition: string | null;
  status: string;
  totalPages: number | null;
  currentPage: number;
  notes: { id: string; page: number; text: string; createdAt: string }[];
  sessions: { id: string; date: string; startPage: number; endPage: number }[];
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
  marginBottom: 8,
};

const btn: React.CSSProperties = {
  background: BLUE,
  color: "#fff",
  border: "none",
  borderRadius: 8,
  padding: "10px 18px",
  fontSize: 15,
  cursor: "pointer",
};

export default function BooksPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [detail, setDetail] = useState<(BookDetail & { pagesToday: number }) | null>(null);
  const [msg, setMsg] = useState("");
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [edition, setEdition] = useState("");
  const [totalPages, setTotalPages] = useState("");
  const [notePage, setNotePage] = useState("");
  const [noteText, setNoteText] = useState("");
  const [startPage, setStartPage] = useState("");
  const [endPage, setEndPage] = useState("");

  async function loadBooks() {
    const res = await fetch("/api/books");
    const data = await res.json();
    if (res.ok) setBooks(data.books);
  }

  async function loadDetail(id: string) {
    const res = await fetch(`/api/books/${id}`);
    const data = await res.json();
    if (res.ok) setDetail({ ...data.book, pagesToday: data.pagesToday });
    else setMsg(data.error ?? "Could not load the book.");
  }

  useEffect(() => {
    loadBooks();
  }, []);

  async function addBook() {
    if (!title.trim()) return;
    const res = await fetch("/api/books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        author: author || undefined,
        edition: edition || undefined,
        totalPages: totalPages ? parseInt(totalPages, 10) : undefined,
        status: "READING",
      }),
    });
    const data = await res.json();
    if (!res.ok) setMsg(data.error ?? "Could not add the book.");
    else {
      setMsg(`Added “${data.book.title}”.`);
      setTitle("");
      setAuthor("");
      setEdition("");
      setTotalPages("");
      loadBooks();
    }
  }

  async function addNote() {
    if (!detail || !notePage || !noteText.trim()) return;
    const res = await fetch(`/api/books/${detail.id}/notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ page: parseInt(notePage, 10), text: noteText }),
    });
    const data = await res.json();
    if (!res.ok) setMsg(data.error ?? "Could not save the note.");
    else {
      setMsg(`Note saved on page ${data.note.page}.`);
      setNotePage("");
      setNoteText("");
      loadDetail(detail.id);
      loadBooks();
    }
  }

  async function addSession() {
    if (!detail || !startPage || !endPage) return;
    const res = await fetch(`/api/books/${detail.id}/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ startPage: parseInt(startPage, 10), endPage: parseInt(endPage, 10) }),
    });
    const data = await res.json();
    if (!res.ok) setMsg(data.error ?? "Could not save the session.");
    else {
      setMsg(`Session saved — ${data.pagesRead} pages read.`);
      setStartPage("");
      setEndPage("");
      loadDetail(detail.id);
      loadBooks();
    }
  }

  async function setStatus(status: string) {
    if (!detail) return;
    const res = await fetch(`/api/books/${detail.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      loadDetail(detail.id);
      loadBooks();
    }
  }

  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: 20, background: "#f6f8fb", minHeight: "100vh" }}>
      <p>
        <a href="/" style={{ color: TEAL }}>
          ← Vault home
        </a>
      </p>
      <h1 style={{ color: DARK, margin: "8px 0 4px" }}>Books</h1>
      <p style={{ color: "#5b6b7f", marginTop: 0 }}>
        Job 2 — page-wise notes, reading sessions, pages read today. First book: The 48 Laws of Power.
      </p>
      {msg && <p style={{ color: TEAL }}>{msg}</p>}

      <section style={box}>
        <h2 style={{ marginTop: 0, color: BLUE }}>Add a book</h2>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title — e.g. The 48 Laws of Power" style={input} />
        <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Author (optional)" style={input} />
        <input value={edition} onChange={(e) => setEdition(e.target.value)} placeholder="Edition (optional — page numbers change by edition)" style={input} />
        <input value={totalPages} onChange={(e) => setTotalPages(e.target.value)} placeholder="Total pages (optional)" style={input} inputMode="numeric" />
        <button onClick={addBook} disabled={!title.trim()} style={btn}>
          Add book
        </button>
      </section>

      <section style={box}>
        <h2 style={{ marginTop: 0, color: BLUE }}>My books</h2>
        {books.length === 0 && <p style={{ color: "#5b6b7f" }}>No books yet — add the first one above.</p>}
        <ul style={{ listStyle: "none", padding: 0 }}>
          {books.map((b) => (
            <li key={b.id} style={{ padding: "10px 0", borderBottom: "1px solid #e6ebf2" }}>
              <button
                onClick={() => loadDetail(b.id)}
                style={{ background: "none", border: "none", padding: 0, fontSize: 16, fontWeight: 700, color: BLUE, cursor: "pointer", textAlign: "left" }}
              >
                {b.title}
              </button>
              <div style={{ fontSize: 14, color: "#5b6b7f" }}>
                {b.author ? `${b.author} · ` : ""}
                {b.totalPages ? `page ${b.currentPage} / ${b.totalPages} · ` : `page ${b.currentPage} · `}
                {b.status} · {b._count.notes} notes · {b._count.sessions} sessions
              </div>
              {b.totalPages && (
                <div style={{ height: 8, background: "#e6ebf2", borderRadius: 4, marginTop: 6 }}>
                  <div
                    style={{
                      height: 8,
                      width: `${Math.min(100, Math.round((b.currentPage / b.totalPages) * 100))}%`,
                      background: TEAL,
                      borderRadius: 4,
                    }}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      {detail && (
        <section style={box}>
          <h2 style={{ marginTop: 0, color: BLUE }}>{detail.title}</h2>
          <p style={{ color: "#5b6b7f" }}>
            {detail.author ? `${detail.author} · ` : ""}
            {detail.edition ? `Edition: ${detail.edition} · ` : ""}
            Page {detail.currentPage}
            {detail.totalPages ? ` / ${detail.totalPages}` : ""} · {detail.status} ·{" "}
            <strong>{detail.pagesToday} pages today</strong>
          </p>
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            {["READING", "PAUSED", "FINISHED"].map((s) => (
              <button
                key={s}
                onClick={() => setStatus(s)}
                style={{ ...btn, background: detail.status === s ? TEAL : "#8a99ad", padding: "6px 12px", fontSize: 13 }}
              >
                {s}
              </button>
            ))}
          </div>

          <h3 style={{ color: BLUE }}>Add a page note</h3>
          <input value={notePage} onChange={(e) => setNotePage(e.target.value)} placeholder="Page number" style={input} inputMode="numeric" />
          <textarea value={noteText} onChange={(e) => setNoteText(e.target.value)} rows={3} placeholder="What was written there, in your own words..." style={{ ...input, resize: "vertical" }} />
          <button onClick={addNote} disabled={!notePage || !noteText.trim()} style={{ ...btn, background: TEAL }}>
            Save note
          </button>

          <h3 style={{ color: BLUE, marginTop: 20 }}>Log a reading session</h3>
          <div style={{ display: "flex", gap: 8 }}>
            <input value={startPage} onChange={(e) => setStartPage(e.target.value)} placeholder="Start page" style={input} inputMode="numeric" />
            <input value={endPage} onChange={(e) => setEndPage(e.target.value)} placeholder="End page" style={input} inputMode="numeric" />
          </div>
          <button onClick={addSession} disabled={!startPage || !endPage} style={btn}>
            Save session
          </button>

          <h3 style={{ color: BLUE, marginTop: 20 }}>Page notes</h3>
          {detail.notes.length === 0 && <p style={{ color: "#5b6b7f" }}>No notes yet.</p>}
          <ul>
            {detail.notes.map((n) => (
              <li key={n.id}>
                <strong>Page {n.page}:</strong> {n.text}
              </li>
            ))}
          </ul>

          <h3 style={{ color: BLUE }}>Recent sessions</h3>
          {detail.sessions.length === 0 && <p style={{ color: "#5b6b7f" }}>No sessions yet.</p>}
          <ul>
            {detail.sessions.map((s) => (
              <li key={s.id}>
                {new Date(s.date).toLocaleDateString()}: pages {s.startPage} → {s.endPage} ({s.endPage - s.startPage} pages)
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
