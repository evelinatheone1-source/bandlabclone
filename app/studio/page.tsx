import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Studio } from "@/components/studio/studio"
import type { StudioDoc } from "@/components/studio/studio-state"
import { getDeviceContext } from "@/lib/device"
import { timeAgo } from "@/lib/format"
import type { StudioRevisionSummary } from "@/lib/studio-publication"
import { getStudioProject, listStudioRevisions } from "@/lib/studio-store"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = {
  title: "Studio",
  description: "Record, arrange and mix your next track in the browser with Bunnify Studio.",
}

function isStudioDoc(value: unknown): value is StudioDoc {
  if (!value || typeof value !== "object") return false
  const candidate = value as { name?: unknown; bpm?: unknown; tracks?: unknown }
  return typeof candidate.name === "string" && typeof candidate.bpm === "number" && Array.isArray(candidate.tracks)
}

export default async function StudioPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login?next=/studio")

  let project: { doc: unknown; updatedAt: Date } | null = null
  try {
    project = await getStudioProject(user.id)
  } catch (error) {
    console.log("[v0] studio project load failed:", error instanceof Error ? error.message : error)
  }

  const initialDoc = isStudioDoc(project?.doc) ? project.doc : null

  let revisions: StudioRevisionSummary[] = []
  try {
    revisions = await listStudioRevisions(user.id, 30)
  } catch (error) {
    console.log("[v0] studio revision load failed:", error instanceof Error ? error.message : error)
  }

  // "phone" and "desktop" follow the preview switch; "auto" lets the CSS breakpoint decide.
  const device = await getDeviceContext()
  const layout = device.phone ? "phone" : device.preference === "desktop" ? "desktop" : "auto"

  return (
    <Studio
      userId={user.id}
      initialDoc={initialDoc}
      initialRevisions={revisions}
      savedLabel={project?.updatedAt ? timeAgo(project.updatedAt.toISOString()) : "Not saved yet"}
      layout={layout}
    />
  )
}
