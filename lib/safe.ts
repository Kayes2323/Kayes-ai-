// Wraps an API route handler so an unexpected failure (e.g. Firestore/credentials)
// is logged with its real message and returned as JSON, instead of a blank 500.
// Only reached after requireOwner has passed in the handler, so the message is owner-visible only
// for authenticated calls; unauthenticated calls still fail with 401 before anything runs.
import { NextResponse } from "next/server";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function safe<A extends any[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error("[api-error]", msg.slice(0, 500));
      return NextResponse.json({ error: `Server error: ${msg.slice(0, 200)}` }, { status: 500 });
    }
  };
}
