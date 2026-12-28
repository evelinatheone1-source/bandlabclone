import type { Metadata } from "next"
import Link from "next/link"
import { BandlabAuthShell } from "../bandlab-auth-shell"

export const metadata: Metadata = {
  title: "Confirm your email",
}

export default function SignUpSuccessPage() {
  return (
    <BandlabAuthShell state="signup">
      <section className="auth-form">
        <h1 className="bandlab-auth-title">Check your inbox</h1>
        <p className="bandlab-auth-copy">
          We sent a confirmation link to your email address. Open it to verify your account, then log in.
        </p>
        <p className="bandlab-auth-copy">
          Can&apos;t find it? Check your spam folder or sign up again to request a new link.
        </p>
        <div className="bandlab-auth-actions">
          <Link href="/auth/login" className="ds-button ds-button-color-primary ds-button-size-medium ds-button-full-width">
            <span className="ds-button-text">Back to log in</span>
          </Link>
        </div>
      </section>
    </BandlabAuthShell>
  )
}
