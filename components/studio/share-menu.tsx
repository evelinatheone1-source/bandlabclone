"use client"

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react"
import { cn } from "@/lib/utils"
import { useStudio } from "./studio-context"
import { MobileIconCloud } from "./mobile-icons"

const MENU_ID = "studio-share-menu"

export function ShareMenu() {
  const { ui, actions, updateUi } = useStudio()
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)

  const close = useCallback((restoreFocus = false) => {
    setOpen(false)
    if (restoreFocus) buttonRef.current?.focus()
  }, [])

  useEffect(() => {
    if (ui.recording || ui.publishOpen) setOpen(false)
  }, [ui.recording, ui.publishOpen])

  useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => {
      menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [open])

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? [],
    )
    if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault()
      close(true)
      return
    }
    if (items.length === 0) return
    const current = items.indexOf(document.activeElement as HTMLButtonElement)
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      const step = event.key === "ArrowDown" ? 1 : -1
      items[(current + step + items.length) % items.length]?.focus()
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault()
      items[event.key === "Home" ? 0 : items.length - 1]?.focus()
    }
  }

  const handleSave = () => {
    close()
    actions.save()
  }

  const handlePublish = () => {
    close()
    updateUi({ publishOpen: true })
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label="Share and save"
        title={ui.saving ? "Saving..." : "Save, publish or record video"}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? MENU_ID : undefined}
        disabled={ui.saving || ui.recording || ui.publishOpen}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "absolute top-[64.8px] right-[6px] flex size-11 shrink-0 items-center justify-center rounded-full text-fg active:bg-white/10 disabled:opacity-50",
          ui.saving && "animate-pulse",
        )}
      >
        <MobileIconCloud size={19} />
      </button>

      {open ? (
        <>
          <div aria-hidden="true" className="fixed inset-0 z-[80]" onClick={() => close()} />
          <div
            ref={menuRef}
            id={MENU_ID}
            role="menu"
            aria-label="Share and save"
            onKeyDown={onMenuKeyDown}
            className="share-popover"
          >
            <span aria-hidden="true" className="share-popover-caret" />
            <button type="button" role="menuitem" onClick={handleSave} className="share-item share-item-save">
              Save
            </button>
            <button type="button" role="menuitem" onClick={handlePublish} className="share-item share-item-publish">
              Publish
            </button>
            <button
              type="button"
              role="menuitem"
              disabled
              aria-label="Record Video, not available yet"
              title="Record Video isn't available yet"
              className="share-item share-item-record"
            >
              Record Video
            </button>
          </div>
        </>
      ) : null}
    </>
  )
}
