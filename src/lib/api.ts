// fetch wrapper for the app's own /api routes: attaches the signed-in owner's
// Firebase ID token. Same signature as fetch so call sites stay unchanged.
import { clientAuth } from "@/lib/firebase";

export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const user = clientAuth().currentUser;
  if (!user) {
    return new Response(JSON.stringify({ error: "Not signed in." }), {
      status: 401,
      headers: { "content-type": "application/json" },
    });
  }
  const token = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  return fetch(input, { ...init, headers });
}
