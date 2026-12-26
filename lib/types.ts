export interface Profile {
  id: string
  username: string
  display_name: string
  bio: string | null
  location: string | null
  favorite_genre: string | null
  inspired_by: string | null
  avatar_url: string | null
  cover_url: string | null
  notifications_read_at: string
  created_at: string
}

export interface ProfileSummary {
  id: string
  username: string
  display_name: string
  avatar_url: string | null
}

export interface TrackItem {
  id: string
  owner_id: string
  title: string
  genre: string | null
  description: string | null
  audio_path: string
  cover_url: string | null
  duration_seconds: number | null
  created_at: string
  likeCount: number
  likedByMe: boolean
  owner: ProfileSummary
}

export interface CommentItem {
  id: string
  body: string
  created_at: string
  author: ProfileSummary
}

export interface PostItem {
  id: string
  author_id: string
  body: string
  track_id: string | null
  created_at: string
  author: ProfileSummary
  track: TrackItem | null
  likeCount: number
  likedByMe: boolean
  comments: CommentItem[]
}

export interface NotificationItem {
  id: string
  type: "track_like" | "post_like" | "comment" | "follow"
  actor: ProfileSummary
  createdAt: string
  unread: boolean
  text: string
  context: string | null
  href: string
}

export interface ProfileStats {
  tracks: number
  posts: number
  followers: number
  following: number
}

export const USERNAME_PATTERN = /^[a-z0-9_]{3,24}$/
