"use client"

import { useEffect, useRef, useState } from "react"

import type { ReviewVocabularyCardRequest } from "@repo/api-schema"

import { Button } from "@/components/ui/Button"
import { Keycap } from "@/components/ui/Keycap"
import { useActiveSeconds } from "@/libs/use-active-seconds"

import { CardStackBehind, PaperCardBack, PaperCardFront, PaperSheet, type VocabularyCard } from "./PaperCard"
import type { PronunciationControls } from "./PronunciationButtons"
import type { Pronunciation, PronunciationTarget } from "./use-pronunciation"
import { useVocabularyShortcuts } from "./use-vocabulary-shortcuts"

type Grade = ReviewVocabularyCardRequest["grade"]

/**
 * 面を差し替えるまでの時間（めくる動き animate-card-flip の半分。カードが真横を向いた瞬間）
 */
const FLIP_HALF_MS = 220

/**
 * 答えたカードが横に飛んでいく時間
 */
const LEAVE_DURATION_MS = 300

/**
 * 出てすぐはめくらない時間。視差効果を減らす設定ではすぐ次のカードになるので、「覚えた」のダブルクリックの 2 回目が
 * 同じ位置の「めくる」に当たって、思い出す前に裏が出ないようにする
 */
const INPUT_GUARD_MS = 250

/**
 * 利用者が視差効果を減らす設定（prefers-reduced-motion: reduce）にしているかを返す
 */
const isReducedMotion = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/**
 * 単語カードを 1 枚出す。カードを押すか「めくる」・Space で表と裏をめくり（横に回り、真横を向いた瞬間に面を差し替える）、
 * めくった後は「まだ」「覚えた」（← →）で答える。答えるとカードを横に飛ばしてから、見ていた秒数と合わせて onAnswer に渡す。
 * めくると意味を live region で読み上げ、2 枚目からは出たときにカードへフォーカスを移す。出たときに単語の発音の mp3 を読んでおき、めくる・答えると発音を止める
 */
export function FlashCard({
  card,
  isFirst,
  pronunciation,
  remainingCount,
  onAnswer,
  onFlip,
}: {
  card: VocabularyCard
  /**
   * 1 回分の最初のカード（フォーカスを動かさない）
   */
  isFirst: boolean
  pronunciation: Pronunciation
  /**
   * このカードの後ろに残っている枚数（束の厚み）
   */
  remainingCount: number
  onAnswer: (grade: Grade, activeSeconds: number) => void
  onFlip: () => void
}) {
  const [isFlipped, setIsFlipped] = useState(false)
  const [isBackShown, setIsBackShown] = useState(false)
  const [flipCount, setFlipCount] = useState(0)
  const [leaving, setLeaving] = useState<"left" | "right" | null>(null)
  const activeSeconds = useActiveSeconds({ initialSeconds: 0, isRunning: leaving === null })
  const cardRef = useRef<HTMLDivElement>(null)
  const readyAtRef = useRef(Number.POSITIVE_INFINITY)

  useEffect(() => {
    readyAtRef.current = performance.now() + INPUT_GUARD_MS
    if (!isFirst) cardRef.current?.focus({ preventScroll: true })
  }, [isFirst])

  const { preload, stop: stopPronunciation } = pronunciation
  const wordUrl = card.pronunciation.word_url
  useEffect(() => {
    if (wordUrl) preload(wordUrl)
  }, [preload, wordUrl])

  const pronunciationControls: PronunciationControls = {
    /**
     * target（単語か 1 文）の発音を、鳴っていなければ鳴らし、鳴っていれば止める
     */
    onToggle: (target: PronunciationTarget) => {
      /**
       * 答えて飛んでいく間は鳴らさない（次のカードに前のカードの再生中の表示が残らないように）
       */
      if (leaving) return
      const { sentence } = card.pronunciation
      if (target === "word" && wordUrl) pronunciation.toggle("word", { url: wordUrl })
      if (target === "sentence" && sentence) pronunciation.toggle("sentence", { endMs: sentence.end_ms, startMs: sentence.start_ms, url: sentence.url })
    },
    playing: pronunciation.playing,
  }

  /**
   * カードを表と裏でめくる。発音を止め、めくる動きの真ん中（FLIP_HALF_MS 後）で見える面を差し替えて、カードへフォーカスを移し onFlip を呼ぶ。
   * 答えて飛んでいく間と、出てすぐ（INPUT_GUARD_MS の間）は何もしない
   */
  const flip = () => {
    if (leaving || performance.now() < readyAtRef.current) return
    stopPronunciation()
    const nextIsFlipped = !isFlipped
    setIsFlipped(nextIsFlipped)
    if (isReducedMotion()) {
      setIsBackShown(nextIsFlipped)
    } else {
      setFlipCount(count => count + 1)
      window.setTimeout(() => setIsBackShown(nextIsFlipped), FLIP_HALF_MS)
    }
    /**
     * 「めくる」ボタンはめくると消えるので、フォーカスをカードに移す（Tab で次に答えのボタンへ進めるように）
     */
    cardRef.current?.focus({ preventScroll: true })
    onFlip()
  }

  /**
   * めくった後のカードに grade（覚えた・まだ）で答える。発音を止め、覚えたなら右・まだなら左へカードを飛ばしてから、
   * 見ていた秒数と合わせて onAnswer に渡す。視差効果を減らす設定ではすぐ渡す
   */
  const answer = (grade: Grade) => {
    if (!isFlipped || leaving) return
    stopPronunciation()
    if (isReducedMotion()) {
      onAnswer(grade, activeSeconds)
      return
    }
    setLeaving(grade === "remembered" ? "right" : "left")
    window.setTimeout(() => onAnswer(grade, activeSeconds), LEAVE_DURATION_MS)
  }

  useVocabularyShortcuts({ onAnswer: answer, onFlip: flip })

  return (
    <div className="mx-auto w-full max-w-[560px]">
      <p aria-live="polite" className="sr-only">{isBackShown ? `意味：${card.meaning_ja}` : ""}</p>
      <div className="relative">
        <CardStackBehind count={remainingCount} />
        <div className="relative motion-safe:animate-card-rise">
          <div
            className={`transition-[translate,rotate,opacity] duration-300 ease-out ${
              leaving === "right" ? "translate-x-[115%] rotate-12 opacity-0" : leaving === "left" ? "translate-x-[-115%] -rotate-12 opacity-0" : ""
            }`}
          >
            {/**
              * カードの中身はボタンに入れず、そのまま読み上げられるようにする（クリックでもめくれる。キーボードは「めくる」ボタンと Space）
              */}
            <div
              ref={cardRef}
              aria-roledescription="単語カード"
              className="cursor-pointer rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-focus/70 focus-visible:ring-offset-4 focus-visible:ring-offset-canvas"
              onClick={flip}
              role="group"
              tabIndex={-1}
            >
              {/**
                * めくり終わった後は変形を残さない（3D の変形が残ると文字がぼやけるため）
                */}
              <div key={flipCount} className={flipCount > 0 ? "motion-safe:animate-card-flip" : ""}>
                <PaperSheet className="relative h-[440px] sm:h-[380px]" tone={isBackShown ? "back" : "front"}>
                  {isBackShown
                    ? <PaperCardBack card={card} pronunciation={pronunciationControls} />
                    : <PaperCardFront card={card} pronunciation={pronunciationControls} />}
                </PaperSheet>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-14 flex h-24 items-start justify-center gap-3">
        {isFlipped ? (
          <>
            {/**
              * 覚えていないのは誤りではないので、不正解の朱を使わず副ボタンにする
              */}
            <Button className="min-w-36" variant="secondary" onClick={() => answer("forgot")}>
              <Keycap isInButton>←</Keycap>まだ
            </Button>
            <Button className="min-w-36" onClick={() => answer("remembered")}>
              覚えた<Keycap isInButton>→</Keycap>
            </Button>
          </>
        ) : (
          <div className="text-center">
            <Button className="min-w-44" variant="secondary" onClick={flip}>
              めくる<Keycap isInButton>Space</Keycap>
            </Button>
            <p className="mt-3 text-xs text-fg-faint">意味を思い出してから、めくりましょう。</p>
          </div>
        )}
      </div>
    </div>
  )
}
