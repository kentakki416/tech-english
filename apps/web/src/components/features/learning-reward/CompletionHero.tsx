"use client"

import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from "react"

import { rescueNoticeStore } from "@/components/features/streak/rescue-notice-store"
import { StreakMilestoneCelebration } from "@/components/features/streak/StreakMilestoneCelebration"
import { useXpFlight } from "@/components/features/xp/use-xp-flight"
import { XpChip } from "@/components/features/xp/XpChip"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { measureMsSinceCompletionShown } from "@/features/learning-reward/completion-elapsed"
import { describeWrongAnswersLink, type LumiReactionContent } from "@/features/learning-reward/completion-reaction"
import { STREAK_LAMP_COMPLETION_MS } from "@/features/streak/streak-lamp"
import { describeStreakRewardLines, shouldCelebrateMilestone, type StreakRewardSummary } from "@/features/streak/streak-rewards"
import { defineClassNames } from "@/libs/class-names"
import { usePrefersReducedMotion } from "@/libs/prefers-reduced-motion"
import { useSoundEffects } from "@/libs/sound-effects"

import { CompletionMotionContext } from "./completion-motion"
import { COMPLETION_ROW_GAP_CLASS } from "./completion-row-gap-class-name"
import { LevelUpNote } from "./LevelUpNote"
import { LumiReaction } from "./LumiReaction"
import { StreakNote } from "./StreakNote"
import { useStreakLamp } from "./use-streak-lamp"

/**
 * 出る順の全部が終わる時刻。ここで飛ばす待ちをやめる。連続日数の明かりを灯す回は STREAK_LAMP_COMPLETION_MS にする
 */
const COMPLETION_DURATION_MS = 1500

/**
 * ルミが出終わる時刻に鳴らす
 */
const CHIME_DELAY_MS = 420

/**
 * 得たものの札と内訳の行が出た後の行（連続日数・「間違えた N 問」など）を出す時刻
 */
export const AFTER_STATS_DELAY_MS = 1000

/**
 * 連続日数の明かりを灯した回に、出る順が終わってからレベルが上がった演出を始めるまでの間。ナビの連続学習日数の札の点が灯り終える（STREAK_LAMP_START_MS + STREAK_LAMP_MS の後に札の値が替わってから、streak-lamp-light の動きが終わる）のを待つ
 */
const STREAK_LAMP_TO_LEVEL_UP_GAP_MS = 400

/**
 * 狭い窓・低い窓（cramped-window）では、ルミを小さくして見出しと一言の左に並べる。
 * ルミを見出しの上に置くと、得たものの札と連続日数・レベルの行が、出た時点で張り付く帯・下のタブの裏か画面の外に出るため。
 * 得たものと後の行を 2 列に並べるとき（RESULT_COLUMNS_CLASS と同じ条件）は、見出しの行を左の列の札と同じ左の端にそろえる
 */
const REACTION_HEADER_CLASS = defineClassNames("cramped-window:flex cramped-window:items-center cramped-window:justify-center cramped-window:gap-3 sm:cramped-window:@md:justify-start")

/**
 * ルミの大きさ。低い窓では 64px にし、幅 360px 未満の窓では、20px の見出しの一番長いもの（「今日の単語を進めました」）を横に 1 行で収めるため 48px にする
 */
const REACTION_LUMI_CLASS = defineClassNames("cramped-window:mx-0 max-[360px]:size-12 cramped-window:min-[360px]:size-16")
const REACTION_TEXT_CLASS = defineClassNames("cramped-window:min-w-0 cramped-window:text-left")

/**
 * ルミの横に並べた見出しの大きさと折り返し。見出しの幅が区画より 60px ほど狭くなり、26px では 9 字の「おつかれさまでした」が 1 つの句のまま収まらないので、640px 未満は 20px にし、句の途中で折り返さない
 */
const REACTION_HEADING_COMPACT_CLASS = defineClassNames("cramped-window:mt-0 cramped-window:[word-break:auto-phrase] cramped-window:max-sm:text-xl")

/**
 * 区画の XP の札の置き場所。札の行を足すと得たものと主要ボタンが下へ押し出されるので、ふつうは区画の右上に重ねる。
 * 640px 未満の狭い窓・低い窓では、右上に重ねるとルミの横に並べた見出しと重なるので、見出しの上の行に右寄せで置く
 */
const XP_CHIP_PLACE_CLASS = defineClassNames("absolute top-0 right-0 cramped-window:max-sm:static cramped-window:max-sm:mb-2 cramped-window:max-sm:flex cramped-window:max-sm:justify-end")

/**
 * 640px 以上の低い窓で、区画の幅が 448px（@md）以上のときは、得たものの札（5 分の 3）と、連続日数・レベル・間違えた問題の行（5 分の 2）を 2 列に並べる。
 * ルミを小さくしても、縦に並べると札の後の行が画面の下を越えるため。区画が 448px より狭いときは、札が細くなり行の字が折れるので 1 列のままにする。
 * 後の行が無い回も 2 列のままにし、札は列の上の端にそろえて、後の行が札より高い回や、単語帳で保存の後に行が加わる回にも札を動かさない
 */
const RESULT_COLUMNS_CLASS = defineClassNames("sm:cramped-window:@md:grid sm:cramped-window:@md:grid-cols-5 sm:cramped-window:@md:items-start sm:cramped-window:@md:gap-x-6")
const STATS_COLUMN_CLASS = defineClassNames("mt-5 text-left cramped-window:mt-2 sm:cramped-window:@md:col-span-3")
const AFTER_STATS_COLUMN_CLASS = defineClassNames("sm:cramped-window:@md:col-span-2 sm:cramped-window:@md:self-center")

/**
 * 得た XP（earned）の光の粒を飛ばす先。hud はナビの HUD の XP の札、chip は区画の右上に重ねる XP の札（この回の後の累計 totalAfter まで増える）
 */
export type XpFlight = { earned: number, target: "hud" } | { earned: number, target: "chip", totalAfter: number }

/**
 * 問題を解いた後の画面の一番上の区画（ルミの反応 → 見出し → 一言 → 得たもの → 連続日数 → 間違えた問題を見るボタン → 足すもの）を出し、
 * 出たときに見出しへ focus を移す。xpFlight の target が chip のときは、区画に XP の札を出す。
 * 狭い窓・低い窓では、ルミを小さくして見出しと一言の左に並べ、640px 以上の低い窓で区画の幅が 448px 以上なら、得たものと後の行を 2 列に並べる。
 * isAnimated のときは COMPLETION_DURATION_MS までの出る順で出して効果音（hasChime のとき）を鳴らし、得た XP の数え上げの後に光の粒を XP の札へ飛ばして、着いたら札の数を増やす。
 * その日はじめての学習の回は、札がふくらみ終わった後に連続日数の明かりを灯し、ナビの HUD の連続学習日数の札は灯り終えるまで前の値のまま出して、出る順を STREAK_LAMP_COMPLETION_MS までにする。
 * 画面のどこかを押すかキーを押すとその時点で最後の状態にする。
 * 連続日数の節目の日は、得たものを見せ終えてから（出る順の後か、押して飛ばした後に）お祝いを重ねる。
 * レベルが上がった回（levelUp）は、得たものを見せ終えて節目のお祝いも閉じた後に、レベルが上がった演出（LevelUpNote）を出す。
 * 連続日数の明かりを灯し終えた回は、押して飛ばしていなければ、出る順が終わってから STREAK_LAMP_TO_LEVEL_UP_GAP_MS 後に出す（待つ間に押すとすぐ出す）
 */
export function CompletionHero({
  children,
  extra,
  hasChime,
  isAnimated,
  levelUp = null,
  reaction,
  streak,
  wrongAnswers,
  xpFlight = null,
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
  /**
   * この回で上がった先のレベル。null のままなら、レベルの行を出さない
   */
  levelUp?: number | null
  reaction: LumiReactionContent
  /**
   * isFirstOfDay のときだけ連続日数・救済・節目を出す。週のミッションの達成は、その日 2 回目からの活動でも出す
   */
  streak: StreakRewardSummary | null
  wrongAnswers: { count: number, onShow: () => void } | null
  /**
   * 無ければ区画の右上に XP の札を出さず、粒も飛ばさない
   */
  xpFlight?: XpFlight | null
}) {
  const headingId = useId()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const sectionRef = useRef<HTMLElement>(null)
  const xpChipRef = useRef<HTMLSpanElement>(null)
  const shownAtRef = useRef<number | null>(null)
  const [finishReason, setFinishReason] = useState<"pressed" | "timed" | null>(null)
  const [isLevelUpGapOver, setIsLevelUpGapOver] = useState(false)
  const { playChime } = useSoundEffects()
  const isReducedMotion = usePrefersReducedMotion()
  // 保存のし直しの間は streak が null になってお祝いが外れるので、閉じたことは区画の側で覚え、戻ったときにもう一度出さない
  const [isCelebrated, setIsCelebrated] = useState(false)
  // 保存のし直しの間は levelUp が null になって行が外れ、戻ったときに演出と効果音を繰り返すので、一度受け取ったレベルは区画の側で覚えて出し続ける
  const [shownLevelUp, setShownLevelUp] = useState(levelUp)
  if (levelUp !== null && levelUp !== shownLevelUp) setShownLevelUp(levelUp)
  const isMoving = isAnimated && finishReason === null
  const streakDay = streak?.isFirstOfDay ? streak : null
  const rewardLines = streak ? describeStreakRewardLines(streak) : []
  const lastRescuedDate = streakDay?.rescuedDates.at(-1) ?? null

  // 得た XP と連続日数は区画を出した後に分かることがある（単語帳の保存の後）ので、粒を飛ばす時刻・連続日数の行が出る時刻・明かりを灯す時刻・出る順の終わりを、
  // 区画を出した時刻から数える。useStreakLamp と useXpFlight の effect より先に動くよう、その呼び出しより前に置く
  useEffect(() => {
    shownAtRef.current = performance.now()
  }, [])

  /**
   * 連続日数の行が出始める時刻を、区画を出した時刻から AFTER_STATS_DELAY_MS 後にする。行が区画を出した後から加わったときは、経った分だけ遅れを縮める
   */
  const delayStreakRowFromShown = useCallback((streakRow: HTMLDivElement | null) => {
    if (!streakRow) return
    const elapsedMs = measureMsSinceCompletionShown(shownAtRef.current)
    // 行が加わってから AFTER_STATS_DELAY_MS 待つと、連続日数が STREAK_LAMP_START_MS - AFTER_STATS_DELAY_MS より後に分かったときに、明かりが灯る間（STREAK_LAMP_START_MS から）に行がまだ出ていない
    streakRow.style.animationDelay = `${Math.max(0, AFTER_STATS_DELAY_MS - elapsedMs)}ms`
  }, [])

  const isStreakLampMoving = streakDay !== null && !isReducedMotion
  const streakLamp = useStreakLamp(isMoving && isStreakLampMoving, shownAtRef)
  const hasStreakLampMotion = isStreakLampMoving && !streakLamp.isLightingSkipped
  const completionDurationMs = hasStreakLampMotion ? STREAK_LAMP_COMPLETION_MS : COMPLETION_DURATION_MS
  const isMilestoneShown = !isMoving && !isCelebrated && shouldCelebrateMilestone(streak)
  // 出る順の終わりにナビの連続学習日数の札の点が灯り始めるので、レベルの演出をすぐ出すとナビの 2 つの札が同時に動く
  const isWaitingLevelUpGap = streakLamp.hasLit && finishReason === "timed" && !isLevelUpGapOver
  const isXpFlying = useXpFlight({
    chipRef: xpChipRef,
    earned: xpFlight?.earned ?? 0,
    isMoving,
    sectionRef,
    shownAtRef,
    target: xpFlight?.target ?? null,
  })

  // 読み上げを区画の見出しから始め、Tab で区画の下へ進めるようにする。区画は画面の一番上にあるのでスクロールはしない
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
  }, [])

  // 救済が効いた 1 行を見た後に、ホームで同じ救済の日を知らせ直さない
  useEffect(() => {
    if (lastRescuedDate !== null) rescueNoticeStore.recordSeen(lastRescuedDate)
  }, [lastRescuedDate])

  useEffect(() => {
    if (!isAnimated || !hasChime) return
    const timer = window.setTimeout(playChime, CHIME_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [hasChime, isAnimated, playChime])

  // 主要ボタンを押したときも、ここで飛ばしたうえでそのまま進む（2 回押させない）
  useEffect(() => {
    if (!isMoving) return
    /**
     * 押したかキーを押したときに、出る順の動きをやめ、区画を最後の状態にする
     */
    const finishByPress = () => setFinishReason("pressed")
    window.addEventListener("pointerdown", finishByPress)
    window.addEventListener("keydown", finishByPress)
    const elapsedMs = measureMsSinceCompletionShown(shownAtRef.current)
    const timer = window.setTimeout(() => setFinishReason("timed"), Math.max(0, completionDurationMs - elapsedMs))
    return () => {
      window.removeEventListener("pointerdown", finishByPress)
      window.removeEventListener("keydown", finishByPress)
      window.clearTimeout(timer)
    }
  }, [completionDurationMs, isMoving])

  useEffect(() => {
    if (!isWaitingLevelUpGap) return
    /**
     * 待つ間をやめ、レベルが上がった演出を出す
     */
    const endLevelUpGap = () => setIsLevelUpGapOver(true)
    window.addEventListener("pointerdown", endLevelUpGap)
    window.addEventListener("keydown", endLevelUpGap)
    const timer = window.setTimeout(endLevelUpGap, STREAK_LAMP_TO_LEVEL_UP_GAP_MS)
    return () => {
      window.removeEventListener("pointerdown", endLevelUpGap)
      window.removeEventListener("keydown", endLevelUpGap)
      window.clearTimeout(timer)
    }
  }, [isWaitingLevelUpGap])

  return (
    <CompletionMotionContext value={isMoving}>
      <section ref={sectionRef} aria-labelledby={headingId} className="@container relative text-center" data-completion-still={isMoving ? undefined : ""}>
        {/* 累計は XP の内訳の 1 行でも読み上げるので、札は読み上げない */}
        {xpFlight?.target === "chip" && (
          <div aria-hidden className={XP_CHIP_PLACE_CLASS}>
            <XpChip ref={xpChipRef} level={null} total={isXpFlying ? xpFlight.totalAfter - xpFlight.earned : xpFlight.totalAfter} />
          </div>
        )}
        <div className={REACTION_HEADER_CLASS}>
          <LumiReaction className={REACTION_LUMI_CLASS} isAnimated={isAnimated} reaction={reaction} />
          <div className={REACTION_TEXT_CLASS}>
            <h2
              ref={headingRef}
              className={`mt-3 font-display text-[26px] leading-tight font-extrabold text-fg outline-none motion-safe:animate-completion-rise ${REACTION_HEADING_COMPACT_CLASS}`}
              id={headingId}
              style={{ animationDelay: "120ms" }}
              tabIndex={-1}
            >
              {reaction.heading}
            </h2>
            <p className="mt-1 text-sm text-fg-muted [word-break:auto-phrase] motion-safe:animate-completion-rise cramped-window:mt-0" style={{ animationDelay: "200ms" }}>{reaction.message}</p>
          </div>
        </div>
        <div className={RESULT_COLUMNS_CLASS}>
          <div className={STATS_COLUMN_CLASS}>{children}</div>
          <div className={AFTER_STATS_COLUMN_CLASS}>
            {(streakDay !== null || rewardLines.length > 0) && (
              <div
                ref={delayStreakRowFromShown}
                className={`flex flex-col items-center gap-1 motion-safe:animate-completion-rise ${COMPLETION_ROW_GAP_CLASS}`}
                style={{ animationDelay: `${AFTER_STATS_DELAY_MS}ms` }}
              >
                {streakDay !== null && <StreakNote days={streakDay.current} phase={streakLamp.phase} />}
                {rewardLines.map(line => (
                  <p key={line} className="flex items-start gap-2 text-left text-[13px] leading-relaxed text-fg-muted [word-break:auto-phrase]">
                    <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rotate-45 rounded-[1px] bg-select" />
                    {line}
                  </p>
                ))}
              </div>
            )}
            {shownLevelUp !== null && (
              <LevelUpNote hasTurnCome={!isMoving && !isMilestoneShown && !isWaitingLevelUpGap} isAnimated={isAnimated} isHudTarget={xpFlight?.target === "hud"} level={shownLevelUp} />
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
          </div>
        </div>
        {extra}
      </section>
      {isMilestoneShown && (
        <StreakMilestoneCelebration milestone={streak.milestone} onClose={() => setIsCelebrated(true)} />
      )}
    </CompletionMotionContext>
  )
}
