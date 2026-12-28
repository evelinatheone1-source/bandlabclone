import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Studio } from "@/components/studio/studio"
import type { StudioDoc } from "@/components/studio/studio-state"
import { getDeviceContext } from "@/lib/device"
import { timeAgo } from "@/lib/format"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = {
  title: "Studio",
  description: "Record, arrange and mix your next track in the browser with BandLab Studio.",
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

  const { data: project } = await supabase
    .from("studio_projects")
    .select("doc, updated_at")
    .eq("owner_id", user.id)
    .maybeSingle()

  const initialDoc = isStudioDoc(project?.doc) ? project.doc : null

  // "phone" and "desktop" follow the preview switch; "auto" lets the CSS breakpoint decide.
  const device = await getDeviceContext()
  const layout = device.phone ? "phone" : device.preference === "desktop" ? "desktop" : "auto"

  return (
    <Studio
      userId={user.id}
      initialDoc={initialDoc}
      savedLabel={project?.updated_at ? timeAgo(String(project.updated_at)) : "Not saved yet"}
      layout={layout}
    />
  )
}
