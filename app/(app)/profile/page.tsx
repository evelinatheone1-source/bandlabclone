import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { ProfileView } from "@/components/app/profile-view"
import { getProfile, getProfilePageData } from "@/lib/data"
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
