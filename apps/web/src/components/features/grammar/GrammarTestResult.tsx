"use client"

import type { GetGrammarTestResponse, SubmitGrammarTestResponse } from "@repo/api-schema"

import { AFTER_STATS_DELAY_MS, CompletionHero } from "@/components/features/learning-reward/CompletionHero"
import { CompletionStatCard, CompletionStats } from "@/components/features/learning-reward/CompletionStats"
import { PathProgressNote } from "@/components/features/learning-reward/PathProgressNote"
import { BottomActionBar } from "@/components/features/navigation/BottomActionBar"
import { Button, ButtonLink } from "@/components/ui/Button"
import { findLongestCorrectStreak, shouldShowCorrectStreak } from "@/features/grammar/correct-streak"
import {
  describeNextChapterUp,
  formatTestRate,
  type GrammarTestChapter,
  isNewGrammarTestBest,
  resolveGrammarTestReaction,
  resolveTestResultActions,
} from "@/features/grammar/test-flow"
import type { ResultLink } from "@/features/learning-reward/path-progress"
import { summarizeStreakRewards } from "@/features/streak/streak-rewards"
import { describeXpBreakdownSummary } from "@/features/xp/xp-labels"

import { GrammarTestResultList } from "./GrammarTestResultList"

/**
 * 章末テストの採点の直後の結果。完了の区画（ルミ・正解の数・得た XP・時間。問題の順で続けて正解した数のいちばん長いものが出し始める数に届いていれば「最長 N 問連続で正解」の行）・主要ボタン・問題ごとの結果を出し、「もう一度受ける」で onRetake を呼ぶ。
 * 合格の印（✓ 合格・合格の印はまだです・マスの文）は最高点の合格で、ルミ・チャイム・間違えた問題の案内はこの回の合格で決める（受け直して下回っても印は消えない）
 */
export function GrammarTestResult({
  activeSeconds,
  chapter,
  chapterHref,
  choiceOrders,
  nextChapter,
  nextChapterUp,
  previousBestCorrectCount,
  result,
  test,
  xpTotal,
  onRetake,
}: {
  activeSeconds: number
  chapter: GrammarTestChapter
  chapterHref: string
  choiceOrders: ReadonlyMap<string, readonly number[]>
  nextChapter: ResultLink | null
  nextChapterUp: GrammarTestChapter | null
  /**
   * この回を受ける前の最高点（初めてなら null）
   */
  previousBestCorrectCount: number | null
  result: SubmitGrammarTestResponse
  test: GetGrammarTestResponse
  /**
   * この回を受ける前の XP の累計（取れなかったら null で、累計を出さない）
   */
  xpTotal: number | null
  onRetake: () => void
}) {
  const score = { correctCount: result.correct_count, exerciseCount: result.exercise_count }
  const reaction = resolveGrammarTestReaction({ ...score, chapter, isPassed: result.is_passed })
  const actions = resolveTestResultActions({ chapterHref, nextChapter, rewards: result.rewards })
  const isNewBest = isNewGrammarTestBest({ correctCount: result.correct_count, previousBestCorrectCount })
  const unitXp = result.rewards.xp.breakdown.find(item => item.kind === "unit_completed")
  const wrongItems = result.results.filter(item => !item.result.is_correct)
  const longestCorrectStreak = findLongestCorrectStreak(result.results.map(item => item.result.is_correct))
  const nextChapterUpText = describeNextChapterUp(nextChapterUp)
  const secondaryLinks = actions.secondary.map(link => (
    <ButtonLink key={link.href} href={link.href} size="md" variant="ghost">{link.label}</ButtonLink>
  ))

  /**
   * 最初に間違えた問題の結果までスクロールし、その開閉の見出し（summary）にフォーカスを移す。間違えた問題が無ければ何もしない
   */
  const scrollToFirstWrongAnswer = () => {
    const firstWrongItem = wrongItems[0]
    if (!firstWrongItem) return
    const target = document.getElementById(`test-result-${firstWrongItem.exercise_key}`)
    target?.scrollIntoView({ block: "start" })
    target?.querySelector("summary")?.focus({ preventScroll: true })
  }

  return (
    <div>
      <div className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-8">
        <CompletionHero
          extra={(
            <div className="mt-5 space-y-4">
              {/*
                * 答えている間は正誤を出さないので、続けて正解した数は採点の後にまとめて出す。XP の粒・連続日数の明かりと重ならないよう、はねさせずに連続日数の行と同じ時刻に出す。
                * 連続日数の「連続 N 日目」と取り違えないよう、札にせず「問」と「正解」を入れた文にする
                */}
              {shouldShowCorrectStreak(longestCorrectStreak) && (
                <p className="text-[13px] text-fg-muted motion-safe:animate-completion-rise" style={{ animationDelay: `${AFTER_STATS_DELAY_MS}ms` }}>
                  最長
                  {" "}
                  <span className="font-bold text-correct tabular-nums">{longestCorrectStreak}</span>
                  {" "}
                  問連続で正解
                </p>
              )}
              {isNewBest && <p className="text-[13px] font-bold text-fg">最高点を更新しました</p>}
              {!result.is_best_passed && (
                <p>
                  <span className="inline-flex h-6 items-center rounded-full border border-line-strong px-2.5 text-xs font-bold text-fg-muted">合格の印はまだです</span>
                </p>
              )}
              <PathProgressNote completedTiles={result.rewards.path.completed_tiles} isTestPassed={result.is_best_passed} />
              {nextChapterUpText !== null && <p className="text-[13px] text-fg-muted [word-break:auto-phrase]">{nextChapterUpText}</p>}
            </div>
          )}
          hasChime={result.is_passed}
          isAnimated
          levelUp={result.rewards.level_up}
          reaction={reaction}
          streak={summarizeStreakRewards([result.rewards])}
          wrongAnswers={result.is_passed || wrongItems.length === 0 ? null : { count: wrongItems.length, onShow: scrollToFirstWrongAnswer }}
          xpFlight={xpTotal === null ? null : { earned: result.rewards.xp.earned, target: "chip", totalAfter: xpTotal + result.rewards.xp.earned }}
        >
          <CompletionStats
            footnote={describeXpBreakdownSummary({
              breakdown: result.rewards.xp.breakdown,
              total: xpTotal === null ? null : xpTotal + result.rewards.xp.earned,
            })}
          >
            <CompletionStatCard
              format="count"
              label="正解"
              note={(
                <span className="inline-flex flex-wrap items-center justify-center gap-x-1 gap-y-0.5">
                  {formatTestRate(score)}
                  {result.is_best_passed && <span className="rounded-full bg-primary px-1.5 font-bold whitespace-nowrap text-on-primary">✓ 合格</span>}
                </span>
              )}
              order={0}
              suffix={` / ${result.exercise_count}`}
              tone="correct"
              value={result.correct_count}
            />
            <CompletionStatCard
              format="xp"
              label="得た XP"
              note={unitXp ? `ユニット +${unitXp.amount}` : undefined}
              order={1}
              tone="xp"
              value={result.rewards.xp.earned}
            />
            <CompletionStatCard format="duration" label="時間" note={`目安 ${test.minutes} 分`} order={2} tone="muted" value={activeSeconds} />
          </CompletionStats>
        </CompletionHero>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 max-sm:hidden">
          <ButtonLink href={actions.primary.href} size="lg" variant="primary">{actions.primary.label}</ButtonLink>
          <Button size="md" variant="secondary" onClick={onRetake}>もう一度受ける</Button>
          {secondaryLinks}
        </div>
        {actions.secondary.length > 0 && <div className="mt-4 flex flex-wrap justify-center gap-3 sm:hidden">{secondaryLinks}</div>}
      </div>
      <GrammarTestResultList choiceOrders={choiceOrders} className="mt-10" exercises={test.exercises} heading="問題ごとの結果" results={result.results} />
      {/**
        * 640px 未満は区画が縦に長く、区画の中のボタンが最初の画面に入らないので、主要ボタンともう一度受けるを画面の下端に張り付かせる。
        * 頁の左右の余白（px-4）の分だけ広げて端まで地を敷く
        */}
      <BottomActionBar className="mt-8 grid grid-cols-2 gap-2 max-sm:-mx-4 max-sm:px-4 sm:hidden" placement="page-bottom">
        <Button isBlock variant="secondary" onClick={onRetake}>もう一度受ける</Button>
        <ButtonLink isBlock href={actions.primary.href} variant="primary">{actions.primary.label}</ButtonLink>
      </BottomActionBar>
    </div>
  )
}
