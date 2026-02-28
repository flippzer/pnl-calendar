import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

function createDb() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL not set");
  const pool = new pg.Pool({ connectionString: databaseUrl });
  return drizzle(pool, { schema });
}

type DbInstance = ReturnType<typeof createDb>;
const globalForDb = globalThis as unknown as { db: DbInstance | undefined };

export const db = new Proxy({} as DbInstance, {
  get(_target, prop) {
    const instance = globalForDb.db ?? createDb();
    if (process.env.NODE_ENV !== "production") globalForDb.db = instance;
    return Reflect.get(instance, prop);
  },
});

export type Database = DbInstance;
