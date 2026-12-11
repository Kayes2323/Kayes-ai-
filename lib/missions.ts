export const MISSION_STATUSES = ["QUEUED", "IN_PROGRESS", "REVIEW", "DONE"] as const;

export function cleanProgress(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : null;
}
