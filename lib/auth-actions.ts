"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { createClient as createAdminClient } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/server"
import { USERNAME_PATTERN } from "@/lib/types"

export interface AuthState {
  error?: string
  username?: string
}

export interface SignUpState {
  error?: string
}

function safeNext(value: string): string {
  if (!value.startsWith("/") || value.startsWith("//")) return "/"
  return value
}

async function emailForUsername(username: string): Promise<string | null> {
  const supabase = await createClient()
  const { data: profile } = await supabase.from("profiles").select("id").eq("username", username).maybeSingle()
  if (!profile) return null

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceKey) return null

  const admin = createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error } = await admin.auth.admin.getUserById(profile.id)
  if (error || !data.user?.email) return null
  return data.user.email
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const identifier = String(formData.get("username") ?? "").trim()
  const password = String(formData.get("password") ?? "")
  const next = safeNext(String(formData.get("next") ?? "/"))

  if (!identifier || !password) {
    return { error: "Enter your username or email and your password.", username: identifier }
  }

  const email = identifier.includes("@") ? identifier.toLowerCase() : await emailForUsername(identifier.toLowerCase())
  if (!email) return { error: "Invalid username or password.", username: identifier }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    console.log("[v0] signIn failed:", error.code, error.status, error.message)
    if (error.code === "email_not_confirmed") {
      return {
        error: "Confirm your email address using the link we sent you, then log in.",
        username: identifier,
      }
    }
    if (error.status === 429) {
      return { error: "Too many attempts. Wait a moment and try again.", username: identifier }
    }
    return { error: "Invalid username or password.", username: identifier }
  }

  redirect(next)
}

export async function signUp(_prev: SignUpState, formData: FormData): Promise<SignUpState> {
  const displayName = String(formData.get("displayName") ?? "").trim()
  const username = String(formData.get("username") ?? "").trim().toLowerCase()
  const email = String(formData.get("email") ?? "").trim().toLowerCase()
  const password = String(formData.get("password") ?? "")

  if (displayName.length < 1 || displayName.length > 60) {
    return { error: "Display name must be between 1 and 60 characters." }
  }
  if (!USERNAME_PATTERN.test(username)) {
    return { error: "Username must be 3-24 characters using lowercase letters, numbers or underscores." }
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address." }
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." }
  }

  const headerStore = await headers()
  const origin = headerStore.get("origin") ?? ""
  const emailRedirectTo = process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? `${origin}/auth/callback`

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo,
      data: { display_name: displayName, username },
    },
  })

  if (error) {
    console.log("[v0] signUp failed:", error.code, error.status, error.message)
    if (error.code === "weak_password") return { error: "Choose a stronger password (at least 8 characters)." }
    if (error.code === "email_address_invalid") return { error: "Enter a valid email address." }
    if (error.code === "over_email_send_rate_limit" || error.status === 429) {
      return { error: "Too many sign-up attempts. Wait a bit and try again." }
    }
    if (error.code === "email_address_not_authorized") {
      return { error: "Email delivery is not set up for this address yet. Try another email address." }
    }
    return { error: "We couldn't create your account right now. Please try again." }
  }

  if (data.session) redirect("/")
  redirect("/auth/sign-up-success")
}

export async function signOut(): Promise<void> {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/auth/login")
}
