// Job 5 (part 2) — Habit Tracker page (RESTYLED 2026-12-08, UI/UX jobs 2–5).
// Add a habit to change + its replacement, then check today done/missed.
// Streak is computed from HabitCheck rows — consecutive done days ending today
// (or yesterday, if today is not checked yet).
// Same API calls, field names and labels as before — only the presentation
// changed to the shared component library + globals.css design system.
"use client";

import { useEffect, useState } from "react";
import Card from "@/src/components/Card";
import Button from "@/src/components/Button";
import Input from "@/src/components/Input";
import EmptyState from "@/src/components/EmptyState";
import SectionHeader from "@/src/components/SectionHeader";
import ErrorNotice from "@/src/components/ErrorNotice";
import Skeleton from "@/src/components/Skeleton";
import { apiFetch } from "@/src/lib/api";

type Habit = {
  id: string;
  name: string;
  why: string | null;
  replacement: string | null;
  streak: number;
  checkedToday: boolean;
  todayDone: boolean | null;
};

export default function HabitsPage() {
  const [loadState, setLoadState] = useState<"loading" | "ok" | "error">("loading");
  const [habits, setHabits] = useState<Habit[]>([]);
  const [msg, setMsg] = useState("");
  const [name, setName] = useState("");
  const [why, setWhy] = useState("");
  const [replacement, setReplacement] = useState("");

  async function load() {
    try {
      const res = await apiFetch("/api/habits");
      const data = await res.json();
      if (res.ok) {
          setHabits(data.habits);
          setLoadState("ok");
        } else {
          setLoadState("error");
        }
    } catch {
      setLoadState("error");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addHabit() {
    if (!name.trim()) return;
    const res = await apiFetch("/api/habits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, why: why || undefined, replacement: replacement || undefined }),
    });
    const data = await res.json();
    if (!res.ok) setMsg(data.error ?? "Could not add the habit.");
    else {
      setMsg(`Added habit “${data.habit.name}”.`);
      setName("");
      setWhy("");
      setReplacement("");
      load();
    }
  }

  async function check(id: string, done: boolean) {
    const res = await apiFetch(`/api/habits/${id}/check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done }),
    });
    if (res.ok) load();
    else setMsg("Could not save the check.");
  }

  return (
    <>
      <SectionHeader
        title="Habits"
        sub="Which habit to change, how to change it, and your streak."
      />
      {msg && <p className="msg">{msg}</p>}

      <Card title="Add a habit to change">
        <Input
          label="Habit to change — e.g. late-night scrolling"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Input
          label="Why change it? (optional)"
          value={why}
          onChange={(e) => setWhy(e.target.value)}
        />
        <Input
          label="Replacement habit (optional)"
          value={replacement}
          onChange={(e) => setReplacement(e.target.value)}
        />
        <Button onClick={addHabit} disabled={!name.trim()}>
          Add habit
        </Button>
      </Card>

      <Card title="My habits" tone="teal">
        {loadState === "loading" && <Skeleton />}
        {loadState === "error" && <ErrorNotice what="habits" onRetry={load} />}
        {loadState === "ok" && habits.length === 0 && (
          <EmptyState title="No habits yet" text="Add the first one above." />
        )}
        <ul className="list">
          {habits.map((h) => (
            <li key={h.id} className="list-row">
              <strong style={{ fontSize: 16 }}>{h.name}</strong>{" "}
              <span className="badge badge-amber">🔥 {h.streak} day streak</span>
              {h.why && <div className="row-meta">Why: {h.why}</div>}
              {h.replacement && <div className="row-meta">Instead: {h.replacement}</div>}
              <div className="inline-row" style={{ marginTop: 8, alignItems: "center" }}>
                <span style={{ fontSize: 14 }}>Today:</span>
                <Button
                  variant={h.todayDone === true ? "teal" : "ghost"}
                  size="sm"
                  onClick={() => check(h.id, true)}
                  aria-pressed={h.todayDone === true}
                >
                  Done ✓
                </Button>
                <Button
                  variant={h.todayDone === false ? "danger" : "ghost"}
                  size="sm"
                  onClick={() => check(h.id, false)}
                  aria-pressed={h.todayDone === false}
                >
                  Missed ✗
                </Button>
                {h.checkedToday && <span className="msg" style={{ fontSize: 13 }}>Checked for today.</span>}
              </div>
            </li>
          ))}
        </ul>
        <p className="small">
          Weekly review: look at the streaks every Sunday — a habit with a broken streak needs a smaller
          replacement step, not a bigger promise.
        </p>
      </Card>
    </>
  );
}
