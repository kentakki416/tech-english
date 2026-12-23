"use client"

import { type CSSProperties, type ReactNode, useEffect, useId, useRef, useState } from "react"

import { rescueNoticeStore } from "@/components/features/streak/rescue-notice-store"
import { StreakMilestoneCelebration } from "@/components/features/streak/StreakMilestoneCelebration"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { describeWrongAnswersLink, type LumiReactionContent } from "@/features/learning-reward/completion-reaction"
import { describeStreakRewardLines, shouldCelebrateMilestone, type StreakRewardSummary } from "@/features/streak/streak-rewards"
import { useSoundEffects } from "@/libs/sound-effects"

import { CompletionMotionContext } from "./completion-motion"
import { LumiReaction } from "./LumiReaction"
import { StreakNote } from "./StreakNote"

/**
 * 出る順の全部が終わる時刻（C8 の 1.5 秒）。ここで飛ばす待ちをやめる
 */
const COMPLETION_DURATION_MS = 1500

/**
 * ルミが出終わる時刻に鳴らす
 */
const CHIME_DELAY_MS = 420

/**
 * 連続日数と「間違えた N 問」は札と内訳の行が出た後に出し、連続日数の明かりの点も同じ時刻から灯す
 */
const AFTER_STATS_DELAY_MS = 1000

/**
 * 問題を解いた後の画面の一番上の区画（ルミの反応 → 見出し → 一言 → 得たもの → 連続日数 → 間違えた問題を見るボタン → 足すもの）を出し、出たときに見出しへ focus を移す。
 * isAnimated のときは 1.5 秒以内の出る順で出して効果音（hasChime のとき）を鳴らし、画面のどこかを押すかキーを押すとその時点で最後の状態にする。
 * 連続日数の節目の日は、得たものを見せ終えてから（出る順の後か、押して飛ばした後に）お祝いを重ねる
 */
export function CompletionHero({
  children,
  extra,
  hasChime,
  isAnimated,
  reaction,
  streak,
  wrongAnswers,
}: {
  /**
   * 得たもの 3 つの札（CompletionStats）
   */
  children: ReactNode
  /**
   * 区画の最後（連続日数の下）に足す物
   */
  extra?: ReactNode
  hasChime: boolean
  isAnimated: boolean
  reaction: LumiReactionContent
  /**
   * isFirstOfDay のときだけ連続日数・救済・節目を出す。週のミッションの達成は、その日 2 回目からの活動でも出す
   */
  streak: StreakRewardSummary | null
  wrongAnswers: { count: number, onShow: () => void } | null
}) {
  const headingId = useId()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [isFinished, setIsFinished] = useState(false)
  const { playChime } = useSoundEffects()
  /**
   * 保存のし直しの間は streak が null になってお祝いが外れるので、閉じたことは区画の側で覚え、戻ったときにもう一度出さない
   */
  const [isCelebrated, setIsCelebrated] = useState(false)
  const isMoving = isAnimated && !isFinished
  const streakDay = streak?.isFirstOfDay ? streak : null
  const rewardLines = streak ? describeStreakRewardLines(streak) : []
  const lastRescuedDate = streakDay?.rescuedDates.at(-1) ?? null

  /**
   * 読み上げを区画の見出しから始め、Tab で区画の下へ進めるようにする。区画は画面の一番上にあるのでスクロールはしない
   */
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
  }, [])

  /**
   * 救済が効いた 1 行を見た後に、ホームで同じ救済の日を知らせ直さない
   */
  useEffect(() => {
    if (lastRescuedDate !== null) rescueNoticeStore.recordSeen(lastRescuedDate)
  }, [lastRescuedDate])

  useEffect(() => {
    if (!isAnimated || !hasChime) return
    const timer = window.setTimeout(playChime, CHIME_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [hasChime, isAnimated, playChime])

  /**
   * 主要ボタンを押したときも、ここで飛ばしたうえでそのまま進む（2 回押させない）
   */
  useEffect(() => {
    if (!isMoving) return
    /**
     * 出る順の動きをやめ、区画を最後の状態にする
     */
    const finishCompletionMotion = () => setIsFinished(true)
    window.addEventListener("pointerdown", finishCompletionMotion)
    window.addEventListener("keydown", finishCompletionMotion)
    const timer = window.setTimeout(finishCompletionMotion, COMPLETION_DURATION_MS)
    return () => {
      window.removeEventListener("pointerdown", finishCompletionMotion)
      window.removeEventListener("keydown", finishCompletionMotion)
      window.clearTimeout(timer)
    }
  }, [isMoving])

  return (
    <CompletionMotionContext value={isMoving}>
      <section aria-labelledby={headingId} className="text-center" data-completion-still={isMoving ? undefined : ""}>
        <LumiReaction isAnimated={isAnimated} reaction={reaction} />
        {/**
          * 9 字の「おつかれさまでした」は 1 つの句で折り返せる所が無く、26px では幅が 234px 要り、320px の窓では区画がそれより狭くなって 1 字だけ次の行に落ちるので、360px より狭いと 24px にする
          */}
        <h2
          ref={headingRef}
          className="mt-3 font-display text-[26px] leading-tight font-extrabold text-fg outline-none [word-break:auto-phrase] motion-safe:animate-completion-rise max-[360px]:text-[24px]"
          id={headingId}
          style={{ animationDelay: "120ms" }}
          tabIndex={-1}
        >
          {reaction.heading}
        </h2>
        <p className="mt-1 text-sm text-fg-muted [word-break:auto-phrase] motion-safe:animate-completion-rise" style={{ animationDelay: "200ms" }}>{reaction.message}</p>
        <div className="mt-5 text-left">{children}</div>
        {(streakDay !== null || rewardLines.length > 0) && (
          <div
            className="mt-3 flex flex-col items-center gap-1 motion-safe:animate-completion-rise"
            style={{ "--completion-delay": `${AFTER_STATS_DELAY_MS}ms`, animationDelay: `${AFTER_STATS_DELAY_MS}ms` } as CSSProperties}
          >
            {streakDay !== null && <StreakNote days={streakDay.current} />}
            {rewardLines.map(line => (
              <p key={line} className="flex items-start gap-2 text-left text-[13px] leading-relaxed text-fg-muted [word-break:auto-phrase]">
                <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rotate-45 rounded-[1px] bg-select" />
                {line}
              </p>
            ))}
          </div>
        )}
        {wrongAnswers !== null && (
          <button
            className={`mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-fg underline decoration-line-strong underline-offset-4 hover:decoration-primary motion-safe:animate-completion-rise ${FOCUS_RING_CLASS}`}
            onClick={wrongAnswers.onShow}
            style={{ animationDelay: `${AFTER_STATS_DELAY_MS}ms` }}
            type="button"
          >
            {describeWrongAnswersLink(wrongAnswers.count)}
          </button>
        )}
        {extra}
      </section>
      {!isMoving && !isCelebrated && shouldCelebrateMilestone(streak) && (
        <StreakMilestoneCelebration milestone={streak.milestone} onClose={() => setIsCelebrated(true)} />
      )}
    </CompletionMotionContext>
  )
}
