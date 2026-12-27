"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useActionState, useEffect, useRef, useState, type ChangeEvent } from "react"
import { changePassword, updateProfile, type ProfileFormState } from "@/lib/actions"
import { signOut } from "@/lib/auth-actions"
import { formatCount, initialsOf, mediaUrl } from "@/lib/format"
import { createClient } from "@/lib/supabase/client"
import type { Profile, ProfileStats } from "@/lib/types"

const INITIAL: ProfileFormState = { ok: false }

function extensionOf(file: File): string {
  const match = file.name.toLowerCase().match(/\.([a-z0-9]{2,5})$/)
  return match ? match[1] : "jpg"
}

function Status({ state }: { state: ProfileFormState }) {
  if (state.error) {
    return (
      <p role="alert" className="settings-phone-status settings-phone-status-error">
        {state.error}
      </p>
    )
  }
  if (state.message) {
    return (
      <p role="status" className="settings-phone-status settings-phone-status-ok">
        {state.message}
      </p>
    )
  }
  return null
}

export function SettingsPhoneForm({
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
  const avatarInput = useRef<HTMLInputElement>(null)
  const coverInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (profileState.ok && profileState.message) router.refresh()
  }, [profileState, router])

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
        console.log("[v0] phone settings image upload failed:", error.message)
        setUploadError("Upload failed. Try a smaller PNG, JPG or WebP image.")
        return
      }
      if (kind === "avatar") setAvatarPath(path)
      else setCoverPath(path)
    } finally {
      setUploading(null)
    }
  }

  const pickImage = (kind: "avatar" | "cover") => (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (file) void uploadImage(file, kind)
  }

  const avatarPreview = mediaUrl(avatarPath || null)
  const coverPreview = mediaUrl(coverPath || null)

  return (
    <div className="settings-phone-body">
      <form action={profileAction} className="settings-phone-form">
        <input type="hidden" name="avatarUrl" value={avatarPath} />
        <input type="hidden" name="coverUrl" value={coverPath} />

        <section className="settings-phone-identity" aria-label="Profile photo and cover">
          <div className="settings-phone-cover">
            {coverPreview ? (
              <img src={coverPreview} alt="Cover preview" className="settings-phone-cover-img" />
            ) : (
              <span className="settings-phone-cover-empty">No cover photo yet</span>
            )}
            <input
              ref={coverInput}
              id="phone-cover-file"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              onChange={pickImage("cover")}
            />
            <button
              type="button"
              className="settings-phone-chip"
              onClick={() => coverInput.current?.click()}
              disabled={uploading !== null}
            >
              {uploading === "cover" ? "Uploading..." : coverPreview ? "Change cover" : "Add cover"}
            </button>
          </div>

          <div className="settings-phone-avatar-row">
            <span className="settings-phone-avatar">
              {avatarPreview ? (
                <img src={avatarPreview} alt="" className="settings-phone-avatar-img" />
              ) : (
                <span aria-hidden="true">{initialsOf(profile.display_name)}</span>
              )}
            </span>
            <div className="settings-phone-avatar-actions">
              <input
                ref={avatarInput}
                id="phone-avatar-file"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="sr-only"
                onChange={pickImage("avatar")}
              />
              <button
                type="button"
                className="settings-phone-chip"
                onClick={() => avatarInput.current?.click()}
                disabled={uploading !== null}
              >
                {uploading === "avatar" ? "Uploading..." : avatarPreview ? "Change photo" : "Add photo"}
              </button>
              {avatarPreview ? (
                <button
                  type="button"
                  className="settings-phone-chip settings-phone-chip-quiet"
                  onClick={() => setAvatarPath("")}
                >
                  Remove
                </button>
              ) : null}
            </div>
          </div>
        </section>

        {uploadError ? (
          <p role="alert" className="settings-phone-status settings-phone-status-error">
            {uploadError}
          </p>
        ) : null}

        <h2 className="settings-phone-heading">Profile</h2>
        <div className="settings-phone-fields">
          <div className="ds-form-element">
            <label htmlFor="phone-display-name" className="settings-phone-label">
              Display name
            </label>
            <div className="ds-text-input-container ds-text-input-size-large">
              <input
                id="phone-display-name"
                name="displayName"
                required
                maxLength={60}
                autoComplete="name"
                defaultValue={profile.display_name}
                className="ds-text-input"
              />
            </div>
          </div>

          <div className="ds-form-element">
            <label htmlFor="phone-username" className="settings-phone-label">
              Username
            </label>
            <div className="ds-text-input-container ds-text-input-size-large">
              <input
                id="phone-username"
                name="username"
                required
                maxLength={24}
                autoCapitalize="none"
                autoComplete="username"
                spellCheck={false}
                defaultValue={profile.username}
                className="ds-text-input"
              />
            </div>
          </div>

          <div className="ds-form-element">
            <label htmlFor="phone-bio" className="settings-phone-label">
              Bio
            </label>
            <div className="ds-text-input-container ds-text-input-size-large settings-phone-textarea">
              <textarea
                id="phone-bio"
                name="bio"
                rows={3}
                maxLength={300}
                placeholder="Tell listeners about your sound and what you're working on."
                defaultValue={profile.bio ?? ""}
                className="ds-text-input"
              />
            </div>
          </div>

          <div className="ds-form-element">
            <label htmlFor="phone-location" className="settings-phone-label">
              Location
            </label>
            <div className="ds-text-input-container ds-text-input-size-large">
              <input
                id="phone-location"
                name="location"
                maxLength={80}
                placeholder="City, country"
                defaultValue={profile.location ?? ""}
                className="ds-text-input"
              />
            </div>
          </div>

          <div className="ds-form-element">
            <label htmlFor="phone-genre" className="settings-phone-label">
              Favorite genre
            </label>
            <div className="ds-text-input-container ds-text-input-size-large">
              <input
                id="phone-genre"
                name="favoriteGenre"
                maxLength={40}
                placeholder="e.g. R&B, Amapiano"
                defaultValue={profile.favorite_genre ?? ""}
                className="ds-text-input"
              />
            </div>
          </div>

          <div className="ds-form-element">
            <label htmlFor="phone-inspired" className="settings-phone-label">
              Inspired by
            </label>
            <div className="ds-text-input-container ds-text-input-size-large">
              <input
                id="phone-inspired"
                name="inspiredBy"
                maxLength={40}
                placeholder="Name an artist or inspiration"
                defaultValue={profile.inspired_by ?? ""}
                className="ds-text-input"
              />
            </div>
          </div>
        </div>

        <Status state={profileState} />

        <button
          type="submit"
          disabled={profilePending || uploading !== null}
          className="ds-button ds-button-color-primary ds-button-size-medium ds-button-full-width settings-phone-submit"
        >
          <span className="ds-button-text">{profilePending ? "Saving..." : "Save changes"}</span>
        </button>
      </form>

      <h2 className="settings-phone-heading">Account</h2>
      <div className="settings-phone-card">
        <div className="settings-phone-row">
          <span className="settings-phone-row-label">Email</span>
          <span className="settings-phone-row-value">{email || "Not available"}</span>
        </div>
        <div className="settings-phone-stats">
          <span className="settings-phone-stat">
            <strong>{formatCount(stats.tracks)}</strong> tracks
          </span>
          <span className="settings-phone-stat">
            <strong>{formatCount(stats.posts)}</strong> posts
          </span>
          <span className="settings-phone-stat">
            <strong>{formatCount(stats.followers)}</strong> followers
          </span>
          <span className="settings-phone-stat">
            <strong>{formatCount(stats.following)}</strong> following
          </span>
        </div>
      </div>

      <h2 className="settings-phone-heading">Password</h2>
      <form action={passwordAction} className="settings-phone-card settings-phone-password">
        <div className="ds-form-element">
          <label htmlFor="phone-password" className="settings-phone-label">
            New password
          </label>
          <div className="ds-text-input-container ds-text-input-size-large">
            <input
              id="phone-password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              className="ds-text-input"
            />
          </div>
        </div>
        <div className="ds-form-element">
          <label htmlFor="phone-confirm-password" className="settings-phone-label">
            Confirm password
          </label>
          <div className="ds-text-input-container ds-text-input-size-large">
            <input
              id="phone-confirm-password"
              name="confirmPassword"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Repeat the password"
              className="ds-text-input"
            />
          </div>
        </div>
        <Status state={passwordState} />
        <button
          type="submit"
          disabled={passwordPending}
          className="ds-button ds-button-color-tertiary ds-button-size-medium ds-button-full-width"
        >
          <span className="ds-button-text">{passwordPending ? "Updating..." : "Update password"}</span>
        </button>
      </form>

      <h2 className="settings-phone-heading">Session</h2>
      <div className="settings-phone-card settings-phone-session">
        <p className="settings-phone-note">
          Signed in as <strong>@{profile.username}</strong> on this device.
        </p>
        <form action={signOut}>
          <button type="submit" className="ds-button ds-button-color-tertiary ds-button-size-medium ds-button-full-width">
            <span className="ds-button-text settings-phone-signout-text">Sign out</span>
          </button>
        </form>
      </div>

      <p className="settings-phone-footnote">
        <Link href="/profile">View public profile</Link>
      </p>
    </div>
  )
}
