// Job 3 — Video Library page.
// Save a link + why it matters + tags; filter by tag or search text.
// The original URL is always shown — never lose the source.
"use client";

import { useEffect, useState } from "react";

const BLUE = "#2457C5";
const TEAL = "#0F766E";
const DARK = "#0B1220";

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

export default function VideosPage() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [msg, setMsg] = useState("");
  const [q, setQ] = useState("");
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [channel, setChannel] = useState("");
  const [whyMatters, setWhyMatters] = useState("");
  const [tags, setTags] = useState("");

  async function load(search = "") {
    const res = await fetch(`/api/videos${search ? `?q=${encodeURIComponent(search)}` : ""}`);
    const data = await res.json();
    if (res.ok) setVideos(data.videos);
  }

  useEffect(() => {
    load();
  }, []);

  async function addVideo() {
    if (!url.trim() || !title.trim() || !whyMatters.trim()) return;
    const res = await fetch("/api/videos", {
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
    <main style={{ maxWidth: 720, margin: "0 auto", padding: 20, background: "#f6f8fb", minHeight: "100vh" }}>
      <p>
        <a href="/" style={{ color: TEAL }}>
          ← Vault home
        </a>
      </p>
      <h1 style={{ color: DARK, margin: "8px 0 4px" }}>Videos</h1>
      <p style={{ color: "#5b6b7f", marginTop: 0 }}>Job 3 — important videos, never lost, always findable.</p>
      {msg && <p style={{ color: TEAL }}>{msg}</p>}

      <section style={box}>
        <h2 style={{ marginTop: 0, color: BLUE }}>Save a video</h2>
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Video URL (YouTube link...)" style={input} />
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" style={input} />
        <input value={channel} onChange={(e) => setChannel(e.target.value)} placeholder="Channel (optional)" style={input} />
        <input value={whyMatters} onChange={(e) => setWhyMatters(e.target.value)} placeholder="Why it matters — one line" style={input} />
        <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Tags, comma separated (optional)" style={input} />
        <button
          onClick={addVideo}
          disabled={!url.trim() || !title.trim() || !whyMatters.trim()}
          style={{ background: BLUE, color: "#fff", border: "none", borderRadius: 8, padding: "10px 18px", fontSize: 15, cursor: "pointer" }}
        >
          Save video
        </button>
      </section>

      <section style={box}>
        <h2 style={{ marginTop: 0, color: TEAL }}>Library</h2>
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load(q)}
            placeholder="Search title, channel or tag..."
            style={{ ...input, marginBottom: 0 }}
          />
          <button
            onClick={() => load(q)}
            style={{ background: TEAL, color: "#fff", border: "none", borderRadius: 8, padding: "10px 18px", fontSize: 15, cursor: "pointer", whiteSpace: "nowrap" }}
          >
            Search
          </button>
        </div>
        {allTags.length > 0 && (
          <p style={{ fontSize: 14 }}>
            Tags:{" "}
            {allTags.map((t) => (
              <button
                key={t}
                onClick={() => {
                  setQ(t);
                  load(t);
                }}
                style={{ marginRight: 6, marginBottom: 6, border: `1px solid ${TEAL}`, color: TEAL, background: "#fff", borderRadius: 12, padding: "4px 10px", cursor: "pointer" }}
              >
                {t}
              </button>
            ))}
          </p>
        )}
        {videos.length === 0 && <p style={{ color: "#5b6b7f" }}>No videos saved yet.</p>}
        <ul style={{ listStyle: "none", padding: 0 }}>
          {videos.map((v) => (
            <li key={v.id} style={{ padding: "12px 0", borderBottom: "1px solid #e6ebf2" }}>
              <a href={v.url} target="_blank" rel="noreferrer" style={{ fontSize: 16, fontWeight: 700, color: BLUE }}>
                {v.title}
              </a>
              <div style={{ fontSize: 14, color: "#5b6b7f" }}>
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
      </section>
    </main>
  );
}
