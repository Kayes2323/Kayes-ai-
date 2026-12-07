// Job 5 (part 1) — Podcast Library page.
// Save show + episode + key learnings + "how I will implement this" + plan status.
// Status moves PLANNED → DOING → DONE — the point is living the lesson, not just saving it.
"use client";

import { useEffect, useState } from "react";

const BLUE = "#2457C5";
const TEAL = "#0F766E";
const AMBER = "#F4B740";
const DARK = "#0B1220";

type Podcast = {
  id: string;
  show: string;
  episode: string;
  keyLearnings: string[];
  implementPlan: string | null;
  planStatus: string;
  createdAt: string;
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

export default function PodcastsPage() {
  const [podcasts, setPodcasts] = useState<Podcast[]>([]);
  const [msg, setMsg] = useState("");
  const [show, setShow] = useState("");
  const [episode, setEpisode] = useState("");
  const [learnings, setLearnings] = useState("");
  const [plan, setPlan] = useState("");

  async function load() {
    const res = await fetch("/api/podcasts");
    const data = await res.json();
    if (res.ok) setPodcasts(data.podcasts);
  }

  useEffect(() => {
    load();
  }, []);

  async function addPodcast() {
    if (!show.trim() || !episode.trim()) return;
    const res = await fetch("/api/podcasts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        show,
        episode,
        keyLearnings: learnings.split("\n").map((s) => s.trim()).filter(Boolean),
        implementPlan: plan || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) setMsg(data.error ?? "Could not save the episode.");
    else {
      setMsg(`Saved “${data.podcast.show} — ${data.podcast.episode}”.`);
      setShow("");
      setEpisode("");
      setLearnings("");
      setPlan("");
      load();
    }
  }

  async function setStatus(id: string, planStatus: string) {
    const res = await fetch(`/api/podcasts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planStatus }),
    });
    if (res.ok) load();
    else setMsg("Could not update the plan status.");
  }

  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: 20, background: "#f6f8fb", minHeight: "100vh" }}>
      <p>
        <a href="/" style={{ color: TEAL }}>
          ← Vault home
        </a>
      </p>
      <h1 style={{ color: DARK, margin: "8px 0 4px" }}>Podcasts</h1>
      <p style={{ color: "#5b6b7f", marginTop: 0 }}>Job 5 — what you learned, and how you will live it.</p>
      {msg && <p style={{ color: TEAL }}>{msg}</p>}

      <section style={box}>
        <h2 style={{ marginTop: 0, color: BLUE }}>Save an episode</h2>
        <input value={show} onChange={(e) => setShow(e.target.value)} placeholder="Show name" style={input} />
        <input value={episode} onChange={(e) => setEpisode(e.target.value)} placeholder="Episode title" style={input} />
        <textarea value={learnings} onChange={(e) => setLearnings(e.target.value)} rows={3} placeholder="Key learnings — one per line" style={{ ...input, resize: "vertical" }} />
        <textarea value={plan} onChange={(e) => setPlan(e.target.value)} rows={2} placeholder="How I will implement this in my life (optional)" style={{ ...input, resize: "vertical" }} />
        <button
          onClick={addPodcast}
          disabled={!show.trim() || !episode.trim()}
          style={{ background: BLUE, color: "#fff", border: "none", borderRadius: 8, padding: "10px 18px", fontSize: 15, cursor: "pointer" }}
        >
          Save episode
        </button>
      </section>

      <section style={box}>
        <h2 style={{ marginTop: 0, color: TEAL }}>Episodes</h2>
        {podcasts.length === 0 && <p style={{ color: "#5b6b7f" }}>No episodes saved yet.</p>}
        <ul style={{ listStyle: "none", padding: 0 }}>
          {podcasts.map((p) => (
            <li key={p.id} style={{ padding: "12px 0", borderBottom: "1px solid #e6ebf2" }}>
              <strong>
                {p.show} — {p.episode}
              </strong>
              <div style={{ fontSize: 14, color: "#5b6b7f" }}>
                {new Date(p.createdAt).toLocaleDateString()} · plan:{" "}
                <span style={{ color: p.planStatus === "DONE" ? TEAL : AMBER, fontWeight: 700 }}>{p.planStatus}</span>
              </div>
              {p.keyLearnings.length > 0 && (
                <ul style={{ fontSize: 14, marginTop: 4 }}>
                  {p.keyLearnings.map((k, i) => (
                    <li key={i}>{k}</li>
                  ))}
                </ul>
              )}
              {p.implementPlan && <div style={{ fontSize: 14, marginTop: 4 }}>Plan: {p.implementPlan}</div>}
              <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                {["PLANNED", "DOING", "DONE"].map((s) => (
                  <button
                    key={s}
                    onClick={() => setStatus(p.id, s)}
                    style={{
                      background: p.planStatus === s ? TEAL : "#8a99ad",
                      color: "#fff",
                      border: "none",
                      borderRadius: 8,
                      padding: "6px 12px",
                      fontSize: 13,
                      cursor: "pointer",
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
