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
  displayName?: string
  username?: string
  email?: string
}

export interface PasswordResetState {
  error?: string
  sent?: boolean
}

export interface PasswordUpdateState {
  error?: string
}

function safeNext(value: string): string {
  if (!value.startsWith("/") || value.startsWith("//")) return "/"
  return value
}

function createAdministrator() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceKey) return null
  return createAdminClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

// The admin sign-up path creates confirmed accounts, so it needs its own throttle.
const signUpAttempts = new Map<string, number[]>()
const SIGN_UP_WINDOW_MS = 10 * 60 * 1000
const SIGN_UP_LIMIT = 10

async function signUpRateLimited(): Promise<boolean> {
  const headerStore = await headers()
  const ip =
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerStore.get("x-real-ip") ||
    "local"
  const now = Date.now()
  const recent = (signUpAttempts.get(ip) ?? []).filter((time) => now - time < SIGN_UP_WINDOW_MS)
  if (recent.length >= SIGN_UP_LIMIT) {
    signUpAttempts.set(ip, recent)
    return true
  }
  recent.push(now)
  signUpAttempts.set(ip, recent)
  return false
}

async function emailForUsername(username: string): Promise<string | null> {
  const supabase = await createClient()
  const { data: profile } = await supabase.from("profiles").select("id").eq("username", username).maybeSingle()
  if (!profile) return null

  const admin = createAdministrator()
  if (!admin) return null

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

  try {
    const email = identifier.includes("@") ? identifier.toLowerCase() : await emailForUsername(identifier.toLowerCase())
    if (!email) return { error: "Invalid username or password.", username: identifier }

    const supabase = await createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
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
  } catch (error) {
    // Anything thrown here (network, Supabase outage, missing config) becomes a message
    // instead of an unhandled action error that crashes the login page.
    console.log("[v0] signIn failed:", error instanceof Error ? error.message : error)
    return { error: "We couldn't sign you in right now. Check your connection and try again.", username: identifier }
  }

  // Called outside the try block so Next's redirect signal is never swallowed.
  redirect(next)
}

export async function signUp(_prev: SignUpState, formData: FormData): Promise<SignUpState> {
  const displayName = String(formData.get("displayName") ?? "").trim()
  const username = String(formData.get("username") ?? "").trim().toLowerCase()
  const email = String(formData.get("email") ?? "").trim().toLowerCase()
  const password = String(formData.get("password") ?? "")
  const next = safeNext(String(formData.get("next") ?? "/"))
  const values = { displayName, username, email }

  if (displayName.length < 1 || displayName.length > 60) {
    return { error: "Display name must be between 1 and 60 characters.", ...values }
  }
  if (!USERNAME_PATTERN.test(username)) {
    return {
      error: "Username must be 3-24 characters using lowercase letters, numbers or underscores.",
      ...values,
    }
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address.", ...values }
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters.", ...values }
  }

  const supabase = await createClient()
  const admin = createAdministrator()

  // With the service role available, create a confirmed account and sign straight in.
  // Supabase's built-in email sender is capped and cannot deliver to most addresses,
  // which otherwise leaves every new account unable to log in.
  if (admin) {
    if (await signUpRateLimited()) {
      return { error: "Too many sign-up attempts. Wait a few minutes and try again.", ...values }
    }

    const { data: taken } = await supabase.from("profiles").select("id").eq("username", username).maybeSingle()
    if (taken) return { error: "That username is already taken. Try another one.", ...values }

    const { error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: displayName, username },
    })

    if (createError) {
      console.log("[v0] signUp createUser failed:", createError.code, createError.status, createError.message)
      if (createError.code === "email_exists" || /already/i.test(createError.message)) {
        return { error: "An account with that email already exists. Log in instead.", ...values }
      }
      if (createError.code === "weak_password") {
        return { error: "Choose a stronger password (at least 8 characters).", ...values }
      }
      if (createError.code === "email_address_invalid" || createError.code === "validation_failed") {
        return { error: "Enter a valid email address.", ...values }
      }
      if (createError.status === 429) {
        return { error: "Too many sign-up attempts. Wait a moment and try again.", ...values }
      }
      return { error: "We couldn't create your account right now. Please try again.", ...values }
    }

    const { error: autoSignInError } = await supabase.auth.signInWithPassword({ email, password })
    if (autoSignInError) {
      console.log("[v0] signUp auto sign-in failed:", autoSignInError.code, autoSignInError.status, autoSignInError.message)
      return { error: "Your account was created, but we couldn't sign you in. Go to log in to continue.", ...values }
    }

    redirect(next)
  }

  // Fallback for projects without a service role key: Supabase's emailed confirmation flow.
  const headerStore = await headers()
  const origin = headerStore.get("origin") ?? ""
  const emailRedirectTo = process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? `${origin}/auth/callback`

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
    if (error.code === "weak_password") {
      return { error: "Choose a stronger password (at least 8 characters).", ...values }
    }
    if (error.code === "email_address_invalid") return { error: "Enter a valid email address.", ...values }
    if (error.code === "over_email_send_rate_limit" || error.status === 429) {
      return { error: "Too many sign-up attempts. Wait a bit and try again.", ...values }
    }
    if (error.code === "email_address_not_authorized") {
      return { error: "Email delivery is not set up for this address yet. Try another email address.", ...values }
    }
    return { error: "We couldn't create your account right now. Please try again.", ...values }
  }

  if (data.session) redirect(next)
  redirect("/auth/sign-up-success")
}

export async function requestPasswordReset(
  _prev: PasswordResetState,
  formData: FormData,
): Promise<PasswordResetState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address." }
  }

  const headerStore = await headers()
  const origin = headerStore.get("origin") ?? ""
  const base = process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? `${origin}/auth/callback`
  const redirectTo = `${base}${base.includes("?") ? "&" : "?"}next=%2Fauth%2Freset-password`

  const supabase = await createClient()
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })

  if (error) {
    console.log("[v0] resetPasswordForEmail failed:", error.code, error.status, error.message)
    if (error.status === 429) {
      return { error: "Too many attempts. Wait a moment and try again." }
    }
  }

  // Always report the same result so the form cannot be used to check which emails exist.
  return { sent: true }
}

export async function updatePassword(
  _prev: PasswordUpdateState,
  formData: FormData,
): Promise<PasswordUpdateState> {
  const password = String(formData.get("password") ?? "")
  const confirmPassword = String(formData.get("confirmPassword") ?? "")

  if (password.length < 8) return { error: "Password must be at least 8 characters." }
  if (password !== confirmPassword) return { error: "Both passwords must match." }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "That reset link is invalid or has expired. Request a new one." }

  const { error } = await supabase.auth.updateUser({ password })
  if (error) {
    console.log("[v0] updateUser password failed:", error.code, error.status, error.message)
    if (error.status === 429) return { error: "Too many attempts. Wait a moment and try again." }
    return { error: "We couldn't update your password. Request a new reset link." }
  }

  redirect("/")
}

export async function signOut(): Promise<void> {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/auth/login")
}
