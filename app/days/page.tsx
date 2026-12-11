// Job 4 — Daily Learning & Diary page (RESTYLED 2026-12-08, UI/UX jobs 2–5).
// Today's learnings + skills + pages read + diary (PRIVATE, dashboard only),
// and a calendar-style list of past days.
// The 9:30 PM nudge itself is the Vercel Cron → /api/nudge route, not this page.
// Same API calls, field names and labels as before — only the presentation
// changed to the shared component library + globals.css design system.
"use client";

import { useEffect, useState } from "react";
import { dhakaToday } from "@/src/lib/dhaka";
import Card from "@/src/components/Card";
import Button from "@/src/components/Button";
import Input from "@/src/components/Input";
import Textarea from "@/src/components/Textarea";
import EmptyState from "@/src/components/EmptyState";
import SectionHeader from "@/src/components/SectionHeader";
import ErrorNotice from "@/src/components/ErrorNotice";
import Skeleton from "@/src/components/Skeleton";
import { apiFetch } from "@/src/lib/api";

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

function todayKey(): string {
  return dhakaToday(); // Asia/Dhaka day, not UTC
}

export default function DaysPage() {
  const [loadState, setLoadState] = useState<"loading" | "ok" | "error">("loading");
  const [days, setDays] = useState<Day[]>([]);
  const [msg, setMsg] = useState("");
  const [learnings, setLearnings] = useState("");
  const [skills, setSkills] = useState("");
  const [pagesRead, setPagesRead] = useState("");
  const [diary, setDiary] = useState("");
  const [mood, setMood] = useState("");

  async function load() {
    try {
      const res = await apiFetch("/api/days");
      const data = await res.json();
      if (res.ok) {
          setDays(data.days);
          setLoadState("ok");
        } else {
          setLoadState("error");
        }
    } catch {
      setLoadState("error");
    }
  }

  async function loadToday() {
    const res = await apiFetch(`/api/days?date=${todayKey()}`);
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
    const res = await apiFetch("/api/days", {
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
    <>
      <SectionHeader
        title="Days & Diary"
        sub="What you learned today, in your own words. Your diary is private: dashboard only, never Telegram."
      />
      {msg && <p className="msg">{msg}</p>}

      <Card title={`Today — ${todayKey()}`}>
        <Textarea
          label="What did you learn today? (one per line)"
          value={learnings}
          onChange={(e) => setLearnings(e.target.value)}
          rows={3}
        />
        <Textarea
          label="Skills improved (one per line)"
          value={skills}
          onChange={(e) => setSkills(e.target.value)}
          rows={2}
        />
        <Input
          label="Pages read today"
          value={pagesRead}
          onChange={(e) => setPagesRead(e.target.value)}
          placeholder="0"
          inputMode="numeric"
        />
        <Textarea
          label="Diary — how did the day go?"
          value={diary}
          onChange={(e) => setDiary(e.target.value)}
          rows={4}
          placeholder="In your own words..."
        />
        <Input
          label="Mood (optional)"
          value={mood}
          onChange={(e) => setMood(e.target.value)}
          placeholder="e.g. focused, tired, proud"
        />
        <Button onClick={saveToday}>Save today</Button>
      </Card>

      <Card title="Past days" tone="teal">
        {loadState === "loading" && <Skeleton />}
        {loadState === "error" && <ErrorNotice what="days" onRetry={load} />}
        {loadState === "ok" && days.length === 0 && (
          <EmptyState title="No days saved yet" text="Save today above and it will appear here." />
        )}
        <ul className="list">
          {days.map((d) => (
            <li key={d.id} className="list-row">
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
                <div className="row-meta">Skills: {d.skillsImproved.join(", ")}</div>
              )}
              {d.diary && <div style={{ fontSize: 14, marginTop: 4 }}>{d.diary}</div>}
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
