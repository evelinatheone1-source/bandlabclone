import type { Metadata } from "next"
import { Studio } from "@/components/studio/studio"

export const metadata: Metadata = {
  title: "Studio Preview",
}

// Public preview of the phone studio (no auth) so the layout can be reviewed
// without a Supabase session. Mounts the exact same component the app uses and
// pins it to a phone-width frame so it looks right on any screen size.
export default function StudioPreviewPage() {
  return (
    <div className="h-full w-full">
      <div className="mx-auto h-full w-full max-w-[430px]">
        <Studio userId="preview" savedLabel="Preview" layout="phone" />
      </div>
    </div>
  )
}
