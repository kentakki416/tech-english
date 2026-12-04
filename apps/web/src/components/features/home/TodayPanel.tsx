import Link from "next/link"

import { StreakIndicator } from "@/components/features/navigation/StreakIndicator"
import { ButtonLink } from "@/components/ui/Button"
import { Panel } from "@/components/ui/Panel"
import { ProgressBar } from "@/components/ui/ProgressBar"
import type { HomePrimaryAction, ResumableAttempt, WeeklyGoalSummary } from "@/features/home/home-state"
import { defineClassNames } from "@/libs/class-names"

/**
 * 値（dd）が名前と同じ行に入りきらないときは次の行へ回す。dd には ml-auto を付け、回った後も右に寄せる
 */
const ROW_CLASS = defineClassNames("flex min-h-14 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line py-1.5 text-sm")

/**
 * 主要ボタンは 1 つにするので、補足の行き先は主要ボタンの色を使わず文字のリンクにする。押せる範囲は 44px の高さにし、
 * 左右の余白の分だけ外へ出して、文字の右端をほかの行の値とそろえる
 */
const ROW_LINK_CLASS = defineClassNames("-mr-2 inline-flex min-h-11 shrink-0 items-center rounded-md px-2 font-medium text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus")

type TodayPanelProps = {
  className?: string
  hasStudiedToday: boolean
  primaryAction: HomePrimaryAction
  resumable: ResumableAttempt | null
  streakDays: number
  vocabularyDueCount: number | null
  weeklyGoal: WeeklyGoalSummary | null
}

export function TodayPanel({
  className = "",
  hasStudiedToday,
  primaryAction,
  resumable,
  streakDays,
  vocabularyDueCount,
  weeklyGoal,
}: TodayPanelProps) {
  return (
    <Panel as="aside" className={`self-start ${className}`}>
      <h2 className="text-lg font-bold text-fg">{primaryAction.heading}</h2>
      <ButtonLink isBlock className="mt-4" href={primaryAction.href} size="lg">{primaryAction.label}</ButtonLink>
      <p className="mt-2 text-center text-xs text-fg-muted">{primaryAction.caption}</p>

      <dl className="mt-4">
        <div className={ROW_CLASS}>
          <dt className="text-fg-muted">連続学習日数</dt>
          <dd className="ml-auto"><StreakIndicator current={streakDays} hasStudiedToday={hasStudiedToday} /></dd>
        </div>

        <div className={ROW_CLASS}>
          <dt className="text-fg-muted">週の目標</dt>
          {weeklyGoal ? (
            <dd className="ml-auto flex min-w-36 flex-1 items-center gap-3">
              <ProgressBar className="flex-1" label="週の目標の進み" size="sm" value={weeklyGoal.progress / Math.max(weeklyGoal.target, 1)} />
              <span className="shrink-0 text-fg tabular-nums">{weeklyGoal.progress} / {weeklyGoal.target} {weeklyGoal.unit}</span>
            </dd>
          ) : (
            <dd className="ml-auto flex items-center gap-2">
              <span className="text-fg-muted">まだありません</span>
              <Link className={ROW_LINK_CLASS} href="/settings">目標を決める</Link>
            </dd>
          )}
        </div>

        {vocabularyDueCount !== null && (
          <div className={ROW_CLASS}>
            <dt className="text-fg-muted">今日の単語の復習</dt>
            {vocabularyDueCount > 0 ? (
              <dd className="ml-auto flex items-center gap-2">
                <span className="text-fg tabular-nums">{vocabularyDueCount} 枚</span>
                <Link className={ROW_LINK_CLASS} href="/vocabulary">復習する</Link>
              </dd>
            ) : (
              <dd className="ml-auto text-fg-muted">今日の復習はありません</dd>
            )}
          </div>
        )}

        {resumable && (
          <div className={ROW_CLASS}>
            <dt className="text-fg-muted">挑戦中の問題</dt>
            {/**
              * 英文の題は長いので名前と同じ行に並べず、次の行の幅いっぱいに置いて題の切れる所を少なくする
              */}
            <dd className="flex w-full min-w-0 items-center justify-between gap-2">
              <span className="truncate font-reading text-fg">{resumable.title}</span>
              <Link className={ROW_LINK_CLASS} href={`/attempts/${resumable.attemptId}`}>再開する</Link>
            </dd>
          </div>
        )}
      </dl>
    </Panel>
  )
}
