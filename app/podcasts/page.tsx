// Job 5 (part 1) — Podcast Library page (RESTYLED 2026-12-08, UI/UX jobs 2–5).
// Save show + episode + key learnings + "how I will implement this" + plan status.
// Status moves PLANNED → DOING → DONE — the point is living the lesson, not just saving it.
// Same API calls, field names and labels as before — only the presentation
// changed to the shared component library + globals.css design system.
"use client";

import { useEffect, useState } from "react";
import Card from "@/src/components/Card";
import Button from "@/src/components/Button";
import Input from "@/src/components/Input";
import Textarea from "@/src/components/Textarea";
import EmptyState from "@/src/components/EmptyState";
import SectionHeader from "@/src/components/SectionHeader";
import ErrorNotice from "@/src/components/ErrorNotice";
import Skeleton from "@/src/components/Skeleton";
import { apiFetch } from "@/src/lib/api";

type Podcast = {
  id: string;
  show: string;
  episode: string;
  keyLearnings: string[];
  implementPlan: string | null;
  planStatus: string;
  createdAt: string;
};

export default function PodcastsPage() {
  const [loadState, setLoadState] = useState<"loading" | "ok" | "error">("loading");
  const [podcasts, setPodcasts] = useState<Podcast[]>([]);
  const [msg, setMsg] = useState("");
  const [show, setShow] = useState("");
  const [episode, setEpisode] = useState("");
  const [learnings, setLearnings] = useState("");
  const [plan, setPlan] = useState("");

  async function load() {
    try {
      const res = await apiFetch("/api/podcasts");
      const data = await res.json();
      if (res.ok) {
          setPodcasts(data.podcasts);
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

  async function addPodcast() {
    if (!show.trim() || !episode.trim()) return;
    const res = await apiFetch("/api/podcasts", {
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
    const res = await apiFetch(`/api/podcasts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planStatus }),
    });
    if (res.ok) load();
    else setMsg("Could not update the plan status.");
  }

  return (
    <>
      <SectionHeader title="Podcasts" sub="What you learned, and how you will put it into practice." />
      {msg && <p className="msg">{msg}</p>}

      <Card title="Save an episode">
        <Input
          label="Show name"
          value={show}
          onChange={(e) => setShow(e.target.value)}
        />
        <Input
          label="Episode title"
          value={episode}
          onChange={(e) => setEpisode(e.target.value)}
        />
        <Textarea
          label="Key learnings — one per line"
          value={learnings}
          onChange={(e) => setLearnings(e.target.value)}
          rows={3}
        />
        <Textarea
          label="How I will implement this in my life (optional)"
          value={plan}
          onChange={(e) => setPlan(e.target.value)}
          rows={2}
        />
        <Button onClick={addPodcast} disabled={!show.trim() || !episode.trim()}>
          Save episode
        </Button>
      </Card>

      <Card title="Episodes" tone="teal">
        {loadState === "loading" && <Skeleton />}
        {loadState === "error" && <ErrorNotice what="episodes" onRetry={load} />}
        {loadState === "ok" && podcasts.length === 0 && (
          <EmptyState title="No episodes saved yet" text="Save your first episode above." />
        )}
        <ul className="list">
          {podcasts.map((p) => (
            <li key={p.id} className="list-row">
              <strong>
                {p.show} — {p.episode}
              </strong>
              <div className="row-meta">
                {new Date(p.createdAt).toLocaleDateString()} · plan:{" "}
                <span className={`badge ${p.planStatus === "DONE" ? "badge-teal" : "badge-amber"}`}>
                  {p.planStatus}
                </span>
              </div>
              {p.keyLearnings.length > 0 && (
                <ul style={{ fontSize: 14, marginTop: 4 }}>
                  {p.keyLearnings.map((k, i) => (
                    <li key={i}>{k}</li>
                  ))}
                </ul>
              )}
              {p.implementPlan && <div style={{ fontSize: 14, marginTop: 4 }}>Plan: {p.implementPlan}</div>}
              <div className="status-pills" role="group" aria-label={`Plan status for ${p.show} — ${p.episode}`}>
                {["PLANNED", "DOING", "DONE"].map((s) => (
                  <button
                    key={s}
                    onClick={() => setStatus(p.id, s)}
                    className={`status-pill${p.planStatus === s ? " active" : ""}`}
                    aria-pressed={p.planStatus === s}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
