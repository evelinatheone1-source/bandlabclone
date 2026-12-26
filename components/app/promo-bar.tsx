"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { IconX } from "./icons"

// Year-end flash deal, matching the promo strip in the BandLab capture.
const TARGET = new Date(2027, 0, 1, 0, 0, 0).getTime()

interface Remaining {
  days: string
  hours: string
  minutes: string
  seconds: string
}

function getRemaining(): Remaining | null {
  const diff = TARGET - Date.now()
  if (diff <= 0) return null
  const total = Math.floor(diff / 1000)
  return {
    days: String(Math.floor(total / 86400)).padStart(2, "0"),
    hours: String(Math.floor((total % 86400) / 3600)).padStart(2, "0"),
    minutes: String(Math.floor((total % 3600) / 60)).padStart(2, "0"),
    seconds: String(total % 60).padStart(2, "0"),
  }
}

const UNITS: { key: keyof Remaining; label: string }[] = [
  { key: "days", label: "Days" },
  { key: "hours", label: "Hr" },
  { key: "minutes", label: "Min" },
  { key: "seconds", label: "Sec" },
]

export function PromoBar() {
  const [dismissed, setDismissed] = useState(false)
  const [remaining, setRemaining] = useState<Remaining | null>(null)
  const [expired, setExpired] = useState(false)

  useEffect(() => {
    const update = () => {
      const next = getRemaining()
      if (!next) setExpired(true)
      setRemaining(next)
    }
    update()
    const id = window.setInterval(update, 1000)
    return () => window.clearInterval(id)
  }, [])

  if (dismissed || expired) return null

  return (
    <div className="relative bg-night text-onnight">
      <div className="mx-auto flex h-12 max-w-[1440px] items-center justify-center gap-3 px-3 sm:px-5">
        <span className="inline-flex h-6 shrink-0 items-center rounded-full bg-amber px-2.5 text-[12px] font-semibold text-night">
          Flash deal
        </span>
        <p className="hidden min-w-0 truncate text-[13px] text-onnight sm:block">
          Score a year of Pro at <span className="font-semibold">$65</span>{" "}
          <span className="text-onnight-2 line-through">(was $179)</span>
        </p>
        <p className="min-w-0 truncate text-[13px] text-onnight sm:hidden">
          A year of Pro for <span className="font-semibold">$65</span>
        </p>

        <div className="hidden items-center gap-1.5 md:flex" aria-hidden="true">
          {UNITS.map((unit) => (
            <div key={unit.key} className="flex flex-col items-center">
              <span className="flex h-6 min-w-7 items-center justify-center rounded-md bg-onnight-soft px-1.5 text-[13px] font-semibold tabular">
                {remaining ? remaining[unit.key] : "--"}
              </span>
              <span className="mt-0.5 text-[10px] uppercase tracking-wide text-onnight-2">{unit.label}</span>
            </div>
          ))}
        </div>
        <span className="sr-only">Offer ends January 1, 2027.</span>

        <Link
          href="/services"
          className="inline-flex h-8 shrink-0 items-center rounded-full bg-onnight px-3.5 text-[13px] font-semibold text-night transition-opacity hover:opacity-90"
        >
          Save $114 now
        </Link>
        <button
          type="button"
          aria-label="Dismiss promotion"
          onClick={() => setDismissed(true)}
          className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-onnight-2 transition-colors hover:bg-onnight-soft hover:text-onnight sm:right-4"
        >
          <IconX size={16} />
        </button>
      </div>
    </div>
  )
}
