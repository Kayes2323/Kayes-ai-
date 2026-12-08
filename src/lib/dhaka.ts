// "Today" for this app is the Asia/Dhaka calendar day (UTC+6, no DST).
// Using UTC filed entries made between 00:00 and 06:00 Dhaka under yesterday.
export function dhakaToday(now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
