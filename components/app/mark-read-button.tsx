"use client"

import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { markNotificationsRead } from "@/lib/actions"

export function MarkReadButton() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await markNotificationsRead()
          if (result.ok) router.refresh()
        })
      }
      className="inline-flex h-9 items-center rounded-full border border-line-2 px-4 text-[12px] font-semibold text-fg transition-colors hover:bg-elev disabled:opacity-60"
    >
      {pending ? "Marking..." : "Mark all as read"}
    </button>
  )
}
