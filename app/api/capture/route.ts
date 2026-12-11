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
// Auth: requires the owner's Firebase ID token (Authorization: Bearer <idToken>).
// Backend: Firestore `inboxEntries`, with searchKeywords for search.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { COL, col, readJson, shape, stamp, tokenize } from "@/lib/db";

const MAX_TEXT_LENGTH = 5000;

const VALID_SOURCES = ["TELEGRAM", "CHAT", "VOICE", "DASHBOARD"] as const;
const VALID_PRIVACY = ["PUBLIC", "PRIVATE"] as const;
const VALID_ENTRY_TYPES = ["BOOK_NOTE", "VIDEO", "PODCAST", "IDEA", "DAY", "HABIT_CHECK"] as const;

async function POST_impl(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;

  const body = await readJson(req);
  if (!body) {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { text, source, privacyClass, entryType } = body;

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

  const data = {
    ...stamp(),
    rawText: text.trim(),
    source: safeSource,
    privacyClass: safePrivacy,
    entryType: safeEntryType,
    resolved: false,
    searchKeywords: tokenize(text),
  };
  const ref = await col(COL.inboxEntries).add(data);

  return NextResponse.json(shape(ref.id, data), { status: 201 });
}

export const POST = safe(POST_impl);
