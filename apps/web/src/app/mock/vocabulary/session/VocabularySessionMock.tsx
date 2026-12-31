"use client"

import { useEffect, useState } from "react"

import { MOCK_VOCABULARY_CARDS, type MockVocabularyCard } from "@/libs/mock-data"

import { usePaperSound } from "../../_components/paper-sound"
import { CardStackBehind, PaperCardBack, PaperCardFront, PaperSheet } from "../../_components/PaperCard"
import type { MockPronunciation, PronunciationTarget } from "../../_components/PronunciationButtons"
import {
  AnswerButtons,
  FlipButton,
  type Grade,
  isReducedMotion,
  REVIEWED_GRADES,
  SessionDone,
  SessionReview,
  SessionTopBar,
} from "../../_components/VocabularySessionParts"

export type VocabularySessionMockState =
  | "back"
  | "done"
  | "front"
  | "no_sentence"
  | "pron_sentence"
  | "pron_word"
  | "review"
  | "save_failed"
  | "word_pending"

/**
 * カードが横に飛んでいく時間（答えたとき）
 */
const LEAVE_DURATION_MS = 300

/**
 * 面を差し替えるまでの時間（めくる動き animate-card-flip の半分。カードが真横を向いた瞬間）
 */
const FLIP_HALF_MS = 220

/**
 * モックの状態から、最初に答え終えたカードの答えと、カードをめくった状態で始めるかを決める
 */
const buildInitialProgress = (state: VocabularySessionMockState): { answers: Grade[], isFlipped: boolean } => {
  if (state === "review" || state === "save_failed") return { answers: REVIEWED_GRADES, isFlipped: false }
  return { answers: ["remembered", "forgot"], isFlipped: state === "back" || state === "pron_sentence" }
}

/**
 * キーを押した先がリンク・ボタン・入力欄（a・button・input・select・textarea）なら true を返す
 */
const isInteractiveTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && ["A", "BUTTON", "INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)

/**
 * ブラウザの音声合成を返す。無いブラウザでは null
 */
const getSpeechSynthesis = (): SpeechSynthesis | null => (typeof window.speechSynthesis === "undefined" ? null : window.speechSynthesis)

/**
 * 発音の再生（モック）。単語・1 文の発音をブラウザの音声合成で読み、再生中のもの（playing）と、止める関数・切り替える関数を返す。
 * 同じボタンをもう一度押すと止め、もう一方を押すと切り替える。音声合成が無いブラウザでは、少し待って再生を終えたことにする
 */
function usePronunciationMock(initialPlaying: PronunciationTarget | null) {
  const [playing, setPlaying] = useState<PronunciationTarget | null>(initialPlaying)

  /**
   * 発音の再生を止める
   */
  const stop = () => {
    getSpeechSynthesis()?.cancel()
    setPlaying(null)
  }

  /**
   * target（単語か 1 文）の text の発音を再生する。同じものを再生中なら止める
   */
  const toggle = (target: PronunciationTarget, text: string) => {
    const synthesis = getSpeechSynthesis()
    synthesis?.cancel()
    if (playing === target) {
      setPlaying(null)
      return
    }
    setPlaying(target)
    /**
     * 再生を終えたことにする（その間に別のものへ切り替えていなければ、再生中を空にする）
     */
    const endPlayback = () => setPlaying(current => (current === target ? null : current))
    if (!synthesis) {
      window.setTimeout(endPlayback, target === "word" ? 900 : 3000)
      return
    }
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = "en-US"
    utterance.rate = target === "word" ? 0.9 : 1
    utterance.onend = endPlayback
    synthesis.speak(utterance)
  }

  return { playing, stop, toggle }
}

/**
 * 単語帳のカード 1 枚。押すと onFlip を呼び、flipCount が増えるたびに横に回る動きを流す。shownFlipped なら裏を、でなければ表を表示する
 */
function FlipCard({
  card,
  flipCount,
  pronunciation,
  shownFlipped,
  onFlip,
}: {
  card: MockVocabularyCard
  flipCount: number
  pronunciation: MockPronunciation
  shownFlipped: boolean
  onFlip: () => void
}) {
  return (
    <div
      aria-roledescription="単語カード"
      className="block w-full cursor-pointer rounded-xl text-left outline-none"
      onClick={onFlip}
      role="group"
    >
      <div key={flipCount} className={flipCount > 0 ? "motion-safe:animate-card-flip" : ""}>
        <PaperSheet className="relative h-[440px] sm:h-[380px]" tone={shownFlipped ? "back" : "front"}>
          {shownFlipped ? <PaperCardBack card={card} pronunciation={pronunciation} /> : <PaperCardFront card={card} pronunciation={pronunciation} />}
        </PaperSheet>
      </div>
    </div>
  )
}

/**
 * 単語帳の 1 回分（モック）。上のバー、カードの束、めくる・答えるボタンを表示し、全部答えたらふりかえり、カードが無ければ今日の分が終わったことを出す。
 * Space / Enter でめくり、めくった後は → で覚えた、← でまだ。答えたカードは横に飛んで、次のカードが束から上がってくる。
 * めくるたびに紙をめくる音を鳴らす（上のバーで消せる）
 */
export function VocabularySessionMock({ initialState }: { initialState: VocabularySessionMockState }) {
  const cards = initialState === "done" ? [] : MOCK_VOCABULARY_CARDS
  const initialProgress = buildInitialProgress(initialState)
  const [answers, setAnswers] = useState<Grade[]>(initialProgress.answers)
  const [isFlipped, setIsFlipped] = useState(initialProgress.isFlipped)
  const [shownFlipped, setShownFlipped] = useState(initialProgress.isFlipped)
  const [flipCount, setFlipCount] = useState(0)
  const [leaving, setLeaving] = useState<"left" | "right" | null>(null)
  const sound = usePaperSound()
  const speech = usePronunciationMock(initialState === "pron_word" ? "word" : initialState === "pron_sentence" ? "sentence" : null)
  const currentCard = cards[answers.length]
  const pronunciation: MockPronunciation = {
    hasSentence: initialState !== "no_sentence",
    isWordReady: initialState !== "word_pending",
    onToggle: target => currentCard && speech.toggle(target, target === "word" ? currentCard.lemma : currentCard.sentence?.text.replace(/`/g, "") ?? ""),
    playing: speech.playing,
  }

  /**
   * カードをめくる（表と裏を切り替える）。発音を止めて紙をめくる音を鳴らし、真横を向く瞬間（FLIP_HALF_MS 後）に面を差し替える。
   * 動きを減らす設定ではすぐ差し替える。カードが飛んでいく途中は何もしない
   */
  const flip = () => {
    if (leaving) return
    speech.stop()
    const nextIsFlipped = !isFlipped
    setIsFlipped(nextIsFlipped)
    sound.play()
    if (isReducedMotion()) {
      setShownFlipped(nextIsFlipped)
      return
    }
    setFlipCount(count => count + 1)
    window.setTimeout(() => setShownFlipped(nextIsFlipped), FLIP_HALF_MS)
  }

  /**
   * めくった後のカードに答え（覚えた・まだ）を付ける。発音を止め、カードを答えの向きへ飛ばしてから次のカードへ進める（動きを減らす設定ではすぐ進める）。
   * めくる前と、飛んでいく途中は何もしない
   */
  const answer = (grade: Grade) => {
    if (!isFlipped || leaving) return
    speech.stop()
    /**
     * 答えを記録して、次のカードを表で出す状態に戻す
     */
    const recordAnswerAndShowNext = () => {
      setAnswers(previous => [...previous, grade])
      setIsFlipped(false)
      setShownFlipped(false)
      setFlipCount(0)
      setLeaving(null)
    }
    if (isReducedMotion()) {
      recordAnswerAndShowNext()
      return
    }
    setLeaving(grade === "remembered" ? "right" : "left")
    window.setTimeout(recordAnswerAndShowNext, LEAVE_DURATION_MS)
  }

  useEffect(() => {
    /**
     * キーでカードを操作する。Space / Enter でめくり（入力欄・ボタン・リンクにフォーカスがあるときはその要素に任せる）、→ で覚えた、← でまだを付ける。
     * 変換中と、⌘・Ctrl・Alt を押しているとき、カードが無いときは何もしない
     */
    const handleKeydown = (event: KeyboardEvent) => {
      if (event.isComposing || event.metaKey || event.ctrlKey || event.altKey || !currentCard) return
      if (event.key === " " || event.key === "Enter") {
        if (isInteractiveTarget(event.target)) return
        event.preventDefault()
        flip()
      } else if (event.key === "ArrowRight") {
        answer("remembered")
      } else if (event.key === "ArrowLeft") {
        answer("forgot")
      }
    }
    window.addEventListener("keydown", handleKeydown)
    return () => window.removeEventListener("keydown", handleKeydown)
  })

  return (
    <div className="flex min-h-dvh flex-col">
      <SessionTopBar answers={answers} isSoundEnabled={sound.isEnabled} total={cards.length} onToggleSound={sound.toggle} />

      <main className="relative flex flex-1 flex-col justify-center overflow-x-clip px-4 py-8 sm:py-12">
        {cards.length === 0 ? (
          <SessionDone />
        ) : !currentCard ? (
          <SessionReview answers={answers} cards={cards} hasSaveFailure={initialState === "save_failed"} />
        ) : (
          <div className="mx-auto w-full max-w-[560px]">
            <div className="relative">
              <CardStackBehind count={cards.length - answers.length - 1} />
              <div key={answers.length} className="relative motion-safe:animate-card-rise">
                <div
                  className={`transition-[translate,rotate,opacity] duration-300 ease-out ${
                    leaving === "right" ? "translate-x-[115%] rotate-12 opacity-0" : leaving === "left" ? "translate-x-[-115%] -rotate-12 opacity-0" : ""
                  }`}
                >
                  <FlipCard card={currentCard} flipCount={flipCount} pronunciation={pronunciation} shownFlipped={shownFlipped} onFlip={flip} />
                </div>
              </div>
            </div>

            <div className="mt-14 flex h-24 items-start justify-center gap-3">
              {isFlipped ? <AnswerButtons onAnswer={answer} /> : <FlipButton hint="意味を思い出してから、めくりましょう。" onFlip={flip} />}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
