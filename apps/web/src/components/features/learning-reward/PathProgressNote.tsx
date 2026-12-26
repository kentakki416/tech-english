import type { CompletedPathTile } from "@repo/api-schema"

import { describeCompletedTiles } from "@/features/learning-reward/path-progress"

/**
 * 問題を解いて埋まったボードのマスを、見出しと詳しい文で知らせる（ユニットを終えたらユニットの完了を、章末テストで合格の印がまだならそのことを出す）。
 * 埋まったマスが無ければ何も出さない
 */
export function PathProgressNote({ completedTiles, isTestPassed }: { completedTiles: readonly CompletedPathTile[], isTestPassed?: boolean }) {
  const tileNote = describeCompletedTiles(completedTiles, { isTestPassed })
  if (tileNote === null) return null

  return (
    <div className="flex items-start gap-3 rounded-card border border-primary/35 bg-primary/8 px-4 py-3 text-left">
      <span aria-hidden className="mt-0.5 grid h-7 w-8 shrink-0 place-items-center rounded-[9px] bg-primary text-xs font-black text-on-primary shadow-[0_3px_0_var(--color-primary-deep)]">✓</span>
      <div>
        <h3 className="text-sm font-semibold text-fg">{tileNote.heading}</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-fg-muted [word-break:auto-phrase]">{tileNote.detail}</p>
      </div>
    </div>
  )
}
