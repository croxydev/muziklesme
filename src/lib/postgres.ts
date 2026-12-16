import { Pool } from "pg";

declare global {
  var anonifyPgPool: Pool | undefined;
  var anonifyPgConnection: string | undefined;
}

if (globalThis.anonifyPgPool && globalThis.anonifyPgConnection !== process.env.DATABASE_URL) {
  void globalThis.anonifyPgPool.end().catch(() => undefined);
  globalThis.anonifyPgPool = undefined;
}

export const pgPool =
  globalThis.anonifyPgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 3_000,
    ssl: { rejectUnauthorized: false },
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.anonifyPgPool = pgPool;
  globalThis.anonifyPgConnection = process.env.DATABASE_URL;
}

export function logDatabaseError(operation: string, error: unknown) {
  const detail = error as { code?: string; name?: string };
  console.error(`[database] ${operation}`, { code: detail?.code || "UNKNOWN", name: detail?.name || "Error" });
}
