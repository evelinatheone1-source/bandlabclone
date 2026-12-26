import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { FollowButton } from "@/components/app/follow-button"
import { IconEdit, IconHeadphones, IconNote, IconPlus } from "@/components/app/icons"
import { TrackRow } from "@/components/app/track-row"
import { Avatar, Card, CardTitle, EmptyState } from "@/components/app/ui"
import { getLatestTracks, getProfile, getStats, getSuggestedArtists } from "@/lib/data"
import { formatCount } from "@/lib/format"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Home" }

export default async function HomePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const profile = await getProfile(user.id)
  if (!profile) redirect("/auth/login")

  const [stats, latestTracks, suggested] = await Promise.all([
    getStats(user.id),
    getLatestTracks(user.id, 8),
    getSuggestedArtists(user.id, 4),
  ])

  const statItems = [
    { label: "Tracks", value: stats.tracks, href: "/library" },
    { label: "Posts", value: stats.posts, href: "/profile" },
    { label: "Followers", value: stats.followers, href: "/profile" },
    { label: "Following", value: stats.following, href: "/library" },
  ]

  return (
    <div className="mx-auto max-w-[1160px] px-4 pt-6 sm:px-6">
      <section className="rounded-3xl bg-panel px-6 py-7 sm:px-8 sm:py-9" aria-labelledby="home-heading">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-fg-3">SoufLee &amp; BandLab</p>
            <h1 id="home-heading" className="mt-2 text-balance text-[28px] font-semibold leading-9 tracking-[-0.02em] text-fg sm:text-[34px] sm:leading-10">
              Welcome back, {profile.display_name}
            </h1>
            <p className="mt-2 max-w-[460px] text-pretty text-[14px] leading-6 text-fg-2">
              Record and mix in Studio, publish your tracks and stay in touch with the artists you follow.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/studio"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-brand px-4 text-[13px] font-semibold text-onbrand transition-opacity hover:opacity-90"
            >
              <IconPlus size={16} />
              Open Studio
            </Link>
            <Link
              href="/settings"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-line-2 bg-ink px-4 text-[13px] font-semibold text-fg transition-colors hover:bg-elev"
            >
              <IconEdit size={15} />
              Edit profile
            </Link>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardTitle
              action={
                <Link href="/feed" className="text-[12px] font-semibold text-fg-2 hover:text-fg hover:underline">
                  Go to feed
                </Link>
              }
            >
              Latest tracks
            </CardTitle>
            {latestTracks.length > 0 ? (
              <ul className="-mx-2 flex flex-col gap-0.5">
                {latestTracks.map((track) => (
                  <TrackRow key={track.id} track={track} queue={latestTracks} />
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={<IconNote size={20} />}
                title="No tracks published yet"
                description="Upload your first track from your Library, or record a mixdown in Studio and publish it."
                action={
                  <Link
                    href="/library"
                    className="inline-flex h-9 items-center gap-2 rounded-full bg-brand px-4 text-[13px] font-semibold text-onbrand transition-opacity hover:opacity-90"
                  >
                    <IconPlus size={15} />
                    Upload a track
                  </Link>
                }
              />
            )}
          </Card>

          <Card>
            <CardTitle>Your workspace</CardTitle>
            <div className="grid gap-3 sm:grid-cols-2">
              <Link
                href="/library"
                className="flex items-center gap-3 rounded-2xl border border-line p-4 transition-colors hover:bg-elev"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-panel text-fg">
                  <IconHeadphones size={18} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold text-fg">Your library</span>
                  <span className="block truncate text-[12px] text-fg-2">
                    {stats.tracks === 0 ? "Upload and manage tracks" : `${stats.tracks} track${stats.tracks === 1 ? "" : "s"} published`}
                  </span>
                </span>
              </Link>
              <Link
                href="/profile"
                className="flex items-center gap-3 rounded-2xl border border-line p-4 transition-colors hover:bg-elev"
              >
                <Avatar profile={profile} size={40} />
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold text-fg">Your profile</span>
                  <span className="block truncate text-[12px] text-fg-2">@{profile.username} · public page</span>
                </span>
              </Link>
            </div>
          </Card>
        </div>

        <aside className="flex flex-col gap-6">
          <Card>
            <CardTitle>Your stats</CardTitle>
            <dl className="grid grid-cols-2 gap-3">
              {statItems.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="rounded-2xl bg-panel px-4 py-3 transition-colors hover:bg-elev-2"
                >
                  <dt className="text-[12px] font-medium text-fg-2">{item.label}</dt>
                  <dd className="mt-0.5 text-[22px] font-semibold leading-7 tabular text-fg">{formatCount(item.value)}</dd>
                </Link>
              ))}
            </dl>
          </Card>

          <Card>
            <CardTitle>Artists to follow</CardTitle>
            {suggested.length > 0 ? (
              <ul className="flex flex-col gap-3">
                {suggested.map((artist) => (
                  <li key={artist.id} className="flex items-center gap-3">
                    <Link href={`/u/${artist.username}`} className="shrink-0">
                      <Avatar profile={artist} size={40} />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link href={`/u/${artist.username}`} className="block truncate text-[13px] font-semibold text-fg hover:underline">
                        {artist.display_name}
                      </Link>
                      <p className="truncate text-[12px] text-fg-2">@{artist.username}</p>
                    </div>
                    <FollowButton targetId={artist.id} initialFollowing={false} size="sm" />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] leading-5 text-fg-2">
                You already follow everyone on SoufLee. New artists will show up here as they join.
              </p>
            )}
          </Card>
        </aside>
      </div>
    </div>
  )
}
