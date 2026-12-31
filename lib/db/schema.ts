import { index, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core"

export const studioProjects = pgTable("studio_projects", {
  ownerId: text("owner_id").primaryKey(),
  name: text("name").notNull(),
  doc: jsonb("doc").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

export const studioRevisions = pgTable(
  "studio_revisions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id").notNull(),
    name: text("name").notNull(),
    doc: jsonb("doc").notNull(),
    kind: text("kind").notNull().default("save"),
    publication: jsonb("publication"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("studio_revisions_owner_created_idx").on(table.ownerId, table.createdAt)],
)

export const studioTracks = pgTable("studio_tracks", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: text("owner_id").notNull(),
  title: text("title").notNull(),
  audioPathname: text("audio_pathname").notNull().unique(),
  durationSeconds: integer("duration_seconds").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
})
