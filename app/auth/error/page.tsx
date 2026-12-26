import type { Metadata } from "next"
import Link from "next/link"
import { BandlabAuthShell } from "../bandlab-auth-shell"

export const metadata: Metadata = {
  title: "Authentication error",
}

export default function AuthErrorPage() {
  return (
    <BandlabAuthShell state="login">
      <section className="auth-form">
        <h1 className="bandlab-auth-title">Something went wrong</h1>
        <p className="bandlab-auth-copy">
          That confirmation link is invalid or has expired. Try logging in, or create your account again.
        </p>
        <div className="bandlab-auth-actions">
          <Link href="/auth/login" className="ds-button ds-button-color-primary ds-button-size-medium ds-button-full-width">
            <span className="ds-button-text">Go to log in</span>
          </Link>
          <Link href="/auth/sign-up" className="ds-button ds-button-color-secondary ds-button-size-medium ds-button-full-width">
            <span className="ds-button-text">Create an account</span>
          </Link>
        </div>
      </section>
    </BandlabAuthShell>
  )
}
