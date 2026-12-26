import { createClient } from "@/lib/supabase/server"
import type {
  CommentItem,
  NotificationItem,
  PostItem,
  Profile,
  ProfileStats,
  ProfileSummary,
  TrackItem,
} from "@/lib/types"

type Supabase = Awaited<ReturnType<typeof createClient>>
type Row = Record<string, unknown>

export const PROFILE_COLUMNS =
  "id, username, display_name, bio, location, favorite_genre, inspired_by, avatar_url, cover_url, notifications_read_at, created_at"
export const PROFILE_SUMMARY_COLUMNS = "id, username, display_name, avatar_url"

const TRACK_SELECT =
  "id, owner_id, title, genre, description, audio_path, cover_url, duration_seconds, created_at, owner:profiles!tracks_owner_id_fkey(id, username, display_name, avatar_url), track_likes(count)"

const POST_SELECT =
  "id, author_id, body, track_id, created_at, author:profiles!posts_author_id_fkey(id, username, display_name, avatar_url), track:tracks(id, owner_id, title, genre, description, audio_path, cover_url, duration_seconds, created_at, owner:profiles!tracks_owner_id_fkey(id, username, display_name, avatar_url), track_likes(count)), post_likes(count), post_comments(id, body, created_at, author_id, author:profiles!post_comments_author_id_fkey(id, username, display_name, avatar_url))"

function asSummary(value: unknown): ProfileSummary {
  const row = (value ?? {}) as Row
  return {
    id: String(row.id ?? ""),
    username: String(row.username ?? ""),
    display_name: String(row.display_name ?? "Artist"),
    avatar_url: (row.avatar_url as string | null) ?? null,
  }
}

function countOf(value: unknown): number {
  if (Array.isArray(value)) {
    const first = value[0] as Row | undefined
    return Number(first?.count ?? 0)
  }
  return 0
}

function mapTrack(row: Row, likedTracks: Set<string>): TrackItem {
  return {
    id: String(row.id),
    owner_id: String(row.owner_id),
    title: String(row.title ?? "Untitled"),
    genre: (row.genre as string | null) ?? null,
    description: (row.description as string | null) ?? null,
    audio_path: String(row.audio_path ?? ""),
    cover_url: (row.cover_url as string | null) ?? null,
    duration_seconds: (row.duration_seconds as number | null) ?? null,
    created_at: String(row.created_at),
    likeCount: countOf(row.track_likes),
    likedByMe: likedTracks.has(String(row.id)),
    owner: asSummary(row.owner),
  }
}

function mapPost(row: Row, likedPosts: Set<string>, likedTracks: Set<string>): PostItem {
  const trackRow = row.track as Row | null
  const comments = ((row.post_comments ?? []) as Row[])
    .map<CommentItem>((comment) => ({
      id: String(comment.id),
      body: String(comment.body ?? ""),
      created_at: String(comment.created_at),
      author: asSummary(comment.author),
    }))
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())

  return {
    id: String(row.id),
    author_id: String(row.author_id),
    body: String(row.body ?? ""),
    track_id: (row.track_id as string | null) ?? null,
    created_at: String(row.created_at),
    author: asSummary(row.author),
    track: trackRow ? mapTrack(trackRow, likedTracks) : null,
    likeCount: countOf(row.post_likes),
    likedByMe: likedPosts.has(String(row.id)),
    comments,
  }
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.from("profiles").select(PROFILE_COLUMNS).eq("id", userId).maybeSingle()
  if (error) console.log("[v0] getProfile failed:", error.message)
  return (data as Profile | null) ?? null
}

export async function getProfileByUsername(username: string): Promise<Profile | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("username", username.toLowerCase())
    .maybeSingle()
  if (error) console.log("[v0] getProfileByUsername failed:", error.message)
  return (data as Profile | null) ?? null
}

async function likedSets(
  supabase: Supabase,
  userId: string,
): Promise<{ trackIds: Set<string>; postIds: Set<string> }> {
  const [tracks, posts] = await Promise.all([
    supabase.from("track_likes").select("track_id").eq("user_id", userId),
    supabase.from("post_likes").select("post_id").eq("user_id", userId),
  ])
  return {
    trackIds: new Set(((tracks.data ?? []) as Row[]).map((row) => String(row.track_id))),
    postIds: new Set(((posts.data ?? []) as Row[]).map((row) => String(row.post_id))),
  }
}

export async function getStats(userId: string): Promise<ProfileStats> {
  const supabase = await createClient()
  const [tracks, posts, followers, following] = await Promise.all([
    supabase.from("tracks").select("id", { count: "exact", head: true }).eq("owner_id", userId),
    supabase.from("posts").select("id", { count: "exact", head: true }).eq("author_id", userId),
    supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("following_id", userId),
    supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("follower_id", userId),
  ])
  return {
    tracks: tracks.count ?? 0,
    posts: posts.count ?? 0,
    followers: followers.count ?? 0,
    following: following.count ?? 0,
  }
}

export async function getLatestTracks(userId: string, limit = 8): Promise<TrackItem[]> {
  const supabase = await createClient()
  const { trackIds } = await likedSets(supabase, userId)
  const { data, error } = await supabase
    .from("tracks")
    .select(TRACK_SELECT)
    .order("created_at", { ascending: false })
    .limit(limit)
  if (error) {
    console.log("[v0] getLatestTracks failed:", error.message)
    return []
  }
  return ((data ?? []) as Row[]).map((row) => mapTrack(row, trackIds))
}

export async function getSuggestedArtists(userId: string, limit = 5): Promise<ProfileSummary[]> {
  const supabase = await createClient()
  const { data: followRows } = await supabase.from("follows").select("following_id").eq("follower_id", userId)
  const excluded = new Set<string>([userId, ...((followRows ?? []) as Row[]).map((row) => String(row.following_id))])
  const { data, error } = await supabase
    .from("profiles")
    .select(PROFILE_SUMMARY_COLUMNS)
    .order("created_at", { ascending: true })
    .limit(limit + excluded.size + 5)
  if (error) {
    console.log("[v0] getSuggestedArtists failed:", error.message)
    return []
  }
  return ((data ?? []) as Row[]).filter((row) => !excluded.has(String(row.id))).slice(0, limit).map(asSummary)
}

export async function getFeedPosts(userId: string, query?: string): Promise<PostItem[]> {
  const supabase = await createClient()
  const { trackIds, postIds } = await likedSets(supabase, userId)

  let request = supabase
    .from("posts")
    .select(POST_SELECT)
    .order("created_at", { ascending: false })
    .limit(40)

  const raw = (query ?? "").trim().slice(0, 50)
  const q = raw.replace(/[^a-zA-Z0-9 _-]/g, "").trim()
  if (q) {
    const pattern = `%${q}%`
    const [authors, tracks] = await Promise.all([
      supabase
        .from("profiles")
        .select("id")
        .or(`username.ilike.${pattern},display_name.ilike.${pattern}`)
        .limit(50),
      supabase.from("tracks").select("id").ilike("title", pattern).limit(50),
    ])
    const clauses = [`body.ilike.${pattern}`]
    const authorIds = ((authors.data ?? []) as Row[]).map((row) => String(row.id))
    const trackIdsFound = ((tracks.data ?? []) as Row[]).map((row) => String(row.id))
    if (authorIds.length) clauses.push(`author_id.in.(${authorIds.join(",")})`)
    if (trackIdsFound.length) clauses.push(`track_id.in.(${trackIdsFound.join(",")})`)
    request = request.or(clauses.join(","))
  }

  const { data, error } = await request
  if (error) {
    console.log("[v0] getFeedPosts failed:", error.message)
    return []
  }
  return ((data ?? []) as Row[]).map((row) => mapPost(row, postIds, trackIds))
}

export async function searchTracks(userId: string, query: string): Promise<TrackItem[]> {
  const q = query.replace(/[^a-zA-Z0-9 _-]/g, "").trim().slice(0, 50)
  if (!q) return []
  const supabase = await createClient()
  const { trackIds } = await likedSets(supabase, userId)
  const { data, error } = await supabase
    .from("tracks")
    .select(TRACK_SELECT)
    .ilike("title", `%${q}%`)
    .order("created_at", { ascending: false })
    .limit(20)
  if (error) {
    console.log("[v0] searchTracks failed:", error.message)
    return []
  }
  return ((data ?? []) as Row[]).map((row) => mapTrack(row, trackIds))
}

export async function getMyTracks(userId: string): Promise<TrackItem[]> {
  const supabase = await createClient()
  const { trackIds } = await likedSets(supabase, userId)
  const { data, error } = await supabase
    .from("tracks")
    .select(TRACK_SELECT)
    .eq("owner_id", userId)
    .order("created_at", { ascending: false })
  if (error) {
    console.log("[v0] getMyTracks failed:", error.message)
    return []
  }
  return ((data ?? []) as Row[]).map((row) => mapTrack(row, trackIds))
}

export async function getLikedTracks(userId: string): Promise<TrackItem[]> {
  const supabase = await createClient()
  const { data: likes, error } = await supabase
    .from("track_likes")
    .select("track_id, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
  if (error || !likes?.length) return []
  const ids = (likes as Row[]).map((row) => String(row.track_id))
  const { data, error: trackError } = await supabase.from("tracks").select(TRACK_SELECT).in("id", ids)
  if (trackError) {
    console.log("[v0] getLikedTracks failed:", trackError.message)
    return []
  }
  const order = new Map(ids.map((id, index) => [id, index]))
  return ((data ?? []) as Row[])
    .map((row) => mapTrack(row, new Set(ids)))
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
}

export async function getFollowing(userId: string): Promise<ProfileSummary[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("follows")
    .select(`following:profiles!follows_following_id_fkey(${PROFILE_SUMMARY_COLUMNS})`)
    .eq("follower_id", userId)
    .order("created_at", { ascending: false })
  if (error) {
    console.log("[v0] getFollowing failed:", error.message)
    return []
  }
  return ((data ?? []) as Row[]).map((row) => asSummary(row.following))
}

export async function getNotifications(viewer: Profile): Promise<NotificationItem[]> {
  const supabase = await createClient()
  const me = viewer.id
  const items: NotificationItem[] = []

  const [trackLikes, postLikes, comments, follows] = await Promise.all([
    supabase
      .from("track_likes")
      .select(`created_at, track:tracks!inner(id, title, owner_id), actor:profiles!track_likes_user_id_fkey(${PROFILE_SUMMARY_COLUMNS})`)
      .eq("tracks.owner_id", me)
      .neq("user_id", me)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("post_likes")
      .select(`created_at, post:posts!inner(id, body, author_id), actor:profiles!post_likes_user_id_fkey(${PROFILE_SUMMARY_COLUMNS})`)
      .eq("posts.author_id", me)
      .neq("user_id", me)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("post_comments")
      .select(
        `id, body, created_at, post:posts!inner(id, body, author_id), actor:profiles!post_comments_author_id_fkey(${PROFILE_SUMMARY_COLUMNS})`,
      )
      .eq("posts.author_id", me)
      .neq("author_id", me)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("follows")
      .select(`created_at, actor:profiles!follows_follower_id_fkey(${PROFILE_SUMMARY_COLUMNS})`)
      .eq("following_id", me)
      .order("created_at", { ascending: false })
      .limit(30),
  ])

  const readAt = new Date(viewer.notifications_read_at).getTime()
  const isUnread = (iso: string) => new Date(iso).getTime() > readAt

  for (const row of (trackLikes.data ?? []) as Row[]) {
    const track = row.track as Row | null
    const actor = asSummary(row.actor)
    items.push({
      id: `track-like-${actor.id}-${String(track?.id)}-${String(row.created_at)}`,
      type: "track_like",
      actor,
      createdAt: String(row.created_at),
      unread: isUnread(String(row.created_at)),
      text: `liked your track "${String(track?.title ?? "Untitled")}"`,
      context: null,
      href: `/u/${actor.username}`,
    })
  }

  for (const row of (postLikes.data ?? []) as Row[]) {
    const post = row.post as Row | null
    const actor = asSummary(row.actor)
    items.push({
      id: `post-like-${actor.id}-${String(post?.id)}-${String(row.created_at)}`,
      type: "post_like",
      actor,
      createdAt: String(row.created_at),
      unread: isUnread(String(row.created_at)),
      text: "liked your post",
      context: String(post?.body ?? "").slice(0, 120),
      href: `/u/${actor.username}`,
    })
  }

  for (const row of (comments.data ?? []) as Row[]) {
    const post = row.post as Row | null
    const actor = asSummary(row.actor)
    items.push({
      id: `comment-${String(row.id)}`,
      type: "comment",
      actor,
      createdAt: String(row.created_at),
      unread: isUnread(String(row.created_at)),
      text: `commented on your post: "${String(row.body ?? "").slice(0, 120)}"`,
      context: String(post?.body ?? "").slice(0, 120),
      href: `/u/${actor.username}`,
    })
  }

  for (const row of (follows.data ?? []) as Row[]) {
    const actor = asSummary(row.actor)
    items.push({
      id: `follow-${actor.id}-${String(row.created_at)}`,
      type: "follow",
      actor,
      createdAt: String(row.created_at),
      unread: isUnread(String(row.created_at)),
      text: "started following you",
      context: null,
      href: `/u/${actor.username}`,
    })
  }

  return items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

export interface ProfilePageData {
  profile: Profile
  stats: ProfileStats
  tracks: TrackItem[]
  posts: PostItem[]
  isFollowing: boolean
  isOwn: boolean
}

export async function getProfilePageData(viewerId: string, username: string): Promise<ProfilePageData | null> {
  const profile = await getProfileByUsername(username)
  if (!profile) return null
  const supabase = await createClient()
  const { trackIds, postIds } = await likedSets(supabase, viewerId)

  const [stats, tracksResult, postsResult, followResult] = await Promise.all([
    getStats(profile.id),
    supabase
      .from("tracks")
      .select(TRACK_SELECT)
      .eq("owner_id", profile.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("posts")
      .select(POST_SELECT)
      .eq("author_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("follows")
      .select("follower_id")
      .eq("follower_id", viewerId)
      .eq("following_id", profile.id)
      .maybeSingle(),
  ])

  return {
    profile,
    stats,
    tracks: ((tracksResult.data ?? []) as Row[]).map((row) => mapTrack(row, trackIds)),
    posts: ((postsResult.data ?? []) as Row[]).map((row) => mapPost(row, postIds, trackIds)),
    isFollowing: Boolean(followResult.data),
    isOwn: viewerId === profile.id,
  }
}
