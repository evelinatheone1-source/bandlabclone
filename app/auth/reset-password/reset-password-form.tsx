"use client"

import { useActionState, useState } from "react"
import { updatePassword, type PasswordUpdateState } from "@/lib/auth-actions"

const INITIAL: PasswordUpdateState = {}

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(updatePassword, INITIAL)
  const [showPassword, setShowPassword] = useState(false)

  return (
    <section className="auth-form">
      <h1 className="bandlab-auth-title">Choose a new password</h1>
      <form name="resetPasswordForm" action={formAction} className={pending ? "loading" : undefined}>
        <div className="ds-form-element ds-form-element-with-bottom-padding">
          <div className="ds-form-element-title">
            <div className="ds-form-element-label-container">
              <label htmlFor="password" className="ds-form-element-label ds-form-element-label-font-weight-medium">
                New password
              </label>
            </div>
          </div>
          <div className="ds-text-input-container ds-text-input-size-medium has-action">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              className="ds-text-input"
              autoCapitalize="off"
              autoCorrect="off"
              autoComplete="new-password"
              name="password"
              placeholder="At least 8 characters"
              spellCheck={false}
              autoFocus
            />
            <button
              type="button"
              className="ds-icon-action ds-icon-action-color-secondary ds-icon-action-size-20 ds-text-input-action"
              aria-label={showPassword ? "Hide Password" : "Show Password"}
              aria-controls="password"
              aria-pressed={showPassword}
              onClick={() => setShowPassword((value) => !value)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="ds-icon-action-icon">
                <path
                  fill="currentColor"
                  d="M3 12q0 .04.11.3.15.33.5.82c.45.65 1.13 1.42 1.97 2.16C7.3 16.76 9.57 18 12 18s4.71-1.22 6.42-2.7a12 12 0 0 0 1.97-2.15q.35-.5.5-.84.11-.28.1-.3V12q.01-.03-.1-.31-.15-.34-.5-.84a12 12 0 0 0-1.97-2.15C16.7 7.22 14.43 6 12 6S7.3 7.24 5.58 8.72c-.84.74-1.52 1.5-1.97 2.16A6 6 0 0 0 3 12m1.27-4.79C6.18 5.55 8.91 4 12 4s5.81 1.53 7.73 3.19c.96.83 1.75 1.72 2.3 2.52q.42.6.68 1.15c.15.34.29.74.29 1.14s-.14.8-.3 1.14q-.24.54-.67 1.15c-.55.8-1.34 1.69-2.3 2.52C17.8 18.47 15.09 20 12 20s-5.82-1.55-7.73-3.21a14 14 0 0 1-2.3-2.52q-.43-.6-.67-1.14A3 3 0 0 1 1 12c0-.4.14-.8.3-1.13q.24-.54.67-1.14a14 14 0 0 1 2.3-2.52"
                />
                <path fill="currentColor" d="M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4m-4 2a4 4 0 1 1 8 0 4 4 0 0 1-8 0" />
              </svg>
            </button>
          </div>
        </div>

        <div className="ds-form-element ds-form-element-with-bottom-padding">
          <div className="ds-form-element-title">
            <div className="ds-form-element-label-container">
              <label htmlFor="confirmPassword" className="ds-form-element-label ds-form-element-label-font-weight-medium">
                Confirm password
              </label>
            </div>
          </div>
          <div className="ds-text-input-container ds-text-input-size-medium">
            <input
              id="confirmPassword"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              className="ds-text-input"
              autoCapitalize="off"
              autoCorrect="off"
              autoComplete="new-password"
              name="confirmPassword"
              placeholder="Repeat your new password"
              spellCheck={false}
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
            <span className="ds-button-text">{pending ? "Saving…" : "Save password"}</span>
          </button>
        </div>
      </form>
    </section>
  )
}
