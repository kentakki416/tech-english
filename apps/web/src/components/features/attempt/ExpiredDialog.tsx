import type { AttemptPassage } from "@repo/api-schema"

import { ButtonLink } from "@/components/ui/Button"
import { Dialog } from "@/components/ui/Dialog"

/**
 * この挑戦はもう提出できないので閉じるボタンは置かず、問題の開始確認から新しく始めてもらう
 */
export function ExpiredDialog({ passage }: { passage: Pick<AttemptPassage, "id" | "is_published"> }) {
  return (
    <Dialog labelledBy="expired-title">
      <h2 className="text-lg font-semibold text-fg" id="expired-title">この挑戦は期限切れになりました</h2>
      <p className="mt-2 text-sm leading-relaxed text-fg-muted">
        開始から 24 時間が過ぎたため、この挑戦は提出できません。問題を開くと、新しく挑戦できます。
      </p>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <ButtonLink href="/passages" variant="secondary">問題一覧に戻る</ButtonLink>
        <ButtonLink autoFocus href={`/passages/${passage.id}`}>問題を開く</ButtonLink>
      </div>
    </Dialog>
  )
}
