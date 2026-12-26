import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = { title: "Confirm your email" }

export default function SignUpSuccessPage() {
  return (
    <section className="rounded-2xl border border-line bg-ink p-6 text-center shadow-sm sm:p-8" aria-labelledby="confirm-heading">
      <h1 id="confirm-heading" className="text-[22px] font-semibold leading-7 tracking-[-0.01em] text-fg">
        Check your inbox
      </h1>
      <p className="mt-2 text-pretty text-[14px] leading-6 text-fg-2">
        We sent a confirmation link to your email address. Open it to verify your account, then sign in to start using
        SoufLee &amp; BandLab.
      </p>
      <p className="mt-3 text-[12px] leading-5 text-fg-3">
        Can&apos;t find it? Check your spam folder or request a new link by signing up again.
      </p>
      <Link
        href="/auth/login"
        className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-brand px-6 text-[14px] font-semibold text-onbrand transition-opacity hover:opacity-90"
      >
        Back to sign in
      </Link>
    </section>
  )
}
