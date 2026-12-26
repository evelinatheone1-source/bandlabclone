import type { Metadata } from "next"
import { BandlabAuthShell } from "../bandlab-auth-shell"
import { SignUpForm } from "./sign-up-form"

export const metadata: Metadata = {
  title: "Sign up",
}

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/"

  return (
    <BandlabAuthShell state="signup">
      <SignUpForm next={safeNext} />
    </BandlabAuthShell>
  )
}
