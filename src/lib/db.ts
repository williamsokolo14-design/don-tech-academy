import "server-only";
import { Pool } from "pg";

const globalForPg = globalThis as typeof globalThis & {
  academyPool?: Pool;
};

function getDatabaseConnectionString() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }

  // node-postgres now treats legacy SSL modes as aliases and warns that
  // their semantics may change in a future major release. Make the
  // certificate and hostname verification requirement explicit.
  const url = new URL(connectionString);
  const sslMode = url.searchParams.get("sslmode");
  if (sslMode && ["prefer", "require", "verify-ca"].includes(sslMode)) {
    url.searchParams.set("sslmode", "verify-full");
  }

  return url.toString();
}

export const db =
  globalForPg.academyPool ??
  new Pool({
    connectionString: getDatabaseConnectionString(),
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: true } : undefined
  });

if (process.env.NODE_ENV !== "production") {
  globalForPg.academyPool = db;
}
