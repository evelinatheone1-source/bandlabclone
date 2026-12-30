import "server-only"

import { isDeepStrictEqual } from "node:util"
import { and, desc, eq } from "drizzle-orm"
import { db } from "@/lib/db"
import { studioProjects, studioRevisions, studioTracks } from "@/lib/db/schema"
import type { PublicationMetadata, StudioRevisionSummary } from "@/lib/studio-publication"
import type { StudioDoc } from "@/components/studio/studio-state"

export async function getStudioProject(ownerId: string) {
  const [row] = await db
    .select({ doc: studioProjects.doc, updatedAt: studioProjects.updatedAt })
    .from(studioProjects)
    .where(eq(studioProjects.ownerId, ownerId))
    .limit(1)
  return row ?? null
}

export async function saveStudioProjectRecord(ownerId: string, name: string, doc: unknown) {
  const now = new Date()
  const [row] = await db
    .insert(studioProjects)
    .values({ ownerId, name, doc, createdAt: now, updatedAt: now })
    .onConflictDoUpdate({
      target: studioProjects.ownerId,
      set: { name, doc, updatedAt: now },
    })
    .returning({ updatedAt: studioProjects.updatedAt })
  return row
}

type StudioRevisionRow = typeof studioRevisions.$inferSelect

function revisionSummary(row: StudioRevisionRow): StudioRevisionSummary {
  const doc = row.doc as Partial<StudioDoc> | null
  let trackCount = 0
  let regionCount = 0
  if (doc && Array.isArray(doc.tracks)) {
    trackCount = doc.tracks.length
    for (const track of doc.tracks) {
      if (Array.isArray(track?.regions)) regionCount += track.regions.length
    }
  }
  return {
    id: row.id,
    name: row.name,
    kind: row.kind === "publish" ? "publish" : "save",
    publication: (row.publication as PublicationMetadata | null) ?? null,
    trackCount,
    regionCount,
    createdAt: row.createdAt.toISOString(),
  }
}

/** Stores a full snapshot of the project. Older snapshots are never overwritten. */
export async function createStudioRevision(input: {
  ownerId: string
  name: string
  doc: StudioDoc
  kind?: "save" | "publish"
  publication?: PublicationMetadata | null
  force?: boolean
}): Promise<{ revision: StudioRevisionSummary; created: boolean }> {
  const kind = input.kind === "publish" ? "publish" : "save"
  if (!input.force) {
    const [latest] = await db
      .select()
      .from(studioRevisions)
      .where(eq(studioRevisions.ownerId, input.ownerId))
      .orderBy(desc(studioRevisions.createdAt))
      .limit(1)
    if (latest && isDeepStrictEqual(latest.doc, input.doc)) {
      return { revision: revisionSummary(latest), created: false }
    }
  }

  const [row] = await db
    .insert(studioRevisions)
    .values({
      ownerId: input.ownerId,
      name: input.name,
      doc: input.doc,
      kind,
      publication: input.publication ?? null,
    })
    .returning()

  return { revision: revisionSummary(row), created: true }
}

export async function listStudioRevisions(ownerId: string, limit = 30): Promise<StudioRevisionSummary[]> {
  const rows = await db
    .select()
    .from(studioRevisions)
    .where(eq(studioRevisions.ownerId, ownerId))
    .orderBy(desc(studioRevisions.createdAt))
    .limit(Math.min(100, Math.max(1, limit)))
  return rows.map(revisionSummary)
}

export async function getStudioRevision(ownerId: string, id: string): Promise<StudioRevisionRow | null> {
  const [row] = await db
    .select()
    .from(studioRevisions)
    .where(and(eq(studioRevisions.ownerId, ownerId), eq(studioRevisions.id, id)))
    .limit(1)
  return row ?? null
}

export async function createStudioTrack(input: {
  ownerId: string
  title: string
  audioPathname: string
  durationSeconds: number
}) {
  const [row] = await db
    .insert(studioTracks)
    .values({
      ownerId: input.ownerId,
      title: input.title,
      audioPathname: input.audioPathname,
      durationSeconds: input.durationSeconds,
    })
    .returning({ id: studioTracks.id, createdAt: studioTracks.createdAt })
  return row
}

export async function getStudioTrack(id: string) {
  const [row] = await db
    .select({ id: studioTracks.id, audioPathname: studioTracks.audioPathname })
    .from(studioTracks)
    .where(eq(studioTracks.id, id))
    .limit(1)
  return row ?? null
}

export async function deleteStudioTrackRecord(id: string) {
  const [row] = await db
    .delete(studioTracks)
    .where(eq(studioTracks.id, id))
    .returning({ audioPathname: studioTracks.audioPathname })
  return row?.audioPathname ?? null
}
