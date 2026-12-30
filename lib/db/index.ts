import "server-only"

import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"
import * as schema from "./schema"

const connectionString = process.env.NEON_DATABASE_URL ?? process.env.DATABASE_URL

const globalForDb = globalThis as unknown as { studioPool?: Pool }

export const pool =
  globalForDb.studioPool ??
  new Pool({
    connectionString,
    max: 3,
  })

if (process.env.NODE_ENV !== "production") globalForDb.studioPool = pool

export const db = drizzle(pool, { schema })
