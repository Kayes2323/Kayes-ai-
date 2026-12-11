import { NextResponse } from "next/server";
import { AiError } from "@/lib/ai";

export function aiErrorResponse(e: unknown): NextResponse {
  if (e instanceof AiError) {
    const status = e.code === "not_configured" ? 503 : e.code === "upstream" ? 502 : 429;
    return NextResponse.json({ error: e.message, code: e.code }, { status });
  }
  console.error("AI route failed:", e instanceof Error ? e.message : "unknown");
  return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
}
