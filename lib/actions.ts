"use server"

import { del, head, put } from "@vercel/blob"
import { revalidatePath } from "next/cache"
import type { StudioDoc } from "@/components/studio/studio-state"
import { createClient } from "@/lib/supabase/server"
import {
  PUBLISH_COVERS,
  PUBLISH_DESCRIPTION_MAX,
  PUBLISH_TITLE_MAX,
  isPublishCoverKey,
  isPublishGenreId,
  isPublishMasteringId,
  type PublicationMetadata,
  type StudioRevisionSummary,
} from "@/lib/studio-publication"
import { isOwnStudioPathname } from "@/lib/studio-paths"
import {
  createStudioRevision,
  createStudioTrack,
  deleteStudioTrackRecord,
  getStudioRevision,
  saveStudioProjectRecord,
} from "@/lib/studio-store"
import { USERNAME_PATTERN } from "@/lib/types"

export interface ActionResult {
  ok: boolean
  error?: string
}

export interface ProfileFormState extends ActionResult {
  message?: string
}

function text(value: FormDataEntryValue | null, max: number): string {
  return String(value ?? "").trim().slice(0, max)
}

async function currentUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return { supabase, user }
}

function refreshAll() {
  revalidatePath("/", "layout")
}

export async function togglePostLike(postId: string): Promise<ActionResult> {
  if (!postId) return { ok: false, error: "Missing post." }
  const { supabase, user } = await currentUser()
  if (!user) return { ok: false, error: "Sign in to like posts." }

  const { data: existing } = await supabase
    .from("post_likes")
    .select("post_id")
    .eq("post_id", postId)
    .eq("user_id", user.id)
    .maybeSingle()

  const result = existing
    ? await supabase.from("post_likes").delete().eq("post_id", postId).eq("user_id", user.id)
    : await supabase.from("post_likes").insert({ post_id: postId, user_id: user.id })

  if (result.error) {
    console.log("[v0] togglePostLike failed:", result.error.message)
    return { ok: false, error: "Could not update your like." }
  }
  revalidatePath("/feed")
  revalidatePath("/")
  return { ok: true }
}

export async function toggleTrackLike(trackId: string): Promise<ActionResult> {
  if (!trackId) return { ok: false, error: "Missing track." }
  const { supabase, user } = await currentUser()
  if (!user) return { ok: false, error: "Sign in to like tracks." }

  const { data: existing } = await supabase
    .from("track_likes")
    .select("track_id")
    .eq("track_id", trackId)
    .eq("user_id", user.id)
    .maybeSingle()

  const result = existing
    ? await supabase.from("track_likes").delete().eq("track_id", trackId).eq("user_id", user.id)
    : await supabase.from("track_likes").insert({ track_id: trackId, user_id: user.id })

  if (result.error) {
    console.log("[v0] toggleTrackLike failed:", result.error.message)
    return { ok: false, error: "Could not update your like." }
  }
  refreshAll()
  return { ok: true }
}

export async function addComment(postId: string, rawBody: string): Promise<ActionResult> {
  const body = rawBody.trim()
  if (!postId) return { ok: false, error: "Missing post." }
  if (body.length < 1 || body.length > 500) return { ok: false, error: "Comments must be 1-500 characters." }

  const { supabase, user } = await currentUser()
  if (!user) return { ok: false, error: "Sign in to comment." }

  const { error } = await supabase.from("post_comments").insert({ post_id: postId, author_id: user.id, body })
  if (error) {
    console.log("[v0] addComment failed:", error.message)
    return { ok: false, error: "Could not post your comment." }
  }
  revalidatePath("/feed")
  return { ok: true }
}

export async function createPost(rawBody: string, trackId: string | null): Promise<ActionResult> {
  const body = rawBody.trim()
  if (body.length < 1 || body.length > 1000) return { ok: false, error: "Posts must be 1-1000 characters." }

  const { supabase, user } = await currentUser()
  if (!user) return { ok: false, error: "Sign in to post." }

  let validTrackId: string | null = null
  if (trackId) {
    const { data: track } = await supabase.from("tracks").select("id").eq("id", trackId).eq("owner_id", user.id).maybeSingle()
    if (!track) return { ok: false, error: "You can only attach your own tracks." }
    validTrackId = trackId
  }

  const { error } = await supabase.from("posts").insert({ author_id: user.id, body, track_id: validTrackId })
  if (error) {
    console.log("[v0] createPost failed:", error.message)
    return { ok: false, error: "Could not publish your post." }
  }
  revalidatePath("/feed")
  revalidatePath("/")
  return { ok: true }
}

export async function deletePost(postId: string): Promise<ActionResult> {
  if (!postId) return { ok: false, error: "Missing post." }
  const { supabase, user } = await currentUser()
  if (!user) return { ok: false, error: "Sign in first." }
  const { error } = await supabase.from("posts").delete().eq("id", postId).eq("author_id", user.id)
  if (error) return { ok: false, error: "Could not delete the post." }
  revalidatePath("/feed")
  refreshAll()
  return { ok: true }
}

export async function toggleFollow(targetUserId: string): Promise<ActionResult> {
  if (!targetUserId) return { ok: false, error: "Missing artist." }
  const { supabase, user } = await currentUser()
  if (!user) return { ok: false, error: "Sign in to follow artists." }
  if (user.id === targetUserId) return { ok: false, error: "You cannot follow yourself." }

  const { data: existing } = await supabase
    .from("follows")
    .select("follower_id")
    .eq("follower_id", user.id)
    .eq("following_id", targetUserId)
    .maybeSingle()

  const result = existing
    ? await supabase.from("follows").delete().eq("follower_id", user.id).eq("following_id", targetUserId)
    : await supabase.from("follows").insert({ follower_id: user.id, following_id: targetUserId })

  if (result.error) {
    console.log("[v0] toggleFollow failed:", result.error.message)
    return { ok: false, error: "Could not update your follow." }
  }
  refreshAll()
  return { ok: true }
}

export async function updateProfile(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const displayName = text(formData.get("displayName"), 60)
  const username = text(formData.get("username"), 24).toLowerCase()
  const bio = text(formData.get("bio"), 300)
  const location = text(formData.get("location"), 80)
  const favoriteGenre = text(formData.get("favoriteGenre"), 40)
  const inspiredBy = text(formData.get("inspiredBy"), 40)
  const avatarPath = text(formData.get("avatarUrl"), 300)
  const coverPath = text(formData.get("coverUrl"), 300)

  if (displayName.length < 1) return { ok: false, error: "Display name is required." }
  if (!USERNAME_PATTERN.test(username)) {
    return { ok: false, error: "Username must be 3-24 characters using lowercase letters, numbers or underscores." }
  }

  const { supabase, user } = await currentUser()
  if (!user) return { ok: false, error: "Sign in first." }

  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: displayName,
      username,
      bio: bio || null,
      location: location || null,
      favorite_genre: favoriteGenre || null,
      inspired_by: inspiredBy || null,
      avatar_url: avatarPath || null,
      cover_url: coverPath || null,
    })
    .eq("id", user.id)

  if (error) {
    console.log("[v0] updateProfile failed:", error.code, error.message)
    if (error.code === "23505") return { ok: false, error: "That username is already taken." }
    if (error.code === "23514") return { ok: false, error: "Some details are too long or in an unsupported format." }
    return { ok: false, error: "Could not save your profile." }
  }

  revalidatePath("/settings")
  revalidatePath("/profile")
  refreshAll()
  return { ok: true, message: "Profile saved." }
}

export async function changePassword(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const password = String(formData.get("password") ?? "")
  const confirm = String(formData.get("confirmPassword") ?? "")
  if (password.length < 8) return { ok: false, error: "Password must be at least 8 characters." }
  if (password !== confirm) return { ok: false, error: "Passwords do not match." }

  const { supabase, user } = await currentUser()
  if (!user) return { ok: false, error: "Sign in first." }

  const { error } = await supabase.auth.updateUser({ password })
  if (error) {
    console.log("[v0] changePassword failed:", error.code, error.message)
    if (error.code === "same_password") return { ok: false, error: "Choose a password you have not used before." }
    return { ok: false, error: "Could not update your password." }
  }
  return { ok: true, message: "Password updated." }
}

export async function markNotificationsRead(): Promise<ActionResult> {
  const { supabase, user } = await currentUser()
  if (!user) return { ok: false, error: "Sign in first." }
  const { error } = await supabase
    .from("profiles")
    .update({ notifications_read_at: new Date().toISOString() })
    .eq("id", user.id)
  if (error) return { ok: false, error: "Could not update notifications." }
  revalidatePath("/notifications")
  refreshAll()
  return { ok: true }
}

interface CreateTrackInput {
  title: string
  genre: string
  description: string
  audioPath: string
  coverPath: string | null
  durationSeconds: number
}

function validateTrackInput(input: CreateTrackInput): string | null {
  const title = input.title.trim()
  if (title.length < 1 || title.length > 100) return "Track title must be 1-100 characters."
  if (input.genre.trim().length > 40) return "Genre must be 40 characters or fewer."
  if (input.description.trim().length > 500) return "Description must be 500 characters or fewer."
  const duration = Math.round(input.durationSeconds)
  if (!Number.isFinite(duration) || duration < 0 || duration > 3600) return "Track length must be under 60 minutes."
  const uidPrefix = `${input.audioPath}`
  if (!input.audioPath || !uidPrefix.includes("/tracks/")) return "Upload the audio file first."
  return null
}

export async function createTrack(input: CreateTrackInput): Promise<ActionResult> {
  const { supabase, user } = await currentUser()
  if (!user) return { ok: false, error: "Sign in first." }
  if (!input.audioPath.startsWith(`${user.id}/`)) return { ok: false, error: "Upload the audio file first." }
  const problem = validateTrackInput(input)
  if (problem) return { ok: false, error: problem }

  const { error } = await supabase.from("tracks").insert({
    owner_id: user.id,
    title: input.title.trim(),
    genre: input.genre.trim() || null,
    description: input.description.trim() || null,
    audio_path: input.audioPath,
    cover_url: input.coverPath || null,
    duration_seconds: Math.round(input.durationSeconds),
  })

  if (error) {
    console.log("[v0] createTrack failed:", error.message)
    return { ok: false, error: "Could not save your track." }
  }
  refreshAll()
  return { ok: true }
}

export async function deleteTrack(trackId: string): Promise<ActionResult> {
  if (!trackId) return { ok: false, error: "Missing track." }
  const { supabase, user } = await currentUser()
  if (!user) return { ok: false, error: "Sign in first." }

  const { data: track } = await supabase
    .from("tracks")
    .select("id, owner_id, audio_path, cover_url")
    .eq("id", trackId)
    .maybeSingle()
  if (!track || track.owner_id !== user.id) return { ok: false, error: "You can only delete your own tracks." }

  const { error } = await supabase.from("tracks").delete().eq("id", trackId).eq("owner_id", user.id)
  if (error) {
    console.log("[v0] deleteTrack failed:", error.message)
    return { ok: false, error: "Could not delete your track." }
  }

  const paths = [track.audio_path, track.cover_url].filter(
    (path): path is string => Boolean(path) && !/^https?:\/\//i.test(String(path)) && !String(path).startsWith("/"),
  )
  if (paths.length) {
    const { error: storageError } = await supabase.storage.from("media").remove(paths)
    if (storageError) console.log("[v0] deleteTrack storage cleanup failed:", storageError.message)
  }

  const studioMatch = /^\/api\/studio\/tracks\/([0-9a-f-]{36})\/audio$/i.exec(String(track.audio_path ?? ""))
  if (studioMatch) {
    try {
      const audioPathname = await deleteStudioTrackRecord(studioMatch[1])
      if (audioPathname) await del(audioPathname)
    } catch (cleanupError) {
      console.log("[v0] deleteTrack studio cleanup failed:", cleanupError instanceof Error ? cleanupError.message : cleanupError)
    }
  }

  refreshAll()
  return { ok: true }
}

export interface SaveStudioResult {
  ok: boolean
  savedAt?: string
  revision?: StudioRevisionSummary
  created?: boolean
  error?: string
}

export interface LoadStudioRevisionResult extends ActionResult {
  revision?: {
    id: string
    name: string
    kind: "save" | "publish"
    doc: StudioDoc
    createdAt: string
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function cleanStudioDoc(input: unknown, ownerId: string): StudioDoc | null {
  let serialized: string
  try {
    serialized = JSON.stringify(input)
  } catch {
    return null
  }
  if (!serialized || serialized.length > 2_000_000) return null

  let doc: Record<string, unknown>
  try {
    const parsed: unknown = JSON.parse(serialized)
    if (!isRecord(parsed)) return null
    doc = parsed
  } catch {
    return null
  }

  if (typeof doc.name !== "string" || typeof doc.bpm !== "number" || !Number.isFinite(doc.bpm)) return null
  if (!Array.isArray(doc.tracks) || doc.tracks.length > 64) return null

  for (const track of doc.tracks) {
    if (!isRecord(track) || typeof track.id !== "string" || !Array.isArray(track.regions) || track.regions.length > 256) {
      return null
    }
    for (const region of track.regions) {
      if (!isRecord(region) || typeof region.id !== "string") return null
      if (region.bufferPathname !== undefined) {
        if (isOwnStudioPathname(ownerId, region.bufferPathname, "assets")) {
          delete region.bufferUrl
        } else {
          delete region.bufferPathname
          delete region.bufferUrl
        }
      } else {
        delete region.bufferUrl
      }
    }
  }

  doc.name = doc.name.trim().slice(0, 100) || "Untitled project"
  doc.bpm = Math.min(240, Math.max(40, Math.round(doc.bpm)))
  return doc as unknown as StudioDoc
}

function cleanPublicationMetadata(input: unknown, fallbackTitle: string): PublicationMetadata | null {
  if (!isRecord(input)) return null
  const fallback = fallbackTitle.trim().slice(0, PUBLISH_TITLE_MAX) || "Untitled track"
  const title =
    typeof input.title === "string" ? input.title.trim().slice(0, PUBLISH_TITLE_MAX) || fallback : fallback
  return {
    title,
    description: typeof input.description === "string" ? input.description.trim().slice(0, PUBLISH_DESCRIPTION_MAX) : "",
    genre: isPublishGenreId(input.genre) ? input.genre : null,
    mastering: isPublishMasteringId(input.mastering) ? input.mastering : "none",
    coverKey: isPublishCoverKey(input.coverKey) ? input.coverKey : null,
    allowForks: input.allowForks !== false,
    bandName: typeof input.bandName === "string" ? input.bandName.trim().slice(0, 60) || null : null,
  }
}

export async function saveStudioProject(input: {
  name: string
  doc: unknown
  kind?: "save" | "publish"
  publication?: unknown
}): Promise<SaveStudioResult> {
  const { user } = await currentUser()
  if (!user) return { ok: false, error: "Sign in to save your project." }
  const name = typeof input?.name === "string" ? input.name.trim().slice(0, 100) || "Untitled project" : "Untitled project"
  const doc = cleanStudioDoc(input?.doc, user.id)
  if (!doc) return { ok: false, error: "This project could not be saved because its data is invalid." }

  const kind = input?.kind === "publish" ? "publish" : "save"
  const publication = kind === "publish" ? cleanPublicationMetadata(input?.publication, name) : null
  if (kind === "publish") {
    if (!publication) return { ok: false, error: "Publish details are missing." }
    doc.name = publication.title
  }

  try {
    const row = await saveStudioProjectRecord(user.id, kind === "publish" && publication ? publication.title : name, doc)
    const savedAt = row?.updatedAt ?? new Date()
    let revision: StudioRevisionSummary | undefined
    let created: boolean | undefined
    try {
      const snapshot = await createStudioRevision({
        ownerId: user.id,
        name: kind === "publish" && publication ? publication.title : name,
        doc,
        kind,
        publication,
        force: kind === "publish",
      })
      revision = snapshot.revision
      created = snapshot.created
    } catch (snapshotError) {
      console.log(
        "[v0] saveStudioProject revision snapshot failed:",
        snapshotError instanceof Error ? snapshotError.message : snapshotError,
      )
    }
    return { ok: true, savedAt: savedAt.toISOString(), revision, created }
  } catch (error) {
    console.log("[v0] saveStudioProject failed:", error instanceof Error ? error.message : error)
    return { ok: false, error: "Could not save your project." }
  }
}

export async function loadStudioRevision(input: { id: string }): Promise<LoadStudioRevisionResult> {
  const id = typeof input?.id === "string" ? input.id : ""
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return { ok: false, error: "That version is not available." }
  }
  const { user } = await currentUser()
  if (!user) return { ok: false, error: "Sign in to open saved versions." }

  try {
    const row = await getStudioRevision(user.id, id)
    if (!row) return { ok: false, error: "That version is no longer available." }
    const doc = cleanStudioDoc(row.doc, user.id)
    if (!doc) return { ok: false, error: "That version could not be loaded." }
    return {
      ok: true,
      revision: {
        id: row.id,
        name: row.name,
        kind: row.kind === "publish" ? "publish" : "save",
        doc,
        createdAt: row.createdAt.toISOString(),
      },
    }
  } catch (error) {
    console.log("[v0] loadStudioRevision failed:", error instanceof Error ? error.message : error)
    return { ok: false, error: "Could not open that version." }
  }
}

const COVER_DATA_URL = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/
const MAX_COVER_BYTES = 1_500_000

async function uploadInlineCover(ownerId: string, dataUrl: string): Promise<{ url: string; pathname: string } | null> {
  if (dataUrl.length > 2_100_000) return null
  const match = COVER_DATA_URL.exec(dataUrl)
  if (!match) return null
  const mime = match[1]
  const bytes = Buffer.from(match[2], "base64")
  if (bytes.length === 0 || bytes.length > MAX_COVER_BYTES) return null
  const extension = mime === "jpeg" ? "jpg" : mime
  const pathname = `covers/${ownerId}/${crypto.randomUUID()}.${extension}`
  const blob = await put(pathname, bytes, {
    access: "public",
    contentType: `image/${mime}`,
    addRandomSuffix: false,
  })
  return { url: blob.url, pathname: blob.pathname }
}

export async function publishStudioTrack(input: {
  title: string
  description: string
  genre: string | null
  mastering: string
  coverKey?: string | null
  coverDataUrl?: string | null
  allowForks: boolean
  bandName?: string | null
  audioPathname: string
  durationSeconds: number
}): Promise<ActionResult> {
  const { supabase, user } = await currentUser()
  if (!user) return { ok: false, error: "Sign in to publish." }
  if (!isOwnStudioPathname(user.id, input?.audioPathname, "tracks")) {
    return { ok: false, error: "Upload the mixdown first." }
  }
  const title = typeof input.title === "string" ? input.title.trim().slice(0, PUBLISH_TITLE_MAX) : ""
  if (!title) return { ok: false, error: "Add a name before publishing." }
  const description =
    typeof input.description === "string" ? input.description.trim().slice(0, PUBLISH_DESCRIPTION_MAX) : ""
  const genre = isPublishGenreId(input.genre) ? input.genre : null
  const coverKey = isPublishCoverKey(input.coverKey) ? input.coverKey : null
  const duration = Math.min(3600, Math.max(0, Math.round(Number(input.durationSeconds) || 0)))

  let coverUrl: string | null = coverKey ? (PUBLISH_COVERS.find((cover) => cover.key === coverKey)?.src ?? null) : null
  let uploadedCoverUrl: string | null = null
  if (typeof input.coverDataUrl === "string" && input.coverDataUrl) {
    try {
      const uploaded = await uploadInlineCover(user.id, input.coverDataUrl)
      if (!uploaded) return { ok: false, error: "That cover image could not be used. Try a JPG, PNG or WebP." }
      uploadedCoverUrl = uploaded.url
      coverUrl = uploaded.url
    } catch (coverError) {
      console.log("[v0] publishStudioTrack cover upload failed:", coverError instanceof Error ? coverError.message : coverError)
      return { ok: false, error: "Could not upload the cover. Try again." }
    }
  }

  const cleanupCover = async () => {
    if (!uploadedCoverUrl) return
    try {
      await del(uploadedCoverUrl)
    } catch (cleanupError) {
      console.log("[v0] publishStudioTrack cover cleanup failed:", cleanupError instanceof Error ? cleanupError.message : cleanupError)
    }
  }

  try {
    const uploaded = await head(input.audioPathname)
    if (!uploaded || uploaded.size <= 0) {
      await cleanupCover()
      return { ok: false, error: "Upload the mixdown first." }
    }
  } catch (error) {
    console.log("[v0] publishStudioTrack blob check failed:", error instanceof Error ? error.message : error)
    await cleanupCover()
    return { ok: false, error: "Upload the mixdown first." }
  }

  let studioTrackId: string | null = null
  try {
    const studioTrack = await createStudioTrack({
      ownerId: user.id,
      title,
      audioPathname: input.audioPathname,
      durationSeconds: duration,
    })
    studioTrackId = studioTrack.id
  } catch (error) {
    console.log("[v0] publishStudioTrack studio record failed:", error instanceof Error ? error.message : error)
    await cleanupCover()
    return { ok: false, error: "Could not publish your track." }
  }

  const { data: track, error } = await supabase
    .from("tracks")
    .insert({
      owner_id: user.id,
      title,
      description: description || "Mixed in Studio",
      genre,
      audio_path: `/api/studio/tracks/${studioTrackId}/audio`,
      cover_url: coverUrl,
      duration_seconds: duration,
    })
    .select("id")
    .maybeSingle()

  if (error || !track) {
    console.log("[v0] publishStudioTrack failed:", error?.message)
    if (studioTrackId) {
      try {
        await deleteStudioTrackRecord(studioTrackId)
        await del(input.audioPathname)
      } catch (rollbackError) {
        console.log("[v0] publishStudioTrack rollback failed:", rollbackError instanceof Error ? rollbackError.message : rollbackError)
      }
    }
    await cleanupCover()
    return { ok: false, error: "Could not publish your track." }
  }

  const { error: postError } = await supabase
    .from("posts")
    .insert({ author_id: user.id, body: `New track out: ${title}`, track_id: track.id })
  if (postError) console.log("[v0] publishStudioTrack post failed:", postError.message)

  refreshAll()
  return { ok: true }
}
