"use client"

import { useRouter } from "next/navigation"
import { useEffect, useState, useTransition } from "react"

import type { GetVocabularySummaryResponse, LearningActivityRewards, ReviewVocabularyCardRequest } from "@repo/api-schema"

import { CompletionHero } from "@/components/features/learning-reward/CompletionHero"
import { CompletionStatCard, CompletionStats } from "@/components/features/learning-reward/CompletionStats"
import { BottomActionBar } from "@/components/features/navigation/BottomActionBar"
import { Button, ButtonLink } from "@/components/ui/Button"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { describeNextSessionLabel, describeRemainingCards, resolveSessionReaction } from "@/features/learning-reward/completion-reaction"
import { summarizeSessionLevelUp, summarizeSessionStreak, summarizeSessionXp } from "@/features/vocabulary/session-rewards"
import type { VocabularyLimitNoticeContent } from "@/features/vocabulary/vocabulary-limit"
import { countTodayVocabularyCards } from "@/features/vocabulary/vocabulary-session"
import { describeXpBreakdownSummary } from "@/features/xp/xp-labels"

import type { VocabularyCard } from "./PaperCard"
import { VocabularyLimitNotice } from "./VocabularyLimitNotice"

/**
 * 1 枚の答え。clientReviewId は送り直しでも同じ値を使う（API が冪等）。saveStatus の limited は Free の上限に当たって保存されなかった答え
 */
export type CardAnswer = {
  activeSeconds: number
  clientReviewId: string
  grade: ReviewVocabularyCardRequest["grade"]
  lemma: string
  rewards: LearningActivityRewards | null
  saveStatus: "failed" | "limited" | "saved" | "saving"
}

/**
 * 1 回分のカードの数（total）だけマスを並べ、覚えたカードのマスは光らせ、まだのカードのマスは朱にし、次に答えるカードのマスを枠で示す。読み上げからは外す
 */
export function ProgressSquares({ answers, total }: { answers: Pick<CardAnswer, "grade">[], total: number }) {
  return (
    <span aria-hidden className="flex gap-1">
      {Array.from({ length: total }, (_, index) => {
        const grade = answers[index]?.grade
        return (
          <span
            key={index}
            className={`size-2.5 rounded-[2px] ${
              grade === "remembered"
                ? "bg-primary shadow-glow-primary-sm motion-safe:animate-lamp-on"
                : grade === "forgot"
                  ? "border border-wrong/70 bg-wrong-wash"
                  : index === answers.length
                    ? "bg-heat-0 ring-1 ring-fg/60"
                    : "bg-heat-0"
            }`}
          />
        )
      })}
    </span>
  )
}

/**
 * 答えの保存の状態が saveStatusKey のときに数え直した今日の残りの枚数。数え直せなければ count は null
 */
type CheckedTodayRemaining = { count: number | null, saveStatusKey: string }

/**
 * ふりかえりのボタンを出す。単語帳のトップへのリンクと、今日の残りが 0 枚で保存と残りの数え直しも終わっていればホームへのリンク、
 * それ以外は次の 1 回分へ進むボタン（押すと onNext）を並べ、保存中・残りの数え直し中・読み込み中はそのボタンを待ちの表示にする
 */
function SessionReviewActions({
  isCheckingRemaining,
  isRefreshing,
  isSaving,
  todayRemainingCount,
  onNext,
}: {
  isCheckingRemaining: boolean
  isRefreshing: boolean
  isSaving: boolean
  todayRemainingCount: number
  onNext: () => void
}) {
  return (
    <>
      <ButtonLink isBlock href="/vocabulary" variant="secondary">単語帳のトップへ</ButtonLink>
      {/**
        * 保存の途中で離れると、最後の答えの保存の失敗を見ないまま終わるので、残りが 0 枚でも保存の後まで押せなくする
        */}
      {todayRemainingCount === 0 && !isSaving && !isCheckingRemaining ? (
        <ButtonLink isBlock href="/">ホームへ</ButtonLink>
      ) : (
        <Button isBlock isBusy={isSaving || isCheckingRemaining || isRefreshing} onClick={onNext}>
          {isSaving ? "保存しています…" : isCheckingRemaining || isRefreshing ? "読み込んでいます…" : describeNextSessionLabel(todayRemainingCount)}
        </Button>
      )}
    </>
  )
}

/**
 * 1 回分を答え終えた後のふりかえりを出す。覚えた・まだの枚数と得た XP、その日の最初なら連続学習日数を出し、保存できなかったカードがあれば
 * 「もう一度送る」（onRetrySave）を、Free の上限に当たって保存されなかったカードがあれば上限の案内（limitNotice）を、まだの単語があればその一覧を出す。
 * 答えの保存が終わるたびに Route Handler（`/api/vocabulary/summary`）で今日の残りを数え直し、残りの文と次の 1 回分へ進むボタンはその数で出す
 * （数え直せなければ todayRemainingCount）。次の 1 回分へ進むボタンを押すと、画面のデータを取り直す
 */
export function SessionReview({
  answers,
  cards,
  initialXpTotal,
  limitNotice,
  todayRemainingCount,
  onRetrySave,
}: {
  answers: CardAnswer[]
  cards: VocabularyCard[]
  initialXpTotal: number | null
  limitNotice: VocabularyLimitNoticeContent | null
  /**
   * 1 回分を始めた時点の今日の残りの枚数（この 1 回分のカードを除く）
   */
  todayRemainingCount: number
  onRetrySave: () => void
}) {
  const router = useRouter()
  const [isRefreshing, startRefresh] = useTransition()
  const rememberedCount = answers.filter(item => item.grade === "remembered").length
  const forgotCards = cards.filter((_, index) => answers[index]?.grade === "forgot")
  const failedCount = answers.filter(item => item.saveStatus === "failed").length
  const limitedCount = answers.filter(item => item.saveStatus === "limited").length
  const isSaving = answers.some(item => item.saveStatus === "saving")
  const sessionXp = summarizeSessionXp(answers)
  // 保存中は得た XP がまだ決まらないので 0 として扱い、粒を飛ばさない
  const savedSessionXpEarned = isSaving ? 0 : sessionXp.earned
  const reaction = resolveSessionReaction({ answerCount: answers.length, rememberedCount })
  /**
   * 保存中はその日の最初かがまだ分からないので、連続日数は保存の後に出す
   */
  const sessionStreak = isSaving ? null : summarizeSessionStreak(answers)
  const saveStatusKey = answers.map(item => item.saveStatus).join(",")
  const [checkedTodayRemaining, setCheckedTodayRemaining] = useState<CheckedTodayRemaining | null>(null)

  useEffect(() => {
    if (isSaving) return
    /**
     * 1 回分の中で定着した単語の分だけ Free のカードの上限に空きができると、今日の残りが 1 回分を始めた時点より増えるので、
     * 保存が終わるたびに（送り直しの後も）api の summary で数え直す
     */
    const controller = new AbortController()
    fetch("/api/vocabulary/summary", { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`status ${res.status}`)
        return await res.json() as GetVocabularySummaryResponse
      })
      .then(summary => setCheckedTodayRemaining({ count: countTodayVocabularyCards(summary), saveStatusKey }))
      .catch(() => {
        if (!controller.signal.aborted) setCheckedTodayRemaining({ count: null, saveStatusKey })
      })
    return () => controller.abort()
  }, [isSaving, saveStatusKey])

  const checkedTodayRemainingCount = checkedTodayRemaining?.saveStatusKey === saveStatusKey ? checkedTodayRemaining.count : null
  const isCheckingRemaining = !isSaving && checkedTodayRemaining?.saveStatusKey !== saveStatusKey
  const latestTodayRemainingCount = checkedTodayRemainingCount ?? todayRemainingCount
  const reviewActions = (
    <SessionReviewActions
      isCheckingRemaining={isCheckingRemaining}
      isRefreshing={isRefreshing}
      isSaving={isSaving}
      todayRemainingCount={latestTodayRemainingCount}
      onNext={() => startRefresh(() => router.refresh())}
    />
  )

  return (
    <div className="mx-auto w-full max-w-[560px]">
      <h1 className="text-center text-sm text-fg-muted">ふりかえり</h1>
      <div className="mt-4">
        {/**
          * ふりかえりは答え終えた直後にしか出ないので、いつも動かす
          */}
        <CompletionHero
          isAnimated
          hasChime={reaction.motion === "celebrate"}
          levelUp={isSaving ? null : summarizeSessionLevelUp(answers)}
          reaction={reaction}
          streak={sessionStreak}
          wrongAnswers={null}
          xpFlight={initialXpTotal === null ? null : { earned: savedSessionXpEarned, target: "chip", totalAfter: initialXpTotal + savedSessionXpEarned }}
        >
          <CompletionStats
            footnote={isSaving ? null : describeXpBreakdownSummary({
              breakdown: sessionXp.breakdown,
              total: initialXpTotal === null ? null : initialXpTotal + sessionXp.earned,
            })}
          >
            <CompletionStatCard format="count" label="覚えた" order={0} tone="primary" value={rememberedCount} />
            <CompletionStatCard format="count" label="まだ" order={1} tone="muted" value={answers.length - rememberedCount} />
            <CompletionStatCard format="xp" isPending={isSaving} label="得た XP" order={2} tone="xp" value={sessionXp.earned} />
          </CompletionStats>
        </CompletionHero>
      </div>
      <div className="mt-3 flex justify-center"><ProgressSquares answers={answers} total={answers.length} /></div>
      {/**
        * 数え直す前の数で「これで終わりです」と出してから残りの枚数に変わらないよう、保存と数え直しが終わるまで見せない（高さは残す）
        */}
      <p className={`mt-2 text-center text-xs text-fg-muted ${isSaving || isCheckingRemaining ? "invisible" : ""}`}>{describeRemainingCards(latestTodayRemainingCount)}</p>
      {/**
        * 640px 以上はボタンを区画のすぐ下に置く。「まだ」が多いと一覧が長くなり、一覧の下では 1280×800 でもファーストビューから外れるため。
        * 640px 未満は一覧の下の張り付く区画（下の BottomActionBar）に置く
        */}
      <div className="mt-6 grid grid-cols-2 gap-2 max-sm:hidden">{reviewActions}</div>

      {failedCount > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-wrong/50 bg-wrong-wash px-4 py-3" role="alert">
          <p className="text-sm text-fg">保存できなかったカードが {failedCount} 枚あります。</p>
          <button className={`rounded-md border border-wrong/60 px-3 py-1.5 text-sm text-fg hover:bg-wrong/15 ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS}`} onClick={onRetrySave} type="button">
            もう一度送る
          </button>
        </div>
      )}

      {limitNotice && limitedCount > 0 && (
        <div className="mt-6" role="status">
          <VocabularyLimitNotice notice={limitNotice} />
          <p className="mt-2 text-xs text-fg-muted">上限を超えた {limitedCount} 枚の答えは保存していません。</p>
        </div>
      )}

      {forgotCards.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-semibold text-fg">まだの単語</h2>
          <p className="mt-1 text-xs text-fg-faint">明日、もう一度出ます。</p>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {forgotCards.map(card => (
              <li key={card.lemma} className="flex items-baseline gap-4 py-3">
                <span className="w-36 shrink-0 font-reading text-[16px] text-fg">{card.surface}</span>
                <span className="min-w-0 flex-1 text-[13px] leading-relaxed text-fg-muted">{card.short_meaning_ja}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/**
        * 張り付いた区画の地を画面の左右の端まで広げ、ボタンはふりかえりの幅の中に置く（% はふりかえりの幅、vw は画面の幅）。
        * ふりかえりの幅のままだと、左右に後ろの光が残り、暗い箱の縁が見えるため
        */}
      <BottomActionBar className="mx-[calc(50%-50vw)] mt-8 grid grid-cols-2 gap-2 px-[calc(50vw-50%)] sm:hidden" placement="page-bottom">
        {reviewActions}
      </BottomActionBar>
    </div>
  )
}
