import type { Metadata } from "next"
import { Studio } from "@/components/studio/studio"

export const metadata: Metadata = {
  title: "Studio Preview",
}

// Public preview of the phone studio (no auth) so the layout can be reviewed
// without a Supabase session. Mounts the exact same component the app uses.
export default function StudioPreviewPage() {
  return (
    <div className="h-dvh w-full">
      <Studio userId="preview" savedLabel="Preview" layout="phone" />
    </div>
  )
}
