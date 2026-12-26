"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { cn } from "@/lib/utils"
import { createTrack } from "@/lib/actions"
import { createClient } from "@/lib/supabase/client"
import { IconPlus, IconX } from "./icons"

function readDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const audio = new Audio()
    let settled = false
    const finish = (value: number) => {
      if (settled) return
      settled = true
      URL.revokeObjectURL(url)
      resolve(value)
    }
    audio.preload = "metadata"
    audio.onloadedmetadata = () => finish(Number.isFinite(audio.duration) ? audio.duration : 0)
    audio.onerror = () => finish(0)
    window.setTimeout(() => finish(Number.isFinite(audio.duration) ? audio.duration : 0), 8000)
    audio.src = url
  })
}

function extensionOf(name: string, fallback: string): string {
  const match = name.toLowerCase().match(/\.([a-z0-9]{2,5})$/)
  return match ? match[1] : fallback
}

const inputClass =
  "h-10 w-full rounded-xl border border-line bg-panel px-3.5 text-[14px] text-fg outline-none transition-colors placeholder:text-fg-3 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring"

export function UploadTrackButton({ userId, className }: { userId: string; className?: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const audioRef = useRef<HTMLInputElement>(null)
  const coverRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !status) setOpen(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open, status])

  const busy = Boolean(status)

  const close = () => {
    if (busy) return
    setOpen(false)
    setError(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const data = new FormData(form)
    const title = String(data.get("title") ?? "").trim()
    const genre = String(data.get("genre") ?? "").trim()
    const description = String(data.get("description") ?? "").trim()
    const audioFile = audioRef.current?.files?.[0] ?? null
    const coverFile = coverRef.current?.files?.[0] ?? null

    if (!title) {
      setError("Give your track a title.")
      return
    }
    if (!audioFile) {
      setError("Choose an audio file to upload.")
      return
    }
    if (audioFile.size > 50 * 1024 * 1024) {
      setError("Audio files must be 50 MB or smaller.")
      return
    }

    setError(null)
    setStatus("Reading audio...")

    try {
      const duration = await readDuration(audioFile)
      const supabase = createClient()
      const audioPath = `${userId}/tracks/${crypto.randomUUID()}.${extensionOf(audioFile.name, "mp3")}`
      setStatus("Uploading audio...")
      const { error: audioError } = await supabase.storage
        .from("media")
        .upload(audioPath, audioFile, { contentType: audioFile.type || "audio/mpeg", upsert: false })
      if (audioError) {
        console.log("[v0] audio upload failed:", audioError.message)
        throw new Error("Audio upload failed. Make sure the file is an MP3, WAV, M4A, AAC, OGG, FLAC or WebM audio file.")
      }

      let coverPath: string | null = null
      if (coverFile) {
        if (coverFile.size > 10 * 1024 * 1024) throw new Error("Cover images must be 10 MB or smaller.")
        setStatus("Uploading cover...")
        const path = `${userId}/covers/${crypto.randomUUID()}.${extensionOf(coverFile.name, "jpg")}`
        const { error: coverError } = await supabase.storage
          .from("media")
          .upload(path, coverFile, { contentType: coverFile.type || "image/jpeg", upsert: false })
        if (coverError) {
          console.log("[v0] cover upload failed:", coverError.message)
          throw new Error("Cover upload failed. Use a PNG, JPG, WebP or GIF image.")
        }
        coverPath = path
      }

      setStatus("Publishing track...")
      const result = await createTrack({
        title,
        genre,
        description,
        audioPath,
        coverPath,
        durationSeconds: duration,
      })
      if (!result.ok) throw new Error(result.error ?? "Could not save your track.")

      form.reset()
      setStatus(null)
      setOpen(false)
      router.refresh()
    } catch (caught) {
      console.log("[v0] upload track failed:", caught)
      setStatus(null)
      setError(caught instanceof Error ? caught.message : "Could not upload your track.")
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-brand px-4 text-[13px] font-semibold text-onbrand transition-opacity hover:opacity-90",
          className,
        )}
      >
        <IconPlus size={15} />
        Upload track
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-overlay px-4 py-8 sm:items-center">
          <button type="button" aria-label="Close upload dialog" className="absolute inset-0 cursor-default" onClick={close} />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="upload-heading"
            className="app-rise relative z-10 w-full max-w-[480px] rounded-2xl border border-line bg-ink p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="upload-heading" className="text-[18px] font-semibold leading-6 text-fg">
                  Upload a track
                </h2>
                <p className="mt-0.5 text-[13px] text-fg-2">Publish an audio file to your library and the community feed.</p>
              </div>
              <button
                type="button"
                onClick={close}
                disabled={busy}
                aria-label="Close"
                className="flex size-8 shrink-0 items-center justify-center rounded-full text-fg-2 transition-colors hover:bg-elev-2 hover:text-fg"
              >
                <IconX size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="upload-title" className="text-[12px] font-semibold text-fg-2">
                  Title
                </label>
                <input id="upload-title" name="title" required maxLength={100} placeholder="Track title" className={inputClass} />
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="upload-genre" className="text-[12px] font-semibold text-fg-2">
                    Genre
                  </label>
                  <input id="upload-genre" name="genre" maxLength={40} placeholder="e.g. Afrobeats" className={inputClass} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="upload-audio" className="text-[12px] font-semibold text-fg-2">
                    Audio file
                  </label>
                  <input
                    ref={audioRef}
                    id="upload-audio"
                    type="file"
                    accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac"
                    required
                    className="block w-full text-[12px] text-fg-2 file:mr-2 file:h-10 file:cursor-pointer file:rounded-full file:border-0 file:bg-panel file:px-3.5 file:text-[12px] file:font-semibold file:text-fg hover:file:bg-elev-2"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="upload-cover" className="text-[12px] font-semibold text-fg-2">
                  Cover image <span className="font-normal text-fg-3">(optional)</span>
                </label>
                <input
                  ref={coverRef}
                  id="upload-cover"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="block w-full text-[12px] text-fg-2 file:mr-2 file:h-9 file:cursor-pointer file:rounded-full file:border-0 file:bg-panel file:px-3.5 file:text-[12px] file:font-semibold file:text-fg hover:file:bg-elev-2"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="upload-description" className="text-[12px] font-semibold text-fg-2">
                  Description <span className="font-normal text-fg-3">(optional)</span>
                </label>
                <textarea
                  id="upload-description"
                  name="description"
                  rows={2}
                  maxLength={500}
                  placeholder="What is this track about?"
                  className="w-full resize-none rounded-xl border border-line bg-panel px-3.5 py-2.5 text-[14px] text-fg outline-none transition-colors placeholder:text-fg-3 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>

              {error ? (
                <p role="alert" className="rounded-xl bg-panel px-3.5 py-2.5 text-[13px] leading-5 text-brand">
                  {error}
                </p>
              ) : null}

              <div className="mt-1 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={close}
                  disabled={busy}
                  className="h-10 rounded-full border border-line-2 px-4 text-[13px] font-semibold text-fg transition-colors hover:bg-elev disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex h-10 items-center rounded-full bg-brand px-5 text-[13px] font-semibold text-onbrand transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  {status ?? "Publish track"}
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </>
  )
}
