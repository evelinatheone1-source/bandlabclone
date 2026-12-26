"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { cn } from "@/lib/utils"
import { formatCount, formatDuration, mediaUrl, timeAgo } from "@/lib/format"
import { addComment, deletePost, togglePostLike, toggleTrackLike } from "@/lib/actions"
import type { PostItem, TrackItem } from "@/lib/types"
import {
  IconComment,
  IconHeart,
  IconHeartFilled,
  IconNote,
  IconPause,
  IconPlay,
  IconX,
} from "./icons"
import { toPlayerTrack, usePlayer } from "./player-context"
import { Avatar, Equalizer } from "./ui"

function AttachedTrack({ track }: { track: TrackItem }) {
  const router = useRouter()
  const player = usePlayer()
  const [liked, setLiked] = useState(track.likedByMe)
  const [likeCount, setLikeCount] = useState(track.likeCount)
  const [, startTransition] = useTransition()

  const current = player.isCurrent(track.id)
  const isPlaying = player.isPlayingTrack(track.id)
  const cover = mediaUrl(track.cover_url)

  const handlePlay = () => {
    const asTrack = toPlayerTrack(track)
    if (asTrack) player.play(asTrack, [asTrack])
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
      } else {
        router.refresh()
      }
    })
  }

  return (
    <div className={cn("mt-3 flex items-center gap-3 rounded-xl border border-line bg-panel px-3 py-2.5", current && "border-line-2")}>
      <button
        type="button"
        onClick={handlePlay}
        aria-label={isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
        className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-panel-2 text-fg-2"
      >
        {cover ? <img src={cover} alt="" className="size-full object-cover" /> : <IconNote size={18} />}
        <span
          className={cn(
            "absolute inset-0 flex items-center justify-center bg-overlay text-onnight transition-opacity",
            isPlaying ? "opacity-100" : "opacity-0 hover:opacity-100 focus-visible:opacity-100",
          )}
        >
          {isPlaying ? <IconPause size={18} /> : <IconPlay size={18} className="translate-x-[1px]" />}
        </span>
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className={cn("truncate text-[14px] font-semibold", current ? "text-brand" : "text-fg")}>{track.title}</p>
          {isPlaying ? <Equalizer className="text-brand" /> : null}
        </div>
        <p className="truncate text-[12px] text-fg-2">
          <Link href={`/u/${track.owner.username}`} className="hover:underline">
            {track.owner.display_name}
          </Link>
          {track.genre ? ` · ${track.genre}` : ""} · {formatDuration(track.duration_seconds)}
        </p>
      </div>
      <button
        type="button"
        onClick={handleLike}
        aria-pressed={liked}
        aria-label={liked ? `Unlike ${track.title}` : `Like ${track.title}`}
        className={cn(
          "flex h-8 shrink-0 items-center gap-1 rounded-full px-2 text-[12px] font-medium transition-colors hover:bg-elev-2",
          liked ? "text-brand" : "text-fg-2",
        )}
      >
        {liked ? <IconHeartFilled size={16} /> : <IconHeart size={16} />}
        <span className="tabular">{formatCount(likeCount)}</span>
      </button>
    </div>
  )
}

export function PostCard({ post, currentUserId }: { post: PostItem; currentUserId: string }) {
  const router = useRouter()
  const [liked, setLiked] = useState(post.likedByMe)
  const [likeCount, setLikeCount] = useState(post.likeCount)
  const [showAllComments, setShowAllComments] = useState(false)
  const [comment, setComment] = useState("")
  const [commentError, setCommentError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const isOwn = post.author_id === currentUserId

  const handleLike = () => {
    const nextLiked = !liked
    setLiked(nextLiked)
    setLikeCount((count) => Math.max(0, count + (nextLiked ? 1 : -1)))
    startTransition(async () => {
      const result = await togglePostLike(post.id)
      if (!result.ok) {
        setLiked(!nextLiked)
        setLikeCount((count) => Math.max(0, count + (nextLiked ? -1 : 1)))
      }
    })
  }

  const handleComment = () => {
    const trimmed = comment.trim()
    if (!trimmed) return
    setCommentError(null)
    startTransition(async () => {
      const result = await addComment(post.id, trimmed)
      if (!result.ok) {
        setCommentError(result.error ?? "Could not post your comment.")
        return
      }
      setComment("")
      router.refresh()
    })
  }

  const handleDelete = () => {
    startTransition(async () => {
      const result = await deletePost(post.id)
      if (result.ok) router.refresh()
    })
  }

  const visibleComments = showAllComments ? post.comments : post.comments.slice(-2)
  const hiddenCount = post.comments.length - visibleComments.length

  return (
    <article className="rounded-2xl border border-line bg-ink p-4" aria-label={`Post by ${post.author.display_name}`}>
      <header className="flex items-start gap-3">
        <Link href={`/u/${post.author.username}`} className="shrink-0">
          <Avatar profile={post.author} size={40} />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-1.5 text-[13px] leading-5">
            <Link href={`/u/${post.author.username}`} className="font-semibold text-fg hover:underline">
              {post.author.display_name}
            </Link>
            <span className="text-fg-3">@{post.author.username}</span>
            <span className="text-fg-3" aria-hidden="true">
              ·
            </span>
            <time dateTime={post.created_at} className="text-fg-3">
              {timeAgo(post.created_at)}
            </time>
          </p>
        </div>
        {isOwn ? (
          <button
            type="button"
            onClick={handleDelete}
            disabled={pending}
            aria-label="Delete post"
            title="Delete post"
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-fg-3 transition-colors hover:bg-elev-2 hover:text-fg"
          >
            <IconX size={15} />
          </button>
        ) : null}
      </header>

      <p className="mt-2.5 whitespace-pre-wrap text-pretty text-[14px] leading-6 text-fg">{post.body}</p>

      {post.track ? <AttachedTrack track={post.track} /> : null}

      <div className="mt-3 flex items-center gap-1 border-t border-line pt-2.5">
        <button
          type="button"
          onClick={handleLike}
          aria-pressed={liked}
          aria-label={liked ? "Unlike post" : "Like post"}
          className={cn(
            "flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium transition-colors hover:bg-elev-2",
            liked ? "text-brand" : "text-fg-2",
          )}
        >
          {liked ? <IconHeartFilled size={16} /> : <IconHeart size={16} />}
          <span className="tabular">{formatCount(likeCount)}</span>
        </button>
        <span className="flex h-8 items-center gap-1.5 px-2.5 text-[12px] font-medium text-fg-2">
          <IconComment size={16} />
          <span className="tabular">{formatCount(post.comments.length)}</span>
        </span>
      </div>

      {post.comments.length > 0 ? (
        <ul className="mt-2 space-y-2" aria-label="Comments">
          {hiddenCount > 0 ? (
            <li>
              <button
                type="button"
                onClick={() => setShowAllComments(true)}
                className="text-[12px] font-medium text-fg-2 hover:text-fg hover:underline"
              >
                View all {post.comments.length} comments
              </button>
            </li>
          ) : null}
          {visibleComments.map((entry) => (
            <li key={entry.id} className="flex items-start gap-2.5 rounded-xl bg-panel px-3 py-2">
              <Link href={`/u/${entry.author.username}`} className="mt-0.5 shrink-0">
                <Avatar profile={entry.author} size={24} />
              </Link>
              <p className="min-w-0 flex-1 text-[13px] leading-5 text-fg">
                <Link href={`/u/${entry.author.username}`} className="font-semibold hover:underline">
                  {entry.author.display_name}
                </Link>{" "}
                <span className="whitespace-pre-wrap">{entry.body}</span>
                <span className="ml-1.5 text-[11px] text-fg-3">{timeAgo(entry.created_at)}</span>
              </p>
            </li>
          ))}
        </ul>
      ) : null}

      <form
        className="mt-3 flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          handleComment()
        }}
      >
        <label htmlFor={`comment-${post.id}`} className="sr-only">
          Add a comment
        </label>
        <input
          id={`comment-${post.id}`}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          maxLength={500}
          placeholder="Add a comment..."
          className="h-9 min-w-0 flex-1 rounded-full bg-panel px-3.5 text-[13px] text-fg outline-none transition-colors placeholder:text-fg-3 focus-visible:ring-1 focus-visible:ring-ring"
        />
        <button
          type="submit"
          disabled={pending || !comment.trim()}
          className="h-9 shrink-0 rounded-full bg-panel px-3.5 text-[12px] font-semibold text-fg transition-colors hover:bg-elev-2 disabled:opacity-50"
        >
          Reply
        </button>
      </form>
      {commentError ? (
        <p role="alert" className="mt-1.5 text-[12px] text-brand">
          {commentError}
        </p>
      ) : null}
    </article>
  )
}
