import "server-only";
import { Pool } from "pg";

const globalForPg = globalThis as typeof globalThis & {
  academyPool?: Pool;
};

export const db =
  globalForPg.academyPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: true } : undefined
  });

if (process.env.NODE_ENV !== "production") {
  globalForPg.academyPool = db;
}
