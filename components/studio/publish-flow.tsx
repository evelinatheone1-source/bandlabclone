"use client"

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
} from "react"
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Disc3,
  Drum,
  Guitar,
  Headphones,
  Maximize2,
  MicVocal,
  Minimize2,
  Music,
  Pencil,
  Piano,
  SlidersVertical,
  Sparkles,
  Users,
  X,
  type LucideIcon,
} from "lucide-react"
import {
  PUBLISH_COVERS,
  PUBLISH_DESCRIPTION_MAX,
  PUBLISH_GENRES,
  PUBLISH_MASTERING_OPTIONS,
  PUBLISH_TITLE_MAX,
  masteringLabel,
  type PublicationDraft,
  type PublishCoverKey,
  type PublishGenreId,
  type PublishMasteringId,
} from "@/lib/studio-publication"
import { useStudio } from "./studio-context"

const WAVE_HEIGHTS = [
  26, 34, 28, 44, 40, 58, 50, 72, 64, 90, 78, 108, 92, 120, 100, 128, 104, 122, 98, 114, 86, 108, 94, 118, 100,
  126, 104, 124, 90, 112, 96, 84, 74, 88, 62, 76, 54, 66, 44, 52, 36, 40, 30,
]

const GENRE_ICONS: Record<(typeof PUBLISH_GENRES)[number]["icon"], LucideIcon> = {
  guitar: Guitar,
  music: Music,
  headphones: Headphones,
  disc: Disc3,
  mic: MicVocal,
  sparkles: Sparkles,
  piano: Piano,
  drum: Drum,
}

interface CoverChoice {
  id: string
  src: string
  alt: string
  coverKey?: PublishCoverKey
  dataUrl?: string
}

const DEFAULT_COVERS: CoverChoice[] = PUBLISH_COVERS.map((cover) => ({
  id: cover.key,
  src: cover.src,
  alt: cover.alt,
  coverKey: cover.key,
}))

const MAX_SOURCE_IMAGE_BYTES = 15 * 1024 * 1024
const COVER_OUTPUT_SIZE = 512

function CoverMusicIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" stroke="currentColor" strokeWidth="1.9" />
      <path
        d="M10 16.1V8.7l4.9-1.2v7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="8.5" cy="16.2" r="1.6" fill="currentColor" />
      <circle cx="13.4" cy="14.8" r="1.6" fill="currentColor" />
    </svg>
  )
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error("That image could not be read."))
    }
    image.src = url
  })
}

async function compressCover(file: File): Promise<string> {
  const image = await loadImage(file)
  if (!image.naturalWidth || !image.naturalHeight) throw new Error("That image could not be read.")
  const canvas = document.createElement("canvas")
  canvas.width = COVER_OUTPUT_SIZE
  canvas.height = COVER_OUTPUT_SIZE
  const context = canvas.getContext("2d")
  if (!context) throw new Error("Cover editing is not supported in this browser.")
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = "high"
  const scale = Math.max(COVER_OUTPUT_SIZE / image.naturalWidth, COVER_OUTPUT_SIZE / image.naturalHeight)
  const width = image.naturalWidth * scale
  const height = image.naturalHeight * scale
  context.drawImage(image, (COVER_OUTPUT_SIZE - width) / 2, (COVER_OUTPUT_SIZE - height) / 2, width, height)
  return canvas.toDataURL("image/jpeg", 0.86)
}

export function PublishFlow() {
  const { doc, ui, actions, updateUi } = useStudio()
  const [step, setStep] = useState<"revision" | "settings">("revision")
  const [covers, setCovers] = useState<CoverChoice[]>(DEFAULT_COVERS)
  const [coverIndex, setCoverIndex] = useState(0)
  const [description, setDescription] = useState("")
  const [mastering, setMastering] = useState<PublishMasteringId>("none")
  const [genre, setGenre] = useState<PublishGenreId | null>(null)
  const [previewExpanded, setPreviewExpanded] = useState(false)
  const [title, setTitle] = useState(() => doc.name === "Untitled project" ? "" : doc.name)
  const [allowForks, setAllowForks] = useState(true)
  const [bandName, setBandName] = useState<string | null>(null)
  const [bandDraft, setBandDraft] = useState("")
  const [additionalOpen, setAdditionalOpen] = useState(true)
  const [picker, setPicker] = useState<"mastering" | "band" | null>(null)
  const [coverBusy, setCoverBusy] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const rootRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const titleInputRef = useRef<HTMLInputElement | null>(null)
  const busy = submitting || ui.saving
  const cover = covers[Math.min(coverIndex, covers.length - 1)] ?? covers[0]
  const selectedGenre = genre

  const stopTransportOnOpen = actions.stop
  useEffect(() => {
    // Opening the release sheet takes over the screen; let any playing preview pause behind it.
    stopTransportOnOpen()
  }, [stopTransportOnOpen])

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    rootRef.current?.focus()
    return () => previous?.focus?.()
  }, [])

  const closeFlow = useCallback(() => {
    setPicker(null)
    updateUi({ publishOpen: false })
  }, [updateUi])

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return
      if (picker) {
        setPicker(null)
      } else if (previewExpanded) {
        setPreviewExpanded(false)
      } else if (!busy) {
        closeFlow()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [busy, closeFlow, picker, previewExpanded])

  const onRootKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return
    const root = rootRef.current
    if (!root) return
    const focusable = Array.from(
      root.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [href], [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => element.offsetParent !== null)
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && (document.activeElement === first || document.activeElement === root)) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const onCoverFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    if (!file.type.startsWith("image/")) {
      setError("Choose a JPG, PNG or WebP image for the cover.")
      return
    }
    if (file.size > MAX_SOURCE_IMAGE_BYTES) {
      setError("That image is too large. Choose one under 15 MB.")
      return
    }
    setCoverBusy(true)
    setError(null)
    try {
      const dataUrl = await compressCover(file)
      setCovers((previous) => [
        { id: `custom-${Date.now()}`, src: dataUrl, alt: "Custom cover art", dataUrl },
        ...previous,
      ].slice(0, 7))
      setCoverIndex(0)
    } catch (coverError) {
      setError(coverError instanceof Error ? coverError.message : "Could not use that image. Try another one.")
    } finally {
      setCoverBusy(false)
    }
  }

  const openBandPicker = () => {
    setBandDraft(bandName ?? "")
    setPicker("band")
  }

  const submitBand = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next = bandDraft.trim().slice(0, 60)
    if (!next) return
    setBandName(next)
    setPicker(null)
  }

  const handlePublish = async () => {
    if (busy) return
    const nextTitle = title.trim().slice(0, PUBLISH_TITLE_MAX)
    if (!nextTitle) {
      setError("Add a name for your release before publishing.")
      titleInputRef.current?.focus()
      return
    }
    const selected = covers[Math.min(coverIndex, covers.length - 1)] ?? covers[0]
    const draft: PublicationDraft = {
      title: nextTitle,
      description: description.trim().slice(0, PUBLISH_DESCRIPTION_MAX),
      genre,
      mastering,
      coverKey: selected.dataUrl ? null : (selected.coverKey ?? "cover-1"),
      coverDataUrl: selected.dataUrl ?? null,
      allowForks,
      bandName: bandName?.trim() || null,
    }
    setError(null)
    setSubmitting(true)
    try {
      const result = await actions.publish(draft)
      if (result.ok) {
        closeFlow()
        return
      }
      setError(result.error ?? "Could not publish your track. Try again.")
    } catch {
      setError("Could not publish your track. Try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      ref={rootRef}
      className="pf-root"
      data-step={step}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pf-title"
      tabIndex={-1}
      onKeyDown={onRootKeyDown}
    >
      <div className="pf-screen">
        <header className="pf-header">
          <button
            type="button"
            className="pf-icon-btn"
            aria-label="Close"
            title="Close"
            disabled={busy}
            onClick={closeFlow}
          >
            <X size={27} strokeWidth={2.35} aria-hidden="true" />
          </button>
          <h1 id="pf-title" className="pf-title">
            {step === "revision" ? "New Revision" : "Project Settings"}
          </h1>
          {step === "revision" ? (
            <button
              type="button"
              className="pf-icon-btn"
              aria-label="Continue to Project Settings"
              title="Continue"
              onClick={() => {
                setError(null)
                setStep("settings")
              }}
            >
              <Check size={27} strokeWidth={2.35} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              className="pf-icon-btn"
              aria-label={busy ? "Publishing track" : "Publish track"}
              title={busy ? "Publishing..." : "Publish track"}
              disabled={busy}
              onClick={() => void handlePublish()}
            >
              {busy ? (
                <span className="pf-spinner" role="status" aria-label="Publishing" />
              ) : (
                <Check size={27} strokeWidth={2.35} aria-hidden="true" />
              )}
            </button>
          )}
        </header>

        {step === "revision" ? (
          <div className="pf-revision">
            <div className="pf-preview" data-expanded={previewExpanded ? "true" : "false"}>
              <div className="pf-stage">
                <div className="pf-wave" aria-hidden="true">
                  {WAVE_HEIGHTS.map((height, index) => (
                    <span
                      key={index}
                      className="pf-wave-bar"
                      style={{ height: `${height}px`, "--pf-i": index } as CSSProperties}
                    />
                  ))}
                </div>
                <div className="pf-cover" key={cover.id}>
                  <img src={cover.src} alt={cover.alt} draggable={false} />
                </div>
              </div>

              <div className="pf-preview-controls">
                <button
                  type="button"
                  className="pf-round-btn"
                  aria-label="Upload custom cover"
                  title="Upload custom cover"
                  disabled={coverBusy}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {coverBusy ? <span className="pf-spinner" role="status" aria-label="Preparing cover" /> : <CoverMusicIcon />}
                </button>

                <div className="pf-dots" role="group" aria-label="Choose cover art">
                  {covers.map((choice, index) => (
                    <button
                      key={choice.id}
                      type="button"
                      className="pf-dot"
                      data-active={index === coverIndex ? "true" : "false"}
                      aria-label={`Show cover ${index + 1} of ${covers.length}: ${choice.alt}`}
                      aria-current={index === coverIndex ? "true" : undefined}
                      onClick={() => setCoverIndex(index)}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  className="pf-round-btn"
                  aria-label={previewExpanded ? "Collapse cover preview" : "Expand cover preview"}
                  title={previewExpanded ? "Collapse preview" : "Expand preview"}
                  aria-pressed={previewExpanded}
                  onClick={() => setPreviewExpanded((value) => !value)}
                >
                  {previewExpanded ? (
                    <Minimize2 size={21} strokeWidth={1.9} aria-hidden="true" />
                  ) : (
                    <Maximize2 size={21} strokeWidth={1.9} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {previewExpanded ? null : (
              <section className="pf-sheet" aria-label="Revision details">
                {error ? (
                  <p className="pf-error" role="alert">
                    {error}
                  </p>
                ) : null}

                <div className="pf-field">
                  <div className="pf-label-row">
                    <label htmlFor="pf-description" className="pf-label">
                      Description
                    </label>
                    <span id="pf-description-count" className="pf-counter" aria-live="polite">
                      {description.length}/{PUBLISH_DESCRIPTION_MAX}
                    </span>
                  </div>
                  <textarea
                    id="pf-description"
                    className="pf-textarea"
                    value={description}
                    maxLength={PUBLISH_DESCRIPTION_MAX}
                    aria-describedby="pf-description-count"
                    onChange={(event) => setDescription(event.target.value.slice(0, PUBLISH_DESCRIPTION_MAX))}
                  />
                </div>

                <div className="pf-field">
                  <span id="pf-mastering-label" className="pf-label">
                    Mastering
                  </span>
                  <button
                    type="button"
                    className="pf-select"
                    aria-haspopup="dialog"
                    aria-labelledby="pf-mastering-label pf-mastering-value"
                    onClick={() => setPicker("mastering")}
                  >
                    <SlidersVertical size={23} strokeWidth={1.8} aria-hidden="true" />
                    <span id="pf-mastering-value" className="pf-select-value">
                      {masteringLabel(mastering)}
                    </span>
                    <ChevronRight size={23} strokeWidth={1.9} className="pf-chevron" aria-hidden="true" />
                  </button>
                </div>

                <div className="pf-field">
                  <span id="pf-genre-label" className="pf-label pf-block-label">
                    Genre
                  </span>
                  <div className="pf-chips" role="group" aria-labelledby="pf-genre-label">
                    {PUBLISH_GENRES.map((option) => {
                      const Icon = GENRE_ICONS[option.icon]
                      const active = selectedGenre === option.id
                      return (
                        <button
                          key={option.id}
                          type="button"
                          className="pf-chip"
                          aria-pressed={active}
                          onClick={() => setGenre(active ? null : option.id)}
                        >
                          <Icon size={17} strokeWidth={1.9} aria-hidden="true" />
                          {option.id}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </section>
            )}
          </div>
        ) : (
          <div className="pf-settings">
            {error ? (
              <p className="pf-error" role="alert">
                {error}
              </p>
            ) : null}

            <div className="pf-cover-edit">
              <img src={cover.src} alt={cover.alt} draggable={false} />
              <button
                type="button"
                className="pf-cover-pencil"
                aria-label="Change cover image"
                title="Change cover"
                disabled={coverBusy}
                onClick={() => fileInputRef.current?.click()}
              >
                {coverBusy ? (
                  <span className="pf-spinner pf-spinner-small" role="status" aria-label="Preparing cover" />
                ) : (
                  <Pencil size={15} strokeWidth={2} aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="pf-field">
              <label htmlFor="pf-project-title" className="pf-label">
                Name
              </label>
              <input
                ref={titleInputRef}
                id="pf-project-title"
                className="pf-input"
                type="text"
                value={title}
                maxLength={PUBLISH_TITLE_MAX}
                placeholder="Name your project"
                autoComplete="off"
                enterKeyHint="done"
                onChange={(event) => setTitle(event.target.value.slice(0, PUBLISH_TITLE_MAX))}
              />
            </div>

            <div className="pf-field">
              <div className="pf-label-row">
                <label htmlFor="pf-settings-description" className="pf-label">
                  Description
                </label>
                <span id="pf-settings-description-count" className="pf-counter" aria-live="polite">
                  {description.length}/{PUBLISH_DESCRIPTION_MAX}
                </span>
              </div>
              <textarea
                id="pf-settings-description"
                className="pf-textarea"
                value={description}
                maxLength={PUBLISH_DESCRIPTION_MAX}
                aria-describedby="pf-settings-description-count"
                onChange={(event) => setDescription(event.target.value.slice(0, PUBLISH_DESCRIPTION_MAX))}
              />
            </div>

            <button
              type="button"
              className="pf-additional-toggle"
              aria-expanded={additionalOpen}
              aria-controls="pf-additional"
              onClick={() => setAdditionalOpen((value) => !value)}
            >
              <span>Additional Settings</span>
              {additionalOpen ? (
                <ChevronUp size={23} strokeWidth={2} aria-hidden="true" />
              ) : (
                <ChevronDown size={23} strokeWidth={2} aria-hidden="true" />
              )}
            </button>

            {additionalOpen ? (
              <div id="pf-additional" className="pf-card">
                <div className="pf-fork-row">
                  <div className="pf-fork-copy">
                    <h2 id="pf-fork-title" className="pf-fork-title">
                      Allow Forks
                    </h2>
                    <p className="pf-fork-text">
                      Enabling forks lets others start their projects using your published revisions and feature them
                      in their videos, helping your music reach more listeners.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={allowForks}
                    aria-labelledby="pf-fork-title"
                    className="pf-switch"
                    onClick={() => setAllowForks((value) => !value)}
                  >
                    <span aria-hidden="true" />
                  </button>
                </div>
                <button type="button" className="pf-band-row" aria-haspopup="dialog" onClick={openBandPicker}>
                  <Users size={23} strokeWidth={1.8} aria-hidden="true" />
                  <span className="pf-band-label">{bandName ?? "Select Band"}</span>
                  <ChevronRight size={23} strokeWidth={1.9} className="pf-chevron" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        className="pf-file-input"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => void onCoverFile(event)}
      />

      {picker ? (
        <div className="pf-picker-backdrop" role="presentation" onClick={() => setPicker(null)}>
          <section
            className="pf-picker"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pf-picker-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="pf-picker-head">
              <h2 id="pf-picker-title" className="pf-picker-title">
                {picker === "mastering" ? "Mastering" : "Select Band"}
              </h2>
              <button
                type="button"
                className="pf-picker-close"
                aria-label="Close picker"
                onClick={() => setPicker(null)}
              >
                <X size={24} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>

            {picker === "mastering" ? (
              <div className="pf-option-list">
                {PUBLISH_MASTERING_OPTIONS.map((option) => {
                  const active = mastering === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      className="pf-option"
                      aria-pressed={active}
                      autoFocus={active}
                      onClick={() => {
                        setMastering(option.id)
                        setPicker(null)
                      }}
                    >
                      <span>{option.label}</span>
                      {active ? <Check size={21} strokeWidth={2.2} aria-hidden="true" /> : null}
                    </button>
                  )
                })}
              </div>
            ) : (
              <>
                <div className="pf-option-list">
                  <button
                    type="button"
                    className="pf-option"
                    aria-pressed={!bandName}
                    onClick={() => {
                      setBandName(null)
                      setPicker(null)
                    }}
                  >
                    <span>No band</span>
                    {!bandName ? <Check size={21} strokeWidth={2.2} aria-hidden="true" /> : null}
                  </button>
                  {bandName ? (
                    <button
                      type="button"
                      className="pf-option"
                      aria-pressed="true"
                      onClick={() => setPicker(null)}
                    >
                      <span>{bandName}</span>
                      <Check size={21} strokeWidth={2.2} aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
                <form className="pf-band-form" onSubmit={submitBand}>
                  <label htmlFor="pf-band-name" className="pf-label">
                    Create a band
                  </label>
                  <div className="pf-band-form-row">
                    <input
                      id="pf-band-name"
                      className="pf-input pf-input-compact"
                      type="text"
                      value={bandDraft}
                      maxLength={60}
                      placeholder="Band name"
                      autoComplete="off"
                      enterKeyHint="done"
                      onChange={(event) => setBandDraft(event.target.value.slice(0, 60))}
                    />
                    <button type="submit" className="pf-band-submit" disabled={!bandDraft.trim()}>
                      Use band
                    </button>
                  </div>
                </form>
              </>
            )}
          </section>
        </div>
      ) : null}
    </div>
  )
}
