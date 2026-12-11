// Firebase Admin SDK — SERVER ONLY (API routes). Never import from a client component.
// Credentials come from env (FIREBASE_ADMIN_*); the service-account key file never
// enters the repo. Initialised lazily so `next build` works without secrets.
// When FIRESTORE_EMULATOR_HOST / FIREBASE_AUTH_EMULATOR_HOST are set (local tests),
// the Admin SDK talks to the emulators and needs no credentials.
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

export const FIREBASE_PROJECT_ID =
  process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "kayes-ai";

function getAdminApp(): App {
  const existing = getApps()[0];
  if (existing) return existing;

  const usingEmulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const rawKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY;

  if (!usingEmulator && (!clientEmail || !rawKey)) {
    throw new Error(
      "Firebase Admin is not configured: set FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL and FIREBASE_ADMIN_PRIVATE_KEY (see .env.example).",
    );
  }
  if (usingEmulator) return initializeApp({ projectId: FIREBASE_PROJECT_ID });

  return initializeApp({
    credential: cert({
      projectId: FIREBASE_PROJECT_ID,
      clientEmail,
      // Env stores usually keep the key on one line with literal "\n".
      privateKey: rawKey!.replace(/\\n/g, "\n"),
    }),
  });
}

export function adminDb(): Firestore {
  const db = getFirestore(getAdminApp());
  return db;
}

export function adminAuth(): Auth {
  return getAuth(getAdminApp());
}
