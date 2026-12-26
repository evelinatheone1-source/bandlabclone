import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = { title: "Authentication error" }

export default function AuthErrorPage() {
  return (
    <section className="rounded-2xl border border-line bg-ink p-6 text-center shadow-sm sm:p-8" aria-labelledby="error-heading">
      <h1 id="error-heading" className="text-[22px] font-semibold leading-7 tracking-[-0.01em] text-fg">
        Something went wrong
      </h1>
      <p className="mt-2 text-pretty text-[14px] leading-6 text-fg-2">
        That confirmation link is invalid or has expired. Try signing in, or create your account again to get a fresh
        link.
      </p>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Link
          href="/auth/login"
          className="inline-flex h-11 items-center justify-center rounded-full bg-brand px-6 text-[14px] font-semibold text-onbrand transition-opacity hover:opacity-90"
        >
          Go to sign in
        </Link>
        <Link
          href="/auth/sign-up"
          className="inline-flex h-11 items-center justify-center rounded-full border border-line-2 px-6 text-[14px] font-semibold text-fg transition-colors hover:bg-elev"
        >
          Create an account
        </Link>
      </div>
    </section>
  )
}
