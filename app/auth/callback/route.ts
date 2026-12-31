import { NextRequest, NextResponse } from "next/server"
import { createClient as createAdminClient } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/server"

function createAdministrator() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceKey) return null
  return createAdminClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

/** OAuth sign-ups arrive without a username; give them a profile if the signup trigger has not already. */
async function ensureProfile(user: {
  id: string
  email?: string | null
  user_metadata?: Record<string, unknown>
}) {
  const admin = createAdministrator()
  if (!admin) return

  const { data: existing } = await admin.from("profiles").select("id").eq("id", user.id).maybeSingle()
  if (existing) return

  const meta = user.user_metadata ?? {}
  const pick = (key: string) => (typeof meta[key] === "string" ? (meta[key] as string).trim() : "")
  const emailName = user.email?.split("@")[0] ?? ""
  const displayName = (pick("display_name") || pick("full_name") || pick("name") || emailName || "Artist").slice(0, 60)
  let base = (pick("username") || pick("preferred_username") || emailName || "artist")
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 19)
  if (base.length < 3) base = `${base}artist`.slice(0, 19)
  const username = `${base}_${user.id.replace(/-/g, "").slice(0, 4)}`

  const { error } = await admin.from("profiles").insert({
    id: user.id,
    username,
    display_name: displayName,
    avatar_url: pick("avatar_url") || pick("picture") || null,
  })
  if (error && error.code !== "23505") {
    console.log("[v0] OAuth profile bootstrap failed:", error.code, error.message)
  }
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get("code")
  const requestedNext = searchParams.get("next") ?? (searchParams.get("type") === "recovery" ? "/auth/reset-password" : "/")
  const next = requestedNext.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/"

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      if (data.user) await ensureProfile(data.user)
      return NextResponse.redirect(`${origin}${next}`)
    }
    console.log("[v0] auth code exchange failed:", error.code, error.message)
  }

  return NextResponse.redirect(`${origin}/auth/error`)
}
