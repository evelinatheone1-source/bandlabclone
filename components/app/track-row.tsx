"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { cn } from "@/lib/utils"
import { formatCount, formatDuration, mediaUrl, timeAgo } from "@/lib/format"
import { deleteTrack, toggleTrackLike } from "@/lib/actions"
import type { TrackItem } from "@/lib/types"
import { IconHeart, IconHeartFilled, IconNote, IconPause, IconPlay, IconX } from "./icons"
import { toPlayerTrack, usePlayer } from "./player-context"
import { Equalizer } from "./ui"

export function TrackRow({
  track,
  queue,
  showOwner = true,
  onDelete,
  canDelete = false,
}: {
  track: TrackItem
  queue?: TrackItem[]
  showOwner?: boolean
  onDelete?: () => void
  canDelete?: boolean
}) {
  const router = useRouter()
  const player = usePlayer()
  const [liked, setLiked] = useState(track.likedByMe)
  const [likeCount, setLikeCount] = useState(track.likeCount)
  const [deleting, setDeleting] = useState(false)
  const [pending, startTransition] = useTransition()

  const current = player.isCurrent(track.id)
  const isPlaying = player.isPlayingTrack(track.id)
  const playable = Boolean(mediaUrl(track.audio_path))
  const cover = mediaUrl(track.cover_url)

  const handlePlay = () => {
    if (!playable) return
    startTransition(() => {
      const list = (queue ?? [track]).map(toPlayerTrack).filter((item): item is NonNullable<typeof item> => Boolean(item))
      const asTrack = toPlayerTrack(track)
      if (asTrack) player.play(asTrack, list)
    })
  }

  const handleLike = () => {
    const nextLiked = !liked
    setLiked(nextLiked)
    setLikeCount((count) => Math.max(0, count + (nextLiked ? 1 : -1)))
    startTransition(async () => {
      const result = await toggleTrackLike(track.id)
      if (!result.ok) {
        setLiked(!nextLiked)
        setLikeCount((count) => Math.max(0, count + (nextLiked ? -1 : 1)))
      }
    })
  }

  const handleDelete = async () => {
    if (deleting) return
    setDeleting(true)
    const result = await deleteTrack(track.id)
    setDeleting(false)
    if (result.ok) {
      onDelete?.()
      router.refresh()
    }
  }

  return (
    <li className={cn("group flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-elev", current && "bg-panel")}>
      <button
        type="button"
        onClick={handlePlay}
        disabled={!playable}
        aria-label={isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
        className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-panel-2 text-fg-2 transition-colors disabled:opacity-50"
      >
        {cover ? <img src={cover} alt="" className="size-full object-cover" /> : <IconNote size={18} />}
        <span
          className={cn(
            "absolute inset-0 flex items-center justify-center bg-overlay text-onnight opacity-0 transition-opacity",
            "group-hover:opacity-100 focus-visible:opacity-100",
            isPlaying && "opacity-100",
          )}
        >
          {isPlaying ? <IconPause size={18} /> : <IconPlay size={18} className="translate-x-[1px]" />}
        </span>
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className={cn("truncate text-[14px] font-semibold leading-5", current ? "text-brand" : "text-fg")}>{track.title}</p>
          {isPlaying ? <Equalizer className="text-brand" /> : null}
        </div>
        <div className="flex items-center gap-1.5 truncate text-[12px] leading-4 text-fg-2">
          {showOwner ? (
            <>
              <Link href={`/u/${track.owner.username}`} className="truncate font-medium hover:underline">
                {track.owner.display_name}
              </Link>
              <span aria-hidden="true">·</span>
            </>
          ) : null}
          {track.genre ? (
            <>
              <span className="truncate">{track.genre}</span>
              <span aria-hidden="true">·</span>
            </>
          ) : null}
          <span className="shrink-0">{timeAgo(track.created_at)}</span>
        </div>
      </div>

      <span className="hidden w-10 shrink-0 text-right text-[12px] tabular text-fg-2 sm:block">
        {formatDuration(track.duration_seconds)}
      </span>

      <button
        type="button"
        onClick={handleLike}
        disabled={pending}
        aria-label={liked ? `Unlike ${track.title}` : `Like ${track.title}`}
        aria-pressed={liked}
        className={cn(
          "flex h-8 shrink-0 items-center gap-1 rounded-full px-2 text-[12px] font-medium transition-colors hover:bg-elev-2",
          liked ? "text-brand" : "text-fg-2",
        )}
      >
        {liked ? <IconHeartFilled size={16} /> : <IconHeart size={16} />}
        <span className="tabular">{formatCount(likeCount)}</span>
      </button>

      {canDelete ? (
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          aria-label={`Delete ${track.title}`}
          title="Delete track"
          className="flex size-8 shrink-0 items-center justify-center rounded-full text-fg-3 transition-colors hover:bg-elev-2 hover:text-fg"
        >
          <IconX size={15} />
        </button>
      ) : null}
    </li>
  )
}
