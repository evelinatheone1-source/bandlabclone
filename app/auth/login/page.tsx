import type { Metadata } from "next"
import "./../bandlab-accounts.css"
import "./../bandlab-login.css"
import { LoginForm } from "./login-form"

export const metadata: Metadata = {
  title: { absolute: "BandLab" },
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/"

  return (
    <div className="state-login bandlab-auth-page" data-theme="light">
      <main>
        <div className="view-main">
          <div className="grid-block">
            <div className="grid-content content-main">
              <div className="adaptive-content" id="vue-component" data-v-app="">
                <div className="auth">
                  <div className="auth-logotype">
                    <svg width="124.6" height="28" viewBox="0 0 178 40" aria-label="BandLab" role="img" fill="none">
                      <path
                        fill="var(--bandlab-logotype-logo-color)"
                        d="M14.5 27.4c-2.1 0-3.4-1.2-3.4-3 0-2.3 2.5-4.4 5.1-5L10 4h10.9l2 3.9h-7.7l4.6 11c.4 1 .6 1.9.6 2.9 0 3.2-3.3 5.7-6 5.7Zm11.3-15.3 4.7 8.2a12 12 0 0 1 1.5 5.4c0 6-4.7 10.3-11.4 10.3h-9.2C4.7 36 0 31.7 0 25.7c0-1.9.6-3.7 1.5-5.4l4.7-8.2h4.5L5 21.8a8 8 0 0 0-1 3.8c0 3.8 2.5 6.5 7.5 6.5h8.8c5 0 7.6-2.7 7.6-6.5a8 8 0 0 0-1.1-3.8L21.3 12h4.5Z"
                      />
                      <path
                        fill="var(--bandlab-logotype-type-color)"
                        d="M50.9 8.2c4.3 0 7.4 2.4 7.4 6.4a5 5 0 0 1-2.8 4.7 5.8 5.8 0 0 1 4.3 5.8c0 4.3-3.3 6.9-8.3 6.9h-8.7V8.2h8Zm-4.1 20.3h4.5c2.6 0 4.3-1.3 4.3-3.6 0-2.2-1.7-3.5-4.4-3.5h-4.4v7Zm0-10.5h3.8c2.2 0 3.7-1.1 3.7-3.2s-1.5-3.1-3.7-3.1h-3.8zm32.7-2.7V32h-3.8v-2.4a6.9 6.9 0 0 1-5.7 2.8c-4.6 0-8.1-3.8-8.1-8.7s3.5-8.8 8.1-8.8c2.3 0 4.4 1 5.7 2.7v-2.3zm-13.7 8.4c0 2.9 2.2 5.1 5 5.1s5-2.2 5-5.1-2.1-5.2-5-5.2-5 2.3-5 5.2M87.4 32h-4V15.3h4v2.2a5.8 5.8 0 0 1 5-2.6c4.1 0 6.5 2.7 6.5 7V32H95v-9.3c0-2.6-1.3-4.1-3.7-4.1s-4 1.8-4 4.6V32Zm28.2-2.4a7 7 0 0 1-5.6 2.8c-4.6 0-8.1-3.8-8.1-8.7 0-5 3.5-8.8 8-8.8 2.4 0 4.5 1 5.7 2.7V8.2h4V32h-4zm-9.8-6a5 5 0 1 0 10 .1c0-2.9-2.2-5.2-5-5.2s-5 2.3-5 5.2Zm22.4-15.4v20h9V32H124V8.2h4Zm27.3 7.1V32h-3.8v-2.4a6.9 6.9 0 0 1-5.7 2.8c-4.6 0-8.1-3.8-8.1-8.7s3.5-8.8 8.1-8.8c2.3 0 4.5 1 5.7 2.7v-2.3zm-13.7 8.4c0 2.9 2.2 5.1 5 5.1s5-2.2 5-5.1-2.1-5.2-5-5.2-5 2.3-5 5.2m17.6 8.3V8.2h4v9.5A7 7 0 0 1 169 15c4.6 0 8.1 3.8 8.1 8.8 0 4.9-3.5 8.7-8 8.7a6.9 6.9 0 0 1-5.7-2.7V32zm3.8-8.3c0 2.9 2.2 5.1 5 5.1s5-2.2 5-5.1-2.2-5.2-5-5.2-5 2.3-5 5.2"
                      />
                    </svg>
                  </div>
                  <LoginForm next={safeNext} />
                </div>
              </div>
            </div>
          </div>
        </div>
        <section>
          <div className="adaptive-content auth-footer row-gap-8">
            <p className="auth-footer-content">
              By continuing, you agree to BandLab’s <br />
              <a href="https://bandlabtechnologies.com/policies/bandlab-terms-of-use/" target="_blank" rel="noreferrer">
                Terms of Use
              </a>{" "}
              and{" "}
              <a href="https://bandlabtechnologies.com/policies/bandlab-privacy-policy/" target="_blank" rel="noreferrer">
                Privacy Policy
              </a>
            </p>
            <p className="auth-footer-content">Protected by reCAPTCHA</p>
          </div>
        </section>
      </main>
    </div>
  )
}
