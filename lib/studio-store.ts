import "server-only"

import { eq } from "drizzle-orm"
import { db } from "@/lib/db"
import { studioProjects, studioTracks } from "@/lib/db/schema"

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
