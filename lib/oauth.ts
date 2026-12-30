"use client"

import { createClient } from "@/lib/supabase/client"

export type OAuthProvider = "google" | "apple"

const PROVIDER_LABEL: Record<OAuthProvider, string> = { google: "Google", apple: "Apple" }

/** Sends the browser to the provider's consent screen. Resolves to a user-facing message only when sign-in could not start. */
export async function startOAuth(provider: OAuthProvider, next: string): Promise<string | null> {
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/"
  const base = process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? `${window.location.origin}/auth/callback`
  const redirectTo = `${base}${base.includes("?") ? "&" : "?"}next=${encodeURIComponent(safeNext)}`
  const label = PROVIDER_LABEL[provider]

  try {
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo,
        queryParams: provider === "google" ? { prompt: "select_account" } : undefined,
      },
    })
    if (!error) return null
    console.log("[v0] OAuth start failed:", provider, error.message)
    if (/not enabled|unsupported provider|validation failed/i.test(error.message)) {
      return `${label} sign-in isn't enabled for this project yet. Add the ${label} provider in Supabase Authentication, then try again.`
    }
    return `Could not start ${label} sign-in. Try again in a moment.`
  } catch (error) {
    console.log("[v0] OAuth start threw:", provider, error instanceof Error ? error.message : error)
    return `Could not start ${label} sign-in. Check your connection and try again.`
  }
}
