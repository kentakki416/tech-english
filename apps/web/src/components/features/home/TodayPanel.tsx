import Link from "next/link"
import type { ReactNode } from "react"

import { StudyPlanPrompt } from "@/components/features/learning-record/StudyPlanPrompt"
import { WeeklyPlanStrip } from "@/components/features/learning-record/WeeklyPlanStrip"
import { PathTileIcon } from "@/components/features/path/PathTileIcon"
import type { StreakRescueCount } from "@/components/features/streak/RescuePips"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { Panel } from "@/components/ui/Panel"
import { ProgressBar } from "@/components/ui/ProgressBar"
import { describeTodayDetailsLabel, type WeeklyGoalSummary } from "@/features/home/home-state"
import { findTodayPlanDay, type WeeklyPlan } from "@/features/learning-record/weekly-plan"
import type { StreakRescueRule } from "@/features/streak/streak-rescue"
import type { WeeklyMission } from "@/features/weekly-mission/weekly-mission"
import { defineClassNames } from "@/libs/class-names"

import { TodayStreakValue } from "./TodayStreakValue"
import { TodayTarget } from "./TodayTarget"
import { WeeklyMissionValue } from "./WeeklyMissionValue"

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
  rescues: StreakRescueCount & StreakRescueRule
  /**
   * 1024px 以上でだけ、見出しの下に出す
   */
  resumeNotice?: ReactNode
  streakDays: number
  /**
   * 予定を決めるカードの行き先
   */
  studyPlanSetupHref: string
  /**
   * ユーザーのタイムゾーンでの今日（`YYYY-MM-DD`）
   */
  today: string
  vocabularyDueCount: number | null
  weeklyGoal: WeeklyGoalSummary | null
  /**
   * 予定も今週の課題も無ければ null
   */
  weeklyMission: WeeklyMission | null
  /**
   * 予定が無ければ null
   */
  weeklyPlan: WeeklyPlan | null
}

/**
 * 週の目標の行（進みのバーと数）・今週の予定の行（7 日のマス）・今週のミッションの行（札と課題ごとの進み）と、今日の単語の復習の行（枚数と単語帳へのリンク。0 枚なら無いこと）を出す。
 * 予定が無ければ週の目標と今週の予定の行を出さず（予定を決めるカードが代わりに出る）、ミッションが無ければその行を出さず、復習の枚数が取れなかった（null）ときは単語の復習の行を出さない
 */
function TodayDetailRows({
  rescues,
  today,
  vocabularyDueCount,
  weeklyGoal,
  weeklyMission,
  weeklyPlan,
}: Pick<TodayPanelProps, "rescues" | "today" | "vocabularyDueCount" | "weeklyGoal" | "weeklyMission" | "weeklyPlan">) {
  return (
    <>
      {weeklyGoal && (
        <div className={ROW_CLASS}>
          <dt className="text-fg-muted">週の目標</dt>
          <dd className="ml-auto flex min-w-36 flex-1 items-center gap-3">
            <ProgressBar className="flex-1" goal={{ icon: <PathTileIcon name="star" /> }} label="週の目標の進み" size="sm" value={weeklyGoal.progress / Math.max(weeklyGoal.target, 1)} />
            <span className="shrink-0 text-fg tabular-nums">{weeklyGoal.progress} / {weeklyGoal.target} {weeklyGoal.unit}</span>
          </dd>
        </div>
      )}

      {weeklyPlan && (
        <div className={ROW_CLASS}>
          <dt className="text-fg-muted">今週の予定</dt>
          <dd className="ml-auto"><WeeklyPlanStrip plan={weeklyPlan} today={today} /></dd>
        </div>
      )}

      {weeklyMission && (
        <div className={ROW_CLASS}>
          <dt className="text-fg-muted">今週のミッション</dt>
          <WeeklyMissionValue mission={weeklyMission} rescues={rescues} />
        </div>
      )}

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
 * 今日の記録の区画（主要ボタンは持たない）。連続学習日数・読解の一覧への入口・今日の目安・週の目標・今週の予定・今週のミッション・今日の単語の復習の行を出す。
 * 予定が無ければ、今日の目安の代わりに予定を決めるカードを出す。1024px 以上は全部の行を出して張り付き、1024px 未満は週の目標から下を開閉の中に入れる
 */
export function TodayPanel({
  className = "",
  hasStudiedToday,
  rescues,
  resumeNotice,
  streakDays,
  studyPlanSetupHref,
  today,
  vocabularyDueCount,
  weeklyGoal,
  weeklyMission,
  weeklyPlan,
}: TodayPanelProps) {
  const todayPlanDay = weeklyPlan && findTodayPlanDay(weeklyPlan, today)
  const detailsLabel = describeTodayDetailsLabel({ hasMission: weeklyMission !== null, hasPlan: weeklyPlan !== null })
  const detailRows = (
    <TodayDetailRows
      rescues={rescues}
      today={today}
      vocabularyDueCount={vocabularyDueCount}
      weeklyGoal={weeklyGoal}
      weeklyMission={weeklyMission}
      weeklyPlan={weeklyPlan}
    />
  )

  /**
   * 1024px 以上は右の列に置くので、ボードを送っても見えるよう張り付かせる。画面より高くなると下の行に届かないので、
   * 画面の高さから top-10 の分と、下の札の厚みが画面に残る分（8px）を引いた高さで止め、収まらない分はパネルの中で送る
   */
  return (
    <Panel aria-labelledby="today-panel-heading" className={`self-start lg:sticky lg:top-10 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto ${className}`} variant="slab">
      <h2 className="text-base font-bold text-fg" id="today-panel-heading">今日の記録</h2>
      {resumeNotice && <div className="mt-3 hidden lg:block">{resumeNotice}</div>}

      <dl className="mt-3">
        <div className={ROW_CLASS}>
          <dt className="text-fg-muted">連続学習日数</dt>
          <TodayStreakValue current={streakDays} hasStudiedToday={hasStudiedToday} rescues={rescues} />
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

        {weeklyPlan && todayPlanDay && (
          <div className={ROW_CLASS}>
            <dt className="text-fg-muted">今日の目安</dt>
            <TodayTarget dailyMinutes={weeklyPlan.daily_minutes} day={todayPlanDay} />
          </div>
        )}
      </dl>

      {/**
        * 初回の設定を閉じた人も、ホームに来れば予定を決められるようにする。畳んだときも出す
        */}
      {weeklyPlan === null && (
        <div className="mt-3">
          <StudyPlanPrompt isCompact HeadingTag="h3" href={studyPlanSetupHref} />
        </div>
      )}

      {/**
        * 1024px 未満はボードの上に来るので、週の目標から下の行は開閉に入れる。
        * 同じ行を 2 か所に描き、見えない方は display: none で読み上げからも外れる
        */}
      <dl className="hidden lg:block">{detailRows}</dl>

      {(weeklyPlan !== null || weeklyMission !== null || vocabularyDueCount !== null) && (
        <details className="group border-t border-line lg:hidden">
          <summary className={`flex min-h-11 cursor-pointer list-none items-center justify-between rounded-md text-sm text-fg-muted ${FOCUS_RING_CLASS} [&::-webkit-details-marker]:hidden`}>
            {detailsLabel}
            <svg aria-hidden className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </summary>
          <dl>{detailRows}</dl>
        </details>
      )}
    </Panel>
  )
}
