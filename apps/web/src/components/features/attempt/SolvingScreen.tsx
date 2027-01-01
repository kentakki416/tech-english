"use client"

import Link from "next/link"
import { unstable_rethrow } from "next/navigation"
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react"

import {
  type InProgressAttempt,
  SUBMIT_ATTEMPT_MAX_WORD_LENGTH,
  SUBMIT_ATTEMPT_MAX_WORD_LOOKUPS,
  type SubmitAttemptRequest,
} from "@repo/api-schema"

import type { SubmitAttemptActionResult } from "@/app/attempts/[id]/actions"
import { PassageInlineText } from "@/components/features/passage/PassageInlineText"
import { PassageReader, type ReaderFontSize, type ReaderReadAloud } from "@/components/features/passage/PassageReader"
import { SourceMeta } from "@/components/features/passage/SourceMeta"
import { useDictionaryLookup } from "@/components/features/passage/use-dictionary-lookup"
import { useReaderFontSize } from "@/components/features/passage/use-reader-font-size"
import { useRememberedPassageListPath } from "@/components/features/passage/use-remembered-passage-list-path"
import { buildReadAloudDockClassName } from "@/components/features/read-aloud/read-aloud-dock-class-name"
import { ReadAloudBar, ReturnToReadingButton } from "@/components/features/read-aloud/ReadAloudBar"
import { useReadAloud } from "@/components/features/read-aloud/use-read-aloud"
import { useReadingAutoScroll } from "@/components/features/read-aloud/use-reading-auto-scroll"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { Keycap } from "@/components/ui/Keycap"
import { SoundEffectToggle } from "@/components/ui/SoundEffectToggle"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import {
  type AttemptProgress,
  readAttemptProgress,
  removeAttemptProgress,
  type WordLookupRecord,
  writeAttemptProgress,
} from "@/features/attempt/attempt-progress"
import { PARAGRAPH_PLAYBACK_UPSELL, type ProUpsell } from "@/features/plan/pro-upsell"
import type { ReadAloudEntitlements } from "@/features/read-aloud/read-aloud-entitlements"
import { defineClassNames } from "@/libs/class-names"
import { useSoundEffects } from "@/libs/sound-effects"
import { useActiveSeconds } from "@/libs/use-active-seconds"
import { useIsClient } from "@/libs/use-is-client"

import { AttributionNote } from "./AttributionNote"
import { ExpiredDialog } from "./ExpiredDialog"
import { PauseOverlay } from "./PauseOverlay"
import { QuestionPanel } from "./QuestionPanel"
import { QuestionSheet } from "./QuestionSheet"
import { QuestionTabs } from "./QuestionTabs"
import { ShortcutsDialog } from "./ShortcutsDialog"
import { SubmitButton } from "./SubmitButton"
import { SubmitConfirmDialog } from "./SubmitConfirmDialog"
import { determineTimerPhase, type TimerPhase } from "./timer-phase"
import { TimerReadout } from "./TimerReadout"
import { useAttemptShortcuts } from "./use-attempt-shortcuts"
import { useQuestionNavigation } from "./use-question-navigation"

/**
 * ページが挑戦の ID を bind して渡す提出の Server Action
 */
type SubmitAttemptAction = (input: SubmitAttemptRequest) => Promise<SubmitAttemptActionResult>

type RestoredProgress = Omit<AttemptProgress, "version">

const FONT_SIZE_OPTIONS: { key: ReaderFontSize, label: string, sizeClass: string }[] = [
  { key: "sm", label: "小", sizeClass: defineClassNames("text-[11px]") },
  { key: "md", label: "中", sizeClass: defineClassNames("text-[13px]") },
  { key: "lg", label: "大", sizeClass: defineClassNames("text-[15px]") },
]

const EXPIRY_CHECK_INTERVAL_MS = 60 * 1000

const SUBMIT_FAILED_MESSAGE = "提出できませんでした。時間をおいて再度お試しください。"

/**
 * 全問に答えたときに読み上げだけで伝える文。1024px 未満はキーの案内が出ずタッチで解くことが多いので、どの幅でも押せる「提出する」とキーの両方を伝える。
 * キーは下の段の「⌘ ↵ 提出」と同じものを、読み上げで分かる書き方（↵ を Enter）にする
 */
const ALL_ANSWERED_ANNOUNCEMENT = "全問に答えました。「提出する」か ⌘ + Enter で提出できます"

const PROGRESS_LINE_CLASS: Record<TimerPhase, string> = defineClassNames({
  normal: "bg-primary/70",
  overtime: "w-full bg-wrong",
  warning: "bg-warning",
})

const STATUS_DOT_CLASS: Record<TimerPhase, string> = defineClassNames({
  normal: "bg-primary",
  overtime: "bg-wrong",
  warning: "bg-warning",
})

const STATUS_LABEL: Record<TimerPhase, string> = {
  normal: "読解中",
  overtime: "時間超過",
  warning: "残りわずか",
}

const HEADER_BUTTON_CLASS = defineClassNames(`${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS}`)

/**
 * 1024px 未満は、読み上げのバーが本文の列の下の余白（`pb-20`）の上、閉じた設問シート（64px）の上 16px に止まり、その間に裏の本文の行が見えるので、
 * 同じ高さを `canvas` の地で埋める。余白の内側に収まるので、送れる量は変わらない。
 * バーの下の角の外も、1024px 以上（buildReadAloudDockClassName）と同じく外側の箱の地で埋める
 */
const READ_ALOUD_SHEET_GAP_FILL_CLASS = defineClassNames("max-lg:bg-clip-content max-lg:bg-[linear-gradient(to_top,var(--color-canvas)_var(--radius-xl),transparent_var(--radius-xl))] max-lg:after:absolute max-lg:after:inset-x-0 max-lg:after:top-full max-lg:after:h-4 max-lg:after:bg-canvas")

/**
 * 単語の記録の文字（表層形・見出し語）が、空白だけでない、提出で受け付ける長さ（SUBMIT_ATTEMPT_MAX_WORD_LENGTH）以内の文字列かを判定する
 */
const isValidWordText = (text: unknown): boolean => typeof text === "string" && text.trim().length > 0 && text.trim().length <= SUBMIT_ATTEMPT_MAX_WORD_LENGTH

/**
 * 単語を調べた記録が、提出の検証を通る形かを判定する。表層形と見出し語が有効で、source が glossary なら正の glossaryEntryId を、dictionary なら null を持つときに true を返す
 */
const isValidWordLookup = (lookup: WordLookupRecord): boolean =>
  isValidWordText(lookup.surface)
  && isValidWordText(lookup.lemma)
  && (lookup.source === "glossary"
    ? Number.isInteger(lookup.glossaryEntryId) && (lookup.glossaryEntryId ?? 0) > 0
    : lookup.source === "dictionary" && lookup.glossaryEntryId === null)

/**
 * 端末に保存した途中経過を読み、いまの挑戦に無い設問・選択肢・ブロックと提出の検証を通らない単語の記録を除いて返す。保存が無いときは null を返す
 */
const restoreProgress = (
  attempt: InProgressAttempt,
  blockIndexes: { readable: Set<number>, translatable: Set<number> },
): RestoredProgress | null => {
  const saved = readAttemptProgress(attempt.id)
  if (saved === null) return null

  const translatableQuestionIds = new Set(attempt.questions.flatMap(question => (question.prompt_ja !== null ? [question.id] : [])))
  const answers: Record<number, number> = {}
  for (const question of attempt.questions) {
    const choiceIndex = saved.answers[question.id]
    if (Number.isInteger(choiceIndex) && choiceIndex >= 0 && choiceIndex < question.choices.length) {
      answers[question.id] = choiceIndex
    }
  }
  /**
   * 古い保存や壊れた値のせいで提出できなくならないよう、どの値も今の挑戦と提出の検証に合うものだけを残す
   */
  return {
    answers,
    elapsedSeconds: Number.isFinite(saved.elapsedSeconds) ? Math.max(0, Math.floor(saved.elapsedSeconds)) : 0,
    listenedBlockIndexes: [...new Set(saved.listenedBlockIndexes)].filter(index => blockIndexes.readable.has(index)),
    translatedBlockIndexes: [...new Set(saved.translatedBlockIndexes)].filter(index => blockIndexes.translatable.has(index)),
    translatedQuestionIds: [...new Set(saved.translatedQuestionIds)].filter(id => translatableQuestionIds.has(id)),
    wordLookups: saved.wordLookups.filter(isValidWordLookup).slice(0, SUBMIT_ATTEMPT_MAX_WORD_LOOKUPS),
  }
}

/**
 * 読解の挑戦の解答画面。hydration が終わったら key を変えて解答の本体を作り直し、端末（localStorage）に保存した回答・経過秒数・アシストの記録を初期値にする。
 * 作り直すまでタイマーは動かさない
 */
export function SolvingScreen({
  attempt,
  readAloudEntitlements,
  submitAction,
}: {
  attempt: InProgressAttempt
  readAloudEntitlements: ReadAloudEntitlements
  submitAction: SubmitAttemptAction
}) {
  const isHydrated = useIsClient()
  /**
   * サーバーの HTML とのずれを防ぐため、途中経過は hydration が終わってから読む
   */
  return (
    <SolvingSession
      key={isHydrated ? "hydrated" : "server"}
      attempt={attempt}
      isHydrated={isHydrated}
      readAloudEntitlements={readAloudEntitlements}
      submitAction={submitAction}
    />
  )
}

/**
 * 解答画面の本体。本文（単語のカード・和訳・読み上げ付き）・設問・タイマーを表示し、回答・設問の移動・和訳・読み上げ・一時停止・提出を、ボタンとキーボードショートカットで受け付ける。
 * 途中経過を端末に保存し続け、期限が切れたら期限切れのダイアログを出す。読み上げの Pro だけの使い方（readAloudEntitlements で使えないもの）は、押すと Pro の案内を出す
 */
function SolvingSession({
  attempt,
  isHydrated,
  readAloudEntitlements,
  submitAction,
}: {
  attempt: InProgressAttempt
  isHydrated: boolean
  readAloudEntitlements: ReadAloudEntitlements
  submitAction: SubmitAttemptAction
}) {
  const { questions } = attempt

  /**
   * 和訳のあるブロック（code 以外）。全文訳で「見た段落」に足す対象
   */
  const translatableBlockIndexes = useMemo(
    () => new Set(attempt.blocks.flatMap((block, index) => (block.type !== "code" && block.translation_ja !== null ? [index] : []))),
    [attempt.blocks],
  )

  /**
   * 読み上げるブロック（code 以外）。聞いた段落として戻してよい対象
   */
  const readableBlockIndexes = useMemo(
    () => new Set(attempt.blocks.flatMap((block, index) => (block.type !== "code" ? [index] : []))),
    [attempt.blocks],
  )

  const [savedProgress] = useState(() => (
    isHydrated ? restoreProgress(attempt, { readable: readableBlockIndexes, translatable: translatableBlockIndexes }) : null
  ))
  const [answers, setAnswers] = useState<Record<number, number>>(savedProgress?.answers ?? {})
  const [isPaused, setIsPaused] = useState(false)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false)
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [showAllTranslations, setShowAllTranslations] = useState(false)
  /**
   * いま和訳を表示している段落
   */
  const [translatedBlocks, setTranslatedBlocks] = useState<Set<number>>(() => new Set())
  /**
   * 和訳を一度でも見た段落（提出の translated_block_count）
   */
  const [viewedTranslationBlocks, setViewedTranslationBlocks] = useState<Set<number>>(() => new Set(savedProgress?.translatedBlockIndexes))
  /**
   * いま和訳を出している設問
   */
  const [translatedQuestions, setTranslatedQuestions] = useState<Set<number>>(() => new Set())
  /**
   * 和訳を一度でも出した設問（提出の translated_question_count）
   */
  const [viewedTranslationQuestions, setViewedTranslationQuestions] = useState<Set<number>>(() => new Set(savedProgress?.translatedQuestionIds))
  const [wordLookups, setWordLookups] = useState<WordLookupRecord[]>(savedProgress?.wordLookups ?? [])
  /**
   * 読み上げを 1 秒以上聞いた段落（提出の listened_block_count）
   */
  const [listenedBlocks, setListenedBlocks] = useState<Set<number>>(() => new Set(savedProgress?.listenedBlockIndexes))
  const [isExpired, setIsExpired] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, startSubmitting] = useTransition()
  const pressedSubmitButtonRef = useRef<HTMLButtonElement | null>(null)
  const [fontSize, setFontSize] = useReaderFontSize()
  const lookupDictionary = useDictionaryLookup()
  const passageListPath = useRememberedPassageListPath()

  /**
   * 読み上げを聞いた段落を、聞いた段落の集合（提出の listened_block_count）に足す
   */
  const recordListenedBlock = useCallback((blockIndex: number) => {
    setListenedBlocks(current => (current.has(blockIndex) ? current : new Set(current).add(blockIndex)))
  }, [])

  /**
   * hydration の後に作り直す前の描画（key が server）では取得しない（取得を 1 回にする）
   */
  const readAloud = useReadAloud({
    attemptId: attempt.id,
    blocks: attempt.blocks,
    canChangeRate: readAloudEntitlements.can_change_playback_rate,
    isEnabled: isHydrated,
    onBlockListened: recordListenedBlock,
  })
  const { pause: pauseReadAloud, playBlock: playReadAloudBlock, stop: stopReadAloud } = readAloud
  const followedReading = readAloudEntitlements.can_follow_highlight ? readAloud.reading : null
  const readAloudDockRef = useRef<HTMLDivElement>(null)
  const [isWordCardOpen, setIsWordCardOpen] = useState(false)
  const autoScroll = useReadingAutoScroll({
    activeBlockIndex: readAloudEntitlements.can_follow_highlight ? (readAloud.playback?.blockIndex ?? null) : null,
    dockRef: readAloudDockRef,
    isWordCardOpen,
    readingSegmentStart: followedReading?.segmentStart ?? null,
  })
  const { resumeFollowing } = autoScroll
  const [readAloudUpsell, setReadAloudUpsell] = useState<ProUpsell | null>(null)

  const isRunning = isHydrated && !isPaused && !isExpired && !isSubmitting
  const elapsedSeconds = useActiveSeconds({ initialSeconds: savedProgress?.elapsedSeconds ?? 0, isRunning })
  const timeLimitSeconds = attempt.time_limit_seconds
  const remainingSeconds = timeLimitSeconds - elapsedSeconds
  const timerPhase = determineTimerPhase(remainingSeconds, timeLimitSeconds)
  const isOvertime = timerPhase === "overtime"
  const remainingRatio = timeLimitSeconds > 0 ? Math.max(0, Math.min(1, remainingSeconds / timeLimitSeconds)) : 0
  const answeredCount = questions.filter(question => answers[question.id] !== undefined).length
  const isModalOpen = isConfirmOpen || isShortcutsOpen || isExpired

  /**
   * 途中経過を端末に保存する（経過秒数が変わる毎秒と、回答・アシストが変わるたび）。画面が非表示になったときにも書く。
   * hydration 前（保存を読む前）に書くと保存を 0 で上書きしてしまうので書かない。
   * 期限切れになったら（期限の確認・提出の 409）もう提出できないので、途中経過を消してそれ以降は書かない
   */
  useEffect(() => {
    if (!isHydrated) return
    if (isExpired) {
      removeAttemptProgress(attempt.id)
      return
    }
    const progress: RestoredProgress = {
      answers,
      elapsedSeconds,
      listenedBlockIndexes: [...listenedBlocks],
      translatedBlockIndexes: [...viewedTranslationBlocks],
      translatedQuestionIds: [...viewedTranslationQuestions],
      wordLookups,
    }
    writeAttemptProgress(attempt.id, progress)
    /**
     * 画面が非表示になったときに、途中経過を端末に書く
     */
    const writeProgressOnHide = () => {
      if (document.visibilityState === "hidden") writeAttemptProgress(attempt.id, progress)
    }
    document.addEventListener("visibilitychange", writeProgressOnHide)
    return () => document.removeEventListener("visibilitychange", writeProgressOnHide)
  }, [answers, attempt.id, elapsedSeconds, isExpired, isHydrated, listenedBlocks, viewedTranslationBlocks, viewedTranslationQuestions, wordLookups])

  /**
   * 期限（開始から 24 時間）を 1 分ごとと画面に戻ったときに確かめる。端末の時計のずれは server_now で補正する
   */
  useEffect(() => {
    if (!isHydrated) return
    const serverOffsetMs = Date.parse(attempt.server_now) - Date.now()
    const expiresAtMs = Date.parse(attempt.expires_at)
    /**
     * 端末の時計を server_now で補正した今が期限を過ぎていたら、期限切れにして開いているダイアログを閉じ、読み上げを止める
     */
    const expireIfOverdue = () => {
      if (Date.now() + serverOffsetMs < expiresAtMs) return
      setIsExpired(true)
      setIsConfirmOpen(false)
      setIsShortcutsOpen(false)
      stopReadAloud()
    }
    const timer = window.setInterval(expireIfOverdue, EXPIRY_CHECK_INTERVAL_MS)
    document.addEventListener("visibilitychange", expireIfOverdue)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", expireIfOverdue)
    }
  }, [attempt.expires_at, attempt.server_now, isHydrated, stopReadAloud])

  const { advanceAfterAnswer, advanceDirection, clearAdvanceDirection, currentIndex, isSubmitNudged, moveQuestion } = useQuestionNavigation({
    /**
     * 再開したときは最初の未回答の設問から
     */
    initialIndex: Math.max(0, questions.findIndex(question => savedProgress?.answers[question.id] === undefined)),
    isRunning,
    questions,
  })

  const sound = useSoundEffects()
  const { playChoice } = sound
  const isReadAloudPlaying = readAloud.playback?.isPlaying ?? false

  /**
   * 設問の回答に選択肢を記録し、前と違う選択肢を選んだときは選んだ音を鳴らす。まだの設問に答えたときは次のまだの設問へ送る。提出中は何もしない
   */
  const chooseAnswer = useCallback((questionId: number, choiceIndex: number) => {
    if (isSubmitting) return
    /**
     * 読み上げの再生中は鳴らさない（読み上げと重なって聞き取りにくくなるため）
     */
    if (answers[questionId] !== choiceIndex && !isReadAloudPlaying) playChoice()
    setAnswers(current => ({ ...current, [questionId]: choiceIndex }))
    advanceAfterAnswer(questionId, choiceIndex, answers)
  }, [advanceAfterAnswer, answers, isReadAloudPlaying, isSubmitting, playChoice])

  /**
   * 本文の段落の和訳を出し入れし、和訳を一度でも見た段落（提出の translated_block_count）に足す
   */
  const toggleBlockTranslation = useCallback((blockIndex: number) => {
    setTranslatedBlocks((current) => {
      const next = new Set(current)
      if (next.has(blockIndex)) next.delete(blockIndex)
      else next.add(blockIndex)
      return next
    })
    setViewedTranslationBlocks(current => (current.has(blockIndex) ? current : new Set(current).add(blockIndex)))
  }, [])

  /**
   * 設問の和訳を出し入れし、和訳を一度でも出した設問（提出の translated_question_count）に足す
   */
  const toggleQuestionTranslation = useCallback((questionId: number) => {
    setTranslatedQuestions((current) => {
      const next = new Set(current)
      if (next.has(questionId)) next.delete(questionId)
      else next.add(questionId)
      return next
    })
    setViewedTranslationQuestions(current => (current.has(questionId) ? current : new Set(current).add(questionId)))
  }, [])

  /**
   * 全文訳の表示を切り替える。表示にするときは、和訳のある段落を全部、和訳を一度でも見た段落に足す
   */
  const toggleAllTranslations = () => {
    if (!showAllTranslations) setViewedTranslationBlocks(current => new Set([...current, ...translatableBlockIndexes]))
    setShowAllTranslations(!showAllTranslations)
  }

  /**
   * 単語を調べた記録を足す。提出の検証を通らない記録と、提出できる件数（SUBMIT_ATTEMPT_MAX_WORD_LOOKUPS）を超える分は足さない
   */
  const recordWordLookup = useCallback((lookup: WordLookupRecord) => {
    if (!isValidWordLookup(lookup)) return
    /**
     * 同じ単語でも毎回足す（結果画面の一覧はサーバーが重複を除く）
     */
    setWordLookups(current => (current.length >= SUBMIT_ATTEMPT_MAX_WORD_LOOKUPS ? current : [...current, lookup]))
  }, [])

  /**
   * 全文の読み上げを再生・一時停止する。待機中に再生を始めるときは、読み上げ中の段落を追うスクロールも再開する
   */
  const toggleReadAloud = () => {
    if (readAloud.playback === null) resumeFollowing()
    readAloud.togglePlay()
  }

  /**
   * 段落 1 つの読み上げを再生・一時停止し、読み上げ中の段落を追うスクロールを再開する。段落ごとに再生できないときは、Pro の案内を出す
   */
  const playBlock = useCallback((blockIndex: number) => {
    if (!readAloudEntitlements.can_play_by_paragraph) {
      setReadAloudUpsell(PARAGRAPH_PLAYBACK_UPSELL)
      return
    }
    resumeFollowing()
    playReadAloudBlock(blockIndex)
  }, [playReadAloudBlock, readAloudEntitlements.can_play_by_paragraph, resumeFollowing])

  /**
   * 解答を一時停止・再開する。一時停止するときは読み上げも止め、再開しても読み上げは自動で再開しない（再生ボタンで再開する）
   */
  const togglePause = () => {
    if (!isPaused) pauseReadAloud()
    setIsPaused(value => !value)
  }

  /**
   * 前の提出の失敗の文を消して、提出の確認のダイアログを開く
   */
  const openSubmitConfirm = () => {
    setSubmitError(null)
    setIsConfirmOpen(true)
  }

  /**
   * 提出の確認とショートカットの一覧のダイアログを閉じる
   */
  const closeDialogs = () => {
    setIsConfirmOpen(false)
    setIsShortcutsOpen(false)
  }

  /**
   * 回答とアシストの記録を Server Action で提出し、読み上げを止める。提出中は何もしない。
   * 期限切れが返ったら期限切れのダイアログに切り替え、ほかの失敗では確認のダイアログを開いて失敗の文を出す
   */
  const submitAttempt = () => {
    if (isSubmitting) return
    setSubmitError(null)
    stopReadAloud()
    const input: SubmitAttemptRequest = {
      active_seconds: elapsedSeconds,
      answers: questions.map(question => ({ question_id: question.id, selected_choice_index: answers[question.id] ?? null })),
      listened_block_count: listenedBlocks.size,
      translated_block_count: viewedTranslationBlocks.size,
      translated_question_count: viewedTranslationQuestions.size,
      word_lookups: wordLookups.map(lookup => ({
        glossary_entry_id: lookup.glossaryEntryId,
        lemma: lookup.lemma,
        source: lookup.source,
        surface: lookup.surface,
      })),
    }
    startSubmitting(async () => {
      let result: SubmitAttemptActionResult
      try {
        result = await submitAction(input)
      } catch (error) {
        /**
         * 成功すると Server Action の redirect が例外として届く。結果画面への遷移は Next.js に任せる
         */
        unstable_rethrow(error)
        setSubmitError(SUBMIT_FAILED_MESSAGE)
        setIsConfirmOpen(true)
        return
      }
      if (result.error === "expired") {
        setIsConfirmOpen(false)
        setIsExpired(true)
        return
      }
      setSubmitError(SUBMIT_FAILED_MESSAGE)
      setIsConfirmOpen(true)
    })
  }

  /**
   * 提出を求めた「提出する」（上部バーかシート。キーで求めたときは null）を覚え、まだの設問が無ければ確認せずに提出し、あれば確認のダイアログを開く
   */
  const requestSubmit = (submitButton: HTMLButtonElement | null) => {
    // Safari はクリックで押したボタンにフォーカスを移さないので、document.activeElement ではなく押したボタンを覚える
    pressedSubmitButtonRef.current = submitButton
    if (answeredCount === questions.length) submitAttempt()
    else openSubmitConfirm()
  }

  // 確認なしの提出の間は押した「提出する」が押せなくなってフォーカスが body に落ち、失敗で開いた確認のダイアログは body を覚えて閉じても戻さないので、
  // 閉じたら押した「提出する」へ戻す。ダイアログが戻したフォーカスと、ほかへ移したフォーカスは奪わない
  useEffect(() => {
    if (isConfirmOpen || document.activeElement !== document.body) return
    pressedSubmitButtonRef.current?.focus()
  }, [isConfirmOpen])

  useAttemptShortcuts({
    isDialogOpen: isConfirmOpen || isShortcutsOpen,
    isEnabled: isRunning,
    isSubmitting,
    onChoose: (choiceIndex) => {
      const currentQuestion = questions[currentIndex]
      if (currentQuestion && choiceIndex < currentQuestion.choices.length) chooseAnswer(currentQuestion.id, choiceIndex)
    },
    onCloseDialog: closeDialogs,
    onMoveQuestion: delta => moveQuestion(currentIndex + delta),
    onOpenShortcuts: () => setIsShortcutsOpen(true),
    onRequestSubmit: () => requestSubmit(null),
    onToggleAllTranslations: toggleAllTranslations,
    onToggleReadAloud: toggleReadAloud,
  })

  const readerReadAloud: ReaderReadAloud = {
    activeBlockIndex: readAloud.playback?.blockIndex ?? null,
    isAvailable: readAloud.availability === "ready",
    playingBlockIndex: readAloud.playback?.mode === "block" && readAloud.playback.isPlaying ? readAloud.playback.blockIndex : null,
    reading: followedReading,
    onPlayBlock: playBlock,
  }

  const statusLabel = isExpired ? "期限切れ" : isPaused ? "一時停止中" : STATUS_LABEL[timerPhase]

  return (
    <>
      {/*
        * 全画面共通の背景の光（`.app-backdrop`）は本文の後ろにあると読みにくいため、画面全体を `canvas` の単色で覆う。
        * 下の段の「?」の押せる範囲が画面の下へはみ出し、`overflow-hidden` ではこの箱がその分スクロールでき、
        * 本文の `scrollIntoView` で画面ごと上へずれるので、スクロールできない `overflow-clip` で切る
        */}
      <div className="flex h-dvh flex-col overflow-clip bg-canvas" inert={isModalOpen}>
        <header className="relative z-20 flex h-14 shrink-0 items-center gap-3 border-b border-line bg-canvas px-3 sm:px-4">
          <Link
            className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-sm text-fg-muted hover:bg-raised hover:text-fg ${HEADER_BUTTON_CLASS}`}
            href={passageListPath}
            title="途中経過はこの端末に保存され、24 時間以内なら再開できます"
          >
            <svg aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M15 18l-6-6 6-6" />
            </svg>
            中断
          </Link>
          <div className="hidden min-w-0 flex-1 items-center gap-3 md:flex">
            <span className="truncate font-reading text-[15px] text-fg"><PassageInlineText text={attempt.passage.title} /></span>
            <span className="hidden xl:inline-flex">
              <SourceMeta name={attempt.attribution.source_name} />
            </span>
          </div>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <TimerReadout isPending={!isHydrated} remainingSeconds={remainingSeconds} timeLimitSeconds={timeLimitSeconds} />
            <div aria-label="文字サイズ" className="ml-2 hidden items-center rounded-md border border-line p-0.5 md:flex" role="group">
              {FONT_SIZE_OPTIONS.map(option => (
                <button
                  key={option.key}
                  aria-label={`文字サイズ ${option.label}`}
                  aria-pressed={fontSize === option.key}
                  className={`grid h-7 w-11 place-items-center rounded font-reading ${HEADER_BUTTON_CLASS} ${option.sizeClass} ${
                    fontSize === option.key ? "bg-raised text-fg" : "text-fg-muted hover:text-fg"
                  }`}
                  onClick={() => setFontSize(option.key)}
                  type="button"
                >
                  A
                </button>
              ))}
            </div>
            <SoundEffectToggle className="h-8" isEnabled={sound.isEnabled} showsLabel={false} onToggle={sound.toggleSoundEnabled} />
            <button
              aria-pressed={showAllTranslations}
              className={`h-8 rounded-md border px-2.5 text-sm transition-colors disabled:pointer-events-none disabled:opacity-40 ${HEADER_BUTTON_CLASS} ${
                showAllTranslations ? "border-primary/60 bg-primary-wash text-primary" : "border-line text-fg-muted hover:border-line-strong hover:text-fg"
              }`}
              disabled={isPaused}
              onClick={toggleAllTranslations}
              type="button"
            >
              全文訳
            </button>
            <button
              aria-label={isPaused ? "再開する" : "一時停止"}
              className={`grid size-8 place-items-center rounded-md border text-fg-muted hover:border-line-strong hover:text-fg ${HEADER_BUTTON_CLASS} ${
                isPaused ? "border-line-strong bg-raised" : "border-line"
              }`}
              onClick={togglePause}
              type="button"
            >
              {isPaused ? (
                <svg aria-hidden className="size-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M7 5v14l12-7z" /></svg>
              ) : (
                <svg aria-hidden className="size-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>
              )}
            </button>
            <div className="hidden lg:block">
              <SubmitButton isNudged={isSubmitNudged} isSubmitting={isSubmitting} size="sm" onSubmit={requestSubmit} />
            </div>
          </div>
          <div aria-hidden className="absolute inset-x-0 -bottom-px h-0.5 bg-line">
            <div
              className={`h-full transition-[width] duration-1000 ease-linear ${isHydrated ? PROGRESS_LINE_CLASS[timerPhase] : "invisible"}`}
              style={isOvertime ? undefined : { width: `${remainingRatio * 100}%` }}
            />
          </div>
        </header>

        {/* 行の高さを決めないと、設問の列の中身が画面より高いときに行が伸び、2 列の下端が下の段の裏で切れて送っても届かない */}
        <div className="relative flex-1 overflow-hidden lg:grid lg:grid-cols-[minmax(0,1fr)_420px] lg:grid-rows-[minmax(0,1fr)]">
          {/*
            * ミニプレーヤーは本文の列の下端に sticky で固定する。止まる位置はスクロール領域の padding の内側なので、
            * スマホ幅は閉じた設問シート（64px）の上、PC は下端から 20px。一時停止中は main が inert なので押せない。
            * 1024px 未満で設問シートを開いている間は、シートの裏に隠れた本文に Tab と読み上げで移らないよう見えなくする。
            * 見えなくするのはシートが開き切った後（300ms）にし、開く途中で本文が消えて見えないようにする。
            * 閉じたシートの分（pb-20）はスクロールの余白にも取り、Tab で移った本文の「訳」などがシートの裏に入らないようにする。
            * 上のバーは本文の列の外にあるので、段落の頭を送る所に上のバーの高さ（`--reader-top-bar-h`）を足さない
            */}
          <main
            className={`h-full overflow-y-auto pt-8 pr-5 pb-20 pl-1 [--reader-top-bar-h:0px] max-lg:scroll-pb-20 sm:px-6 lg:px-10 lg:pb-5 ${isSheetOpen ? "max-lg:invisible max-lg:transition-[visibility] max-lg:duration-300" : ""}`}
            inert={isPaused}
            {...autoScroll.scrollHandlers}
          >
            <div className="mx-auto max-w-3xl">
              <PassageReader
                blocks={attempt.blocks}
                fontSize={fontSize}
                glossary={attempt.glossary}
                readAloud={readerReadAloud}
                showAllTranslations={showAllTranslations}
                translatedBlocks={translatedBlocks}
                onLookupDictionary={lookupDictionary}
                onLookupWord={recordWordLookup}
                onToggleTranslation={toggleBlockTranslation}
                onWordCardOpenChange={setIsWordCardOpen}
              />
              <AttributionNote attribution={attempt.attribution} />
            </div>
            <div ref={readAloudDockRef} className={`pointer-events-none sticky bottom-0 z-10 mx-auto mt-8 max-w-3xl pl-11 sm:pl-14 ${buildReadAloudDockClassName({ isActive: readAloud.playback !== null, isUpsellOpen: readAloudUpsell !== null })} ${READ_ALOUD_SHEET_GAP_FILL_CLASS}`}>
              <div className="pointer-events-auto">
                {readAloudEntitlements.can_follow_highlight && readAloud.playback !== null && !autoScroll.isFollowing && <ReturnToReadingButton onClick={resumeFollowing} />}
                <ReadAloudBar
                  isShortcutVisible
                  availability={readAloud.availability}
                  blocks={attempt.blocks}
                  canChangeRate={readAloudEntitlements.can_change_playback_rate}
                  playback={readAloud.playback}
                  progress={readAloud.progress}
                  rate={readAloud.rate}
                  upsell={readAloudUpsell}
                  onRateChange={readAloud.setRate}
                  onStop={stopReadAloud}
                  onToggle={toggleReadAloud}
                  onUpsellChange={setReadAloudUpsell}
                />
              </div>
            </div>
          </main>

          <aside aria-label="設問" className="hidden h-full border-l border-line bg-surface lg:block" inert={isPaused}>
            <QuestionPanel
              answers={answers}
              currentIndex={currentIndex}
              enterDirection={advanceDirection}
              questions={questions}
              translatedQuestionIds={translatedQuestions}
              onChoose={chooseAnswer}
              onMove={moveQuestion}
              onToggleTranslation={toggleQuestionTranslation}
            />
          </aside>

          <QuestionSheet
            answeredCount={answeredCount}
            currentIndex={currentIndex}
            isInert={isPaused}
            isOpen={isSheetOpen}
            questionCount={questions.length}
            submitButton={<SubmitButton isBlock isNudged={isSubmitNudged} isSubmitting={isSubmitting} onSubmit={requestSubmit} />}
            tabs={<QuestionTabs answers={answers} currentIndex={currentIndex} questions={questions} onMove={moveQuestion} />}
            onToggle={() => {
              /**
               * 開き直したシートで、送った先の中身の動きとフォーカスの移動をもう一度起こさない
               */
              clearAdvanceDirection()
              setIsSheetOpen(value => !value)
            }}
          >
            <QuestionPanel
              answers={answers}
              currentIndex={currentIndex}
              enterDirection={advanceDirection}
              isNavigationVisible={false}
              questions={questions}
              translatedQuestionIds={translatedQuestions}
              onChoose={chooseAnswer}
              onMove={moveQuestion}
              onToggleTranslation={toggleQuestionTranslation}
            />
          </QuestionSheet>

          {isPaused && <PauseOverlay onResume={() => setIsPaused(false)} />}
        </div>

        <footer className="hidden h-8 shrink-0 items-center gap-4 border-t border-line bg-surface px-3 text-[12px] whitespace-nowrap text-fg-muted lg:flex">
          <span className="flex items-center gap-1.5">
            <span aria-hidden className={`size-1.5 rounded-full ${isPaused || isExpired ? "bg-fg-faint" : STATUS_DOT_CLASS[timerPhase]}`} />
            {statusLabel}
          </span>
          <span aria-hidden className="h-3 w-px bg-line-strong" />
          <span className="tabular-nums">{attempt.passage.word_count} 語</span>
          <span aria-hidden className="h-3 w-px bg-line-strong" />
          <span className="tabular-nums">回答 {answeredCount} / {questions.length}</span>
          {/* 1280px 未満では 1 行に入らないので隠す。同じ数は結果の画面の「アシストの使用」に出る */}
          <span className="hidden items-center gap-4 xl:flex">
            <span aria-hidden className="h-3 w-px bg-line-strong" />
            <span className="tabular-nums">和訳 {viewedTranslationBlocks.size} 段落</span>
            <span className="tabular-nums">設問訳 {viewedTranslationQuestions.size} 問</span>
            <span className="tabular-nums">単語 {wordLookups.length} 回</span>
            <span className="tabular-nums">読み上げ {listenedBlocks.size} 段落</span>
          </span>
          <div className="ml-auto flex items-center gap-4">
            <span className="flex items-center gap-1.5"><Keycap>T</Keycap>全文訳</span>
            <span className="flex items-center gap-1.5"><Keycap>R</Keycap>読み上げ</span>
            <span className="flex items-center gap-1.5"><Keycap>J</Keycap><Keycap>K</Keycap>設問</span>
            <span className="flex items-center gap-1.5"><Keycap>⌘</Keycap><Keycap>↵</Keycap>提出</span>
            <button className={`flex items-center gap-1.5 rounded hover:text-fg ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS}`} onClick={() => setIsShortcutsOpen(true)} type="button">
              <Keycap>?</Keycap>ショートカット
            </button>
          </div>
        </footer>
        {/* 全問に答えたことは「提出する」の光でしか見えないので、提出の仕方と合わせて読み上げでも 1 回伝える */}
        <p aria-live="polite" className="sr-only">{isSubmitNudged ? ALL_ANSWERED_ANNOUNCEMENT : ""}</p>
      </div>

      {isConfirmOpen && (
        <SubmitConfirmDialog
          errorMessage={submitError}
          isSubmitting={isSubmitting}
          unansweredCount={questions.length - answeredCount}
          onCancel={() => setIsConfirmOpen(false)}
          onSubmit={submitAttempt}
        />
      )}
      {isShortcutsOpen && <ShortcutsDialog onClose={() => setIsShortcutsOpen(false)} />}
      {isExpired && <ExpiredDialog passage={attempt.passage} />}
    </>
  )
}
