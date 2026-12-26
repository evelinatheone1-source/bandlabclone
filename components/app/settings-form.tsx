"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useActionState, useEffect, useRef, useState, type ChangeEvent } from "react"
import { mediaUrl, formatCount } from "@/lib/format"
import { changePassword, updateProfile, type ProfileFormState } from "@/lib/actions"
import { signOut } from "@/lib/auth-actions"
import { createClient } from "@/lib/supabase/client"
import type { Profile, ProfileStats } from "@/lib/types"
import { IconLock } from "./icons"
import { Avatar, Card, CardTitle } from "./ui"

const INITIAL: ProfileFormState = { ok: false }

const inputClass =
  "h-11 w-full rounded-xl border border-line bg-panel px-3.5 text-[14px] text-fg outline-none transition-colors placeholder:text-fg-3 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring"

const labelClass = "text-[12px] font-semibold text-fg-2"

function extensionOf(file: File): string {
  const match = file.name.toLowerCase().match(/\.([a-z0-9]{2,5})$/)
  return match ? match[1] : "jpg"
}

function StatusMessage({ state }: { state: ProfileFormState }) {
  if (state.error) {
    return (
      <p role="alert" className="rounded-xl bg-panel px-3.5 py-2.5 text-[13px] leading-5 text-brand">
        {state.error}
      </p>
    )
  }
  if (state.message) {
    return (
      <p role="status" className="rounded-xl bg-panel px-3.5 py-2.5 text-[13px] leading-5 text-green">
        {state.message}
      </p>
    )
  }
  return null
}

export function SettingsForm({
  userId,
  email,
  profile,
  stats,
}: {
  userId: string
  email: string
  profile: Profile
  stats: ProfileStats
}) {
  const router = useRouter()
  const [profileState, profileAction, profilePending] = useActionState(updateProfile, INITIAL)
  const [passwordState, passwordAction, passwordPending] = useActionState(changePassword, INITIAL)

  const [avatarPath, setAvatarPath] = useState(profile.avatar_url ?? "")
  const [coverPath, setCoverPath] = useState(profile.cover_url ?? "")
  const [uploading, setUploading] = useState<"avatar" | "cover" | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (profileState.ok && profileState.message) router.refresh()
  }, [profileState, router])

  useEffect(() => {
    setAvatarPath(profile.avatar_url ?? "")
    setCoverPath(profile.cover_url ?? "")
  }, [profile.avatar_url, profile.cover_url])

  const uploadImage = async (file: File, kind: "avatar" | "cover") => {
    setUploadError(null)
    if (!file.type.startsWith("image/")) {
      setUploadError("Choose a PNG, JPG, WebP or GIF image.")
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError("Images must be 10 MB or smaller.")
      return
    }
    setUploading(kind)
    try {
      const supabase = createClient()
      const path = `${userId}/${kind}/${crypto.randomUUID()}.${extensionOf(file)}`
      const { error } = await supabase.storage
        .from("media")
        .upload(path, file, { contentType: file.type || "image/jpeg", upsert: false })
      if (error) {
        console.log("[v0] image upload failed:", error.message)
        setUploadError("Upload failed. Try a smaller PNG, JPG or WebP image.")
        return
      }
      if (kind === "avatar") setAvatarPath(path)
      else setCoverPath(path)
    } finally {
      setUploading(null)
    }
  }

  const onPickImage = (kind: "avatar" | "cover") => (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (file) void uploadImage(file, kind)
  }

  const avatarPreview = mediaUrl(avatarPath || null)
  const coverPreview = mediaUrl(coverPath || null)

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardTitle>Profile</CardTitle>
        <form action={profileAction} className="flex flex-col gap-5">
          <input type="hidden" name="avatarUrl" value={avatarPath} />
          <input type="hidden" name="coverUrl" value={coverPath} />

          <div className="flex flex-col gap-2">
            <span className={labelClass}>Cover photo</span>
            <div className="relative h-32 overflow-hidden rounded-2xl bg-panel-2">
              {coverPreview ? (
                <img src={coverPreview} alt="Cover preview" className="size-full object-cover" />
              ) : (
                <div className="flex size-full items-center justify-center text-[12px] text-fg-3">
                  No cover image yet
                </div>
              )}
            </div>
            <div>
              <input
                ref={coverInputRef}
                id="cover-file"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="sr-only"
                onChange={onPickImage("cover")}
              />
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                disabled={uploading !== null}
                className="inline-flex h-9 items-center rounded-full border border-line-2 px-4 text-[12px] font-semibold text-fg transition-colors hover:bg-elev disabled:opacity-60"
              >
                {uploading === "cover" ? "Uploading..." : coverPreview ? "Replace cover" : "Upload cover"}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Avatar profile={{ display_name: profile.display_name, avatar_url: avatarPreview }} size={72} />
            <div className="flex flex-col gap-1.5">
              <input
                ref={avatarInputRef}
                id="avatar-file"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="sr-only"
                onChange={onPickImage("avatar")}
              />
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                disabled={uploading !== null}
                className="inline-flex h-9 w-fit items-center rounded-full border border-line-2 px-4 text-[12px] font-semibold text-fg transition-colors hover:bg-elev disabled:opacity-60"
              >
                {uploading === "avatar" ? "Uploading..." : avatarPreview ? "Replace photo" : "Upload photo"}
              </button>
              {avatarPreview ? (
                <button
                  type="button"
                  onClick={() => setAvatarPath("")}
                  className="w-fit text-[12px] font-medium text-fg-2 hover:text-fg hover:underline"
                >
                  Remove photo
                </button>
              ) : (
                <p className="text-[12px] text-fg-3">Square images work best.</p>
              )}
            </div>
          </div>

          {uploadError ? (
            <p role="alert" className="text-[12px] text-brand">
              {uploadError}
            </p>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="settings-display-name" className={labelClass}>
                Display name
              </label>
              <input
                id="settings-display-name"
                name="displayName"
                required
                maxLength={60}
                defaultValue={profile.display_name}
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="settings-username" className={labelClass}>
                Username
              </label>
              <div className="relative">
                <span aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[14px] text-fg-3">
                  @
                </span>
                <input
                  id="settings-username"
                  name="username"
                  required
                  maxLength={24}
                  autoCapitalize="none"
                  spellCheck={false}
                  defaultValue={profile.username}
                  className={`${inputClass} pl-8`}
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="settings-location" className={labelClass}>
                Location
              </label>
              <input
                id="settings-location"
                name="location"
                maxLength={80}
                defaultValue={profile.location ?? ""}
                placeholder="City, country"
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="settings-genre" className={labelClass}>
                Favorite genre
              </label>
              <input
                id="settings-genre"
                name="favoriteGenre"
                maxLength={40}
                defaultValue={profile.favorite_genre ?? ""}
                placeholder="e.g. R&B, Amapiano"
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label htmlFor="settings-inspired" className={labelClass}>
                Inspired by
              </label>
              <input
                id="settings-inspired"
                name="inspiredBy"
                maxLength={40}
                defaultValue={profile.inspired_by ?? ""}
                placeholder="Name an artist or inspiration"
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label htmlFor="settings-bio" className={labelClass}>
                Bio
              </label>
              <textarea
                id="settings-bio"
                name="bio"
                rows={4}
                maxLength={300}
                defaultValue={profile.bio ?? ""}
                placeholder="Tell listeners about your sound and what you're working on."
                className="w-full resize-none rounded-xl border border-line bg-panel px-3.5 py-2.5 text-[14px] leading-6 text-fg outline-none transition-colors placeholder:text-fg-3 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>
          </div>

          <StatusMessage state={profileState} />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href="/profile" className="text-[13px] font-semibold text-fg-2 hover:text-fg hover:underline">
              View public profile
            </Link>
            <button
              type="submit"
              disabled={profilePending || uploading !== null}
              className="inline-flex h-10 items-center rounded-full bg-brand px-5 text-[13px] font-semibold text-onbrand transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {profilePending ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </Card>

      <Card>
        <CardTitle>Account</CardTitle>
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-panel px-4 py-3">
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-fg-2">Email address</p>
              <p className="truncate text-[14px] font-medium text-fg">{email || "Not available"}</p>
            </div>
            <button
              type="button"
              disabled
              title="Contact support to change your sign-in email"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-2 px-4 text-[12px] font-semibold text-fg-3"
            >
              <IconLock size={13} />
              Primary sign-in
            </button>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-1 text-[12px] text-fg-2">
            <span>
              <span className="font-semibold text-fg">{formatCount(stats.tracks)}</span> tracks
            </span>
            <span>
              <span className="font-semibold text-fg">{formatCount(stats.posts)}</span> posts
            </span>
            <span>
              <span className="font-semibold text-fg">{formatCount(stats.followers)}</span> followers
            </span>
            <span>
              <span className="font-semibold text-fg">{formatCount(stats.following)}</span> following
            </span>
          </div>

          <form action={passwordAction} className="flex flex-col gap-3">
            <h3 className="text-[14px] font-semibold text-fg">Change password</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="settings-password" className={labelClass}>
                  New password
                </label>
                <input
                  id="settings-password"
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="settings-confirm-password" className={labelClass}>
                  Confirm password
                </label>
                <input
                  id="settings-confirm-password"
                  name="confirmPassword"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Repeat the password"
                  className={inputClass}
                />
              </div>
            </div>
            <StatusMessage state={passwordState} />
            <button
              type="submit"
              disabled={passwordPending}
              className="inline-flex h-10 w-fit items-center rounded-full border border-line-2 px-5 text-[13px] font-semibold text-fg transition-colors hover:bg-elev disabled:opacity-60"
            >
              {passwordPending ? "Updating..." : "Update password"}
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <p className="text-[12px] text-fg-2">Signed in on this device. Sign out when you&apos;re done.</p>
            <form action={signOut}>
              <button
                type="submit"
                className="inline-flex h-10 items-center rounded-full px-5 text-[13px] font-semibold text-brand transition-colors hover:bg-elev"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </Card>
    </div>
  )
}
