"use client"

import dynamic from "next/dynamic"

/**
 * 読解の見本は 1 画面目の外にあるので、サーバーで描かず、画面を描いた後にブラウザで読む。
 * 見本の英文の書体と JS（本文の表示・単語のカード）を、最初の描画の前に読ませないため
 */
const SignInDemo = dynamic(async () => import("@/components/features/auth/SignInDemo").then(module => module.SignInDemo), {
  loading: () => <div className="h-[420px] rounded-xl border border-line bg-surface" />,
  ssr: false,
})

/**
 * 読解の見本（英文を解く画面の見本）を、画面を描いた後に読み込んで出す。読み込むまでは空の枠を出す。className は外側の余白にだけ使う
 */
export function LandingReadingDemo({ className = "" }: { className?: string }) {
  return (
    <div className={className}>
      <SignInDemo />
    </div>
  )
}
