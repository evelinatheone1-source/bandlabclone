import { createBrowserClient } from "@supabase/ssr"

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      // Matches the server client so the browser and server write the same cookie attributes.
      cookieOptions: { path: "/", sameSite: "none", secure: true },
    },
  )
}
