// AI Chat — Gemini FREE tier. Sees only what you type here plus (optionally) your
// PUBLIC Telegram captures. Never diary or private notes. Quota out = it stops.
"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { apiFetch } from "@/src/lib/api";

type Msg = { role: "user" | "model"; text: string };
type Status = { configured: boolean; model: string; usedToday: number; dailyLimit: number | null };

const SUGGESTIONS = [
  "Explain a concept simply",
  "Make me a 7-day study plan",
  "Bangla ↔ English help",
  "Give me a quick revision quiz",
];

// Tiny safe renderer: ```code blocks```, `inline`, **bold**. No innerHTML.
function inline(line: string, key: number): ReactNode {
  const parts = line.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return (
    <Fragment key={key}>
      {parts.map((p, i) =>
        p.startsWith("`") && p.endsWith("`") && p.length > 2 ? <code key={i}>{p.slice(1, -1)}</code>
        : p.startsWith("**") && p.endsWith("**") && p.length > 4 ? <strong key={i}>{p.slice(2, -2)}</strong>
        : <Fragment key={i}>{p}</Fragment>)}
    </Fragment>
  );
}
function Rich({ text }: { text: string }) {
  const chunks = text.split(/```[a-z]*\n?/i);
  return (
    <>
      {chunks.map((c, i) =>
        i % 2 === 1 ? <pre key={i} className="chat-code">{c.replace(/\n$/, "")}</pre>
        : <div key={i} className="chat-text">{c.split("\n").map((l, j) => <Fragment key={j}>{inline(l, j)}{"\n"}</Fragment>)}</div>)}
    </>
  );
}

export default function ChatPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [usePublic, setUsePublic] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [digestBusy, setDigestBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  async function loadStatus() {
    try {
      const r = await apiFetch("/api/ai/status");
      if (r.ok) setStatus(await r.json());
    } catch { /* shows as not connected */ }
  }
  useEffect(() => { loadStatus(); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [msgs, busy]);
  useEffect(() => {
    const el = taRef.current;
    if (el) { el.style.height = "auto"; el.style.height = Math.min(el.scrollHeight, 160) + "px"; }
  }, [text]);

  async function send(override?: string) {
    const message = (override ?? text).trim();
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
    if (busy || digestBusy) return;
    setDigestBusy(true); setErr("");
    try {
      const r = await apiFetch("/api/ai/digest", { method: "POST" });
      const d = await r.json();
      if (!r.ok) setErr(d.error ?? "Could not make a digest.");
      else setMsgs((m) => [...m, { role: "user", text: "Digest my recent public captures" }, { role: "model", text: d.digest }]);
      loadStatus();
    } catch { setErr("Network problem. Try again."); } finally { setDigestBusy(false); }
  }

  const off = status !== null && !status.configured;
  const empty = msgs.length === 0;

  return (
    <div className="chat">
      <div className="chat-head">
        <div>
          <h1 className="chat-title">AI Chat</h1>
          <p className="chat-sub">
            {status?.configured ? `${status.model} · ${status.usedToday} today` : "Free assistant"} · never sees your diary
          </p>
        </div>
        {!empty && <button type="button" className="chat-new" onClick={() => { setMsgs([]); setErr(""); }}>New chat</button>}
      </div>

      {off && <div className="state-tile state-warn" role="status">Not connected — the Gemini key is missing on the server.</div>}

      <div className="chat-scroll" aria-live="polite">
        {empty ? (
          <div className="chat-empty">
            <img src="/mascot/master-anchor.webp" alt="" width={64} height={64} className="chat-avatar-lg" />
            <h2>How can I help today?</h2>
            <div className="chat-chips">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" className="chat-chip" disabled={off || busy} onClick={() => send(s)}>{s}</button>
              ))}
              <button type="button" className="chat-chip" disabled={off || busy || digestBusy} onClick={makeDigest}>
                {digestBusy ? "Working…" : "Digest my public captures"}
              </button>
            </div>
            <p className="chat-privacy">
              Google may use free-tier chats to improve its products — so don&apos;t type private things here.
              Only what you type (and optionally public Telegram captures) is sent.
            </p>
          </div>
        ) : (
          msgs.map((m, i) => (
            <div key={i} className={`chat-row ${m.role === "user" ? "me" : "ai"}`}>
              {m.role === "model" && <img src="/mascot/master-anchor.webp" alt="" width={32} height={32} className="chat-avatar" />}
              <div className="chat-bubble"><Rich text={m.text} /></div>
            </div>
          ))
        )}
        {busy && (
          <div className="chat-row ai">
            <img src="/mascot/master-anchor.webp" alt="" width={32} height={32} className="chat-avatar" />
            <div className="chat-bubble"><span className="chat-dots" aria-label="Thinking"><i /><i /><i /></span></div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="chat-composer-wrap">
        {err && <div className="state-tile state-error" role="alert">{err}</div>}
        <form className="chat-composer" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <textarea
            ref={taRef} rows={1} value={text} maxLength={2000} disabled={off}
            placeholder={off ? "AI is not connected" : "Message AI…"}
            aria-label="Your message"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }}
          />
          <button type="submit" className="chat-send" aria-label="Send" disabled={busy || off || !text.trim()}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
          </button>
        </form>
        <label className="chat-toggle">
          <input type="checkbox" checked={usePublic} onChange={(e) => setUsePublic(e.target.checked)} />
          <span>Use my public Telegram captures as context</span>
        </label>
      </div>
    </div>
  );
}
