// Job 2 — Book Tracker page (RESTYLED 2026-12-08, UI/UX jobs 2–5).
// List books with progress, open one to see page-wise notes + sessions,
// add a note (page + text) or log a reading session (start → end page).
// Same API calls, field names and labels as before — only the presentation
// changed to the shared component library + globals.css design system.
// Colours: Blue #2457C5, Teal #0F766E, Amber #F4B740, dark #0B1220.
"use client";

import { useEffect, useState } from "react";
import Card from "@/src/components/Card";
import Button from "@/src/components/Button";
import Input from "@/src/components/Input";
import Textarea from "@/src/components/Textarea";
import ProgressBar from "@/src/components/ProgressBar";
import EmptyState from "@/src/components/EmptyState";
import SectionHeader from "@/src/components/SectionHeader";
import ErrorNotice from "@/src/components/ErrorNotice";
import Skeleton from "@/src/components/Skeleton";
import { apiFetch } from "@/src/lib/api";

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

export default function BooksPage() {
  const [loadState, setLoadState] = useState<"loading" | "ok" | "error">("loading");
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
    try {
      const res = await apiFetch("/api/books");
      const data = await res.json();
      if (res.ok) {
          setBooks(data.books);
          setLoadState("ok");
        } else {
          setLoadState("error");
        }
    } catch {
      setLoadState("error");
    }
  }

  async function loadDetail(id: string) {
    const res = await apiFetch(`/api/books/${id}`);
    const data = await res.json();
    if (res.ok) setDetail({ ...data.book, pagesToday: data.pagesToday });
    else setMsg(data.error ?? "Could not load the book.");
  }

  useEffect(() => {
    loadBooks();
  }, []);

  async function addBook() {
    if (!title.trim()) return;
    const res = await apiFetch("/api/books", {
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
    const res = await apiFetch(`/api/books/${detail.id}/notes`, {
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
    const res = await apiFetch(`/api/books/${detail.id}/sessions`, {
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
    const res = await apiFetch(`/api/books/${detail.id}`, {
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
    <>
      <SectionHeader
        title="Books"
        sub="Page-wise notes, reading sessions and pages read today."
      />
      {msg && <p className="msg">{msg}</p>}

      <Card title="Add a book">
        <Input
          label="Title — e.g. The 48 Laws of Power"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <Input
          label="Author (optional)"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
        />
        <Input
          label="Edition (optional — page numbers change by edition)"
          value={edition}
          onChange={(e) => setEdition(e.target.value)}
        />
        <Input
          label="Total pages (optional)"
          value={totalPages}
          onChange={(e) => setTotalPages(e.target.value)}
          inputMode="numeric"
        />
        <Button onClick={addBook} disabled={!title.trim()}>
          Add book
        </Button>
      </Card>

      <Card title="My books">
        {loadState === "loading" && <Skeleton />}
        {loadState === "error" && <ErrorNotice what="books" onRetry={loadBooks} />}
        {loadState === "ok" && books.length === 0 && (
          <EmptyState title="No books yet" text="Add the first one above." />
        )}
        <ul className="list">
          {books.map((b) => (
            <li key={b.id} className="list-row">
              <button onClick={() => loadDetail(b.id)} className="row-title-link">
                {b.title}
              </button>
              <div className="row-meta">
                {b.author ? `${b.author} · ` : ""}
                {b.totalPages ? `page ${b.currentPage} / ${b.totalPages} · ` : `page ${b.currentPage} · `}
                {b.status} · {b._count.notes} notes · {b._count.sessions} sessions
              </div>
              {b.totalPages && (
                <ProgressBar current={b.currentPage} total={b.totalPages} label={`${b.title}: page ${b.currentPage} of ${b.totalPages}`} />
              )}
            </li>
          ))}
        </ul>
      </Card>

      {detail && (
        <Card title={detail.title}>
          <p className="muted">
            {detail.author ? `${detail.author} · ` : ""}
            {detail.edition ? `Edition: ${detail.edition} · ` : ""}
            Page {detail.currentPage}
            {detail.totalPages ? ` / ${detail.totalPages}` : ""} · {detail.status} ·{" "}
            <strong>{detail.pagesToday} pages today</strong>
          </p>
          <div className="status-pills" role="group" aria-label="Book status">
            {["READING", "PAUSED", "FINISHED"].map((s) => (
              <button
                key={s}
                onClick={() => setStatus(s)}
                className={`status-pill${detail.status === s ? " active" : ""}`}
                aria-pressed={detail.status === s}
              >
                {s}
              </button>
            ))}
          </div>

          <h3 className="subhead">Add a page note</h3>
          <Input
            label="Page number"
            value={notePage}
            onChange={(e) => setNotePage(e.target.value)}
            inputMode="numeric"
          />
          <Textarea
            label="Note"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            rows={3}
            placeholder="What was written there, in your own words..."
          />
          <Button variant="teal" onClick={addNote} disabled={!notePage || !noteText.trim()}>
            Save note
          </Button>

          <h3 className="subhead">Log a reading session</h3>
          <div className="inline-row">
            <Input
              label="Start page"
              value={startPage}
              onChange={(e) => setStartPage(e.target.value)}
              inputMode="numeric"
            />
            <Input
              label="End page"
              value={endPage}
              onChange={(e) => setEndPage(e.target.value)}
              inputMode="numeric"
            />
          </div>
          <Button onClick={addSession} disabled={!startPage || !endPage}>
            Save session
          </Button>

          <h3 className="subhead">Page notes</h3>
          {detail.notes.length === 0 && <p className="muted">No notes yet.</p>}
          <ul>
            {detail.notes.map((n) => (
              <li key={n.id}>
                <strong>Page {n.page}:</strong> {n.text}
              </li>
            ))}
          </ul>

          <h3 className="subhead">Recent sessions</h3>
          {detail.sessions.length === 0 && <p className="muted">No sessions yet.</p>}
          <ul>
            {detail.sessions.map((s) => (
              <li key={s.id}>
                {new Date(s.date).toLocaleDateString()}: pages {s.startPage} → {s.endPage} ({s.endPage - s.startPage} pages)
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
