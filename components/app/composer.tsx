"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { createPost } from "@/lib/actions"
import type { ProfileSummary } from "@/lib/types"
import { Avatar } from "./ui"

export function Composer({
  me,
  myTracks,
}: {
  me: ProfileSummary
  myTracks: { id: string; title: string }[]
}) {
  const router = useRouter()
  const [body, setBody] = useState("")
  const [trackId, setTrackId] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const submit = () => {
    const trimmed = body.trim()
    if (!trimmed) {
      setError("Write something first.")
      return
    }
    setError(null)
    startTransition(async () => {
      const result = await createPost(trimmed, trackId || null)
      if (!result.ok) {
        setError(result.error ?? "Could not publish your post.")
        return
      }
      setBody("")
      setTrackId("")
      router.refresh()
    })
  }

  return (
    <section className="rounded-2xl border border-line bg-ink p-4" aria-label="Create a post">
      <div className="flex gap-3">
        <Avatar profile={me} size={40} />
        <div className="min-w-0 flex-1">
          <label htmlFor="composer-body" className="sr-only">
            Post text
          </label>
          <textarea
            id="composer-body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="Share a track, a demo or an update..."
            className="w-full resize-none rounded-xl bg-panel px-3.5 py-2.5 text-[14px] leading-6 text-fg outline-none transition-colors placeholder:text-fg-3 focus-visible:ring-1 focus-visible:ring-ring"
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {myTracks.length > 0 ? (
              <label className="flex min-w-0 items-center gap-2 text-[12px] text-fg-2">
                <span className="sr-only sm:not-sr-only">Attach track</span>
                <select
                  value={trackId}
                  onChange={(event) => setTrackId(event.target.value)}
                  className="h-8 max-w-[200px] rounded-full border border-line bg-panel px-3 text-[12px] font-medium text-fg outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="">No track attached</option>
                  {myTracks.map((track) => (
                    <option key={track.id} value={track.id}>
                      {track.title}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <span className="ml-auto text-[12px] tabular text-fg-3">{body.length}/1000</span>
            <button
              type="button"
              onClick={submit}
              disabled={pending || !body.trim()}
              className="inline-flex h-9 items-center rounded-full bg-brand px-4 text-[13px] font-semibold text-onbrand transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {pending ? "Posting..." : "Post"}
            </button>
          </div>
          {error ? (
            <p role="alert" className="mt-2 text-[12px] text-brand">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  )
}
