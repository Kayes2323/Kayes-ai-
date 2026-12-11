// AI Chat — Gemini FREE tier. Sees only what you type here plus (optionally) your
// PUBLIC Telegram captures. Never diary or private notes. Quota out = it stops.
"use client";

import { useEffect, useRef, useState } from "react";
import Card from "@/src/components/Card";
import Button from "@/src/components/Button";
import SectionHeader from "@/src/components/SectionHeader";
import { apiFetch } from "@/src/lib/api";

type Msg = { role: "user" | "model"; text: string };
type Status = { configured: boolean; model: string; usedToday: number; dailyLimit: number | null };

export default function ChatPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [usePublic, setUsePublic] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [digest, setDigest] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  async function loadStatus() {
    try {
      const r = await apiFetch("/api/ai/status");
      if (r.ok) setStatus(await r.json());
    } catch { /* shows as not connected */ }
  }
  useEffect(() => { loadStatus(); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "nearest" }); }, [msgs]);

  async function send() {
    const message = text.trim();
    if (!message || busy) return;
    setBusy(true); setErr("");
    const history = msgs;
    setMsgs([...history, { role: "user", text: message }]);
    setText("");
    try {
      const r = await apiFetch("/api/ai/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history, usePublicNotes: usePublic }),
      });
      const d = await r.json();
      if (!r.ok) { setErr(d.error ?? "The AI could not answer."); setMsgs(history); setText(message); }
      else { setMsgs((m) => [...m, { role: "model", text: d.reply }]); loadStatus(); }
    } catch { setErr("Network problem. Try again."); setMsgs(history); setText(message); }
    finally { setBusy(false); }
  }

  async function makeDigest() {
    setBusy(true); setErr(""); setDigest("");
    try {
      const r = await apiFetch("/api/ai/digest", { method: "POST" });
      const d = await r.json();
      if (!r.ok) setErr(d.error ?? "Could not make a digest."); else { setDigest(d.digest); loadStatus(); }
    } catch { setErr("Network problem. Try again."); } finally { setBusy(false); }
  }

  const off = status !== null && !status.configured;

  return (
    <>
      <SectionHeader title="AI Chat" sub="A free-tier assistant that never sees your diary or private notes." />

      {off && (
        <div className="state-tile state-warn" role="status">
          Not connected — add a free <code>GEMINI_API_KEY</code> in Vercel to switch this on.
        </div>
      )}
      {status?.configured && (
        <p className="small" role="status">
          {status.model} · {status.usedToday} requests today{status.dailyLimit ? ` / ${status.dailyLimit}` : " (no app limit — Google's free quota applies)"}
        </p>
      )}

      <Card title="Privacy">
        <p className="small" style={{ margin: 0 }}>
          Google may use free-tier traffic to improve its products. So only what you type below, and
          optionally your <strong>public</strong> Telegram captures, are sent. Diary, private notes and
          everything else stay in your vault. Don&apos;t type private things here.
        </p>
      </Card>

      <Card title="Chat" tone="teal">
        <div aria-live="polite">
          {msgs.length === 0 && <p className="muted">Ask anything — a concept, a plan, a Bangla ↔ English question.</p>}
          {msgs.map((m, i) => (
            <div key={i} className="list-row">
              <strong>{m.role === "user" ? "You" : "AI"}</strong>
              <div style={{ whiteSpace: "pre-wrap" }}>{m.text}</div>
            </div>
          ))}
          <div ref={endRef} />
        </div>
        {err && <div className="state-tile state-error" role="alert">{err}</div>}
        <label className="label" htmlFor="chat-in">Your message</label>
        <textarea id="chat-in" className="textarea" rows={3} value={text} maxLength={2000}
          onChange={(e) => setText(e.target.value)} disabled={off} />
        <label style={{ display: "flex", gap: 8, alignItems: "center", margin: "8px 0" }}>
          <input type="checkbox" checked={usePublic} onChange={(e) => setUsePublic(e.target.checked)} />
          <span className="small">Let the AI use my public Telegram captures</span>
        </label>
        <Button onClick={send} disabled={busy || off || !text.trim()}>{busy ? "Thinking…" : "Send"}</Button>
      </Card>

      <Card title="Digest of public captures">
        <p className="small" style={{ marginTop: 0 }}>Summarize your recent Telegram captures into a few bullets.</p>
        <Button variant="ghost" onClick={makeDigest} disabled={busy || off}>Make digest</Button>
        {digest && <div className="list-row" style={{ whiteSpace: "pre-wrap", marginTop: 12 }}>{digest}</div>}
      </Card>
    </>
  );
}
