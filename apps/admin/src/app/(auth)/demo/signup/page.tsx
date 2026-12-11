import { Metadata } from "next"

import SignUpForm from "@/components/demo/auth/SignUpForm"

export const metadata: Metadata = {
  title: "Sign Up",
}

/**
 * TailAdmin のデモの登録画面（SignUpForm）を表示する
 */
export default function SignUp() {
  return <SignUpForm />
}
