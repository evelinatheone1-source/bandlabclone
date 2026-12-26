"use client"

import Link from "next/link"
import { useActionState, useState } from "react"
import { signUp, type SignUpState } from "@/lib/auth-actions"

const INITIAL: SignUpState = {}

const inputClass =
  "h-11 rounded-xl border border-line bg-panel px-3.5 text-[14px] text-fg outline-none transition-colors placeholder:text-fg-3 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring"

export function SignUpForm() {
  const [state, formAction, pending] = useActionState(signUp, INITIAL)
  const [username, setUsername] = useState("")

  const usernameValid = username === "" || /^[a-z0-9_]{3,24}$/.test(username)

  return (
    <section className="rounded-2xl border border-line bg-ink p-6 shadow-sm sm:p-7" aria-labelledby="signup-heading">
      <h1 id="signup-heading" className="text-[22px] font-semibold leading-7 tracking-[-0.01em] text-fg">
        Create your account
      </h1>
      <p className="mt-1 text-[13px] leading-5 text-fg-2">Upload tracks, follow artists and share in the feed.</p>

      <form action={formAction} className="mt-5 flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="signup-name" className="text-[12px] font-semibold text-fg-2">
            Display name
          </label>
          <input
            id="signup-name"
            name="displayName"
            required
            maxLength={60}
            autoComplete="name"
            placeholder="How you appear to others"
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="signup-username" className="text-[12px] font-semibold text-fg-2">
            Username
          </label>
          <div className="relative">
            <span aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[14px] text-fg-3">
              @
            </span>
            <input
              id="signup-username"
              name="username"
              required
              value={username}
              onChange={(event) => setUsername(event.target.value.toLowerCase())}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={!usernameValid}
              aria-describedby="signup-username-hint"
              placeholder="yourname"
              className={`${inputClass} w-full pl-8`}
            />
          </div>
          <p id="signup-username-hint" className={usernameValid ? "text-[12px] text-fg-3" : "text-[12px] text-brand"}>
            3-24 characters: lowercase letters, numbers and underscores.
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="signup-email" className="text-[12px] font-semibold text-fg-2">
            Email
          </label>
          <input
            id="signup-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="signup-password" className="text-[12px] font-semibold text-fg-2">
            Password
          </label>
          <input
            id="signup-password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            aria-describedby="signup-password-hint"
            className={inputClass}
          />
          <p id="signup-password-hint" className="text-[12px] text-fg-3">
            Use at least 8 characters.
          </p>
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
          {pending ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-5 text-center text-[13px] text-fg-2">
        Already have an account?{" "}
        <Link href="/auth/login" className="font-semibold text-fg underline-offset-2 hover:underline">
          Sign in
        </Link>
      </p>
    </section>
  )
}
