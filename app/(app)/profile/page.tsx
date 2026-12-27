import type { Metadata } from "next"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { ProfileView } from "@/components/app/profile-view"
import { BandlabPhonePage } from "@/components/bandlab/phone-page"
import { getProfile, getProfilePageData } from "@/lib/data"
import { isPhoneUserAgent } from "@/lib/device"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Profile" }

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const profile = await getProfile(user.id)
  if (!profile) redirect("/auth/login")

  const requestHeaders = await headers()
  if (isPhoneUserAgent(requestHeaders.get("user-agent"))) return <BandlabPhonePage name="profile" />

  const data = await getProfilePageData(user.id, profile.username)
  if (!data) redirect("/auth/login")

  const { tab } = await searchParams

  return (
    <ProfileView
      data={data}
      viewerId={user.id}
      tab={tab === "posts" ? "posts" : "music"}
      basePath="/profile"
    />
  )
}
