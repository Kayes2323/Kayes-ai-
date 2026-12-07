// Job 4 — Daily Learning & Diary page.
// Today's learnings + skills + pages read + diary (PRIVATE, dashboard only),
// and a calendar-style list of past days.
// The 9:30 PM nudge itself is the Vercel Cron → /api/nudge route, not this page.
"use client";

import { useEffect, useState } from "react";

const BLUE = "#2457C5";
const TEAL = "#0F766E";
const DARK = "#0B1220";

type Day = {
  id: string;
  date: string;
  diary: string | null;
  learnings: string[];
  skillsImproved: string[];
  mood: string | null;
  pagesRead: number;
  book: { id: string; title: string } | null;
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

function todayKey(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-${String(
    now.getUTCDate(),
  ).padStart(2, "0")}`;
}

export default function DaysPage() {
  const [days, setDays] = useState<Day[]>([]);
  const [msg, setMsg] = useState("");
  const [learnings, setLearnings] = useState("");
  const [skills, setSkills] = useState("");
  const [pagesRead, setPagesRead] = useState("");
  const [diary, setDiary] = useState("");
  const [mood, setMood] = useState("");

  async function load() {
    const res = await fetch("/api/days");
    const data = await res.json();
    if (res.ok) setDays(data.days);
  }

  async function loadToday() {
    const res = await fetch(`/api/days?date=${todayKey()}`);
    const data = await res.json();
    if (res.ok && data.day) {
      setLearnings(data.day.learnings.join("\n"));
      setSkills(data.day.skillsImproved.join("\n"));
      setPagesRead(String(data.day.pagesRead ?? 0));
      setDiary(data.day.diary ?? "");
      setMood(data.day.mood ?? "");
    }
  }

  useEffect(() => {
    load();
    loadToday();
  }, []);

  async function saveToday() {
    const res = await fetch("/api/days", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: todayKey(),
        learnings: learnings.split("\n").map((s) => s.trim()).filter(Boolean),
        skillsImproved: skills.split("\n").map((s) => s.trim()).filter(Boolean),
        pagesRead: pagesRead ? parseInt(pagesRead, 10) : 0,
        diary,
        mood: mood || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) setMsg(data.error ?? "Could not save today.");
    else {
      setMsg("Today saved ✓");
      load();
    }
  }

  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: 20, background: "#f6f8fb", minHeight: "100vh" }}>
      <p>
        <a href="/" style={{ color: TEAL }}>
          ← Vault home
        </a>
      </p>
      <h1 style={{ color: DARK, margin: "8px 0 4px" }}>Days &amp; Diary</h1>
      <p style={{ color: "#5b6b7f", marginTop: 0 }}>
        Job 4 — what you learned today, in your own words. Diary is PRIVATE: dashboard only, never Telegram.
      </p>
      {msg && <p style={{ color: TEAL }}>{msg}</p>}

      <section style={box}>
        <h2 style={{ marginTop: 0, color: BLUE }}>Today — {todayKey()}</h2>
        <label style={{ fontSize: 14, fontWeight: 600 }}>What did you learn today? (one per line)</label>
        <textarea value={learnings} onChange={(e) => setLearnings(e.target.value)} rows={3} style={{ ...input, resize: "vertical" }} />
        <label style={{ fontSize: 14, fontWeight: 600 }}>Skills improved (one per line)</label>
        <textarea value={skills} onChange={(e) => setSkills(e.target.value)} rows={2} style={{ ...input, resize: "vertical" }} />
        <label style={{ fontSize: 14, fontWeight: 600 }}>Pages read today</label>
        <input value={pagesRead} onChange={(e) => setPagesRead(e.target.value)} placeholder="0" style={input} inputMode="numeric" />
        <label style={{ fontSize: 14, fontWeight: 600 }}>Diary — how did the day go?</label>
        <textarea value={diary} onChange={(e) => setDiary(e.target.value)} rows={4} placeholder="Smritilipi — in your own words..." style={{ ...input, resize: "vertical" }} />
        <label style={{ fontSize: 14, fontWeight: 600 }}>Mood (optional)</label>
        <input value={mood} onChange={(e) => setMood(e.target.value)} placeholder="e.g. focused, tired, proud" style={input} />
        <button
          onClick={saveToday}
          style={{ background: BLUE, color: "#fff", border: "none", borderRadius: 8, padding: "10px 18px", fontSize: 15, cursor: "pointer" }}
        >
          Save today
        </button>
      </section>

      <section style={box}>
        <h2 style={{ marginTop: 0, color: TEAL }}>Past days</h2>
        {days.length === 0 && <p style={{ color: "#5b6b7f" }}>No days saved yet.</p>}
        <ul style={{ listStyle: "none", padding: 0 }}>
          {days.map((d) => (
            <li key={d.id} style={{ padding: "12px 0", borderBottom: "1px solid #e6ebf2" }}>
              <strong>{new Date(d.date).toLocaleDateString()}</strong>
              {d.mood ? ` · mood: ${d.mood}` : ""}
              {d.pagesRead > 0 ? ` · ${d.pagesRead} pages` : ""}
              {d.book ? ` · book: ${d.book.title}` : ""}
              {d.learnings.length > 0 && (
                <ul style={{ fontSize: 14, marginTop: 4 }}>
                  {d.learnings.map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ul>
              )}
              {d.skillsImproved.length > 0 && (
                <div style={{ fontSize: 14, color: "#5b6b7f" }}>Skills: {d.skillsImproved.join(", ")}</div>
              )}
              {d.diary && <div style={{ fontSize: 14, marginTop: 4 }}>{d.diary}</div>}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
