"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"

import { defineClassNames } from "@/libs/class-names"
import {
  formatSeconds,
  MOCK_BLOCKS,
  MOCK_DICTIONARY,
  MOCK_GLOSSARY,
  MOCK_HIDDEN_GLOSSARY_IDS,
  MOCK_PASSAGE,
  MOCK_QUESTIONS,
} from "@/libs/mock-data"

import { Keycap, SourceMeta } from "../../_components/parts"
import { PassageReader, type ReaderFontSize } from "../../_components/PassageReader"
import { ReadAloudBar, ReturnToReadingButton, useReadAloudMock } from "../../_components/ReadAloud"

export type SolvingMockState = "audio_pending" | "confirm" | "normal" | "overtime" | "paused" | "reading" | "warning"

const INITIAL_REMAINING: Record<SolvingMockState, number> = {
  audio_pending: 252,
  confirm: 96,
  normal: 252,
  overtime: -83,
  paused: 252,
  reading: 231,
  warning: 48,
}

const VISIBLE_GLOSSARY = MOCK_GLOSSARY.filter(entry => !MOCK_HIDDEN_GLOSSARY_IDS.includes(entry.id))

/**
 * 本文をスクロールするキー。読み上げ中に押されたら自動スクロールを止める
 */
const SCROLL_KEYS = ["ArrowDown", "ArrowUp", "End", "Home", "PageDown", "PageUp", " "]

const CHOICE_LETTERS = ["A", "B", "C", "D"]

const PROSE_BLOCK_INDEXES = MOCK_BLOCKS.flatMap((block, index) => (block.type === "code" ? [] : [index]))

const FONT_SIZE_OPTIONS: { key: ReaderFontSize, label: string, sizeClass: string }[] = [
  { key: "sm", label: "小", sizeClass: defineClassNames("text-[11px]") },
  { key: "md", label: "中", sizeClass: defineClassNames("text-[13px]") },
  { key: "lg", label: "大", sizeClass: defineClassNames("text-[15px]") },
]

const SHORTCUTS: { keys: string[], label: string }[] = [
  { keys: ["1", "2", "3", "4"], label: "選択肢 A〜D を選ぶ" },
  { keys: ["J"], label: "次の設問へ" },
  { keys: ["K"], label: "前の設問へ" },
  { keys: ["T"], label: "全文の和訳を切り替え" },
  { keys: ["R"], label: "読み上げの再生・一時停止" },
  { keys: ["Esc"], label: "単語のカードを閉じる" },
  { keys: ["⌘", "Enter"], label: "提出する" },
  { keys: ["?"], label: "この一覧を表示" },
]

/**
 * 解答の残り時間を「残り m:ss」、超えたら「超過 +m:ss」で表示する（残りが制限時間の 20% 以下なら注意の色）
 */
function TimerReadout({ remaining }: { remaining: number }) {
  const isOvertime = remaining < 0
  const isWarning = !isOvertime && remaining <= MOCK_PASSAGE.timeLimitSeconds * 0.2
  return (
    <div
      aria-live="off"
      className={`flex items-baseline gap-1.5 tabular-nums ${isOvertime ? "text-wrong" : isWarning ? "text-primary" : "text-fg"}`}
    >
      <span className="text-[11px] text-fg-muted">{isOvertime ? "超過" : "残り"}</span>
      <span className="text-lg font-semibold tracking-tight">
        {isOvertime ? `+${formatSeconds(-remaining)}` : formatSeconds(remaining)}
      </span>
    </div>
  )
}

/**
 * 設問の区画（モック）。設問の番号のボタン（回答済みには印）、今の設問の問いと選択肢 A〜D、前後の設問へのボタンを表示する。
 * 番号と前後のボタンで onMove、選択肢で onChoose、「訳」で onToggleTranslation を呼び、和訳を出している設問は問いと選択肢の和訳も表示する
 */
function QuestionPanel({
  answers,
  currentIndex,
  isLabelVisible = true,
  translatedQuestionIds,
  onChoose,
  onMove,
  onToggleTranslation,
}: {
  answers: Record<number, number | null>
  currentIndex: number
  isLabelVisible?: boolean
  translatedQuestionIds: Set<number>
  onChoose: (questionId: number, choiceIndex: number) => void
  onMove: (index: number) => void
  onToggleTranslation: (questionId: number) => void
}) {
  const question = MOCK_QUESTIONS[currentIndex]
  const isTranslated = translatedQuestionIds.has(question.id)
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-1 border-b border-line px-4 py-3">
        {isLabelVisible && <span className="mr-2 text-xs text-fg-muted">設問</span>}
        {MOCK_QUESTIONS.map((item, index) => {
          const isAnswered = answers[item.id] !== undefined && answers[item.id] !== null
          return (
            <button
              aria-current={index === currentIndex ? "step" : undefined}
              aria-label={`Q${index + 1}${isAnswered ? "（回答済み）" : ""}`}
              className={`relative grid h-8 w-9 place-items-center rounded-md text-sm tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-focus/60 ${
                index === currentIndex ? "bg-raised text-fg ring-1 ring-line-strong" : "text-fg-muted hover:bg-raised hover:text-fg"
              }`}
              key={item.id}
              onClick={() => onMove(index)}
              type="button"
            >
              {index + 1}
              <span
                aria-hidden
                className={`absolute bottom-1 size-1 rounded-full ${isAnswered ? "bg-primary" : "bg-transparent"}`}
              />
            </button>
          )
        })}
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-6">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-fg-muted">Q{currentIndex + 1}</p>
          <button
            aria-label={isTranslated ? "設問の和訳を隠す" : "設問の和訳を表示"}
            aria-pressed={isTranslated}
            className={`shrink-0 rounded border px-1.5 py-0.5 font-ui text-[11px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-focus/60 ${
              isTranslated ? "border-primary/50 bg-primary-wash text-primary" : "border-line-strong text-fg-muted hover:text-fg"
            }`}
            onClick={() => onToggleTranslation(question.id)}
            type="button"
          >
            訳
          </button>
        </div>
        <h2 className="mt-2 font-reading text-[17px] leading-relaxed text-fg">{question.prompt}</h2>
        {isTranslated && <p className="mt-1.5 font-ui text-[14px] leading-relaxed text-fg-muted">{question.promptJa}</p>}
        <ul className="mt-5 space-y-2.5">
          {question.choices.map((choice, choiceIndex) => {
            const isSelected = answers[question.id] === choiceIndex
            return (
              <li key={choiceIndex}>
                <button
                  aria-pressed={isSelected}
                  className={`flex w-full items-start gap-3 rounded-lg border px-3 py-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-focus/60 ${
                    isSelected
                      ? "border-primary/70 bg-primary-wash"
                      : "border-line hover:border-line-strong hover:bg-raised"
                  }`}
                  onClick={() => onChoose(question.id, choiceIndex)}
                  type="button"
                >
                  <span
                    className={`grid size-6 shrink-0 place-items-center rounded-md border font-code text-xs ${
                      isSelected ? "border-primary bg-primary text-on-primary" : "border-line-strong text-fg-muted"
                    }`}
                  >
                    {CHOICE_LETTERS[choiceIndex]}
                  </span>
                  <span className="flex flex-col pt-px">
                    <span className="font-reading text-[15.5px] leading-snug text-fg">{choice}</span>
                    {isTranslated && question.choicesJa !== null && (
                      <span className="mt-1 font-ui text-[13px] leading-snug text-fg-muted">{question.choicesJa[choiceIndex]}</span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-3">
        <button
          disabled={currentIndex === 0}
          className="inline-flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-fg-muted outline-none hover:bg-raised hover:text-fg focus-visible:ring-2 focus-visible:ring-focus/60 disabled:pointer-events-none disabled:opacity-40"
          onClick={() => onMove(currentIndex - 1)}
          type="button"
        >
          <span className="hidden lg:inline"><Keycap>K</Keycap></span>
          前の設問
        </button>
        <button
          disabled={currentIndex === MOCK_QUESTIONS.length - 1}
          className="inline-flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-fg-muted outline-none hover:bg-raised hover:text-fg focus-visible:ring-2 focus-visible:ring-focus/60 disabled:pointer-events-none disabled:opacity-40"
          onClick={() => onMove(currentIndex + 1)}
          type="button"
        >
          次の設問
          <span className="hidden lg:inline"><Keycap>J</Keycap></span>
        </button>
      </div>
    </div>
  )
}

/**
 * 画面の上に重ねるダイアログの枠。children を、labelledBy の見出しの付いたダイアログとして表示する
 */
function Dialog({ children, labelledBy }: { children: React.ReactNode, labelledBy: string }) {
  return (
    <div aria-labelledby={labelledBy} aria-modal className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4 backdrop-blur-sm" role="dialog">
      <div className="w-full max-w-md rounded-xl border border-line-strong bg-raised p-6 shadow-2xl">{children}</div>
    </div>
  )
}

/**
 * 問題を解く画面（モック）。上のバー（中断・題と出典・残り時間・文字サイズ・効果音・全文訳・一時停止・提出）、本文（単語の意味・段落の訳・読み上げ）、
 * 読み上げのミニプレーヤー、設問の区画（1024px 未満は下のシート）、下の状態の行を表示する。提出で確認のダイアログを、? でショートカットの一覧を開き、
 * キーで選択肢・設問の移動・訳・読み上げを操作する。initialState でモックの状態を決める
 */
export function SolvingScreen({ initialState }: { initialState: SolvingMockState }) {
  const [answers, setAnswers] = useState<Record<number, number | null>>(
    initialState === "confirm" ? { 1: 1, 2: 2, 3: 1 } : { 1: 1, 2: 2 },
  )
  const [currentIndex, setCurrentIndex] = useState(initialState === "confirm" ? 3 : 2)
  const [remaining, setRemaining] = useState(INITIAL_REMAINING[initialState])
  const [isPaused, setIsPaused] = useState(initialState === "paused")
  const [isConfirmOpen, setIsConfirmOpen] = useState(initialState === "confirm")
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false)
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [showAllTranslations, setShowAllTranslations] = useState(false)
  const [translatedBlocks, setTranslatedBlocks] = useState<Set<number>>(new Set())
  const [viewedTranslations, setViewedTranslations] = useState<Set<number>>(new Set([2]))
  const [translatedQuestions, setTranslatedQuestions] = useState<Set<number>>(new Set())
  const [viewedQuestionTranslations, setViewedQuestionTranslations] = useState<Set<number>>(new Set())
  const [lookupCount, setLookupCount] = useState(2)
  const [fontSize, setFontSize] = useState<ReaderFontSize>("md")
  const [isSoundEnabled, setIsSoundEnabled] = useState(true)
  const [isFollowing, setIsFollowing] = useState(true)
  const isAudioAvailable = initialState !== "audio_pending"
  const readAloud = useReadAloudMock({
    blocks: MOCK_BLOCKS,
    glossary: VISIBLE_GLOSSARY,
    initialState: initialState === "reading" ? { blockIndex: 1, isPlaying: true, mode: "all", wordIndex: 6 } : undefined,
  })
  const readingBlockIndex = readAloud.state.blockIndex
  const isReading = readingBlockIndex !== null

  const answeredCount = MOCK_QUESTIONS.filter(question => answers[question.id] !== undefined && answers[question.id] !== null).length
  const unansweredCount = MOCK_QUESTIONS.length - answeredCount
  const isOvertime = remaining < 0
  const progress = Math.max(0, Math.min(1, remaining / MOCK_PASSAGE.timeLimitSeconds))
  const isWarning = !isOvertime && progress <= 0.2

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!isPaused && document.visibilityState === "visible") setRemaining(value => value - 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [isPaused])

  /**
   * 設問（questionId）の和訳の表示・非表示を切り替え、その設問の和訳を見たことに数える
   */
  const toggleQuestionTranslation = useCallback((questionId: number) => {
    setTranslatedQuestions((current) => {
      const nextTranslatedQuestions = new Set(current)
      if (nextTranslatedQuestions.has(questionId)) nextTranslatedQuestions.delete(questionId)
      else nextTranslatedQuestions.add(questionId)
      return nextTranslatedQuestions
    })
    setViewedQuestionTranslations(current => new Set(current).add(questionId))
  }, [])

  /**
   * 全文訳の表示・非表示を切り替える。表示にしたら、全部の段落の和訳を見たことに数える
   */
  const toggleAllTranslations = useCallback(() => {
    setShowAllTranslations((value) => {
      if (!value) setViewedTranslations(new Set(PROSE_BLOCK_INDEXES))
      return !value
    })
  }, [])

  // 読み上げ中の段落が変わったら、その段落が見える位置までスクロールする（自動スクロールを止めていない間だけ）
  useEffect(() => {
    if (readingBlockIndex === null || !isFollowing) return
    document.getElementById(`block-${readingBlockIndex}`)?.scrollIntoView({ behavior: "smooth", block: "center" })
  }, [isFollowing, readingBlockIndex])

  /**
   * 一時停止と再開を切り替える。一時停止にするときは読み上げも止める
   */
  const togglePause = () => {
    if (!isPaused) readAloud.pause()
    setIsPaused(value => !value)
  }

  /**
   * 読み上げの再生と一時停止を切り替える。音声が無ければ何もせず、始めるときは読み上げの位置への自動スクロールを戻す
   */
  const toggleReadAloud = useCallback(() => {
    if (!isAudioAvailable) return
    if (!isReading) setIsFollowing(true)
    readAloud.togglePlay()
  }, [isAudioAvailable, isReading, readAloud])

  /**
   * 段落（blockIndex）だけを読み上げる。読み上げの位置への自動スクロールを戻す
   */
  const playBlock = (blockIndex: number) => {
    setIsFollowing(true)
    readAloud.playBlock(blockIndex)
  }

  /**
   * 読み上げの位置への自動スクロールを戻す
   */
  const returnToReading = () => setIsFollowing(true)

  /**
   * 読み上げ中なら、読み上げの位置への自動スクロールを止める
   */
  const stopFollowing = useCallback(() => {
    if (isReading && isFollowing) setIsFollowing(false)
  }, [isFollowing, isReading])

  /**
   * 設問（questionId）の答えに、選択肢（choiceIndex）を入れる
   */
  const chooseAnswer = useCallback((questionId: number, choiceIndex: number) => {
    setAnswers(value => ({ ...value, [questionId]: choiceIndex }))
  }, [])

  useEffect(() => {
    /**
     * キーで解答を操作する。⌘ / Ctrl + Enter で提出の確認、1〜4 で選択肢、J・K で設問の移動、T で全文訳、R で読み上げ、? でショートカットの一覧、Esc でダイアログを閉じる。
     * スクロールのキーでは自動スクロールを止め、入力欄にいるときと一時停止中は何もしない。⌘・Ctrl・Alt を押しながらのキーでは、提出の確認と自動スクロールを止めることだけをする
     */
    const handleKeydown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return
      if (isPaused) return
      if (SCROLL_KEYS.includes(event.key)) stopFollowing()
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        setIsConfirmOpen(true)
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (["1", "2", "3", "4"].includes(event.key)) chooseAnswer(MOCK_QUESTIONS[currentIndex].id, Number(event.key) - 1)
      if (event.key === "j") setCurrentIndex(value => Math.min(value + 1, MOCK_QUESTIONS.length - 1))
      if (event.key === "k") setCurrentIndex(value => Math.max(value - 1, 0))
      if (event.key === "t") toggleAllTranslations()
      if (event.key === "r") toggleReadAloud()
      if (event.key === "?") setIsShortcutsOpen(value => !value)
      if (event.key === "Escape") {
        setIsShortcutsOpen(false)
        setIsConfirmOpen(false)
      }
    }
    window.addEventListener("keydown", handleKeydown)
    return () => window.removeEventListener("keydown", handleKeydown)
  }, [chooseAnswer, currentIndex, isPaused, stopFollowing, toggleAllTranslations, toggleReadAloud])

  /**
   * 段落（blockIndex）の和訳の表示・非表示を切り替え、その段落の和訳を見たことに数える
   */
  const toggleTranslation = (blockIndex: number) => {
    setTranslatedBlocks((value) => {
      const nextTranslatedBlocks = new Set(value)
      if (nextTranslatedBlocks.has(blockIndex)) nextTranslatedBlocks.delete(blockIndex)
      else nextTranslatedBlocks.add(blockIndex)
      return nextTranslatedBlocks
    })
    setViewedTranslations(value => new Set(value).add(blockIndex))
  }

  const statusLabel = isPaused ? "一時停止中" : isOvertime ? "時間超過" : "読解中"

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-canvas">
      <header className="relative z-20 flex h-14 shrink-0 items-center gap-3 border-b border-line bg-canvas px-3 sm:px-4">
        <Link
          className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-sm text-fg-muted outline-none hover:bg-raised hover:text-fg focus-visible:ring-2 focus-visible:ring-focus/60"
          href="/mock/passages"
        >
          <svg aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          中断
        </Link>
        <div className="hidden min-w-0 flex-1 items-center gap-3 md:flex">
          <span className="truncate font-reading text-[15px] text-fg">{MOCK_PASSAGE.title}</span>
          <span className="hidden xl:inline-flex"><SourceMeta kind={MOCK_PASSAGE.kind} name={MOCK_PASSAGE.sourceName} /></span>
        </div>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <TimerReadout remaining={remaining} />
          <div aria-label="文字サイズ" className="ml-2 hidden items-center rounded-md border border-line p-0.5 md:flex" role="group">
            {FONT_SIZE_OPTIONS.map(option => (
              <button
                aria-label={`文字サイズ ${option.label}`}
                aria-pressed={fontSize === option.key}
                className={`grid h-7 w-7 place-items-center rounded font-reading outline-none focus-visible:ring-2 focus-visible:ring-focus/60 ${option.sizeClass} ${
                  fontSize === option.key ? "bg-raised text-fg" : "text-fg-muted hover:text-fg"
                }`}
                key={option.key}
                onClick={() => setFontSize(option.key)}
                type="button"
              >
                A
              </button>
            ))}
          </div>
          <button
            aria-label="効果音"
            aria-pressed={isSoundEnabled}
            className="inline-flex h-8 items-center rounded-md px-2 text-fg-muted outline-none hover:bg-raised hover:text-fg focus-visible:ring-2 focus-visible:ring-focus/60"
            onClick={() => setIsSoundEnabled(value => !value)}
            title={isSoundEnabled ? "効果音をオフにする" : "効果音をオンにする"}
            type="button"
          >
            <svg aria-hidden className="size-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24">
              <path d="M11 5 6 9H3v6h3l5 4V5Z" />
              {isSoundEnabled ? <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /> : <path d="m16 9 6 6M22 9l-6 6" />}
            </svg>
          </button>
          <button
            aria-pressed={showAllTranslations}
            className={`h-8 rounded-md border px-2.5 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-focus/60 ${
              showAllTranslations ? "border-primary/60 bg-primary-wash text-primary" : "border-line text-fg-muted hover:border-line-strong hover:text-fg"
            }`}
            onClick={toggleAllTranslations}
            type="button"
          >
            全文訳
          </button>
          <button
            aria-label={isPaused ? "再開する" : "一時停止"}
            className="grid size-8 place-items-center rounded-md border border-line text-fg-muted outline-none hover:border-line-strong hover:text-fg focus-visible:ring-2 focus-visible:ring-focus/60"
            onClick={togglePause}
            type="button"
          >
            {isPaused ? (
              <svg aria-hidden className="size-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M7 5v14l12-7z" /></svg>
            ) : (
              <svg aria-hidden className="size-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>
            )}
          </button>
          <button
            className="hidden h-8 rounded-md bg-primary px-3.5 text-sm font-semibold text-on-primary outline-none transition-colors hover:bg-primary-bright focus-visible:ring-2 focus-visible:ring-focus/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas lg:block"
            onClick={() => setIsConfirmOpen(true)}
            type="button"
          >
            提出する
          </button>
        </div>
        <div aria-hidden className="absolute inset-x-0 -bottom-px h-0.5 bg-line">
          <div
            className={`h-full transition-[width] duration-1000 ease-linear ${isOvertime ? "w-full bg-wrong" : isWarning ? "bg-primary-bright" : "bg-primary/70"}`}
            style={isOvertime ? undefined : { width: `${progress * 100}%` }}
          />
        </div>
      </header>

      <div className="relative flex-1 overflow-hidden lg:grid lg:grid-cols-[minmax(0,1fr)_420px]">
        <main
          className="h-full overflow-y-auto pt-8 pr-5 pb-20 pl-1 sm:px-6 lg:px-10 lg:pb-5"
          onTouchMove={stopFollowing}
          onWheel={stopFollowing}
        >
          <div className="mx-auto max-w-3xl">
            <PassageReader
              blocks={MOCK_BLOCKS}
              dictionary={MOCK_DICTIONARY}
              fontSize={fontSize}
              glossary={MOCK_GLOSSARY}
              hiddenGlossaryIds={MOCK_HIDDEN_GLOSSARY_IDS}
              isReadAloudAvailable={isAudioAvailable}
              readAloud={readAloud.state}
              showAllTranslations={showAllTranslations}
              translatedBlocks={translatedBlocks}
              onLookup={() => setLookupCount(value => value + 1)}
              onPlayBlock={playBlock}
              onToggleTranslation={toggleTranslation}
            />
            <p className="mt-10 border-t border-line pt-4 pl-11 text-xs leading-relaxed text-fg-faint sm:pl-14">
              出典：{MOCK_PASSAGE.sourceName}（{MOCK_PASSAGE.license}）。一部を抜粋・改変しています。
            </p>
          </div>
          <div className="pointer-events-none sticky bottom-0 z-10 mx-auto mt-8 max-w-3xl pl-11 sm:pl-14">
            <div className="pointer-events-auto">
              {isReading && !isFollowing && <ReturnToReadingButton onClick={returnToReading} />}
              <ReadAloudBar
                blocks={MOCK_BLOCKS}
                isAvailable={isAudioAvailable}
                progress={readAloud.progress}
                rate={readAloud.rate}
                state={readAloud.state}
                onRateChange={readAloud.setRate}
                onStop={readAloud.stop}
                onToggle={toggleReadAloud}
              />
            </div>
          </div>
        </main>

        <aside aria-label="設問" className="hidden h-full border-l border-line bg-surface lg:block">
          <QuestionPanel
            answers={answers}
            currentIndex={currentIndex}
            translatedQuestionIds={translatedQuestions}
            onChoose={chooseAnswer}
            onMove={setCurrentIndex}
            onToggleTranslation={toggleQuestionTranslation}
          />
        </aside>

        <div
          className={`fixed inset-x-0 bottom-0 z-30 flex flex-col rounded-t-2xl border-t border-line-strong bg-surface shadow-[0_-12px_40px_rgb(0_0_0/0.4)] transition-[height] duration-300 lg:hidden ${
            isSheetOpen ? "h-[78dvh]" : "h-16"
          }`}
        >
          <button
            aria-expanded={isSheetOpen}
            className="flex h-16 w-full shrink-0 items-center gap-3 px-4 text-left outline-none"
            onClick={() => setIsSheetOpen(value => !value)}
            type="button"
          >
            <span className="absolute top-1.5 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-line-strong" />
            <span className="text-sm font-semibold text-fg">設問</span>
            <span className="text-sm text-fg-muted tabular-nums">回答 {answeredCount} / {MOCK_QUESTIONS.length}</span>
            <span className="ml-auto text-sm text-fg-muted">{isSheetOpen ? "本文に戻る" : `Q${currentIndex + 1} を開く`}</span>
          </button>
          {isSheetOpen && (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1">
                <QuestionPanel
                  answers={answers}
                  currentIndex={currentIndex}
                  isLabelVisible={false}
                  translatedQuestionIds={translatedQuestions}
                  onChoose={chooseAnswer}
                  onMove={setCurrentIndex}
                  onToggleTranslation={toggleQuestionTranslation}
                />
              </div>
              <div className="border-t border-line p-3">
                <button
                  className="h-11 w-full rounded-lg bg-primary text-sm font-semibold text-on-primary outline-none hover:bg-primary-bright focus-visible:ring-2 focus-visible:ring-focus/60"
                  onClick={() => setIsConfirmOpen(true)}
                  type="button"
                >
                  提出する
                </button>
              </div>
            </div>
          )}
        </div>

        {isPaused && (
          <div className="absolute inset-0 z-40 grid place-items-center bg-canvas px-6">
            <div className="max-w-sm text-center">
              <span aria-hidden className="mx-auto block size-4 rounded-[4px] border border-line-strong bg-heat-0" />
              <h2 className="mt-5 text-lg font-semibold text-fg">一時停止中</h2>
              <p className="mt-2 text-sm leading-relaxed text-fg-muted">
                本文と設問を隠しています。再開するとタイマーが動きます。
              </p>
              <button
                className="mt-6 h-10 rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary outline-none hover:bg-primary-bright focus-visible:ring-2 focus-visible:ring-focus/60"
                onClick={() => setIsPaused(false)}
                type="button"
              >
                再開する
              </button>
            </div>
          </div>
        )}
      </div>

      <footer className="hidden h-8 shrink-0 items-center gap-4 border-t border-line bg-surface px-3 text-[12px] text-fg-muted lg:flex">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className={`size-1.5 rounded-full ${isPaused ? "bg-fg-faint" : isOvertime ? "bg-wrong" : "bg-primary"}`} />
          {statusLabel}
        </span>
        <span className="h-3 w-px bg-line-strong" />
        <span className="tabular-nums">{MOCK_PASSAGE.wordCount} 語</span>
        <span className="h-3 w-px bg-line-strong" />
        <span className="tabular-nums">回答 {answeredCount} / {MOCK_QUESTIONS.length}</span>
        <span className="h-3 w-px bg-line-strong" />
        <span className="tabular-nums">和訳 {viewedTranslations.size} 段落</span>
        <span className="tabular-nums">設問訳 {viewedQuestionTranslations.size} 問</span>
        <span className="tabular-nums">単語 {lookupCount} 回</span>
        <span className="tabular-nums">読み上げ {readAloud.listenedBlocks.size} 段落</span>
        <div className="ml-auto flex items-center gap-4">
          <span className="flex items-center gap-1.5"><Keycap>T</Keycap>全文訳</span>
          <span className="flex items-center gap-1.5"><Keycap>R</Keycap>読み上げ</span>
          <span className="flex items-center gap-1.5"><Keycap>J</Keycap><Keycap>K</Keycap>設問</span>
          <span className="flex items-center gap-1.5"><Keycap>⌘</Keycap><Keycap>↵</Keycap>提出</span>
          <button className="flex items-center gap-1.5 hover:text-fg" onClick={() => setIsShortcutsOpen(true)} type="button">
            <Keycap>?</Keycap>ショートカット
          </button>
        </div>
      </footer>

      {isConfirmOpen && (
        <Dialog labelledBy="confirm-title">
          <h2 className="text-lg font-semibold text-fg" id="confirm-title">
            {unansweredCount > 0 ? `未回答の設問が ${unansweredCount} 問あります` : "回答を提出しますか？"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            {unansweredCount > 0 ? "未回答の設問は不正解として採点されます。" : ""}提出すると回答は変更できません。
          </p>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              className="h-10 rounded-lg border border-line-strong px-4 text-sm text-fg outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-focus/60"
              onClick={() => setIsConfirmOpen(false)}
              type="button"
            >
              {unansweredCount > 0 ? "戻って回答する" : "戻る"}
            </button>
            <Link
              className="grid h-10 place-items-center rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary outline-none hover:bg-primary-bright focus-visible:ring-2 focus-visible:ring-focus/60"
              href={`/mock/attempts/${MOCK_PASSAGE.id}/result`}
            >
              提出する
            </Link>
          </div>
        </Dialog>
      )}

      {isShortcutsOpen && (
        <Dialog labelledBy="shortcuts-title">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-fg" id="shortcuts-title">キーボードショートカット</h2>
            <button className="text-sm text-fg-muted hover:text-fg" onClick={() => setIsShortcutsOpen(false)} type="button">閉じる</button>
          </div>
          <dl className="mt-4 divide-y divide-line">
            {SHORTCUTS.map(shortcut => (
              <div className="flex items-center justify-between py-2.5" key={shortcut.label}>
                <dt className="text-sm text-fg">{shortcut.label}</dt>
                <dd className="flex gap-1">{shortcut.keys.map(key => <Keycap key={key}>{key}</Keycap>)}</dd>
              </div>
            ))}
          </dl>
        </Dialog>
      )}
    </div>
  )
}
