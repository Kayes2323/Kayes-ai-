// Firestore data helpers shared by the API routes.
// Design notes
//  - Collections (named after prisma/schema.prisma models): books, readingSessions,
//    bookNotes, videos, podcasts, ideas, dayEntries, habits, habitChecks,
//    inboxEntries, vaultRelations.
//  - Every document carries ownerId, createdAt, updatedAt (ISO-8601 strings, so
//    they sort lexicographically and serialise exactly like the old Prisma Dates).
//  - Queries are single-field only (equality OR one orderBy) so no composite
//    indexes are needed; anything needing two conditions is filtered/sorted in
//    memory — fine for a single-user vault.
//  - Calendar days ("date") are stored as "YYYY-MM-DD" strings and exposed to
//    clients as "YYYY-MM-DDT00:00:00.000Z" — the same shape Prisma @db.Date gave.
import { createHash } from "node:crypto";
import type { CollectionReference, DocumentData, DocumentSnapshot, Query } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase-admin";
import { ownerEmail } from "@/lib/auth";

export type Doc = Record<string, unknown> & { id: string };

export const COL = {
  books: "books",
  readingSessions: "readingSessions",
  bookNotes: "bookNotes",
  videos: "videos",
  podcasts: "podcasts",
  ideas: "ideas",
  dayEntries: "dayEntries",
  habits: "habits",
  habitChecks: "habitChecks",
  inboxEntries: "inboxEntries",
  vaultRelations: "vaultRelations",
  missions: "missions",
} as const;

export function col(name: (typeof COL)[keyof typeof COL]): CollectionReference<DocumentData> {
  return adminDb().collection(name);
}

export function nowIso(): string {
  return new Date().toISOString();
}

/** Fields every new document gets. */
export function stamp(): { ownerId: string; createdAt: string; updatedAt: string } {
  const t = nowIso();
  return { ownerId: ownerEmail() || "owner", createdAt: t, updatedAt: t };
}

const DAY_FIELDS = new Set(["date"]);
const HIDDEN = new Set(["ownerId", "searchKeywords"]);

/** Firestore snapshot -> API object (id included, internals hidden, day strings -> ISO). */
export function toApi(snap: DocumentSnapshot<DocumentData>): Doc | null {
  if (!snap.exists) return null;
  return shape(snap.id, snap.data() ?? {});
}

export function shape(id: string, data: DocumentData): Doc {
  const out: Doc = { id };
  for (const [k, v] of Object.entries(data)) {
    if (HIDDEN.has(k)) continue;
    out[k] = DAY_FIELDS.has(k) && typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T00:00:00.000Z` : v;
  }
  return out;
}

export async function listAll(name: (typeof COL)[keyof typeof COL], opts?: { orderBy?: string; dir?: "asc" | "desc"; limit?: number }): Promise<Doc[]> {
  let q: Query<DocumentData> = col(name);
  if (opts?.orderBy) q = q.orderBy(opts.orderBy, opts.dir ?? "desc");
  if (opts?.limit) q = q.limit(opts.limit);
  const snap = await q.get();
  return snap.docs.map((d) => shape(d.id, d.data()));
}

export async function listWhereEq(
  name: (typeof COL)[keyof typeof COL],
  field: string,
  value: unknown,
): Promise<Doc[]> {
  const snap = await col(name).where(field, "==", value).get();
  return snap.docs.map((d) => shape(d.id, d.data()));
}

export function sortBy<T extends Record<string, unknown>>(rows: T[], field: string, dir: "asc" | "desc" = "desc"): T[] {
  const sign = dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = a[field] as string | number;
    const y = b[field] as string | number;
    return x < y ? -sign : x > y ? sign : 0;
  });
}

// ---- Dhaka calendar days -------------------------------------------------
const dhakaFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Dhaka",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Today's calendar date in Dhaka, "YYYY-MM-DD". */
export function dhakaDay(daysAgo = 0, now: Date = new Date()): string {
  return dhakaFmt.format(new Date(now.getTime() - daysAgo * 86_400_000));
}

/** Validates a client-supplied day. undefined -> today (Dhaka). Invalid -> null. */
export function parseDay(value: unknown): string | null {
  if (value === undefined) return dhakaDay();
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const d = new Date(`${value}T00:00:00.000Z`);
    if (!Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value) return value;
  }
  return null;
}

export function isoDay(day: string): string {
  return `${day}T00:00:00.000Z`;
}

// ---- Search keywords -----------------------------------------------------
/** Lower-case word tokens (Unicode-aware, so Bangla works). */
export function tokenize(...parts: Array<string | string[] | null | undefined>): string[] {
  const text = parts.flatMap((p) => (Array.isArray(p) ? p : [p ?? ""])).join(" ").toLowerCase();
  const tokens = text.match(/[\p{L}\p{N}]+/gu) ?? [];
  return Array.from(new Set(tokens.filter((t) => t.length >= 2 || /^\d$/.test(t)))).slice(0, 400);
}

// ---- Misc ----------------------------------------------------------------
/** Deterministic document id for a URL, so "already saved" is an atomic create() conflict. */
export function urlDocId(url: string): string {
  return createHash("sha256").update(url.trim()).digest("hex").slice(0, 32);
}

export function isAlreadyExists(err: unknown): boolean {
  const e = err as { code?: number | string } | null;
  return e?.code === 6 || e?.code === "already-exists" || e?.code === "ALREADY_EXISTS";
}

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
