// Prisma 7 config. The database URL lives here (from env), NOT in schema.prisma.
// DATABASE_URL must be the Neon pooled connection string for the Vercel runtime.
// For `prisma migrate dev` from a local machine the direct (non-pooled) string works.
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // `prisma generate` needs no real connection, so a placeholder keeps install/build
    // working without secrets. `migrate` and the app itself still need the real URL.
    url:
      process.env.DATABASE_URL ??
      "postgresql://placeholder:placeholder@localhost:5432/placeholder",
  },
});
