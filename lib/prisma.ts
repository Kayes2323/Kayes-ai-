// Prisma Client singleton.
// Prisma 7 + Neon: the pg driver adapter is REQUIRED — Prisma no longer connects
// to Postgres directly. The Neon pooled DATABASE_URL goes through `pg` Pool.
// In dev (Next.js hot reload) the client is kept on globalThis so we don't
// open a new pool on every reload. In production (Vercel serverless) each
// function instance gets one client, and the Neon pooler handles connections.
import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");
  }
  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

function getPrisma(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createPrismaClient();
  }
  return globalForPrisma.prisma;
}

// Lazy: the client (and the DATABASE_URL check) is created on first use, not at
// import time, so `next build` works without secrets.
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrisma() as unknown as Record<string | symbol, unknown>;
    const value = client[prop];
    return typeof value === "function" ? value.bind(client) : value;
  },
});
