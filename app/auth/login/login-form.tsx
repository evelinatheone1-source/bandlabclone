"use client"

import Link from "next/link"
import { useActionState, useRef, useState, type FormEvent, type SVGProps } from "react"
import { signIn, type AuthState } from "@/lib/auth-actions"
import { startOAuth, type OAuthProvider } from "@/lib/oauth"

const INITIAL: AuthState = {}

type Notice = { text: string; tone: "info" | "error" }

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

function SpinnerIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.3" strokeWidth="2.5" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

export function LoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(signIn, INITIAL)
  const [showPassword, setShowPassword] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [oauthPending, setOauthPending] = useState<OAuthProvider | null>(null)
  const usernameRef = useRef<HTMLInputElement>(null)

  const showUnavailable = (label: string) => {
    setNotice({
      text: `${label} sign-in isn't available yet. Log in with your username or email and password instead.`,
      tone: "info",
    })
    usernameRef.current?.focus()
  }

  const handleOAuth = async (provider: OAuthProvider) => {
    if (oauthPending) return
    setNotice(null)
    setOauthPending(provider)
    const error = await startOAuth(provider, next)
    if (error) {
      setNotice({ text: error, tone: "error" })
      setOauthPending(null)
    }
  }

  const handleSubmit = (_event: FormEvent<HTMLFormElement>) => {
    setNotice(null)
  }

  return (
    <section className="auth-form">
      <form name="loginForm" action={formAction} onSubmit={handleSubmit} className={pending ? "loading" : undefined}>
        <div className="ds-form-element ds-form-element-with-bottom-padding">
          <div className="ds-form-element-title">
            <div className="ds-form-element-label-container">
              <label htmlFor="username" className="ds-form-element-label ds-form-element-label-font-weight-medium">
                Username or email
              </label>
            </div>
          </div>
          <div className="ds-text-input-container ds-text-input-size-medium">
            <input
              ref={usernameRef}
              id="username"
              type="text"
              required
              className="ds-text-input"
              autoCapitalize="off"
              autoCorrect="off"
              autoComplete="username"
              name="username"
              placeholder="Username or email"
              minLength={2}
              spellCheck={false}
              autoFocus
              defaultValue={state.username}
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
              className="ds-text-input"
              autoCapitalize="off"
              autoCorrect="off"
              autoComplete="current-password"
              name="password"
              placeholder="Enter your password"
              spellCheck={false}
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
        </div>
        <div className="form-field-default">
          <Link href="/auth/forgot-password" className="auth-form-footer-links">
            Forgot Password
          </Link>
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
            aria-busy={pending}
            className="ds-button ds-button-color-primary ds-button-size-medium ds-button-full-width"
          >
            {pending ? (
              <span className="ds-button-loading-icon" aria-hidden="true">
                <SpinnerIcon />
              </span>
            ) : null}
            <span className={pending ? "sr-only" : "ds-button-text"}>{pending ? "Logging in…" : "Log in"}</span>
          </button>
        </div>
      </form>

      {notice ? (
        <div className="form-field-default">
          <p
            role={notice.tone === "error" ? "alert" : "status"}
            aria-live={notice.tone === "error" ? "assertive" : "polite"}
            className="bandlab-auth-notice"
          >
            {notice.text}
          </p>
        </div>
      ) : null}

      <div className="auth-or">
        <span>or continue with</span>
      </div>

      <div className="form-field-default">
        <button
          type="button"
          onClick={() => showUnavailable("Passkey")}
          className="ds-button ds-button-color-secondary ds-button-size-large ds-button-full-width"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="ds-button-icon">
            <path
              fill="currentColor"
              fillRule="evenodd"
              d="M22 7h-3v2h2v2h-2v3.13a4 4 0 1 1-2 0V5h5zm-4 9a2 2 0 1 0 0 4 2 2 0 0 0 0-4"
              clipRule="evenodd"
            />
            <path
              fill="currentColor"
              d="M7.05 14.18a10.5 10.5 0 0 1 6.04.65l-.9 1.8a8.5 8.5 0 0 0-9.37 2.04L1.36 17.3a10.5 10.5 0 0 1 5.69-3.12"
            />
            <path
              fill="currentColor"
              fillRule="evenodd"
              d="M9.03 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10m0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6"
              clipRule="evenodd"
            />
          </svg>
          <span className="ds-button-text"> Passkey</span>
        </button>
      </div>

      <div className="form-field-default auth-form-sns">
        <button
          type="button"
          onClick={() => void handleOAuth("google")}
          disabled={oauthPending !== null}
          aria-busy={oauthPending === "google"}
          className="ds-icon-button ds-button-color-tertiary ds-icon-button-size-medium ds-icon-button-shape-pill disabled:opacity-60"
          aria-label={oauthPending === "google" ? "Connecting to Google" : "Continue with Google"}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="ds-button-icon">
            <g clipPath="url(#bandlab-google)">
              <path fill="#4285f4" d="M12 9.82v4.65h6.46a5.5 5.5 0 0 1-2.41 3.6l3.9 3.03c2.26-2.1 3.57-5.17 3.57-8.83q0-1.28-.22-2.45z" />
              <path fill="#34a853" d="m5.27 14.28-.87.68-3.11 2.42A12 12 0 0 0 11.99 24c3.25 0 5.97-1.07 7.95-2.9l-3.9-3.02A7 7 0 0 1 12 19.23a7.2 7.2 0 0 1-6.72-4.94" />
              <path fill="#fbbc05" d="M1.29 6.62a11.9 11.9 0 0 0 0 10.76l3.99-3.1a7.2 7.2 0 0 1 0-4.56z" />
              <path fill="#ea4335" d="M12 4.78c1.77 0 3.34.6 4.6 1.79l3.43-3.44A11.5 11.5 0 0 0 12 0C7.3 0 3.26 2.7 1.29 6.62l3.99 3.1A7.2 7.2 0 0 1 12 4.78" />
            </g>
            <defs>
              <clipPath id="bandlab-google">
                <path fill="#fff" d="M0 0h24v24H0z" />
              </clipPath>
            </defs>
          </svg>
        </button>
        <button
          type="button"
          onClick={() => showUnavailable("Facebook")}
          className="ds-icon-button ds-button-color-tertiary ds-icon-button-size-medium ds-icon-button-shape-pill"
          aria-label="Continue with Facebook"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="ds-button-icon">
            <g clipPath="url(#bandlab-facebook)">
              <path
                fill="#1877f2"
                d="M24 12a12 12 0 1 0-13.87 11.85v-8.38H7.08V12h3.05V9.36c0-3.01 1.79-4.67 4.53-4.67 1.31 0 2.68.23 2.68.23v2.96h-1.5c-1.5 0-1.96.92-1.96 1.87V12h3.32l-.53 3.47h-2.8v8.38A12 12 0 0 0 24 12"
              />
              <path
                fill="#fff"
                d="M16.67 15.47 17.2 12h-3.32V9.75c0-.95.46-1.87 1.95-1.87h1.51V4.92s-1.37-.23-2.68-.23c-2.74 0-4.53 1.66-4.53 4.67V12H7.08v3.47h3.05v8.38q1.87.3 3.74 0v-8.38z"
              />
            </g>
            <defs>
              <clipPath id="bandlab-facebook">
                <path fill="#fff" d="M0 0h24v24H0z" />
              </clipPath>
            </defs>
          </svg>
        </button>
        <button
          type="button"
          onClick={() => void handleOAuth("apple")}
          disabled={oauthPending !== null}
          aria-busy={oauthPending === "apple"}
          className="ds-icon-button ds-button-color-tertiary ds-icon-button-size-medium ds-icon-button-shape-pill disabled:opacity-60"
          aria-label={oauthPending === "apple" ? "Connecting to Apple" : "Continue with your Apple ID account"}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="ds-button-icon">
            <path
              fill="currentColor"
              d="M21.14 17.14q-.5 1.14-1.19 2.12a11 11 0 0 1-1.52 1.84q-.9.84-1.96.86-.75 0-1.8-.43a5 5 0 0 0-1.95-.43q-.93 0-2 .43-1.08.44-1.73.46-1 .04-2-.89-.64-.55-1.6-1.9a13 13 0 0 1-1.68-3.35q-.7-2.06-.7-3.99 0-2.2.95-3.8a5.6 5.6 0 0 1 4.7-2.8q.81 0 2.1.5 1.3.48 1.66.48.28 0 1.85-.58 1.47-.53 2.5-.44 2.78.22 4.16 2.2a4.6 4.6 0 0 0-2.45 4.2q.02 2.1 1.52 3.5a5 5 0 0 0 1.52 1zM16.89.44q0 1.65-1.2 3.08c-.97 1.13-2.13 1.78-3.4 1.68l-.03-.42c0-1.06.46-2.19 1.28-3.11q.6-.7 1.55-1.17.94-.45 1.78-.5z"
            />
          </svg>
        </button>
      </div>

      <div className="form-field-default">
        <button
          type="button"
          className="bandlab-auth-inline-button"
          onClick={() =>
            setNotice({
              text: "SoufLee & BandLab needs an account to continue. Log in above, or sign up below.",
              tone: "info",
            })
          }
        >
          Not now
        </button>
      </div>

      <div className="auth-footer-content">
        Don’t have an account? <Link href="/auth/sign-up">Sign up</Link>
      </div>
    </section>
  )
}
