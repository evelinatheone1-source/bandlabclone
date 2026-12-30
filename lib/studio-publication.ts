export const PUBLISH_DESCRIPTION_MAX = 250
export const PUBLISH_TITLE_MAX = 100

export const PUBLISH_COVERS = [
  {
    key: "cover-1",
    src: "/publish/covers/cover-1.jpg",
    alt: "Black and white portrait of a woman leaning against a classic car at night",
  },
  {
    key: "cover-2",
    src: "/publish/covers/cover-2.jpg",
    alt: "Rain-soaked city street under streetlamps at night",
  },
  {
    key: "cover-3",
    src: "/publish/covers/cover-3.jpg",
    alt: "Vintage chrome microphone in a dark recording studio",
  },
  {
    key: "cover-4",
    src: "/publish/covers/cover-4.jpg",
    alt: "Figure on a rooftop looking out over a city skyline at dusk",
  },
] as const

export type PublishCoverKey = (typeof PUBLISH_COVERS)[number]["key"]

export const PUBLISH_MASTERING_OPTIONS = [
  { id: "none", label: "None" },
  { id: "universal", label: "Universal" },
  { id: "clarity", label: "Clarity" },
  { id: "punch", label: "Punch" },
  { id: "bass-boost", label: "Bass Boost" },
  { id: "tape", label: "Tape" },
  { id: "cinematic", label: "Cinematic" },
  { id: "spatial", label: "Spatial" },
] as const

export type PublishMasteringId = (typeof PUBLISH_MASTERING_OPTIONS)[number]["id"]

export const PUBLISH_GENRES = [
  { id: "Rock", icon: "guitar" },
  { id: "Pop", icon: "music" },
  { id: "Hip Hop", icon: "headphones" },
  { id: "Electronic", icon: "disc" },
  { id: "R&B", icon: "mic" },
  { id: "Indie", icon: "sparkles" },
  { id: "Jazz", icon: "piano" },
  { id: "Country", icon: "guitar" },
  { id: "Metal", icon: "drum" },
  { id: "Classical", icon: "piano" },
] as const

export type PublishGenreId = (typeof PUBLISH_GENRES)[number]["id"]

/** What the publish wizard collects before the mixdown is uploaded. */
export interface PublicationDraft {
  title: string
  description: string
  genre: PublishGenreId | null
  mastering: PublishMasteringId
  coverKey: PublishCoverKey | null
  coverDataUrl?: string | null
  allowForks: boolean
  bandName: string | null
}

/** The safe, persisted description of a published version. */
export interface PublicationMetadata {
  title: string
  description: string
  genre: PublishGenreId | null
  mastering: PublishMasteringId
  coverKey: PublishCoverKey | null
  allowForks: boolean
  bandName: string | null
}

export interface StudioRevisionSummary {
  id: string
  name: string
  kind: "save" | "publish"
  publication: PublicationMetadata | null
  trackCount: number
  regionCount: number
  createdAt: string
}

export interface StudioResult {
  ok: boolean
  error?: string
}

export function isPublishCoverKey(value: unknown): value is PublishCoverKey {
  return typeof value === "string" && PUBLISH_COVERS.some((cover) => cover.key === value)
}

export function isPublishMasteringId(value: unknown): value is PublishMasteringId {
  return typeof value === "string" && PUBLISH_MASTERING_OPTIONS.some((option) => option.id === value)
}

export function isPublishGenreId(value: unknown): value is PublishGenreId {
  return typeof value === "string" && PUBLISH_GENRES.some((genre) => genre.id === value)
}

export function masteringLabel(id: PublishMasteringId): string {
  return PUBLISH_MASTERING_OPTIONS.find((option) => option.id === id)?.label ?? "None"
}

export function coverSrcFor(key: PublishCoverKey | null): string {
  return PUBLISH_COVERS.find((cover) => cover.key === key)?.src ?? PUBLISH_COVERS[0].src
}
