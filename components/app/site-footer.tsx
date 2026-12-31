import Link from "next/link"
import { BunnifyWordmark } from "@/components/brand/bunnify-wordmark"

export function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-line px-4 py-8 sm:px-6">
      <div className="mx-auto flex max-w-[1160px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <BunnifyWordmark size="sm" className="text-fg" />
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-4 text-[12px] text-fg-2">
          <Link href="/" className="hover:text-fg hover:underline">
            Home
          </Link>
          <Link href="/feed" className="hover:text-fg hover:underline">
            Feed
          </Link>
          <Link href="/library" className="hover:text-fg hover:underline">
            Library
          </Link>
          <Link href="/studio" className="hover:text-fg hover:underline">
            Studio
          </Link>
          <Link href="/settings" className="hover:text-fg hover:underline">
            Settings
          </Link>
        </nav>
      </div>
    </footer>
  )
}
