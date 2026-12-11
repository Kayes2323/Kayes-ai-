"use client";
// Owner-only gate. Signed-out visitors (and any non-owner Google account) see ONLY
// the sign-in card — no vault chrome, no data requests. The real enforcement is
// server-side (requireOwner on every API route + Firestore rules); this is the UX.
import { useEffect, useState, type ReactNode } from "react";
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { clientAuth, firebaseConfigured, OWNER_EMAIL } from "@/lib/firebase";

type State = { phase: "loading" } | { phase: "out"; message?: string } | { phase: "in"; user: User };

export default function AuthGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ phase: "loading" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!firebaseConfigured) {
      setState({ phase: "out", message: "Firebase is not configured (missing NEXT_PUBLIC_FIREBASE_* env vars)." });
      return;
    }
    const auth = clientAuth();
    return onAuthStateChanged(auth, (user) => {
      if (!user) return setState({ phase: "out" });
      const ok = user.emailVerified && !!OWNER_EMAIL && user.email?.toLowerCase() === OWNER_EMAIL;
      if (ok) return setState({ phase: "in", user });
      void signOut(auth);
      setState({ phase: "out", message: "This Google account is not allowed. Sign in with the owner account." });
    });
  }, []);

  async function signIn() {
    setBusy(true);
    try {
      await signInWithPopup(clientAuth(), new GoogleAuthProvider());
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code !== "auth/popup-closed-by-user" && code !== "auth/cancelled-popup-request") {
        setState({ phase: "out", message: "Sign-in failed. Try again." });
      }
    } finally {
      setBusy(false);
    }
  }

  if (state.phase === "in") return <>{children}</>;

  return (
    <main className="signin-wrap" style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 24 }}>
      <div className="card" style={{ maxWidth: 380, width: "100%", textAlign: "center", padding: 28 }}>
        <img src="/mascot/master-anchor.webp" alt="" width={72} height={72} style={{ borderRadius: 16 }} />
        <h1 style={{ margin: "12px 0 4px", fontSize: 22 }}>KAYES AI</h1>
        <p style={{ margin: "0 0 16px", opacity: 0.7 }}>Private Learning Vault</p>
        {state.phase === "loading" ? (
          <p aria-live="polite">Loading…</p>
        ) : (
          <>
            {state.message && (
              <p role="alert" style={{ color: "#b3261e", marginBottom: 12 }}>{state.message}</p>
            )}
            <button className="btn" onClick={signIn} disabled={busy || !firebaseConfigured}>
              {busy ? "Opening Google…" : "Sign in with Google"}
            </button>
          </>
        )}
      </div>
    </main>
  );
}
