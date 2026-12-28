import type { Metadata } from "next"
import { BandlabAuthShell } from "../bandlab-auth-shell"
import { ForgotPasswordForm } from "./forgot-password-form"

export const metadata: Metadata = {
  title: "Forgot password",
}

export default function ForgotPasswordPage() {
  return (
    <BandlabAuthShell state="passwordreset">
      <ForgotPasswordForm />
    </BandlabAuthShell>
  )
}
