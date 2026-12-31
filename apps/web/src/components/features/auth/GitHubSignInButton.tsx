"use client"

import { useFormStatus } from "react-dom"

import { buildButtonClassName } from "@/components/ui/button-class-name"
import { REDIRECT_PARAM } from "@/libs/sign-in-redirect"

/**
 * 「GitHub でログイン」のボタンを出す。押すと、端末のタイムゾーンを timezone に、ログインの後に戻るパス（redirectPath）を redirect に入れたフォームの値を action に送る。
 * className はフォームの外側の余白にだけ使う
 */
export function GitHubSignInButton({ action, className = "", redirectPath = null }: { action: (formData: FormData) => Promise<void>, className?: string, redirectPath?: string | null }) {
  return (
    <form
      action={async (formData) => {
        formData.set("timezone", Intl.DateTimeFormat().resolvedOptions().timeZone)
        await action(formData)
      }}
      className={className}
    >
      {redirectPath !== null && <input name={REDIRECT_PARAM} type="hidden" value={redirectPath} />}
      <SubmitButton />
    </form>
  )
}

/**
 * 「GitHub でログイン」の送信ボタンを、主要ボタンの見た目（640px 未満は幅いっぱい）で出す。フォームを送っている間は押せなくする
 */
function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button
      className={`${buildButtonClassName({ isBlock: true, isBusy: pending, size: "lg" })} sm:w-auto`}
      disabled={pending}
      type="submit"
    >
      <svg aria-hidden className="size-5" fill="currentColor" viewBox="0 0 16 16">
        <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
      </svg>
      GitHub でログイン
    </button>
  )
}
