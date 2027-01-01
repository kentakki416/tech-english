import Link from "next/link"

import { QUESTION_TYPE_LABELS } from "@/components/features/passage/labels"
import { PassageInlineText } from "@/components/features/passage/PassageInlineText"
import { ButtonLink } from "@/components/ui/Button"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { InlineSeparator } from "@/components/ui/InlineSeparator"
import {
  buildMissedQuestionHref,
  buildMissedQuestionRetryHref,
  buildReadingSpeedBars,
  describeShownMissedQuestions,
  describeWeakestTag,
  type DetailedAnalytics,
  hasAnyReadingSpeed,
  type MissedQuestionItem,
} from "@/features/learning-record/detailed-analytics"
import { formatMonthSlashDay } from "@/libs/format"
import { removeInlineCodeMarks } from "@/libs/inline-code"

import { AccuracyBarList } from "./AccuracyBarList"

/**
 * 記録が無いときの案内の 1 行
 */
function EmptyNote({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 rounded-card border border-line bg-raised p-4 text-sm text-fg-muted">{children}</p>
}

/**
 * 技術タグごとの正答率を棒で並べ、正答率が一番低いタグがあれば文で添える。タグの付いた問題を解いていなければその案内を出す
 */
function TagAccuracySection({ analytics }: { analytics: DetailedAnalytics }) {
  const weakestTagNote = describeWeakestTag(analytics)
  return (
    <div>
      <h3 className="text-sm font-bold text-fg">技術タグ別の正答率</h3>
      {analytics.tag_accuracy.length === 0 ? (
        <EmptyNote>技術タグの付いた問題を解くと、タグごとの正答率がここに並びます。</EmptyNote>
      ) : (
        <>
          <div className="mt-3">
            <AccuracyBarList
              gridClassName="grid-cols-[minmax(0,6.5rem)_minmax(0,1fr)_2.5rem]"
              items={analytics.tag_accuracy.map(item => ({ accuracyPercent: item.accuracy_percent, key: String(item.tag_id), label: item.tag_name }))}
            />
          </div>
          {weakestTagNote !== null && <p className="mt-3 max-w-[40em] text-xs text-fg-faint">{weakestTagNote}</p>}
        </>
      )}
    </div>
  )
}

/**
 * 直近 12 週の週ごとの読む速さ（WPM）を黄緑の縦の棒で出す。今週の棒は濃く塗り、棒の上に WPM を出す。記録が 1 週も無ければ、その案内を出す
 */
function ReadingSpeedSection({ weeks }: { weeks: DetailedAnalytics["reading_speed_weeks"] }) {
  const bars = buildReadingSpeedBars(weeks)
  return (
    <div>
      <h3 className="text-sm font-bold text-fg">読む速さの推移</h3>
      {hasAnyReadingSpeed(weeks) ? (
        <>
          <ol aria-label="直近 12 週の読む速さ" className="mt-3 grid grid-cols-12 gap-1">
            {bars.map(bar => (
              <li key={bar.start} className="flex min-w-0 flex-col items-center">
                <span aria-hidden className={`h-4 text-[10px] tabular-nums ${bar.isThisWeek ? "font-bold text-fg" : "text-fg-muted"}`}>{bar.wordsPerMinute ?? ""}</span>
                <div aria-hidden className="mt-1 flex h-20 w-full items-end justify-center border-b border-line">
                  <span className={`w-full max-w-6 rounded-t-sm ${bar.isThisWeek ? "bg-primary" : "bg-primary/55"}`} style={{ height: `${bar.heightPercent}%` }} />
                </div>
                <span aria-hidden className={`mt-1 h-4 text-[10px] whitespace-nowrap ${bar.isThisWeek ? "font-bold text-fg" : "text-fg-faint"}`}>{bar.label}</span>
                <span className="sr-only">{bar.description}</span>
              </li>
            ))}
          </ol>
          <p className="mt-1 max-w-[40em] text-[11px] text-fg-faint">1 本が 1 週。数字は 1 分あたりに読んだ語数（WPM）で、初めて解き、設問に全部答えた問題の語数を、設問を解く時間も含めた時間で割っています（1 分に 1000 語を超えるものは除きます）。</p>
        </>
      ) : (
        <EmptyNote>初めての問題を解くと、週ごとの読む速さがここに並びます。</EmptyNote>
      )}
    </div>
  )
}

/**
 * 間違えたままの設問の 1 行。設問文（英語）と、問題の名前・設問の種類・答えた日を出す。isLinked なら、結果の画面でその設問の解説を開くリンクにし、
 * 問題が公開中なら、問題の画面へ移る「もう一度解く」を置く（640px 未満は答えた日の行の下、640px 以上は右）
 */
function MissedQuestionRow({ isLinked, item }: { isLinked: boolean, item: MissedQuestionItem }) {
  const content = (
    <>
      <span className="line-clamp-2 max-w-[70ch] text-sm text-fg" lang="en"><PassageInlineText text={item.prompt} /></span>
      <span className="mt-1 block text-xs text-fg-muted">
        <span lang="en"><PassageInlineText text={item.passage_title} /></span>
        <InlineSeparator size="xs" />
        {QUESTION_TYPE_LABELS[item.question_type]}
        <InlineSeparator size="xs" />
        {formatMonthSlashDay(item.study_date)}
      </span>
    </>
  )
  if (!isLinked) return <div className="px-3 py-2.5">{content}</div>
  const retryHref = buildMissedQuestionRetryHref(item)
  return (
    <div className="flex flex-col rounded-md hover:bg-raised sm:flex-row sm:items-center sm:gap-2 sm:pr-3">
      <Link className={`block min-w-0 flex-1 rounded-md px-3 py-2.5 ${FOCUS_RING_CLASS}`} href={buildMissedQuestionHref(item)}>
        {content}
      </Link>
      {/* ボタンの下の外側の余白はボタンの厚みに使っているので、行の端との余白は包む要素に持たせる */}
      {retryHref !== null && (
        <div className="px-3 pb-3 sm:shrink-0 sm:p-0">
          <ButtonLink aria-label={`${removeInlineCodeMarks(item.passage_title)} をもう一度解く`} href={retryHref} size="sm" variant="secondary">もう一度解く</ButtonLink>
        </div>
      )}
    </div>
  )
}

/**
 * 間違えたままの設問を新しい順に並べ、全部の数を見出しの行に出す。一部だけ出しているときはそのことを添える。無ければその案内を出す
 */
function MissedQuestionsSection({ analytics, isLinked }: { analytics: DetailedAnalytics, isLinked: boolean }) {
  const shownNote = describeShownMissedQuestions({ shownCount: analytics.missed_questions.length, totalCount: analytics.missed_question_count })
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-sm font-bold text-fg">間違えたままの設問</h3>
        {analytics.missed_question_count > 0 && <p className="text-xs text-fg-muted tabular-nums">全部で {analytics.missed_question_count} 問</p>}
      </div>
      {analytics.missed_questions.length === 0 ? (
        <EmptyNote>間違えたままの設問はありません。解き直して正解した設問は、ここから外れます。</EmptyNote>
      ) : (
        <>
          <p className="mt-1 max-w-[40em] text-xs text-fg-faint">最後に答えたときに間違えた設問です。押すと、結果の画面でその設問の解説を開きます。「もう一度解く」から解き直して正解すると、ここから外れます。</p>
          <ul className="mt-2 divide-y divide-line rounded-card border border-line bg-surface">
            {analytics.missed_questions.map(item => (
              <li key={`${item.attempt_id}-${item.question_id}`}>
                <MissedQuestionRow isLinked={isLinked} item={item} />
              </li>
            ))}
          </ul>
          {shownNote !== null && <p className="mt-2 max-w-[40em] text-xs text-fg-faint">{shownNote}</p>}
        </>
      )}
    </div>
  )
}

/**
 * 詳しい分析の Pro の中身（技術タグ別の正答率・読む速さの推移・間違えたままの設問）を出す。isLinked が false（ぼかした見本）なら、設問の行をリンクにしない
 */
export function DetailedAnalyticsBody({ analytics, isLinked }: { analytics: DetailedAnalytics, isLinked: boolean }) {
  return (
    <div className="@container space-y-8">
      {/*
        * 2 列にするかは画面の幅ではなく区画の幅で決める。区画が 672px 未満で 2 列にすると、読む速さの棒が細くなって 3 桁の数字が隣と重なる
        * （広いサイドバーと右の列が並ぶ 1024px など）
        */}
      <div className="grid gap-8 @2xl:grid-cols-2">
        <TagAccuracySection analytics={analytics} />
        <ReadingSpeedSection weeks={analytics.reading_speed_weeks} />
      </div>
      <MissedQuestionsSection analytics={analytics} isLinked={isLinked} />
    </div>
  )
}
