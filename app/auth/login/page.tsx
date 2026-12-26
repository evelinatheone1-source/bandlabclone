import type { Metadata } from "next"
import { BandlabAuthShell } from "../bandlab-auth-shell"
import { LoginForm } from "./login-form"

export const metadata: Metadata = {
  title: "Log in",
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/"

  return (
    <BandlabAuthShell state="login">
      <LoginForm next={safeNext} />
    </BandlabAuthShell>
  )
}
