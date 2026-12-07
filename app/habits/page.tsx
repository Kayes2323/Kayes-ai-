// Job 5 (part 2) — Habit Tracker page.
// Add a habit to change + its replacement, then check today done/missed.
// Streak is computed from HabitCheck rows — consecutive done days ending today
// (or yesterday, if today is not checked yet).
"use client";

import { useEffect, useState } from "react";

const BLUE = "#2457C5";
const TEAL = "#0F766E";
const AMBER = "#F4B740";
const DARK = "#0B1220";

type Habit = {
  id: string;
  name: string;
  why: string | null;
  replacement: string | null;
  streak: number;
  checkedToday: boolean;
  todayDone: boolean | null;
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

export default function HabitsPage() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [msg, setMsg] = useState("");
  const [name, setName] = useState("");
  const [why, setWhy] = useState("");
  const [replacement, setReplacement] = useState("");

  async function load() {
    const res = await fetch("/api/habits");
    const data = await res.json();
    if (res.ok) setHabits(data.habits);
  }

  useEffect(() => {
    load();
  }, []);

  async function addHabit() {
    if (!name.trim()) return;
    const res = await fetch("/api/habits", {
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
    const res = await fetch(`/api/habits/${id}/check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done }),
    });
    if (res.ok) load();
    else setMsg("Could not save the check.");
  }

  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: 20, background: "#f6f8fb", minHeight: "100vh" }}>
      <p>
        <a href="/" style={{ color: TEAL }}>
          ← Vault home
        </a>
      </p>
      <h1 style={{ color: DARK, margin: "8px 0 4px" }}>Habits</h1>
      <p style={{ color: "#5b6b7f", marginTop: 0 }}>Job 5 — which habit to change, how to change it, and the streak.</p>
      {msg && <p style={{ color: TEAL }}>{msg}</p>}

      <section style={box}>
        <h2 style={{ marginTop: 0, color: BLUE }}>Add a habit to change</h2>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Habit to change — e.g. late-night scrolling" style={input} />
        <input value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Why change it? (optional)" style={input} />
        <input value={replacement} onChange={(e) => setReplacement(e.target.value)} placeholder="Replacement habit (optional)" style={input} />
        <button
          onClick={addHabit}
          disabled={!name.trim()}
          style={{ background: BLUE, color: "#fff", border: "none", borderRadius: 8, padding: "10px 18px", fontSize: 15, cursor: "pointer" }}
        >
          Add habit
        </button>
      </section>

      <section style={box}>
        <h2 style={{ marginTop: 0, color: TEAL }}>My habits</h2>
        {habits.length === 0 && <p style={{ color: "#5b6b7f" }}>No habits yet — add the first one above.</p>}
        <ul style={{ listStyle: "none", padding: 0 }}>
          {habits.map((h) => (
            <li key={h.id} style={{ padding: "12px 0", borderBottom: "1px solid #e6ebf2" }}>
              <strong style={{ fontSize: 16 }}>{h.name}</strong>{" "}
              <span style={{ background: AMBER, color: DARK, borderRadius: 12, padding: "2px 10px", fontSize: 13, fontWeight: 700 }}>
                🔥 {h.streak} day streak
              </span>
              {h.why && <div style={{ fontSize: 14, color: "#5b6b7f" }}>Why: {h.why}</div>}
              {h.replacement && <div style={{ fontSize: 14, color: "#5b6b7f" }}>Instead: {h.replacement}</div>}
              <div style={{ display: "flex", gap: 8, marginTop: 8, alignItems: "center" }}>
                <span style={{ fontSize: 14 }}>Today:</span>
                <button
                  onClick={() => check(h.id, true)}
                  style={{
                    background: h.todayDone === true ? TEAL : "#8a99ad",
                    color: "#fff",
                    border: "none",
                    borderRadius: 8,
                    padding: "8px 16px",
                    fontSize: 14,
                    cursor: "pointer",
                  }}
                >
                  Done ✓
                </button>
                <button
                  onClick={() => check(h.id, false)}
                  style={{
                    background: h.todayDone === false ? "#b3382e" : "#8a99ad",
                    color: "#fff",
                    border: "none",
                    borderRadius: 8,
                    padding: "8px 16px",
                    fontSize: 14,
                    cursor: "pointer",
                  }}
                >
                  Missed ✗
                </button>
                {h.checkedToday && <span style={{ fontSize: 13, color: TEAL }}>Checked for today.</span>}
              </div>
            </li>
          ))}
        </ul>
        <p style={{ fontSize: 13, color: "#5b6b7f" }}>
          Weekly review: look at the streaks every Sunday — a habit with a broken streak needs a smaller
          replacement step, not a bigger promise.
        </p>
      </section>
    </main>
  );
}
