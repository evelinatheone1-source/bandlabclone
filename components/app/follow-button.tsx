"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { cn } from "@/lib/utils"
import { toggleFollow } from "@/lib/actions"
import { IconCheck, IconPlus } from "./icons"

export function FollowButton({
  targetId,
  initialFollowing,
  size = "md",
  className,
}: {
  targetId: string
  initialFollowing: boolean
  size?: "sm" | "md"
  className?: string
}) {
  const router = useRouter()
  const [following, setFollowing] = useState(initialFollowing)
  const [pending, startTransition] = useTransition()

  const handleClick = () => {
    const next = !following
    setFollowing(next)
    startTransition(async () => {
      const result = await toggleFollow(targetId)
      if (!result.ok) {
        setFollowing(!next)
        return
      }
      router.refresh()
    })
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      aria-pressed={following}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full font-semibold transition-colors disabled:opacity-60",
        size === "sm" ? "h-8 px-3 text-[12px]" : "h-9 px-4 text-[13px]",
        following
          ? "border border-line-2 bg-transparent text-fg hover:bg-elev"
          : "bg-brand text-onbrand hover:opacity-90",
        className,
      )}
    >
      {following ? <IconCheck size={14} /> : <IconPlus size={14} />}
      {following ? "Following" : "Follow"}
    </button>
  )
}
