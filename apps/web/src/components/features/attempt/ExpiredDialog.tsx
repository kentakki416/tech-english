import { useEffect, useRef } from "react"

import type { AttemptPassage } from "@repo/api-schema"

import { ButtonLink } from "@/components/ui/Button"
import { Dialog } from "@/components/ui/Dialog"
import { buildExpiredAttemptGuide } from "@/features/attempt/attempt-retry"

/**
 * 解答中に期限が切れたことを知らせるダイアログ。次の行き先（問題を開く・ほかの問題を選ぶ）のリンクを表示し、開いたらそのリンクにフォーカスを移す
 */
export function ExpiredDialog({ passage }: { passage: Pick<AttemptPassage, "id" | "is_published"> }) {
  const guide = buildExpiredAttemptGuide(passage)
  const nextLinkRef = useRef<HTMLAnchorElement>(null)

  /**
   * React の autoFocus はリンクにはフォーカスを移さない。背面は inert なので、移さないとフォーカスが body に残る
   */
  useEffect(() => {
    nextLinkRef.current?.focus()
  }, [])

  return (
    <Dialog labelledBy="expired-title">
      <h2 className="text-lg font-semibold text-fg" id="expired-title">この挑戦は期限切れになりました</h2>
      <p className="mt-2 text-sm leading-relaxed text-fg-muted [word-break:auto-phrase]">{guide.message}</p>
      {/**
        * この挑戦はもう提出できないので閉じるボタンは置かない
        */}
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {guide.canRetry && <ButtonLink href="/passages" variant="secondary">読解の一覧に戻る</ButtonLink>}
        <ButtonLink ref={nextLinkRef} href={guide.nextHref}>{guide.nextLabel}</ButtonLink>
      </div>
    </Dialog>
  )
}
