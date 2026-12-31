import { BunnifyWordmark } from "@/components/brand/bunnify-wordmark"

/** Bunnify accounts page chrome used by every auth screen. */
export function BandlabAuthShell({
  state,
  children,
}: {
  state: "login" | "signup" | "passwordrenew" | "passwordreset"
  children: React.ReactNode
}) {
  return (
    <div className={`state-${state} bandlab-auth-page`} data-theme="light">
      <main>
        <div className="view-main">
          <div className="grid-block">
            <div className="grid-content content-main">
              <div className="adaptive-content" id="vue-component" data-v-app="">
                <div className="auth">
                  <div className="auth-logotype">
                    <span className="hidden justify-center sm:flex">
                      <BunnifyWordmark size="lg" />
                    </span>
                    <span className="flex justify-center sm:hidden">
                      <BunnifyWordmark size="md" />
                    </span>
                  </div>
                  {children}
                </div>
              </div>
            </div>
          </div>
        </div>
        <section>
          <div className="adaptive-content auth-footer row-gap-8">
            <p className="auth-footer-content">
              By continuing, you agree to Bunnify’s Terms of Use and Privacy Policy.
            </p>
            <p className="auth-footer-content">Protected by reCAPTCHA</p>
          </div>
        </section>
      </main>
    </div>
  )
}
