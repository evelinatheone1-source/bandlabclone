import Link from "next/link"
import { cn } from "@/lib/utils"
import { formatCount, mediaUrl } from "@/lib/format"
import type { ProfilePageData } from "@/lib/data"
import { FollowButton } from "./follow-button"
import { IconComment, IconEdit, IconNote } from "./icons"
import { PostCard } from "./post-card"
import { TrackRow } from "./track-row"
import { Avatar, Card, EmptyState } from "./ui"

export function ProfileView({
  data,
  viewerId,
  tab,
  basePath,
}: {
  data: ProfilePageData
  viewerId: string
  tab: "posts" | "music"
  basePath: string
}) {
  const { profile, stats, tracks, posts, isOwn, isFollowing } = data

  const metaItems = [
    profile.location,
    profile.favorite_genre,
    profile.inspired_by ? `Inspired by ${profile.inspired_by}` : null,
  ].filter((item): item is string => Boolean(item))

  const statItems = [
    { label: "Tracks", value: stats.tracks },
    { label: "Posts", value: stats.posts },
    { label: "Followers", value: stats.followers },
    { label: "Following", value: stats.following },
  ]

  const tabs: { id: "music" | "posts"; label: string; count: number }[] = [
    { id: "music", label: "Music", count: tracks.length },
    { id: "posts", label: "Posts", count: posts.length },
  ]

  return (
    <div className="mx-auto max-w-[900px] px-4 pt-6 sm:px-6">
      <div className="relative h-36 overflow-hidden rounded-3xl bg-panel-2 sm:h-48">
        {profile.cover_url ? (
          <img src={mediaUrl(profile.cover_url) ?? undefined} alt="" className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center text-[12px] font-medium uppercase tracking-[0.14em] text-fg-3">
            SoufLee &amp; BandLab
          </div>
        )}
      </div>

      <div className="relative px-2 sm:px-4">
        <div className="flex flex-wrap items-end gap-4">
          <Avatar profile={profile} size={96} className="-mt-12 ring-4 ring-ink sm:-mt-16" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[22px] font-semibold leading-7 tracking-[-0.01em] text-fg">
              {profile.display_name}
            </h1>
            <p className="truncate text-[13px] text-fg-2">@{profile.username}</p>
          </div>
          <div className="flex w-full flex-wrap items-center justify-end gap-2 pb-1 sm:w-auto sm:justify-start sm:pb-0">
            {isOwn ? (
              <Link
                href="/settings"
                className="inline-flex h-9 items-center gap-2 rounded-full border border-line-2 px-4 text-[13px] font-semibold text-fg transition-colors hover:bg-elev"
              >
                <IconEdit size={15} />
                Edit profile
              </Link>
            ) : (
              <FollowButton targetId={profile.id} initialFollowing={isFollowing} />
            )}
          </div>
        </div>

        {profile.bio ? (
          <p className="mt-4 max-w-[640px] whitespace-pre-wrap text-pretty text-[14px] leading-6 text-fg">{profile.bio}</p>
        ) : (
          <p className="mt-4 text-[13px] text-fg-3">
            {isOwn ? "Add a short bio from Settings so people know what you make." : "No bio yet."}
          </p>
        )}

        {metaItems.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-fg-2">
            {metaItems.map((item) => (
              <li key={item} className="rounded-full bg-panel px-3 py-1 font-medium">
                {item}
              </li>
            ))}
          </ul>
        ) : null}

        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
          {statItems.map((item) => (
            <div key={item.label} className="flex items-baseline gap-1.5">
              <dd className="text-[16px] font-semibold tabular text-fg">{formatCount(item.value)}</dd>
              <dt className="text-[12px] text-fg-2">{item.label}</dt>
            </div>
          ))}
        </dl>

        <nav aria-label="Profile sections" className="mt-5 flex gap-1 border-b border-line">
          {tabs.map((item) => {
            const active = tab === item.id
            const href = item.id === "posts" ? `${basePath}?tab=posts` : `${basePath}?tab=music`
            return (
              <Link
                key={item.id}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-11 items-center gap-1.5 px-3 text-[14px] font-semibold transition-colors",
                  active ? "text-fg" : "text-fg-2 hover:text-fg",
                )}
              >
                {item.label}
                <span className="rounded-full bg-panel px-1.5 py-0.5 text-[11px] font-semibold tabular text-fg-2">
                  {item.count}
                </span>
                {active ? <span aria-hidden="true" className="absolute inset-x-2 -bottom-px h-[2px] rounded-full bg-fg" /> : null}
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="mt-5">
        {tab === "music" ? (
          tracks.length > 0 ? (
            <Card>
              <ul className="-mx-2 flex flex-col gap-0.5">
                {tracks.map((track) => (
                  <TrackRow key={track.id} track={track} queue={tracks} canDelete={isOwn} showOwner={false} />
                ))}
              </ul>
            </Card>
          ) : (
            <EmptyState
              icon={<IconNote size={20} />}
              title={isOwn ? "No tracks published yet" : "No tracks published yet"}
              description={
                isOwn
                  ? "Upload a track from your Library or publish a mixdown from Studio."
                  : `${profile.display_name} hasn't shared any tracks yet.`
              }
              action={
                isOwn ? (
                  <Link
                    href="/library"
                    className="inline-flex h-9 items-center rounded-full bg-brand px-4 text-[13px] font-semibold text-onbrand transition-opacity hover:opacity-90"
                  >
                    Go to Library
                  </Link>
                ) : undefined
              }
            />
          )
        ) : posts.length > 0 ? (
          <div className="flex flex-col gap-3">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} currentUserId={viewerId} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<IconComment size={20} />}
            title="No posts yet"
            description={
              isOwn
                ? "Share an update in the feed and it will appear on your profile."
                : `${profile.display_name} hasn't posted anything yet.`
            }
            action={
              isOwn ? (
                <Link
                  href="/feed"
                  className="inline-flex h-9 items-center rounded-full bg-brand px-4 text-[13px] font-semibold text-onbrand transition-opacity hover:opacity-90"
                >
                  Go to feed
                </Link>
              ) : undefined
            }
          />
        )}
      </div>
    </div>
  )
}
