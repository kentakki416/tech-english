"use client"

import Link from "next/link"
import { useState, useTransition } from "react"

import type { ReviewVocabularyCardRequest } from "@repo/api-schema"

import type { ReviewVocabularyCardActionResult } from "@/app/vocabulary/session/actions"
import { ButtonLink } from "@/components/ui/Button"
import { SoundEffectToggle } from "@/components/ui/SoundEffectToggle"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { formatDayLabel } from "@/libs/format"
import { useSoundEffects } from "@/libs/sound-effects"

import { FlashCard } from "./FlashCard"
import { CardStackBehind, PaperSheet, type VocabularyCard } from "./PaperCard"
import { type CardAnswer, ProgressSquares, SessionReview } from "./SessionReview"
import { usePronunciation } from "./use-pronunciation"

type Grade = ReviewVocabularyCardRequest["grade"]

type ReviewAction = (input: ReviewVocabularyCardRequest) => Promise<ReviewVocabularyCardActionResult>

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
      <Link className={`inline-flex w-24 items-center gap-1 rounded-md px-2 py-1.5 text-sm text-fg-muted hover:bg-raised hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${TAP_TARGET_CLASS}`} href="/vocabulary">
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

function SessionDone({ nextDueDate }: { nextDueDate: string | null }) {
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
        {nextDueDate && <>次の復習は <span className="text-fg">{formatDayLabel(nextDueDate)}</span> です。</>}
        問題を解くと、新しい単語が増えます。
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/passages">問題を解く</ButtonLink>
        <ButtonLink href="/vocabulary" variant="secondary">単語帳のトップへ</ButtonLink>
      </div>
    </div>
  )
}

/**
 * 答えたら保存を待たずに次のカードへ進む。保存は Server Action で 1 枚ずつ行い、失敗したカードはふりかえりで送り直せる。
 * Server Action の呼び出し自体が失敗した（通信が切れた・デプロイで action が変わった）ときも失敗として扱い、エラー画面にしない。
 * カードの発音の再生はここで 1 つだけ持ち、カードに渡す
 */
export function VocabularySession({
  cards,
  initialXpTotal,
  nextDueDate,
  remainingCount,
  reviewAction,
}: {
  cards: VocabularyCard[]
  /**
   * 1 回分を始める前の XP の累計（統計を取れなかったら null）
   */
  initialXpTotal: number | null
  nextDueDate: string | null
  /**
   * この 1 回分を答え終えた後に、今日まだ出せる枚数
   */
  remainingCount: number
  reviewAction: ReviewAction
}) {
  const [answers, setAnswers] = useState<CardAnswer[]>([])
  const [, startSaving] = useTransition()
  const sound = useSoundEffects()
  const pronunciation = usePronunciation()
  const current = cards[answers.length]

  const save = (target: CardAnswer) => {
    startSaving(async () => {
      const result = await reviewAction({
        active_seconds: target.activeSeconds,
        client_review_id: target.clientReviewId,
        grade: target.grade,
        lemma: target.lemma,
      }).catch((): ReviewVocabularyCardActionResult => ({ status: "failed" }))
      startSaving(() => {
        setAnswers(previous => previous.map(item => (item.clientReviewId === target.clientReviewId
          ? { ...item, rewards: result.status === "saved" ? result.rewards : item.rewards, saveStatus: result.status }
          : item)))
      })
    })
  }

  const answer = (grade: Grade, activeSeconds: number) => {
    if (!current) return
    const next: CardAnswer = { activeSeconds, clientReviewId: crypto.randomUUID(), grade, lemma: current.lemma, rewards: null, saveStatus: "saving" }
    setAnswers(previous => [...previous, next])
    save(next)
  }

  const retryFailed = () => {
    const failed = answers.filter(item => item.saveStatus === "failed")
    setAnswers(previous => previous.map(item => (item.saveStatus === "failed" ? { ...item, saveStatus: "saving" } : item)))
    for (const item of failed) save(item)
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <SessionTopBar answers={answers} isSoundEnabled={sound.isEnabled} total={cards.length} onToggleSound={sound.toggle} />
      <main className="relative flex flex-1 flex-col justify-center overflow-x-clip px-4 py-8 sm:py-12">
        {cards.length === 0 ? (
          <SessionDone nextDueDate={nextDueDate} />
        ) : current ? (
          <FlashCard
            key={current.lemma}
            card={current}
            isFirst={answers.length === 0}
            pronunciation={pronunciation}
            remainingCount={cards.length - answers.length - 1}
            onAnswer={answer}
            onFlip={sound.playFlip}
          />
        ) : (
          <SessionReview answers={answers} cards={cards} initialXpTotal={initialXpTotal} remainingCount={remainingCount} onRetrySave={retryFailed} />
        )}
      </main>
    </div>
  )
}
