"use client"

import { NAV_ICON_PATHS } from "@/components/features/navigation/nav-icon-paths"
import { PassageInlineText } from "@/components/features/passage/PassageInlineText"
import { ButtonLink } from "@/components/ui/Button"
import { readAttemptProgress } from "@/features/attempt/attempt-progress"
import type { ResumeNoticeContent } from "@/features/home/home-state"
import { defineClassNames } from "@/libs/class-names"
import { useIsClient } from "@/libs/use-is-client"

export type ResumeAttemptNoticeVariant = "card-footer" | "panel"

const VARIANT_CLASS: Record<ResumeAttemptNoticeVariant, string> = defineClassNames({
  "card-footer": "rounded-b-card border-t border-line-strong bg-canvas/35 px-5 py-3",
  "panel": "flex items-start gap-3 rounded-[14px] border border-line-strong px-3 py-3",
})

/**
 * 期限のある挑戦中の読解の知らせ。題・期限までの残り・回答の数を出し、「続きを解く」でその挑戦の画面へ移る。
 * 回答の数は端末に保存した途中経過から hydration の後に読み、保存が無い（別の端末で始めた）ときは出さない
 */
export function ResumeAttemptNotice({ notice, variant }: { notice: ResumeNoticeContent, variant: ResumeAttemptNoticeVariant }) {
  const isClient = useIsClient()
  const attemptProgress = isClient ? readAttemptProgress(notice.attemptId) : null

  return (
    <section aria-label="挑戦中の読解" className={VARIANT_CLASS[variant]}>
      {variant === "panel" && (
        <svg aria-hidden className="mt-0.5 size-5 shrink-0 text-fg-muted" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
          <path d={NAV_ICON_PATHS.passages} />
        </svg>
      )}
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline justify-between gap-2">
          <span className="font-display text-[10px] font-extrabold text-fg-muted">挑戦中の読解</span>
          <span className={`text-[11px] ${notice.isUrgent ? "text-warning" : "text-fg-muted"}`}>{notice.deadline}</span>
        </p>
        <p className="mt-0.5 truncate text-xs font-bold text-fg"><PassageInlineText text={notice.title} /></p>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          {attemptProgress && (
            <span className="text-[11px] text-fg-muted tabular-nums">回答 {Object.keys(attemptProgress.answers).length} / {notice.questionCount}</span>
          )}
          {/* 主要ボタン（ボードの次の文法のマス）を 1 つに保つため、ボタンは副にする */}
          <ButtonLink className="ml-auto" href={notice.href} size="sm" variant="secondary">続きを解く</ButtonLink>
        </div>
      </div>
    </section>
  )
}
