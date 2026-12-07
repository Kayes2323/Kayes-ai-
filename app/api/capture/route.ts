// POST /api/capture — save one thing to the inbox, in seconds.
// Body: { text, source?, privacyClass?, entryType? }
//   text: required, non-empty, max 5000 chars.
//   source: TELEGRAM | CHAT | VOICE | DASHBOARD (default DASHBOARD).
//   privacyClass: PUBLIC | PRIVATE (default PUBLIC).
//     Telegram must only ever send PUBLIC. Private diary / book notes come
//     from the dashboard with privacyClass PRIVATE.
//   entryType: BOOK_NOTE | VIDEO | PODCAST | IDEA | DAY | HABIT_CHECK (optional,
//     classification happens later — save first, classify later).
// Returns the created InboxEntry { id, rawText, source, privacyClass, entryType,
// resolved, createdAt }.
//
// KNOWN GAP (Job 1): no auth yet. The Vercel deployment is private until the URL
// is shared, and this is a single-owner app — but anyone who finds the URL can
// write to the inbox. First hardening step (before sharing the URL): require a
// shared-secret header, e.g. `x-vault-key: <VAULT_API_KEY>`, on this route.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const MAX_TEXT_LENGTH = 5000;

const VALID_SOURCES = ["TELEGRAM", "CHAT", "VOICE", "DASHBOARD"] as const;
const VALID_PRIVACY = ["PUBLIC", "PRIVATE"] as const;
const VALID_ENTRY_TYPES = ["BOOK_NOTE", "VIDEO", "PODCAST", "IDEA", "DAY", "HABIT_CHECK"] as const;

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { text, source, privacyClass, entryType } = body as Record<string, unknown>;

  if (typeof text !== "string" || text.trim().length === 0) {
    return NextResponse.json({ error: "text is required and must not be empty." }, { status: 400 });
  }
  if (text.length > MAX_TEXT_LENGTH) {
    return NextResponse.json(
      { error: `text must be at most ${MAX_TEXT_LENGTH} characters.` },
      { status: 400 },
    );
  }

  const safeSource =
    typeof source === "string" && (VALID_SOURCES as readonly string[]).includes(source)
      ? source
      : "DASHBOARD";

  const safePrivacy =
    typeof privacyClass === "string" && (VALID_PRIVACY as readonly string[]).includes(privacyClass)
      ? privacyClass
      : "PUBLIC";

  const safeEntryType =
    typeof entryType === "string" &&
    (VALID_ENTRY_TYPES as readonly string[]).includes(entryType)
      ? entryType
      : null;

  const entry = await prisma.inboxEntry.create({
    data: {
      rawText: text.trim(),
      source: safeSource,
      privacyClass: safePrivacy,
      entryType: safeEntryType as
        | "BOOK_NOTE"
        | "VIDEO"
        | "PODCAST"
        | "IDEA"
        | "DAY"
        | "HABIT_CHECK"
        | null,
    },
  });

  return NextResponse.json(entry, { status: 201 });
}
