"use client"

import Link from "next/link"
import { useState, useTransition } from "react"

import type { ReviewVocabularyCardRequest } from "@repo/api-schema"

import type { ReviewVocabularyCardActionResult } from "@/app/vocabulary/session/actions"
import { ButtonLink } from "@/components/ui/Button"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { SoundEffectToggle } from "@/components/ui/SoundEffectToggle"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import {
  buildReviewLimitNotice,
  buildVocabularyLimitNotices,
  shouldShowNextDueDate,
  type VocabularyLimitNoticeContent,
  type VocabularyBlockingLimits,
} from "@/features/vocabulary/vocabulary-limit"
import { formatDayLabel } from "@/libs/format"
import { useSoundEffects } from "@/libs/sound-effects"

import { FlashCard } from "./FlashCard"
import { CardStackBehind, PaperSheet, type VocabularyCard } from "./PaperCard"
import { type CardAnswer, ProgressSquares, SessionReview } from "./SessionReview"
import { usePronunciation } from "./use-pronunciation"
import { VocabularyLimitNotice } from "./VocabularyLimitNotice"

type Grade = ReviewVocabularyCardRequest["grade"]

type ReviewAction = (input: ReviewVocabularyCardRequest) => Promise<ReviewVocabularyCardActionResult>

/**
 * 単語の復習の画面の上のバーを出す。単語帳へ戻るリンク、何枚目か（答えた数 + 1 / total）と進み具合のマス、効果音のオン・オフ（onToggleSound）を並べる
 */
function SessionTopBar({
  answers,
  isSoundEnabled,
  total,
  onToggleSound,
}: {
  answers: CardAnswer[]
  isSoundEnabled: boolean
  total: number
  onToggleSound: () => void
}) {
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-line bg-canvas/60 px-3 backdrop-blur-md sm:px-4">
      <Link className={`inline-flex w-24 items-center gap-1 rounded-md px-2 py-1.5 text-sm text-fg-muted hover:bg-raised hover:text-fg ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS}`} href="/vocabulary">
        <span aria-hidden>‹</span>単語帳
      </Link>
      {total > 0 && (
        <div className="mx-auto flex items-center gap-3">
          {/**
            * 次のカードに進んだことを読み上げで伝える（進み具合のマスは飾りなので aria-hidden）
            */}
          <span aria-live="polite" className="text-sm text-fg tabular-nums">
            <span className="sr-only">{total} 枚中 </span>
            {Math.min(answers.length + 1, total)}
            <span className="text-fg-faint"><span aria-hidden> / {total}</span><span className="sr-only"> 枚目</span></span>
          </span>
          <span className="hidden sm:inline-flex"><ProgressSquares answers={answers} total={total} /></span>
        </div>
      )}
      <span className="flex w-24 justify-end">
        <SoundEffectToggle showsLabel isEnabled={isSoundEnabled} onToggle={onToggleSound} />
      </span>
    </header>
  )
}

/**
 * 今日の復習のカードが無いときの画面を出す。次の復習の日（あれば）と、新しい単語が明日また出るか問題を解くと増えるかを伝え、
 * Free の上限で止めた日は上限の案内（blockingLimits から作る）を出して、読解の一覧へ行くボタンと単語帳のトップへのボタンを並べる
 */
function SessionDone({
  blockingLimits,
  newWordsResumeTomorrow,
  nextDueDate,
}: {
  blockingLimits: VocabularyBlockingLimits
  newWordsResumeTomorrow: boolean
  nextDueDate: string | null
}) {
  const isNewWordStopped = newWordsResumeTomorrow || blockingLimits.vocabulary_cards !== null
  return (
    <div className="mx-auto max-w-md text-center">
      <div aria-hidden className="relative mx-auto h-36 w-56">
        <CardStackBehind count={2} />
        <PaperSheet className="absolute inset-0 grid place-items-center">
          <p className="font-reading text-lg text-ink-muted">All done.</p>
        </PaperSheet>
      </div>
      <h1 className="mt-8 text-lg font-semibold text-fg">今日の分は終わりました</h1>
      <p className="mt-2 text-sm text-fg-muted">
        {nextDueDate && shouldShowNextDueDate(blockingLimits) && <>次の復習は <span className="text-fg">{formatDayLabel(nextDueDate)}</span> です。</>}
        {newWordsResumeTomorrow && "新しい単語は明日また出ます。"}
        {!isNewWordStopped && "問題を解くと、新しい単語が増えます。"}
      </p>
      {buildVocabularyLimitNotices(blockingLimits).map(notice => <VocabularyLimitNotice key={notice.heading} className="mt-4" notice={notice} />)}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/passages">{isNewWordStopped ? "読解の一覧へ" : "問題を解く"}</ButtonLink>
        <ButtonLink href="/vocabulary" variant="secondary">単語帳のトップへ</ButtonLink>
      </div>
    </div>
  )
}

/**
 * 単語の復習の 1 回分を出す。カードを 1 枚ずつ出し、答えたら保存を待たずに次のカードへ進み、全部答えたらふりかえりを出す。
 * 答えは reviewAction で 1 枚ずつ保存し、保存できなかったカードはふりかえりで送り直せる。カードが無ければ、今日の分が終わったことを出す
 */
export function VocabularySession({
  blockingLimits,
  cards,
  initialXpTotal,
  newWordsResumeTomorrow,
  nextDueDate,
  reviewAction,
  todayRemainingCount,
}: {
  /**
   * カードが無いときに、Free の上限で今日の単語帳を止めているもの（api の summary の blocking_limits）
   */
  blockingLimits: VocabularyBlockingLimits
  cards: VocabularyCard[]
  /**
   * 1 回分を始める前の XP の累計（統計を取れなかったら null）
   */
  initialXpTotal: number | null
  /**
   * カードが無いときに、新しい単語を 1 日の上限まで出し終え、まだ出ていない単語が明日また出る日か
   */
  newWordsResumeTomorrow: boolean
  nextDueDate: string | null
  reviewAction: ReviewAction
  todayRemainingCount: number
}) {
  const [answers, setAnswers] = useState<CardAnswer[]>([])
  /**
   * 1 回分を答える間に Free の上限に当たったとき（別の端末で先に答えていたなど）の案内。最後に当たった上限のものを出す
   */
  const [reviewLimitNotice, setReviewLimitNotice] = useState<VocabularyLimitNoticeContent | null>(null)
  const [, startSaving] = useTransition()
  const sound = useSoundEffects()
  /**
   * カードの発音の再生はここで 1 つだけ持ち、カードに渡す
   */
  const pronunciation = usePronunciation()
  const currentCard = cards[answers.length]

  /**
   * 答えを reviewAction で保存し、保存できたか・失敗したかと得た報酬を、clientReviewId が同じ答えに入れる
   */
  const saveAnswer = (cardAnswer: CardAnswer) => {
    startSaving(async () => {
      /**
       * Server Action の呼び出し自体が失敗した（通信が切れた・デプロイで action が変わった）ときも失敗として扱い、エラー画面にしない
       */
      const result = await reviewAction({
        active_seconds: cardAnswer.activeSeconds,
        client_review_id: cardAnswer.clientReviewId,
        grade: cardAnswer.grade,
        lemma: cardAnswer.lemma,
      }).catch((): ReviewVocabularyCardActionResult => ({ status: "failed" }))
      startSaving(() => {
        if (result.status === "limit_reached") setReviewLimitNotice(buildReviewLimitNotice(result.limitDetail))
        setAnswers(previous => previous.map(item => (item.clientReviewId === cardAnswer.clientReviewId
          ? {
            ...item,
            rewards: result.status === "saved" ? result.rewards : item.rewards,
            /**
             * 上限に当たった答えは送り直しても保存できないので、失敗と分けて「もう一度送る」に入れない
             */
            saveStatus: result.status === "limit_reached" ? "limited" : result.status,
          }
          : item)))
      })
    })
  }

  /**
   * 今のカードへの答え（grade と見ていた秒数）を保存中として answers の後ろに足し（次のカードへ進む）、保存を始める
   */
  const answerCurrentCard = (grade: Grade, activeSeconds: number) => {
    if (!currentCard) return
    const newAnswer: CardAnswer = { activeSeconds, clientReviewId: crypto.randomUUID(), grade, lemma: currentCard.lemma, rewards: null, saveStatus: "saving" }
    setAnswers(previous => [...previous, newAnswer])
    saveAnswer(newAnswer)
  }

  /**
   * 保存に失敗した答えを保存中に戻し、同じ clientReviewId でもう一度保存する
   */
  const retryFailedSaves = () => {
    const failedAnswers = answers.filter(item => item.saveStatus === "failed")
    setAnswers(previous => previous.map(item => (item.saveStatus === "failed" ? { ...item, saveStatus: "saving" } : item)))
    for (const failedAnswer of failedAnswers) saveAnswer(failedAnswer)
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <SessionTopBar answers={answers} isSoundEnabled={sound.isEnabled} total={cards.length} onToggleSound={sound.toggleSoundEnabled} />
      <main className="relative flex flex-1 flex-col justify-center overflow-x-clip px-4 py-8 sm:py-12 [@media(max-height:500px)]:py-2">
        {cards.length === 0 ? (
          <SessionDone blockingLimits={blockingLimits} newWordsResumeTomorrow={newWordsResumeTomorrow} nextDueDate={nextDueDate} />
        ) : currentCard ? (
          <FlashCard
            key={currentCard.lemma}
            card={currentCard}
            isFirst={answers.length === 0}
            pronunciation={pronunciation}
            remainingCount={cards.length - answers.length - 1}
            onAnswer={answerCurrentCard}
            onFlip={sound.playFlip}
          />
        ) : (
          <SessionReview
            answers={answers}
            cards={cards}
            initialXpTotal={initialXpTotal}
            limitNotice={reviewLimitNotice}
            todayRemainingCount={todayRemainingCount}
            onRetrySave={retryFailedSaves}
          />
        )}
      </main>
    </div>
  )
}
