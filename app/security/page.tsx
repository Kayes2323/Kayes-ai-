// Security — what is real: who is signed in, sign out, export all your data, and
// how privacy works. Account deletion is intentionally NOT a button here.
"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import Card from "@/src/components/Card";
import Button from "@/src/components/Button";
import SectionHeader from "@/src/components/SectionHeader";
import { clientAuth } from "@/lib/firebase";
import { apiFetch } from "@/src/lib/api";

export default function SecurityPage() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => onAuthStateChanged(clientAuth(), (u) => setEmail(u?.email ?? "")), []);

  async function exportData() {
    setBusy(true); setMsg("");
    try {
      const res = await apiFetch("/api/export");
      if (!res.ok) { setMsg("Export failed. Try again."); return; }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "kayes-ai-export.json"; a.click();
      URL.revokeObjectURL(url);
      setMsg("Export downloaded to this device.");
    } catch { setMsg("Export failed. Try again."); } finally { setBusy(false); }
  }

  return (
    <>
      <SectionHeader title="Security" sub="Access, privacy and data controls — all of it real." />
      {msg && <p className="msg" role="status">{msg}</p>}

      <Card title="Account access">
        <p style={{ margin: 0 }}>Signed in as <strong>{email || "…"}</strong></p>
        <p className="small">Only this Google account can read or write the vault. The server checks it on every request and the database rules deny everyone else.</p>
        <Button variant="ghost" onClick={() => signOut(clientAuth())}>Sign out</Button>
      </Card>

      <Card title="Privacy">
        <ul className="list">
          <li className="list-row"><strong>Telegram</strong><div className="row-meta">Public quick capture only. Never send diary or private notes there.</div></li>
          <li className="list-row"><strong>Dashboard</strong><div className="row-meta">Diary and private notes are saved here, private by default.</div></li>
          <li className="list-row"><strong>AI</strong><div className="row-meta">No AI service reads your vault. Nothing is sent to any cloud AI.</div></li>
        </ul>
      </Card>

      <Card title="Data controls" tone="teal">
        <p className="small" style={{ marginTop: 0 }}>Download everything in your vault as one JSON file. It goes to this device only.</p>
        <Button onClick={exportData} disabled={busy}>{busy ? "Preparing…" : "Export my data"}</Button>
      </Card>
    </>
  );
}
