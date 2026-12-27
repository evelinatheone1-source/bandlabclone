import type { Metadata } from "next"
import { headers } from "next/headers"
import Link from "next/link"
import { redirect } from "next/navigation"
import { FollowButton } from "@/components/app/follow-button"
import { IconHeart, IconLibrary, IconNote } from "@/components/app/icons"
import { TrackRow } from "@/components/app/track-row"
import { UploadTrackButton } from "@/components/app/upload-track-button"
import { Avatar, Card, CardTitle, EmptyState } from "@/components/app/ui"
import { BandlabPhonePage } from "@/components/bandlab/phone-page"
import { getFollowing, getLikedTracks, getMyTracks } from "@/lib/data"
import { isPhoneUserAgent } from "@/lib/device"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Library" }

export default async function LibraryPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const requestHeaders = await headers()
  if (isPhoneUserAgent(requestHeaders.get("user-agent"))) return <BandlabPhonePage name="library" />

  const [myTracks, likedTracks, following] = await Promise.all([
    getMyTracks(user.id),
    getLikedTracks(user.id),
    getFollowing(user.id),
  ])

  return (
    <div className="mx-auto max-w-[1160px] px-4 pt-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold leading-8 tracking-[-0.02em] text-fg">Library</h1>
          <p className="mt-0.5 text-[13px] text-fg-2">
            {myTracks.length} {myTracks.length === 1 ? "track" : "tracks"} · {likedTracks.length} liked ·{" "}
            {following.length} following
          </p>
        </div>
        <UploadTrackButton userId={user.id} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardTitle>Your tracks</CardTitle>
            {myTracks.length > 0 ? (
              <ul className="-mx-2 flex flex-col gap-0.5">
                {myTracks.map((track) => (
                  <TrackRow key={track.id} track={track} queue={myTracks} canDelete showOwner={false} />
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={<IconNote size={20} />}
                title="You haven't uploaded any tracks yet"
                description="Upload an MP3, WAV or M4A file, or render a mixdown in Studio and publish it straight to your library."
                action={<UploadTrackButton userId={user.id} />}
              />
            )}
          </Card>

          <Card>
            <CardTitle>Liked tracks</CardTitle>
            {likedTracks.length > 0 ? (
              <ul className="-mx-2 flex flex-col gap-0.5">
                {likedTracks.map((track) => (
                  <TrackRow key={track.id} track={track} queue={likedTracks} />
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={<IconHeart size={20} />}
                title="No liked tracks yet"
                description="Tap the heart on any track in the feed or on an artist's profile and it will show up here."
              />
            )}
          </Card>
        </div>

        <aside>
          <Card>
            <CardTitle>Following</CardTitle>
            {following.length > 0 ? (
              <ul className="flex flex-col gap-3">
                {following.map((artist) => (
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
                    <FollowButton targetId={artist.id} initialFollowing size="sm" />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={<IconLibrary size={20} />}
                title="Not following anyone"
                description="Follow artists from the home page or their profiles to stay updated."
              />
            )}
          </Card>
        </aside>
      </div>
    </div>
  )
}
