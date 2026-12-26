import type { Metadata } from "next"
import { AuthScreen } from "../auth-screen"
import { SignUpForm } from "./sign-up-form"

export const metadata: Metadata = { title: "Sign up" }

export default function SignUpPage() {
  return (
    <AuthScreen>
      <SignUpForm />
    </AuthScreen>
  )
}
