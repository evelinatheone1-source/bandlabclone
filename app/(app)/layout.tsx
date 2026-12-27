import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { AppShell } from "@/components/app/app-shell"
import { getNotifications, getProfile } from "@/lib/data"
import { isPhoneUserAgent } from "@/lib/device"
import { createClient } from "@/lib/supabase/server"

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const profile = await getProfile(user.id)
  if (!profile) redirect("/auth/login")

  const requestHeaders = await headers()
  // The phone pages carry their own BandLab header and tab bar.
  if (isPhoneUserAgent(requestHeaders.get("user-agent"))) return <>{children}</>

  const notifications = await getNotifications(profile)
  const unread = notifications.filter((item) => item.unread).length

  return (
    <AppShell profile={profile} unread={unread}>
      {children}
    </AppShell>
  )
}
