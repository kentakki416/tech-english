import Link from "next/link"
import type { ReactNode } from "react"

import { StreakIndicator } from "@/components/features/navigation/StreakIndicator"
import type { StreakRescueCount } from "@/components/features/streak/RescuePips"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { Panel } from "@/components/ui/Panel"
import { ProgressBar } from "@/components/ui/ProgressBar"
import type { WeeklyGoalSummary } from "@/features/home/home-state"
import { defineClassNames } from "@/libs/class-names"

/**
 * 値（dd）が名前と同じ行に入りきらないときは次の行へ回す。dd には ml-auto を付け、回った後も右に寄せる
 */
const ROW_CLASS = defineClassNames("flex min-h-14 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line py-1.5 text-sm")

/**
 * 主要ボタン（ボードの次の 1 マスのカード）は 1 つにするので、行の行き先は主要ボタンの色を使わず文字のリンクにする。押せる範囲は 44px の高さにし、
 * 左右の余白の分だけ外へ出して、文字の右端をほかの行の値とそろえる
 */
const ROW_LINK_CLASS = defineClassNames(`-mr-2 inline-flex min-h-11 shrink-0 items-center rounded-md px-2 font-medium text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg ${FOCUS_RING_CLASS}`)

type TodayPanelProps = {
  className?: string
  hasStudiedToday: boolean
  rescues: StreakRescueCount
  /**
   * 1024px 以上でだけ、見出しの下に出す
   */
  resumeNotice?: ReactNode
  streakDays: number
  vocabularyDueCount: number | null
  weeklyGoal: WeeklyGoalSummary | null
}

function TodayDetailRows({ vocabularyDueCount, weeklyGoal }: Pick<TodayPanelProps, "vocabularyDueCount" | "weeklyGoal">) {
  return (
    <>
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
            <dd className="ml-auto text-fg-muted">ありません</dd>
          )}
        </div>
      )}
    </>
  )
}

/**
 * 今日の記録（主要ボタンは持たない）。1024px 以上は右の列で全部の行を出し、ボードを送っても見えるよう張り付かせる。
 * 1024px 未満はボードの上に来るので、連続学習日数と読解の行だけを出し、週の目標と単語の復習は開閉にする
 * （同じ行を 2 か所に描き、見えない方は display: none で読み上げからも外れる）
 */
export function TodayPanel({
  className = "",
  hasStudiedToday,
  rescues,
  resumeNotice,
  streakDays,
  vocabularyDueCount,
  weeklyGoal,
}: TodayPanelProps) {
  return (
    <Panel aria-labelledby="today-panel-heading" className={`self-start lg:sticky lg:top-10 ${className}`}>
      <h2 className="text-base font-bold text-fg" id="today-panel-heading">今日の記録</h2>
      {resumeNotice && <div className="mt-3 hidden lg:block">{resumeNotice}</div>}

      <dl className="mt-3">
        <div className={ROW_CLASS}>
          <dt className="text-fg-muted">連続学習日数</dt>
          <dd className="ml-auto flex items-center gap-3">
            <StreakIndicator current={streakDays} hasStudiedToday={hasStudiedToday} rescues={rescues} />
            {rescues.max > 0 && <span aria-hidden className="text-xs text-fg-muted tabular-nums">救済 {rescues.available} / {rescues.max}</span>}
          </dd>
        </div>

        {/**
          * ボードに読解が無いので、記事を選びに行く入口をここに置く。畳んだときも出る行にし、ボードの文法の道とは別の「やれること」として並べる
          */}
        <div className={ROW_CLASS}>
          <dt className="text-fg-muted">読解</dt>
          <dd className="ml-auto flex items-center gap-2">
            <span className="text-xs text-fg-muted">好きな記事を選んで解く</span>
            <Link className={ROW_LINK_CLASS} href="/passages">記事を選ぶ</Link>
          </dd>
        </div>
      </dl>

      <dl className="hidden lg:block">
        <TodayDetailRows vocabularyDueCount={vocabularyDueCount} weeklyGoal={weeklyGoal} />
      </dl>

      <details className="group border-t border-line lg:hidden">
        <summary className={`flex min-h-11 cursor-pointer list-none items-center justify-between rounded-md text-sm text-fg-muted ${FOCUS_RING_CLASS} [&::-webkit-details-marker]:hidden`}>
          週の目標と単語の復習
          <svg aria-hidden className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </summary>
        <dl>
          <TodayDetailRows vocabularyDueCount={vocabularyDueCount} weeklyGoal={weeklyGoal} />
        </dl>
      </details>
    </Panel>
  )
}
