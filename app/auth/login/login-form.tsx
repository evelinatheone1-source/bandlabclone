"use client"

import Link from "next/link"
import { useActionState } from "react"
import { signIn, type AuthState } from "@/lib/auth-actions"

const INITIAL: AuthState = {}

export function LoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(signIn, INITIAL)

  return (
    <section className="rounded-2xl border border-line bg-ink p-6 shadow-sm sm:p-7" aria-labelledby="login-heading">
      <h1 id="login-heading" className="text-[22px] font-semibold leading-7 tracking-[-0.01em] text-fg">
        Welcome back
      </h1>
      <p className="mt-1 text-[13px] leading-5 text-fg-2">Sign in to your SoufLee account.</p>

      <form action={formAction} className="mt-5 flex flex-col gap-4">
        <input type="hidden" name="next" value={next} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="login-email" className="text-[12px] font-semibold text-fg-2">
            Email
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            className="h-11 rounded-xl border border-line bg-panel px-3.5 text-[14px] text-fg outline-none transition-colors placeholder:text-fg-3 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="login-password" className="text-[12px] font-semibold text-fg-2">
            Password
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            placeholder="Your password"
            className="h-11 rounded-xl border border-line bg-panel px-3.5 text-[14px] text-fg outline-none transition-colors placeholder:text-fg-3 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring"
          />
        </div>

        {state.error ? (
          <p role="alert" className="rounded-xl bg-panel px-3.5 py-2.5 text-[13px] leading-5 text-brand">
            {state.error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="mt-1 inline-flex h-11 items-center justify-center rounded-full bg-brand text-[14px] font-semibold text-onbrand transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="mt-5 text-center text-[13px] text-fg-2">
        New to SoufLee?{" "}
        <Link href="/auth/sign-up" className="font-semibold text-fg underline-offset-2 hover:underline">
          Create an account
        </Link>
      </p>
    </section>
  )
}
