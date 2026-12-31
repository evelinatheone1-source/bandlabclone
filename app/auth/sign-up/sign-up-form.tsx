"use client"

import Link from "next/link"
import { useActionState, useState, type SVGProps } from "react"
import { signUp, type SignUpState } from "@/lib/auth-actions"
import { startOAuth } from "@/lib/oauth"
import { GoogleGlyph } from "../login/login-form"

const INITIAL: SignUpState = {}

function EyeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="ds-icon-action-icon" {...props}>
      <path
        fill="currentColor"
        d="M3 12q0 .04.11.3.15.33.5.82c.45.65 1.13 1.42 1.97 2.16C7.3 16.76 9.57 18 12 18s4.71-1.22 6.42-2.7a12 12 0 0 0 1.97-2.15q.35-.5.5-.84.11-.28.1-.3V12q.01-.03-.1-.31-.15-.34-.5-.84a12 12 0 0 0-1.97-2.15C16.7 7.22 14.43 6 12 6S7.3 7.24 5.58 8.72c-.84.74-1.52 1.5-1.97 2.16A6 6 0 0 0 3 12m1.27-4.79C6.18 5.55 8.91 4 12 4s5.81 1.53 7.73 3.19c.96.83 1.75 1.72 2.3 2.52q.42.6.68 1.15c.15.34.29.74.29 1.14s-.14.8-.3 1.14q-.24.54-.67 1.15c-.55.8-1.34 1.69-2.3 2.52C17.8 18.47 15.09 20 12 20s-5.82-1.55-7.73-3.21a14 14 0 0 1-2.3-2.52q-.43-.6-.67-1.14A3 3 0 0 1 1 12c0-.4.14-.8.3-1.13q.24-.54.67-1.14a14 14 0 0 1 2.3-2.52"
      />
      <path fill="currentColor" d="M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4m-4 2a4 4 0 1 1 8 0 4 4 0 0 1-8 0" />
    </svg>
  )
}

function EyeOffIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="ds-icon-action-icon" {...props}>
      <path
        fill="currentColor"
        d="M3.29 2.3a1 1 0 0 1 1.42 0l17 17a1 1 0 1 1-1.42 1.4l-3.18-3.17c-1.62.94-3.53 1.47-5.52 1.47-3.09 0-5.82-1.55-7.73-3.21a14 14 0 0 1-2.3-2.52q-.43-.6-.67-1.14A3 3 0 0 1 1 12c0-.4.14-.8.3-1.13a9 9 0 0 1 1-1.6zM4.9 10.9c-.32.45-.55.82-.7 1.1q.25.4.75 1.05A12 12 0 0 0 6.9 15.2c.55.43 1.17.85 1.83 1.2l1.7-1.7a4 4 0 0 1 5.1-5.1l1.42-1.42a10.9 10.9 0 0 0-4.95-1.18c-2.43 0-4.7 1.24-6.42 2.72q-.37.32-.68.7"
      />
      <path
        fill="currentColor"
        d="M12.7 6.02a6 6 0 0 1 7.03 4.03q.24.55.27.95c0 .4-.14.8-.3 1.14q-.23.54-.67 1.15l-.25.33-1.44-1.44q.4-.57.6-.96V11q0-.03-.1-.31-.15-.34-.5-.84a12 12 0 0 0-1.97-2.15 10 10 0 0 0-1.2-.9z"
      />
    </svg>
  )
}

export function SignUpForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(signUp, INITIAL)
  const [showPassword, setShowPassword] = useState(false)
  const [username, setUsername] = useState("")
  const [oauthPending, setOauthPending] = useState(false)
  const [oauthError, setOauthError] = useState<string | null>(null)

  const usernameValid = username === "" || /^[a-z0-9_]{3,24}$/.test(username)

  const handleGoogle = async () => {
    if (oauthPending) return
    setOauthError(null)
    setOauthPending(true)
    const error = await startOAuth("google", next)
    if (error) {
      setOauthError(error)
      setOauthPending(false)
    }
  }

  return (
    <section className="auth-form">
      <div className="form-field-default">
        <button
          type="button"
          onClick={() => void handleGoogle()}
          disabled={oauthPending}
          aria-busy={oauthPending}
          className="ds-button ds-button-color-secondary ds-button-size-large ds-button-full-width disabled:opacity-60"
          aria-label={oauthPending ? "Connecting to Google" : "Continue with Google"}
        >
          <GoogleGlyph />
          <span className="ds-button-text">{oauthPending ? "Connecting…" : "Continue with Google"}</span>
        </button>
      </div>

      {oauthError ? (
        <div className="form-field-default">
          <p role="alert" className="bandlab-auth-error">
            {oauthError}
          </p>
        </div>
      ) : null}

      <div className="auth-or">
        <span>or sign up with email</span>
      </div>

      <form name="signupForm" action={formAction} className={pending ? "loading" : undefined}>
        <div className="ds-form-element ds-form-element-with-bottom-padding">
          <div className="ds-form-element-title">
            <div className="ds-form-element-label-container">
              <label htmlFor="name" className="ds-form-element-label ds-form-element-label-font-weight-medium">
                Display name
              </label>
            </div>
          </div>
          <div className="ds-text-input-container ds-text-input-size-medium">
            <input
              id="name"
              type="text"
              required
              maxLength={60}
              className="ds-text-input"
              autoComplete="name"
              name="displayName"
              placeholder="How you appear to others"
              spellCheck={false}
              autoFocus
              defaultValue={state.displayName}
            />
          </div>
        </div>

        <div className="ds-form-element ds-form-element-with-bottom-padding">
          <div className="ds-form-element-title">
            <div className="ds-form-element-label-container">
              <label htmlFor="username" className="ds-form-element-label ds-form-element-label-font-weight-medium">
                Username
              </label>
            </div>
          </div>
          <div className="ds-text-input-container ds-text-input-size-medium">
            <input
              id="username"
              type="text"
              required
              className="ds-text-input"
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="username"
              name="username"
              placeholder="yourname"
              minLength={3}
              maxLength={24}
              spellCheck={false}
              value={username}
              onChange={(event) => setUsername(event.target.value.toLowerCase())}
              aria-invalid={!usernameValid}
              aria-describedby="signup-username-hint"
            />
          </div>
          <p
            id="signup-username-hint"
            className={usernameValid ? "bandlab-auth-hint" : "bandlab-auth-hint bandlab-auth-hint-error"}
          >
            3-24 characters: lowercase letters, numbers and underscores.
          </p>
        </div>

        <div className="ds-form-element ds-form-element-with-bottom-padding">
          <div className="ds-form-element-title">
            <div className="ds-form-element-label-container">
              <label htmlFor="email" className="ds-form-element-label ds-form-element-label-font-weight-medium">
                Email
              </label>
            </div>
          </div>
          <div className="ds-text-input-container ds-text-input-size-medium">
            <input
              id="email"
              type="email"
              required
              className="ds-text-input"
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="email"
              name="email"
              placeholder="you@example.com"
              spellCheck={false}
              defaultValue={state.email}
            />
          </div>
        </div>

        <div className="ds-form-element ds-form-element-with-bottom-padding">
          <div className="ds-form-element-title">
            <div className="ds-form-element-label-container">
              <label htmlFor="password" className="ds-form-element-label ds-form-element-label-font-weight-medium">
                Password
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
              aria-describedby="signup-password-hint"
            />
            <button
              type="button"
              className="ds-icon-action ds-icon-action-color-secondary ds-icon-action-size-20 ds-text-input-action"
              aria-label={showPassword ? "Hide Password" : "Show Password"}
              aria-controls="password"
              aria-pressed={showPassword}
              onClick={() => setShowPassword((value) => !value)}
            >
              {showPassword ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          </div>
          <p id="signup-password-hint" className="bandlab-auth-hint">
            Use at least 8 characters.
          </p>
        </div>

        {state.error ? (
          <div className="form-field-default">
            <p role="alert" className="bandlab-auth-error">
              {state.error}
            </p>
          </div>
        ) : null}

        <div className="form-field-default">
          <input type="hidden" name="next" value={next} />
          <button
            type="submit"
            disabled={pending}
            className="ds-button ds-button-color-primary ds-button-size-medium ds-button-full-width"
          >
            <span className="ds-button-text">{pending ? "Creating account…" : "Sign up"}</span>
          </button>
        </div>
      </form>

      <div className="form-field-default">
        <Link href="/auth/login" className="auth-form-footer-links">
          Already have an account? Log in
        </Link>
      </div>

      <div className="auth-footer-content">
        Create an account to upload tracks, follow artists and share in the feed.
      </div>
    </section>
  )
}
