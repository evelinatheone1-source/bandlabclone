"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import { Check, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"
import { FxDialog, PresetCover, FX_INPUT, FX_PRIMARY_BUTTON, FX_SECONDARY_BUTTON } from "./fx-controls"
import { FX_COVER_CHOICES, type FxPreset } from "./fx-presets"

const TEXTAREA =
  "min-h-[92px] w-full resize-none rounded-xl bg-panel-2 p-4 text-[15px] leading-6 text-fg placeholder:text-fg-3 focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:outline-none"

const FIELD_LABEL = "mb-1.5 block text-[13px] font-medium text-fg-2"

export function PromptDialog({
  title,
  description,
  submitLabel,
  placeholder,
  submittingLabel,
  onSubmit,
  onClose,
}: {
  title: string
  description: string
  submitLabel: string
  placeholder: string
  submittingLabel?: string
  onSubmit: (prompt: string) => void
  onClose: () => void
}) {
  const [text, setText] = useState("")
  const [busy, setBusy] = useState(false)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    inputRef.current?.focus()
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const prompt = text.trim()
    if (!prompt || busy) return
    if (!submittingLabel) {
      onSubmit(prompt)
      onClose()
      return
    }
    // Generation reads like a brief AI pass, so hold the button for a beat before the preset lands.
    setBusy(true)
    timerRef.current = window.setTimeout(() => {
      onSubmit(prompt)
      onClose()
    }, 900)
  }

  return (
    <FxDialog title={title} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <p className="text-[14px] leading-5 text-fg-2">{description}</p>
        <textarea
          ref={inputRef}
          value={text}
          maxLength={240}
          disabled={busy}
          onChange={(event) => setText(event.target.value)}
          placeholder={placeholder}
          aria-label={title}
          className={TEXTAREA}
        />
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className={cn(FX_SECONDARY_BUTTON, "flex-1")}>
            Cancel
          </button>
          <button type="submit" disabled={!text.trim() || busy} className={cn(FX_PRIMARY_BUTTON, "flex-1")}>
            {busy ? (
              <>
                <span
                  aria-hidden="true"
                  className="size-4 animate-spin rounded-full border-2 border-ink/25 border-t-ink"
                />
                {submittingLabel}
              </>
            ) : (
              <>
                <Sparkles size={18} aria-hidden="true" />
                {submitLabel}
              </>
            )}
          </button>
        </div>
      </form>
    </FxDialog>
  )
}

export function EditDetailsDialog({
  preset,
  onSave,
  onClose,
}: {
  preset: FxPreset
  onSave: (details: { name: string; author: string; cover: string }) => void
  onClose: () => void
}) {
  const [name, setName] = useState(preset.name)
  const [author, setAuthor] = useState(preset.author)
  const [cover, setCover] = useState(preset.cover)
  const nameRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    nameRef.current?.focus()
    nameRef.current?.select()
  }, [])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return
    onSave({ name, author, cover })
    onClose()
  }

  return (
    <FxDialog title="Edit Details" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div>
          <label htmlFor="fx-details-name" className={FIELD_LABEL}>
            Name
          </label>
          <input
            id="fx-details-name"
            ref={nameRef}
            value={name}
            maxLength={48}
            onChange={(event) => setName(event.target.value)}
            placeholder="Preset name"
            className={FX_INPUT}
          />
        </div>
        <div>
          <label htmlFor="fx-details-author" className={FIELD_LABEL}>
            Author
          </label>
          <input
            id="fx-details-author"
            value={author}
            maxLength={25}
            onChange={(event) => setAuthor(event.target.value)}
            placeholder="@yourname"
            className={FX_INPUT}
          />
        </div>
        <fieldset>
          <legend className={FIELD_LABEL}>Cover</legend>
          <div className="grid grid-cols-5 gap-2">
            {FX_COVER_CHOICES.map((choice, index) => {
              const selected = cover === choice
              return (
                <button
                  key={choice}
                  type="button"
                  aria-label={`Cover ${index + 1}`}
                  aria-pressed={selected}
                  onClick={() => setCover(choice)}
                  className={cn(
                    "relative aspect-square overflow-hidden rounded-xl bg-panel-2",
                    selected ? "ring-2 ring-fg ring-offset-2 ring-offset-panel" : "opacity-70 active:opacity-100",
                  )}
                >
                  <PresetCover src={choice} className="size-full" />
                  {selected ? (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white">
                      <Check size={18} strokeWidth={3} aria-hidden="true" />
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
        </fieldset>
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className={cn(FX_SECONDARY_BUTTON, "flex-1")}>
            Cancel
          </button>
          <button type="submit" disabled={!name.trim()} className={cn(FX_PRIMARY_BUTTON, "flex-1")}>
            Save
          </button>
        </div>
      </form>
    </FxDialog>
  )
}

export function DeletePresetDialog({
  preset,
  onConfirm,
  onClose,
}: {
  preset: FxPreset
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <FxDialog title="Delete preset?" onClose={onClose}>
      <p className="text-[14px] leading-6 text-fg-2">
        {'“'}
        {preset.name}
        {'” will be removed from My Presets. This can’t be undone.'}
      </p>
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={onClose} className={cn(FX_SECONDARY_BUTTON, "flex-1")}>
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm()
            onClose()
          }}
          className={cn(FX_PRIMARY_BUTTON, "flex-1 bg-brand text-onbrand")}
        >
          Delete
        </button>
      </div>
    </FxDialog>
  )
}

export function ShareLinkDialog({
  name,
  url,
  onClose,
}: {
  name: string
  url: string
  onClose: () => void
}) {
  const [copied, setCopied] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }

  return (
    <FxDialog title={`Share ${name}`} onClose={onClose}>
      <p className="text-[14px] leading-5 text-fg-2">
        Anyone who opens this link gets a copy of the preset in My Presets.
      </p>
      <label htmlFor="fx-share-link" className="sr-only">
        Preset link
      </label>
      <input
        id="fx-share-link"
        ref={inputRef}
        readOnly
        value={url}
        onFocus={(event) => event.currentTarget.select()}
        className={cn(FX_INPUT, "mt-3 text-[13px]")}
      />
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={onClose} className={cn(FX_SECONDARY_BUTTON, "flex-1")}>
          Close
        </button>
        <button type="button" onClick={() => void copy()} className={cn(FX_PRIMARY_BUTTON, "flex-1")}>
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
    </FxDialog>
  )
}
