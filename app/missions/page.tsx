// Missions — your own goals, moved by hand (Queued → In progress → Review → Done).
// Real data in Firestore `missions`; no automation, no AI, no fake agent status.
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

type Mission = { id: string; title: string; note: string | null; status: string; progress: number };

const STATUS_LABEL: Record<string, string> = {
  QUEUED: "Queued", IN_PROGRESS: "In progress", REVIEW: "Review", DONE: "Done",
};
const FILTERS = ["ALL", "QUEUED", "IN_PROGRESS", "REVIEW", "DONE"] as const;

export default function MissionsPage() {
  const [loadState, setLoadState] = useState<"loading" | "ok" | "error">("loading");
  const [missions, setMissions] = useState<Mission[]>([]);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("ALL");
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    try {
      const res = await apiFetch("/api/missions");
      const data = await res.json();
      if (res.ok) { setMissions(data.missions); setLoadState("ok"); } else setLoadState("error");
    } catch { setLoadState("error"); }
  }
  useEffect(() => { load(); }, []);

  async function add() {
    if (!title.trim()) return;
    const res = await apiFetch("/api/missions", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, note: note || undefined }),
    });
    const data = await res.json();
    if (!res.ok) { setMsg(data.error ?? "Could not add the mission."); return; }
    setMsg(`Added “${data.mission.title}”.`); setTitle(""); setNote(""); load();
  }

  async function update(id: string, patch: Partial<Pick<Mission, "status" | "progress">>) {
    const res = await apiFetch(`/api/missions/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch),
    });
    if (res.ok) load(); else setMsg("Could not update the mission.");
  }

  async function remove(id: string) {
    const res = await apiFetch(`/api/missions/${id}`, { method: "DELETE" });
    if (res.ok) load(); else setMsg("Could not delete the mission.");
  }

  const shown = missions.filter((m) => filter === "ALL" || m.status === filter);

  return (
    <>
      <SectionHeader title="Missions" sub="Plan and move your own goals without losing the bigger objective." />
      {msg && <p className="msg" role="status">{msg}</p>}

      <Card title="Add a mission">
        <Input label="Mission — e.g. Read 4 strategy chapters" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Input label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <Button onClick={add} disabled={!title.trim()}>Add mission</Button>
      </Card>

      <Card title="All missions" tone="teal">
        <div className="chip-row" role="group" aria-label="Filter missions">
          {FILTERS.map((f) => (
            <button key={f} className={`chip${filter === f ? " active" : ""}`} aria-pressed={filter === f}
              onClick={() => setFilter(f)}>{f === "ALL" ? "All" : STATUS_LABEL[f]}</button>
          ))}
        </div>
        {loadState === "loading" && <Skeleton />}
        {loadState === "error" && <ErrorNotice what="missions" onRetry={load} />}
        {loadState === "ok" && shown.length === 0 && (
          <EmptyState title="No missions here yet" text="Add one above, then move it as you make progress." />
        )}
        <ul className="list">
          {shown.map((m) => (
            <li key={m.id} className="list-row">
              <strong style={{ fontSize: 16 }}>{m.title}</strong>{" "}
              <span className="badge">{STATUS_LABEL[m.status] ?? m.status} · {m.progress}%</span>
              {m.note && <div className="row-meta">{m.note}</div>}
              <div className="progress" role="progressbar" aria-valuenow={m.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${m.title} progress`}>
                <div className="progress-fill blue" style={{ width: `${m.progress}%` }} />
              </div>
              <div className="inline-row" style={{ marginTop: 8, flexWrap: "wrap" }}>
                {(["QUEUED", "IN_PROGRESS", "REVIEW", "DONE"] as const).map((s) => (
                  <Button key={s} size="sm" variant={m.status === s ? "teal" : "ghost"} aria-pressed={m.status === s}
                    onClick={() => update(m.id, { status: s })}>{STATUS_LABEL[s]}</Button>
                ))}
                <Button size="sm" variant="ghost" onClick={() => update(m.id, { progress: Math.min(100, m.progress + 10) })}
                  disabled={m.progress >= 100}>+10%</Button>
                <Button size="sm" variant="danger" onClick={() => remove(m.id)}>Delete</Button>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
