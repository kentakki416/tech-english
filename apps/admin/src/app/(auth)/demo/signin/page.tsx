import { Metadata } from "next"

import SignInForm from "@/components/demo/auth/SignInForm"

export const metadata: Metadata = {
  title: "Sign In",
}

/**
 * TailAdmin のデモのサインイン画面（SignInForm）を表示する
 */
export default function SignIn() {
  return <SignInForm />
}
