import Link from "next/link"

import type { ExpiredAttempt } from "@repo/api-schema"

import { PassageInlineText } from "@/components/features/passage/PassageInlineText"
import { ButtonLink } from "@/components/ui/Button"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { buildExpiredAttemptGuide } from "@/features/attempt/attempt-retry"

/**
 * 期限が切れた挑戦の画面に、期限切れの知らせと次の行き先（問題が公開中なら問題を開く、公開を終えていれば読解の一覧）へのボタンを表示する
 */
export function ExpiredAttemptNotice({ attempt }: { attempt: ExpiredAttempt }) {
  const guide = buildExpiredAttemptGuide(attempt.passage)
  return (
    <main className="mx-auto max-w-xl px-4 py-10 sm:py-16">
      <Link className={`inline-flex text-sm text-fg-muted hover:text-fg ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS}`} href="/passages">読解の一覧に戻る</Link>
      <div className="mt-6 rounded-xl border border-line bg-surface px-6 py-7 sm:px-8 sm:py-8">
        <p className="font-reading text-[17px] leading-snug text-fg-muted"><PassageInlineText canHangAfter text={attempt.passage.title} /></p>
        <h1 className="mt-3 text-xl font-semibold text-fg">この挑戦は期限切れです</h1>
        <p className="mt-2 text-sm leading-relaxed text-fg-muted [word-break:auto-phrase]">{guide.message}</p>
        <ButtonLink isBlock className="mt-6" href={guide.nextHref} size="lg">{guide.nextLabel}</ButtonLink>
      </div>
    </main>
  )
}
