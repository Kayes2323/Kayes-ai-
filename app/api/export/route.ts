// GET /api/export — the owner's whole vault as one JSON download (data control).
// Owner token only. Includes PRIVATE data on purpose: it goes to the owner's own
// device and nowhere else.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { COL, col, shape } from "@/lib/db";

async function GET_impl(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try {
    const out: Record<string, unknown[]> = {};
    for (const name of Object.values(COL)) {
      const snap = await col(name).get();
      out[name] = snap.docs.map((d) => shape(d.id, d.data()));
    }
    return new NextResponse(JSON.stringify({ exportedAt: new Date().toISOString(), data: out }, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": 'attachment; filename="kayes-ai-export.json"',
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("export failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Export failed." }, { status: 500 });
  }
}

export const GET = safe(GET_impl);
