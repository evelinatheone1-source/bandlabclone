import { SoufleeWordmark } from "@/components/brand/souflee-wordmark"
import { ChristmasScene } from "@/components/christmas/christmas-scene"

/** BandLab accounts page chrome used by every auth screen, with the SoufLee & BandLab lockup. */
export function BandlabAuthShell({
  state,
  children,
}: {
  state: "login" | "signup" | "passwordrenew" | "passwordreset"
  children: React.ReactNode
}) {
  return (
    <div className={`state-${state} bandlab-auth-page`} data-theme="light">
      <ChristmasScene />
      <main>
        <div className="view-main">
          <div className="grid-block">
            <div className="grid-content content-main">
              <div className="adaptive-content" id="vue-component" data-v-app="">
                <div className="auth">
                  <div className="auth-logotype">
                    <span className="hidden justify-center sm:flex">
                      <SoufleeWordmark size="lg" />
                    </span>
                    <span className="flex justify-center sm:hidden">
                      <SoufleeWordmark size="md" />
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
              By continuing, you agree to SoufLee &amp; BandLab’s <br />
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
