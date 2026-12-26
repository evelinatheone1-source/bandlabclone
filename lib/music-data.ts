export type Mood = "dreamy" | "trap" | "synthwave" | "indie" | "hyperpop" | "hiphop" | "lofi" | "rnb"

export interface Artist {
  id: string
  name: string
  handle: string
  avatar: string
  verified?: boolean
  followers: number
  following?: number
}

export interface Track {
  id: string
  title: string
  artistId: string
  art: string
  genre: string
  plays: number
  duration: number
  likes: number
  comments: number
  bpm: number
  /** MIDI root note the browser preview synth builds its chords from */
  root: number
  mood: Mood
  boosted?: boolean
  postedLabel: string
}

export interface PostComment {
  id: string
  authorId: string
  text: string
  timeLabel: string
}

export interface Post {
  id: string
  authorId: string
  text?: string
  trackId?: string
  timeLabel: string
  likes: number
  comments: number
  likedByMe?: boolean
  boosted?: boolean
  commentsPreview?: PostComment[]
}

export interface NotificationItem {
  id: string
  kind: "like" | "comment" | "follow" | "feature" | "stats"
  actorId?: string
  text: string
  detail?: string
  detailSuffix?: string
  trackId?: string
  timeLabel: string
  unread?: boolean
}

export interface ProfileInfo {
  displayName: string
  handle: string
  avatar: string
  cover: string
  location: string
  inspiredBy: string
  genre: string
  followers: number
  following: number
  plays: number
  online: boolean
}

export const PROFILE_INFO: ProfileInfo = {
  displayName: "K.K",
  handle: "littlekone",
  avatar: "/images/avatar-kk.png",
  cover: "/images/cover-kk.png",
  location: "New York, NY, USA",
  inspiredBy: "Illit",
  genre: "K–Pop",
  followers: 1,
  following: 1,
  plays: 10,
  online: true,
}

export interface PlaylistSummary {
  id: string
  title: string
  trackCount: number
  coverArt: string
}

export const CURRENT_USER_ID = "kk"

export const ARTISTS: Record<string, Artist> = {
  kk: {
    id: "kk",
    name: "K.K",
    handle: "littlekone",
    avatar: "/images/avatar-kk.png",
    followers: 1,
    following: 1,
  },
  community: {
    id: "community",
    name: "BandLab Community Team",
    handle: "bandlab",
    avatar: "/images/avatar-community.png",
    verified: true,
    followers: 125000,
  },
  nic: {
    id: "nic",
    name: "nic",
    handle: "nicmakesbeats",
    avatar: "/images/avatar-nic.png",
    followers: 1200,
  },
  absurd: {
    id: "absurd",
    name: "AbsoluteAbsurd",
    handle: "absoluteabsurd",
    avatar: "/images/avatar-absurd.png",
    followers: 807,
  },
  yuki: {
    id: "yuki",
    name: "yuki",
    handle: "yukiafterglow",
    avatar: "/images/avatar-yuki.png",
    followers: 2100,
  },
  lislide: {
    id: "lislide",
    name: "Li! Slide",
    handle: "lislide",
    avatar: "/images/art-neon-skyline.png",
    followers: 3400,
  },
  hakai: {
    id: "hakai",
    name: "HAKAI $BCAGE",
    handle: "hakaiswang",
    avatar: "/images/avatar-hakai.png",
    followers: 9800,
  },
  mars: {
    id: "mars",
    name: "mars.wav",
    handle: "marswav",
    avatar: "/images/art-velvet-static.png",
    followers: 980,
  },
}

export const TRACKS: Track[] = [
  {
    id: "ditto",
    title: "Ditto — NewJeans cover",
    artistId: "kk",
    art: "/images/art-ditto.png",
    genre: "K–Pop",
    plays: 10,
    duration: 48,
    likes: 2,
    comments: 1,
    bpm: 128,
    root: 64,
    mood: "dreamy",
    postedLabel: "4d ago",
  },
  {
    id: "neon-skyline",
    title: "Neon Skyline",
    artistId: "lislide",
    art: "/images/art-neon-skyline.png",
    genre: "Trap",
    plays: 21400,
    duration: 171,
    likes: 842,
    comments: 46,
    bpm: 140,
    root: 62,
    mood: "trap",
    boosted: true,
    postedLabel: "3h ago",
  },
  {
    id: "midnight-drive",
    title: "Midnight Drive",
    artistId: "mars",
    art: "/images/art-midnight-drive.png",
    genre: "Synthwave",
    plays: 12400,
    duration: 154,
    likes: 510,
    comments: 21,
    bpm: 112,
    root: 60,
    mood: "synthwave",
    postedLabel: "6h ago",
  },
  {
    id: "paper-planes",
    title: "Paper Planes",
    artistId: "nic",
    art: "/images/art-paper-planes.png",
    genre: "Indie Pop",
    plays: 8100,
    duration: 128,
    likes: 388,
    comments: 24,
    bpm: 104,
    root: 65,
    mood: "indie",
    postedLabel: "1h ago",
  },
  {
    id: "cherry-soda",
    title: "Cherry Soda",
    artistId: "absurd",
    art: "/images/art-cherry-soda.png",
    genre: "Hyperpop",
    plays: 3200,
    duration: 102,
    likes: 244,
    comments: 38,
    bpm: 160,
    root: 67,
    mood: "hyperpop",
    postedLabel: "5h ago",
  },
  {
    id: "swang",
    title: "Swang Da Glee 2",
    artistId: "hakai",
    art: "/images/art-swang.png",
    genre: "Hip–Hop",
    plays: 15200,
    duration: 140,
    likes: 690,
    comments: 57,
    bpm: 88,
    root: 55,
    mood: "hiphop",
    boosted: true,
    postedLabel: "1d ago",
  },
  {
    id: "velvet-static",
    title: "Velvet Static",
    artistId: "mars",
    art: "/images/art-velvet-static.png",
    genre: "Lo–Fi",
    plays: 5800,
    duration: 192,
    likes: 301,
    comments: 12,
    bpm: 80,
    root: 57,
    mood: "lofi",
    postedLabel: "1d ago",
  },
  {
    id: "afterglow",
    title: "Afterglow",
    artistId: "yuki",
    art: "/images/art-afterglow.png",
    genre: "R&B",
    plays: 9900,
    duration: 167,
    likes: 470,
    comments: 33,
    bpm: 92,
    root: 63,
    mood: "rnb",
    postedLabel: "3h ago",
  },
]

export const TRACKS_BY_ID: Record<string, Track> = Object.fromEntries(TRACKS.map((track) => [track.id, track]))

export function getArtist(id: string): Artist {
  return ARTISTS[id] ?? ARTISTS.kk
}

export function getTrack(id: string | undefined): Track | undefined {
  return id ? TRACKS_BY_ID[id] : undefined
}

export const GENRES = ["All", "K–Pop", "Hip–Hop", "Trap", "R&B", "Indie Pop", "Hyperpop", "Synthwave", "Lo–Fi"]

export const POSTS: Post[] = [
  {
    id: "post-kk-ditto",
    authorId: "kk",
    trackId: "ditto",
    timeLabel: "4d ago",
    likes: 2,
    comments: 1,
    commentsPreview: [
      {
        id: "comment-1",
        authorId: "absurd",
        text: "the vocals are so dreamy",
        timeLabel: "3d ago",
      },
    ],
  },
  {
    id: "post-nic-paper-planes",
    authorId: "nic",
    text: "late night session. finally got the bridge to sit right — tell me what you think",
    trackId: "paper-planes",
    timeLabel: "1h ago",
    likes: 24,
    comments: 5,
    commentsPreview: [
      {
        id: "comment-2",
        authorId: "yuki",
        text: "that bridge is gorgeous",
        timeLabel: "42m ago",
      },
      {
        id: "comment-3",
        authorId: "kk",
        text: "adding this to my commute playlist",
        timeLabel: "20m ago",
      },
    ],
  },
  {
    id: "post-yuki-afterglow",
    authorId: "yuki",
    text: "afterglow is out. sang this one in a single take at 3am",
    trackId: "afterglow",
    timeLabel: "3h ago",
    likes: 41,
    comments: 8,
    commentsPreview: [
      {
        id: "comment-4",
        authorId: "nic",
        text: "one take?? unreal",
        timeLabel: "2h ago",
      },
    ],
  },
  {
    id: "post-absurd-cherry-soda",
    authorId: "absurd",
    text: "new hyperpop thing. headphones on, volume up",
    trackId: "cherry-soda",
    timeLabel: "5h ago",
    likes: 18,
    comments: 6,
  },
  {
    id: "post-community-picks",
    authorId: "community",
    text: "Community Picks: the ten tracks that were on repeat across BandLab this week. Kicking things off with this one from Li! Slide.",
    trackId: "neon-skyline",
    timeLabel: "8h ago",
    likes: 312,
    comments: 27,
  },
  {
    id: "post-hakai-swang",
    authorId: "hakai",
    text: "boosted this one because the streets keep asking for it",
    trackId: "swang",
    timeLabel: "1d ago",
    likes: 96,
    comments: 14,
    boosted: true,
  },
]

export const PROFILE_POST_IDS = ["post-kk-ditto"]

export const FOLLOW_SUGGESTIONS = ["community", "absurd", "nic", "yuki", "lislide", "mars"]

export const RECENT_ACTIVITY = [
  { id: "activity-1", text: "liked", subject: "nic's post", timeLabel: "2h ago" },
  { id: "activity-2", text: "liked", subject: "K.K's post", timeLabel: "4d ago" },
]

export const NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    kind: "like",
    actorId: "nic",
    text: "liked your track",
    detail: "“Ditto”",
    trackId: "ditto",
    timeLabel: "2h ago",
    unread: true,
  },
  {
    id: "notif-2",
    kind: "comment",
    actorId: "absurd",
    text: "commented “the vocals are so dreamy” on",
    detail: "“Ditto”",
    trackId: "ditto",
    timeLabel: "3h ago",
    unread: true,
  },
  {
    id: "notif-3",
    kind: "follow",
    actorId: "yuki",
    text: "started following you",
    timeLabel: "1d ago",
    unread: true,
  },
  {
    id: "notif-4",
    kind: "feature",
    actorId: "community",
    text: "added",
    detail: "“Ditto”",
    trackId: "ditto",
    timeLabel: "2d ago",
    detailSuffix: " to Community Picks",
  },
  {
    id: "notif-5",
    kind: "stats",
    text: "Your tracks were played 10 times this week. Keep it going.",
    timeLabel: "3d ago",
  },
  {
    id: "notif-6",
    kind: "follow",
    actorId: "mars",
    text: "started following you",
    timeLabel: "5d ago",
  },
  {
    id: "notif-7",
    kind: "like",
    actorId: "lislide",
    text: "liked your post",
    trackId: "ditto",
    timeLabel: "1w ago",
  },
]

export const PLAYLISTS: PlaylistSummary[] = [
  { id: "playlist-1", title: "late night kpop", trackCount: 12, coverArt: "/images/art-ditto.png" },
  { id: "playlist-2", title: "demos in progress", trackCount: 4, coverArt: "/images/art-cherry-soda.png" },
  { id: "playlist-3", title: "cover inspo", trackCount: 8, coverArt: "/images/art-afterglow.png" },
]

export const LIKED_TRACK_IDS = ["ditto", "midnight-drive", "afterglow", "neon-skyline", "paper-planes"]

export const LIBRARY_QUEUE = LIKED_TRACK_IDS.map((id) => TRACKS_BY_ID[id]).filter(Boolean)

export const STUDIO_PROJECT = {
  name: "New Project",
  trackCount: 1,
  firstTrack: "aespa - KISS N TELL.mp3",
  bpm: 79,
  keyLabel: "C Major",
  savedLabel: "1h ago",
}

export interface Service {
  id: "boost" | "distribution" | "opportunities" | "verified"
  title: string
  blurb: string
  cta: string
  detail: string
}

export const SERVICES: Service[] = [
  {
    id: "boost",
    title: "Get your track heard",
    blurb: "Reach out to millions of BandLab users by boosting your music.",
    cta: "Try Boost",
    detail: "Put your release in front of listeners who already love your genre. Campaigns start at $2 and you keep 100% of your rights.",
  },
  {
    id: "distribution",
    title: "Go global with Distribution",
    blurb: "Distribute your music to all major streaming platforms.",
    cta: "Try Distribution",
    detail: "Send unlimited singles and albums to Spotify, Apple Music, TikTok and 150+ stores while keeping full ownership.",
  },
  {
    id: "opportunities",
    title: "Grow with Opportunities",
    blurb: "Submit your music to land gigs, features, and record deals.",
    cta: "Search opportunities",
    detail: "Browse briefs from labels, sync agencies and festival bookers looking for unsigned talent, then submit in a couple of taps.",
  },
  {
    id: "verified",
    title: "Stand out with Verified",
    blurb: "Get verified and build credibility with fans and industry.",
    cta: "Get verified",
    detail: "A verified badge tells listeners your profile is the official home of your music, and unlocks extra profile controls.",
  },
]

export function formatCount(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`
  if (value >= 100_000) return `${Math.round(value / 1000)}K`
  if (value >= 1_000) return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}K`
  return String(value)
}

export function formatPlays(plays: number): string {
  return `${formatCount(plays)} ${plays === 1 ? "Play" : "Plays"}`
}

export function formatFollowers(count: number): string {
  return `${formatCount(count)} ${count === 1 ? "Follower" : "Followers"}`
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds))
  const minutes = Math.floor(total / 60)
  const rest = total % 60
  return `${minutes}:${String(rest).padStart(2, "0")}`
}
