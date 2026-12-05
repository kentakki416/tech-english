import Link from "next/link"

import type { ExpiredAttempt } from "@repo/api-schema"

import { ButtonLink } from "@/components/ui/Button"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"

/**
 * 期限切れ（開始から 24 時間たって提出されなかった）の挑戦。学習記録には数えず、開始確認から新しく始めてもらう
 */
export function ExpiredAttemptNotice({ attempt }: { attempt: ExpiredAttempt }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-10 sm:py-16">
      <Link className={`inline-flex text-sm text-fg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${TAP_TARGET_CLASS}`} href="/passages">問題一覧に戻る</Link>
      <div className="mt-6 rounded-xl border border-line bg-surface px-6 py-7 sm:px-8 sm:py-8">
        <p className="font-reading text-[17px] leading-snug text-fg-muted">{attempt.passage.title}</p>
        <h1 className="mt-3 text-xl font-semibold text-fg">この挑戦は期限切れです</h1>
        <p className="mt-2 text-sm leading-relaxed text-fg-muted">
          開始から 24 時間が過ぎたため、この挑戦は提出できません。問題を開くと、新しく挑戦できます。
        </p>
        <ButtonLink isBlock className="mt-6" href={`/passages/${attempt.passage.id}`} size="lg">問題を開く</ButtonLink>
      </div>
    </main>
  )
}
