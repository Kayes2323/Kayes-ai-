// Job 3 — Video Library page (RESTYLED 2026-12-08, UI/UX jobs 2–5).
// Save a link + why it matters + tags; filter by tag or search text.
// The original URL is always shown — never lose the source.
// Same API calls, field names and labels as before — only the presentation
// changed to the shared component library + globals.css design system.
"use client";

import { useEffect, useState } from "react";
import Card from "@/src/components/Card";
import Button from "@/src/components/Button";
import Input from "@/src/components/Input";
import TagChip from "@/src/components/TagChip";
import EmptyState from "@/src/components/EmptyState";
import SectionHeader from "@/src/components/SectionHeader";
import ErrorNotice from "@/src/components/ErrorNotice";
import Skeleton from "@/src/components/Skeleton";
import { apiFetch } from "@/src/lib/api";

type Video = {
  id: string;
  url: string;
  title: string;
  channel: string | null;
  whyMatters: string;
  keyPoints: string[];
  tags: string[];
  createdAt: string;
};

export default function VideosPage() {
  const [loadState, setLoadState] = useState<"loading" | "ok" | "error">("loading");
  const [videos, setVideos] = useState<Video[]>([]);
  const [msg, setMsg] = useState("");
  const [q, setQ] = useState("");
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [channel, setChannel] = useState("");
  const [whyMatters, setWhyMatters] = useState("");
  const [tags, setTags] = useState("");

  async function load(search = "") {
    try {
      const res = await apiFetch(`/api/videos${search ? `?q=${encodeURIComponent(search)}` : ""}`);
      const data = await res.json();
      if (res.ok) {
          setVideos(data.videos);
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

  async function addVideo() {
    if (!url.trim() || !title.trim() || !whyMatters.trim()) return;
    const res = await apiFetch("/api/videos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url,
        title,
        channel: channel || undefined,
        whyMatters,
        tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
      }),
    });
    const data = await res.json();
    if (!res.ok) setMsg(data.error ?? "Could not save the video.");
    else {
      setMsg(`Saved “${data.video.title}”.`);
      setUrl("");
      setTitle("");
      setChannel("");
      setWhyMatters("");
      setTags("");
      load(q);
    }
  }

  const allTags = Array.from(new Set(videos.flatMap((v) => v.tags))).sort();

  return (
    <>
      <SectionHeader title="Videos" sub="Save important videos, find them again anytime." />
      {msg && <p className="msg">{msg}</p>}

      <Card title="Save a video">
        <Input
          label="Video URL (YouTube link...)"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <Input
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <Input
          label="Channel (optional)"
          value={channel}
          onChange={(e) => setChannel(e.target.value)}
        />
        <Input
          label="Why it matters — one line"
          value={whyMatters}
          onChange={(e) => setWhyMatters(e.target.value)}
        />
        <Input
          label="Tags, comma separated (optional)"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
        />
        <Button onClick={addVideo} disabled={!url.trim() || !title.trim() || !whyMatters.trim()}>
          Save video
        </Button>
      </Card>

      <Card title="Library" tone="teal">
        <div className="search-row">
          <Input
            label="Search title, channel or tag..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load(q)}
          />
          <Button variant="teal" onClick={() => load(q)}>
            Search
          </Button>
        </div>
        {allTags.length > 0 && (
          <p style={{ fontSize: 14, margin: "12px 0 0" }}>
            Tags:{" "}
            {allTags.map((t) => (
              <TagChip
                key={t}
                onClick={() => {
                  setQ(t);
                  load(t);
                }}
              >
                {t}
              </TagChip>
            ))}
          </p>
        )}
        {loadState === "loading" && <Skeleton />}
        {loadState === "error" && <ErrorNotice what="videos" onRetry={load} />}
        {loadState === "ok" && videos.length === 0 && (
          <EmptyState title="No videos saved yet" text="Save your first video above." />
        )}
        <ul className="list">
          {videos.map((v) => (
            <li key={v.id} className="list-row">
              <a href={v.url} target="_blank" rel="noreferrer" className="row-title-link">
                {v.title}
              </a>
              <div className="row-meta">
                {v.channel ? `${v.channel} · ` : ""}
                {new Date(v.createdAt).toLocaleDateString()}
                {v.tags.length > 0 ? ` · ${v.tags.join(", ")}` : ""}
              </div>
              <div style={{ fontSize: 14 }}>{v.whyMatters}</div>
              {v.keyPoints.length > 0 && (
                <ul style={{ fontSize: 14, marginTop: 4 }}>
                  {v.keyPoints.map((k, i) => (
                    <li key={i}>{k}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
