import type { Metadata } from "next"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { BandlabAuthShell } from "../bandlab-auth-shell"
import { ResetPasswordForm } from "./reset-password-form"

export const metadata: Metadata = {
  title: "Reset password",
}

export default async function ResetPasswordPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return (
    <BandlabAuthShell state="passwordrenew">
      {user ? (
        <ResetPasswordForm />
      ) : (
        <section className="auth-form">
          <h1 className="bandlab-auth-title">Reset link expired</h1>
          <p className="bandlab-auth-copy">
            This password reset link is invalid or has expired. Request a new one to continue.
          </p>
          <div className="form-field-default">
            <Link href="/auth/forgot-password" className="ds-button ds-button-color-primary ds-button-size-medium ds-button-full-width">
              <span className="ds-button-text">Request a new link</span>
            </Link>
          </div>
        </section>
      )}
    </BandlabAuthShell>
  )
}
