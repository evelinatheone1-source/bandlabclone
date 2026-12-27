import type { Metadata } from "next"
import { headers } from "next/headers"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Composer } from "@/components/app/composer"
import { BandlabPhonePage } from "@/components/bandlab/phone-page"
import { IconComment } from "@/components/app/icons"
import { PostCard } from "@/components/app/post-card"
import { TrackRow } from "@/components/app/track-row"
import { Card, CardTitle, EmptyState } from "@/components/app/ui"
import { getFeedPosts, getMyTracks, getProfile, searchTracks } from "@/lib/data"
import { isPhoneUserAgent } from "@/lib/device"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Feed" }

export default async function FeedPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const profile = await getProfile(user.id)
  if (!profile) redirect("/auth/login")

  const requestHeaders = await headers()
  if (isPhoneUserAgent(requestHeaders.get("user-agent"))) return <BandlabPhonePage name="feed" />

  const { q } = await searchParams
  const query = (q ?? "").trim().slice(0, 50)

  const [posts, myTracks, tracks] = await Promise.all([
    getFeedPosts(user.id, query),
    getMyTracks(user.id),
    query ? searchTracks(user.id, query) : Promise.resolve([]),
  ])

  return (
    <div className="mx-auto max-w-[760px] px-4 pt-6 sm:px-6">
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold leading-8 tracking-[-0.02em] text-fg">Feed</h1>
          <p className="mt-0.5 text-[13px] text-fg-2">Posts and new tracks from the community.</p>
        </div>
        {query ? (
          <Link href="/feed" className="text-[12px] font-semibold text-fg-2 hover:text-fg hover:underline">
            Clear search
          </Link>
        ) : null}
      </div>

      <Composer
        me={{ id: profile.id, username: profile.username, display_name: profile.display_name, avatar_url: profile.avatar_url }}
        myTracks={myTracks.map((track) => ({ id: track.id, title: track.title }))}
      />

      {query ? (
        <p className="mt-4 text-[13px] text-fg-2" role="status">
          Results for <span className="font-semibold text-fg">&ldquo;{query}&rdquo;</span> · {tracks.length}{" "}
          {tracks.length === 1 ? "track" : "tracks"} · {posts.length} {posts.length === 1 ? "post" : "posts"}
        </p>
      ) : null}

      {query && tracks.length > 0 ? (
        <Card className="mt-4">
          <CardTitle>Tracks</CardTitle>
          <ul className="-mx-2 flex flex-col gap-0.5">
            {tracks.map((track) => (
              <TrackRow key={track.id} track={track} queue={tracks} />
            ))}
          </ul>
        </Card>
      ) : null}

      {posts.length > 0 ? (
        <div className="mt-4 flex flex-col gap-3">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} currentUserId={user.id} />
          ))}
        </div>
      ) : tracks.length === 0 ? (
        <EmptyState
          className="mt-4"
          icon={<IconComment size={20} />}
          title={query ? "Nothing matches that search" : "The feed is quiet"}
          description={
            query
              ? "Try a different artist, track title or keyword."
              : "Be the first to post an update or share a track you published."
          }
        />
      ) : null}
    </div>
  )
}
