"use client"

import Link from "next/link"
import { useActionState } from "react"
import { requestPasswordReset, type PasswordResetState } from "@/lib/auth-actions"

const INITIAL: PasswordResetState = {}

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, INITIAL)

  if (state.sent) {
    return (
      <section className="auth-form">
        <h1 className="bandlab-auth-title">Check your inbox</h1>
        <p className="bandlab-auth-copy">
          If an account exists for that email, we sent a link to reset your password. Open it, then choose a new
          password.
        </p>
        <div className="form-field-default">
          <Link href="/auth/login" className="ds-button ds-button-color-primary ds-button-size-medium ds-button-full-width">
            <span className="ds-button-text">Back to log in</span>
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="auth-form">
      <p className="bandlab-auth-copy">Enter the email on your account and we&apos;ll send you a reset link.</p>
      <form name="forgotPasswordForm" action={formAction} className={pending ? "loading" : undefined}>
        <div className="ds-form-element ds-form-element-with-bottom-padding">
          <div className="ds-form-element-title">
            <div className="ds-form-element-label-container">
              <label htmlFor="reset-email" className="ds-form-element-label ds-form-element-label-font-weight-medium">
                Email
              </label>
            </div>
          </div>
          <div className="ds-text-input-container ds-text-input-size-medium">
            <input
              id="reset-email"
              type="email"
              required
              className="ds-text-input"
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="email"
              name="email"
              placeholder="you@example.com"
              spellCheck={false}
              autoFocus
            />
          </div>
        </div>

        {state.error ? (
          <div className="form-field-default">
            <p role="alert" className="bandlab-auth-error">
              {state.error}
            </p>
          </div>
        ) : null}

        <div className="form-field-default">
          <button
            type="submit"
            disabled={pending}
            className="ds-button ds-button-color-primary ds-button-size-medium ds-button-full-width"
          >
            <span className="ds-button-text">{pending ? "Sending…" : "Send reset link"}</span>
          </button>
        </div>
      </form>

      <div className="form-field-default">
        <Link href="/auth/login" className="auth-form-footer-links">
          Back to log in
        </Link>
      </div>
    </section>
  )
}
