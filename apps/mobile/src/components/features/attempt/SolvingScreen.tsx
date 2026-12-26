import { isAxiosError } from "axios"
import * as Haptics from "expo-haptics"
import { useRouter } from "expo-router"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { AppState, BackHandler, type FlatList, Platform, StyleSheet, Text, View } from "react-native"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"

import {
  type AttemptBlock,
  type InProgressAttempt,
  SUBMIT_ATTEMPT_MAX_WORD_LENGTH,
  SUBMIT_ATTEMPT_MAX_WORD_LOOKUPS,
  type SubmitAttemptRequest,
} from "@repo/api-schema"

import { PASSAGE_GUTTER_WIDTH, PassageReader, type ReaderReadAloud } from "@/components/features/passage/PassageReader"
import { useWordCard, WordCard } from "@/components/features/passage/WordCard"
import {
  READ_ALOUD_BAR_GAP,
  READ_ALOUD_BAR_SPACE,
  ReadAloudBar,
  ReturnToReadingButton,
} from "@/components/features/read-aloud/ReadAloudBar"
import { THEME_COLORS } from "@/const/design-theme"
import {
  type AttemptProgress,
  readAttemptProgress,
  removeAttemptProgress,
  type WordLookupRecord,
  writeAttemptProgress,
} from "@/features/attempt/attempt-progress"
import { attemptApi } from "@/features/attempt/attempt.api"
import { useAttemptStore } from "@/features/attempt/attempt.store"
import { useDictionaryLookup } from "@/features/dictionary/use-dictionary-lookup"
import { useReadAloud } from "@/features/read-aloud/use-read-aloud"
import { useReadAloudEntitlements } from "@/features/read-aloud/use-read-aloud-entitlements"
import { useReadingAutoScroll } from "@/features/read-aloud/use-reading-auto-scroll"
import { useSoundEffects } from "@/features/sound-effect/use-sound-effects"
import { useActiveSeconds } from "@/libs/use-active-seconds"

import { AttributionNote } from "./AttributionNote"
import { ExpiredNotice } from "./ExpiredNotice"
import { PauseOverlay } from "./PauseOverlay"
import { calculateClosedSheetHeight, QuestionSheet } from "./QuestionSheet"
import { SolvingTopBar } from "./SolvingTopBar"
import { SubmitConfirmModal } from "./SubmitConfirmModal"

type RestoredProgress = Omit<AttemptProgress, "version">

const EXPIRY_CHECK_INTERVAL_MS = 60 * 1000

/**
 * 経過秒数をこの秒数進むごとに端末へ保存する
 */
const SAVE_INTERVAL_SECONDS = 5

const SUBMIT_FAILED_MESSAGE = "提出できませんでした。時間をおいて再度お試しください。"

/**
 * 本文の下端の余白（閉じた設問シートと読み上げのミニプレーヤーの上に、最後の段落と出典を出し切るため）
 */
const CONTENT_BOTTOM_SPACE = 60

/**
 * 調べた単語の文字（surface・lemma）が、提出の検証を通る文字列（前後の空白を除いて 1 文字以上 SUBMIT_ATTEMPT_MAX_WORD_LENGTH 文字以下）か
 */
const isValidWordText = (text: unknown): boolean => typeof text === "string" && text.trim().length > 0 && text.trim().length <= SUBMIT_ATTEMPT_MAX_WORD_LENGTH

/**
 * 調べた単語の記録が、提出の検証を通る形か。surface・lemma の長さと、source が glossary のときだけ正の glossaryEntryId を持つことを確かめる
 */
const isValidWordLookup = (lookup: WordLookupRecord): boolean =>
  isValidWordText(lookup.surface)
  && isValidWordText(lookup.lemma)
  && (lookup.source === "glossary"
    ? Number.isInteger(lookup.glossaryEntryId) && (lookup.glossaryEntryId ?? 0) > 0
    : lookup.source === "dictionary" && lookup.glossaryEntryId === null)

/**
 * 端末に保存した途中経過を読み、いまの挑戦に無い設問・選択肢・ブロックと、提出の検証を通らない調べた単語の記録を除いて返す。
 * 経過秒数は 0 以上の整数にし、保存が無ければ null を返す
 */
const restoreProgress = async (
  attempt: InProgressAttempt,
  blockIndexes: { readable: Set<number>, translatable: Set<number> },
): Promise<RestoredProgress | null> => {
  const savedProgress = await readAttemptProgress(attempt.id)
  if (savedProgress === null) return null

  /**
   * 古い保存や壊れた値のせいで提出できなくならないように、いまの挑戦で使えない値を除く（web と同じ）
   */
  const translatableQuestionIds = new Set(attempt.questions.flatMap(question => (question.prompt_ja !== null ? [question.id] : [])))
  const answers: Record<number, number> = {}
  for (const question of attempt.questions) {
    const choiceIndex = savedProgress.answers[question.id]
    if (Number.isInteger(choiceIndex) && choiceIndex >= 0 && choiceIndex < question.choices.length) {
      answers[question.id] = choiceIndex
    }
  }
  return {
    answers,
    elapsedSeconds: Number.isFinite(savedProgress.elapsedSeconds) ? Math.max(0, Math.floor(savedProgress.elapsedSeconds)) : 0,
    /**
     * 聞いた段落は読み上げより前の保存に、和訳を出した設問は設問の和訳より前の保存には無い
     */
    listenedBlockIndexes: [...new Set(savedProgress.listenedBlockIndexes)].filter(index => blockIndexes.readable.has(index)),
    translatedBlockIndexes: [...new Set(savedProgress.translatedBlockIndexes)].filter(index => blockIndexes.translatable.has(index)),
    translatedQuestionIds: [...new Set(savedProgress.translatedQuestionIds)].filter(id => translatableQuestionIds.has(id)),
    wordLookups: savedProgress.wordLookups.filter(isValidWordLookup).slice(0, SUBMIT_ATTEMPT_MAX_WORD_LOOKUPS),
  }
}

/**
 * 挑戦中の問題を解く画面の本体。上部バー・本文・設問シート・一時停止・提出の確認を並べ、提出に成功したら結果画面に置き換える。
 *
 * - タイマーはアプリが前面にあり、端末の途中経過を戻し終え、一時停止・期限切れ・提出中でない間だけ進む
 * - 途中経過（回答・経過秒数・和訳を見た段落・調べた単語・読み上げを聞いた段落）は AsyncStorage に保存する。
 *   回答・アシストが変わったとき、経過秒数が 5 秒進むごと、アプリが前面でなくなったとき、画面を離れるときに書き、期限切れになったら消す
 * - 読み上げのミニプレーヤーは閉じた設問シートの上に浮かべる（設問シートを開いている間は出さない）。
 *   上部バーの一時停止・期限切れ・提出で読み上げも止める
 * - 読み上げの Pro だけの使い方（速度の変更・段落ごとの再生・単語の追従）は、今のプランで使えるときだけ出す
 */
export function SolvingScreen({ attempt }: { attempt: InProgressAttempt }) {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const setStoreAttempt = useAttemptStore(state => state.setStoreAttempt)
  const lookupDictionary = useDictionaryLookup()
  const { closeWordCard, showWordCard, wordCard } = useWordCard()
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

  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [currentIndex, setCurrentIndex] = useState(0)
  /**
   * 端末に保存していた経過秒数（タイマーの初期値）
   */
  const [savedSeconds, setSavedSeconds] = useState(0)
  /**
   * 端末の途中経過を戻し終えたか。それまではタイマーを動かさず、保存もしない（保存を 0 で上書きしないため）
   */
  const [isHydrated, setIsHydrated] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isExpired, setIsExpired] = useState(false)
  const [showAllTranslations, setShowAllTranslations] = useState(false)
  /**
   * いま和訳を表示している段落
   */
  const [translatedBlocks, setTranslatedBlocks] = useState<Set<number>>(() => new Set())
  /**
   * 和訳を一度でも見た段落（「訳」・全文訳・長押し。提出の translated_block_count）
   */
  const [viewedTranslationBlocks, setViewedTranslationBlocks] = useState<Set<number>>(() => new Set())
  /**
   * いま和訳を出している設問
   */
  const [translatedQuestions, setTranslatedQuestions] = useState<Set<number>>(() => new Set())
  /**
   * 和訳を一度でも出した設問（提出の translated_question_count）
   */
  const [viewedTranslationQuestions, setViewedTranslationQuestions] = useState<Set<number>>(() => new Set())
  /**
   * 長押しで和訳を重ねている段落
   */
  const [peekBlock, setPeekBlock] = useState<number | null>(null)
  const [wordLookups, setWordLookups] = useState<WordLookupRecord[]>([])
  /**
   * 読み上げを 1 秒以上聞いた段落（提出の listened_block_count）
   */
  const [listenedBlocks, setListenedBlocks] = useState<Set<number>>(() => new Set())
  const readerRef = useRef<FlatList<AttemptBlock>>(null)

  /**
   * 聞いた段落に blockIndex を足す（もう入っていれば何もしない）
   */
  const recordListenedBlock = useCallback((blockIndex: number) => {
    setListenedBlocks(current => (current.has(blockIndex) ? current : new Set(current).add(blockIndex)))
  }, [])

  const readAloudEntitlements = useReadAloudEntitlements()
  const readAloud = useReadAloud({
    attemptId: attempt.id,
    blocks: attempt.blocks,
    canChangeRate: readAloudEntitlements.can_change_playback_rate,
    onBlockListened: recordListenedBlock,
  })
  const { pause: pauseReadAloud, playBlock: playReadAloudBlock, stop: stopReadAloud } = readAloud
  const autoScroll = useReadingAutoScroll(readerRef, readAloudEntitlements.can_follow_highlight ? (readAloud.playback?.blockIndex ?? null) : null)
  const { resumeFollowing } = autoScroll

  const isRunning = isHydrated && !isPaused && !isExpired && !isSubmitting
  const elapsedSeconds = useActiveSeconds({ initialSeconds: savedSeconds, isRunning })
  const timeLimitSeconds = attempt.time_limit_seconds
  const answeredCount = questions.filter(question => answers[question.id] !== undefined).length
  const closedSheetHeight = calculateClosedSheetHeight(insets.bottom)

  /**
   * 保存に使う最新の途中経過（AppState の変化・画面を離れるときにも書くため ref に持つ）。戻し終えるまでと期限切れの後は null
   */
  const progressRef = useRef<RestoredProgress | null>(null)
  /**
   * 提出に成功したら、それ以降は保存しない（結果画面が消した途中経過を、この画面の unmount で書き戻さないため）
   */
  const isSubmittedRef = useRef(false)

  /**
   * マウント時に端末の途中経過を戻す。別の端末で始めた挑戦は保存が無いので 0 から（壁時計の上限はサーバーで効く）
   */
  useEffect(() => {
    let isActive = true
    /**
     * 端末の途中経過を読んで画面の状態に戻し、isHydrated を true にする。effect を片付けた後に読み終えたら何もしない
     */
    const hydrate = async () => {
      const restoredProgress = await restoreProgress(attempt, { readable: readableBlockIndexes, translatable: translatableBlockIndexes })
      if (!isActive) return
      if (restoredProgress) {
        setAnswers(restoredProgress.answers)
        setSavedSeconds(restoredProgress.elapsedSeconds)
        setListenedBlocks(new Set(restoredProgress.listenedBlockIndexes))
        setViewedTranslationBlocks(new Set(restoredProgress.translatedBlockIndexes))
        setViewedTranslationQuestions(new Set(restoredProgress.translatedQuestionIds))
        setWordLookups(restoredProgress.wordLookups)
        /**
         * 再開したときは最初の未回答の設問から
         */
        setCurrentIndex(Math.max(0, attempt.questions.findIndex(question => restoredProgress.answers[question.id] === undefined)))
      }
      setIsHydrated(true)
    }
    void hydrate()
    return () => {
      isActive = false
    }
  }, [attempt, readableBlockIndexes, translatableBlockIndexes])

  useEffect(() => {
    progressRef.current = isHydrated && !isExpired
      ? {
        answers,
        elapsedSeconds,
        listenedBlockIndexes: [...listenedBlocks],
        translatedBlockIndexes: [...viewedTranslationBlocks],
        translatedQuestionIds: [...viewedTranslationQuestions],
        wordLookups,
      }
      : null
  })

  /**
   * 最新の途中経過（progressRef）を端末に書く。提出した後と、progressRef が null の間は書かない
   */
  const saveProgress = useCallback(() => {
    if (isSubmittedRef.current || progressRef.current === null) return
    void writeAttemptProgress(attempt.id, progressRef.current)
  }, [attempt.id])

  /**
   * 回答・和訳を見た段落と設問・調べた単語・聞いた段落が変わったとき
   */
  useEffect(() => {
    if (isHydrated) saveProgress()
  }, [answers, isHydrated, listenedBlocks, saveProgress, viewedTranslationBlocks, viewedTranslationQuestions, wordLookups])

  /**
   * 経過秒数が 5 秒進むごと（アプリがタスクキルされても 5 秒以内のずれで戻せるように）
   */
  const saveTick = Math.floor(elapsedSeconds / SAVE_INTERVAL_SECONDS)
  useEffect(() => {
    if (isHydrated) saveProgress()
  }, [isHydrated, saveProgress, saveTick])

  /**
   * アプリが前面でなくなったとき（ホームに戻る・画面をロック）と、画面を離れるとき
   */
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background" || state === "inactive") saveProgress()
    })
    return () => {
      subscription.remove()
      saveProgress()
    }
  }, [saveProgress])

  /**
   * 期限切れになったら（期限の確認・提出の 409）途中経過を消す。もう提出できないので残しても使わない
   * （それ以降は progressRef が null なので、画面を離れるときにも書き戻さない）
   */
  useEffect(() => {
    if (isExpired) void removeAttemptProgress(attempt.id)
  }, [attempt.id, isExpired])

  /**
   * 期限（開始から 24 時間）を開いたとき・1 分ごと・アプリに戻ったときに確かめる。端末の時計のずれは server_now で補正する
   */
  useEffect(() => {
    const serverOffsetMs = Date.parse(attempt.server_now) - Date.now()
    const expiresAtMs = Date.parse(attempt.expires_at)
    /**
     * server_now で補正した今が挑戦の期限を過ぎていれば、期限切れにして提出の確認を閉じ、読み上げを止める
     */
    const checkExpiry = () => {
      if (Date.now() + serverOffsetMs < expiresAtMs) return
      setIsExpired(true)
      setIsConfirmOpen(false)
      stopReadAloud()
    }
    checkExpiry()
    const expiryCheckTimer = setInterval(checkExpiry, EXPIRY_CHECK_INTERVAL_MS)
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") checkExpiry()
    })
    return () => {
      clearInterval(expiryCheckTimer)
      subscription.remove()
    }
  }, [attempt.expires_at, attempt.server_now, stopReadAloud])

  /**
   * 挑戦を中断し、スタックにあるタブまで戻して読解の一覧のタブを開く。挑戦は残り、24 時間以内なら再開できる（途中経過は画面を離れるときに保存する）
   */
  const interrupt = useCallback(() => router.dismissTo("/passages"), [router])

  /**
   * Android の戻るボタンも中断と同じ扱い
   */
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      interrupt()
      return true
    })
    return () => subscription.remove()
  }, [interrupt])

  const soundEffects = useSoundEffects()
  const { playChoice } = soundEffects
  const isReadAloudPlaying = readAloud.playback?.isPlaying ?? false

  /**
   * 設問の回答に選択肢を選ぶ。前と違う選択肢を選んだときは、読み上げの再生中でなければ効果音を鳴らす
   */
  const chooseAnswer = useCallback((questionId: number, choiceIndex: number) => {
    /**
     * 効果音のために音声のモードを変えると、再生中の読み上げが消音モードで聞こえなくなるおそれがあるので、読み上げの再生中は鳴らさない
     */
    if (answers[questionId] !== choiceIndex && !isReadAloudPlaying) playChoice()
    setAnswers(current => ({ ...current, [questionId]: choiceIndex }))
  }, [answers, isReadAloudPlaying, playChoice])

  /**
   * 表示する設問を index の設問に移す。範囲の外なら最初か最後の設問にする
   */
  const moveQuestion = useCallback((index: number) => {
    setCurrentIndex(Math.min(Math.max(index, 0), questions.length - 1))
  }, [questions.length])

  /**
   * 設問シートを開閉する。開くときは単語のカードを閉じる
   */
  const toggleSheet = useCallback(() => {
    /**
     * カードが設問の上に重ならないように
     */
    if (!isSheetOpen) closeWordCard()
    setIsSheetOpen(!isSheetOpen)
  }, [closeWordCard, isSheetOpen])

  /**
   * 設問の和訳を出す・隠すを切り替え、和訳を一度でも出した設問に足す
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
   * 和訳を一度でも見た段落に blockIndex を足す（もう入っていれば何もしない）
   */
  const addViewedTranslationBlock = useCallback((blockIndex: number) => {
    setViewedTranslationBlocks(current => (current.has(blockIndex) ? current : new Set(current).add(blockIndex)))
  }, [])

  /**
   * 段落の和訳を出す・隠すを切り替え、和訳を一度でも見た段落に足す
   */
  const toggleBlockTranslation = useCallback((blockIndex: number) => {
    setTranslatedBlocks((current) => {
      const next = new Set(current)
      if (next.has(blockIndex)) next.delete(blockIndex)
      else next.add(blockIndex)
      return next
    })
    addViewedTranslationBlock(blockIndex)
  }, [addViewedTranslationBlock])

  /**
   * 全文訳を出す・隠すを切り替える。出すときは、和訳のある段落をすべて和訳を見た段落に足す
   */
  const toggleAllTranslations = () => {
    if (!showAllTranslations) setViewedTranslationBlocks(current => new Set([...current, ...translatableBlockIndexes]))
    setShowAllTranslations(!showAllTranslations)
  }

  /**
   * 長押しした段落に和訳を重ね、和訳を見た段落に数える。和訳の無い段落では何もしない。web 以外では軽く振動させる
   */
  const startPeek = useCallback((blockIndex: number) => {
    if (!translatableBlockIndexes.has(blockIndex)) return
    setPeekBlock(blockIndex)
    addViewedTranslationBlock(blockIndex)
    if (Platform.OS !== "web") void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
  }, [addViewedTranslationBlock, translatableBlockIndexes])

  /**
   * 長押しで重ねた和訳を消す
   */
  const endPeek = useCallback(() => setPeekBlock(null), [])

  /**
   * 調べた単語の記録を足す。提出の検証を通らない記録は捨て、SUBMIT_ATTEMPT_MAX_WORD_LOOKUPS 件に達したら足さない
   */
  const recordWordLookup = useCallback((lookup: WordLookupRecord) => {
    if (!isValidWordLookup(lookup)) return
    /**
     * 同じ単語でも毎回足す（結果画面の一覧はサーバーが重複を除く）
     */
    setWordLookups(current => (current.length >= SUBMIT_ATTEMPT_MAX_WORD_LOOKUPS ? current : [...current, lookup]))
  }, [])

  /**
   * 読み上げを再生・一時停止する。待機中から再生を始めるときは、読み上げ中の段落を追うスクロールも再開する
   */
  const toggleReadAloud = () => {
    if (readAloud.playback === null) resumeFollowing()
    readAloud.togglePlay()
  }

  /**
   * 段落だけを読み上げ、読み上げ中の段落を追うスクロールを再開する
   */
  const playBlock = useCallback((blockIndex: number) => {
    resumeFollowing()
    playReadAloudBlock(blockIndex)
  }, [playReadAloudBlock, resumeFollowing])

  /**
   * 一時停止と再開を切り替える。一時停止するときは読み上げも止め、再開しても読み上げは自動で再開しない（再生ボタンで再開する）
   */
  const togglePause = () => {
    if (!isPaused) pauseReadAloud()
    setIsPaused(value => !value)
  }

  /**
   * 前の提出の失敗の文を消して、提出の確認のダイアログを開く
   */
  const openSubmitConfirm = useCallback(() => {
    setSubmitError(null)
    setIsConfirmOpen(true)
  }, [])

  /**
   * 提出のリクエストを、今の回答・経過秒数・アシストの使用（聞いた段落・和訳を見た段落と設問の数、調べた単語）から作る。未回答の設問は selected_choice_index を null にする
   */
  const buildSubmitInput = (): SubmitAttemptRequest => ({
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
  })

  /**
   * 回答を提出する。成功したら結果画面に置き換え、期限切れ（409）なら期限切れの表示にし、それ以外の失敗は確認のダイアログを閉じずに中へ理由を出す。
   * 提出の間は読み上げを止め、提出中にもう一度呼んでも送らない
   */
  const submit = async () => {
    if (isSubmitting) return
    setIsSubmitting(true)
    stopReadAloud()
    setSubmitError(null)
    try {
      const attemptResult = await attemptApi.submit(attempt.id, buildSubmitInput())
      isSubmittedRef.current = true
      setStoreAttempt(attemptResult)
      setIsConfirmOpen(false)
      /**
       * 途中経過は結果画面が消す（提出に失敗しても回答が残るように）
       */
      router.replace(`/attempts/${attempt.id}/result`)
    } catch (error) {
      setIsSubmitting(false)
      if (isAxiosError(error) && error.response?.status === 409) {
        setIsConfirmOpen(false)
        setIsExpired(true)
        return
      }
      console.warn("Failed to submit attempt:", error)
      /**
       * ダイアログを閉じずに中へ理由を出す（web と同じ。回答は残り、提出 API は冪等なので再送してよい）。
       * ダイアログを閉じて Alert を出すと、iOS では Modal を閉じている途中の Alert が出ないことがある
       */
      setSubmitError(SUBMIT_FAILED_MESSAGE)
    }
  }

  /**
   * 本文の下の出典とヒント。毎秒のタイマーで作り直さない（FlatList の描き直しを避ける）
   */
  const footer = useMemo(() => (
    <View style={styles.footer}>
      <AttributionNote attribution={attempt.attribution} />
      <Text style={styles.hint}>段落を長押しすると、押している間だけ和訳を表示します。</Text>
    </View>
  ), [attempt.attribution])

  const contentContainerStyle = useMemo(
    () => [styles.content, { paddingBottom: closedSheetHeight + READ_ALOUD_BAR_SPACE + CONTENT_BOTTOM_SPACE }],
    [closedSheetHeight],
  )

  const readerReadAloud: ReaderReadAloud = {
    activeBlockIndex: readAloud.playback?.blockIndex ?? null,
    isAvailable: readAloud.availability === "ready",
    playingBlockIndex: readAloud.playback?.mode === "block" && readAloud.playback.isPlaying ? readAloud.playback.blockIndex : null,
    reading: readAloudEntitlements.can_follow_highlight ? readAloud.reading : null,
    onPlayBlock: readAloudEntitlements.can_play_by_paragraph ? playBlock : null,
  }

  if (isExpired) {
    return (
      <SafeAreaView edges={["top", "bottom"]} style={styles.screen}>
        <ExpiredNotice onBackToList={interrupt} />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.screen}>
      <SolvingTopBar
        isPaused={isPaused}
        isSoundEnabled={soundEffects.isEnabled}
        isTimerPending={!isHydrated}
        remainingSeconds={timeLimitSeconds - elapsedSeconds}
        showAllTranslations={showAllTranslations}
        timeLimitSeconds={timeLimitSeconds}
        onInterrupt={interrupt}
        onToggleAllTranslations={toggleAllTranslations}
        onTogglePause={togglePause}
        onToggleSound={soundEffects.toggle}
      />

      <View style={styles.body}>
        <PassageReader
          ref={readerRef}
          ListFooterComponent={footer}
          blocks={attempt.blocks}
          contentContainerStyle={contentContainerStyle}
          glossary={attempt.glossary}
          peekBlock={peekBlock}
          readAloud={readerReadAloud}
          showAllTranslations={showAllTranslations}
          translatedBlocks={translatedBlocks}
          onLookupDictionary={lookupDictionary}
          onLookupWord={recordWordLookup}
          onPeekEnd={endPeek}
          onPeekStart={startPeek}
          onScrollBeginDrag={autoScroll.onScrollBeginDrag}
          onToggleTranslation={toggleBlockTranslation}
          onWordCard={showWordCard}
        />

        {/**
          * 読み上げのミニプレーヤー。閉じた設問シートの上に浮かべ、設問シートを開いている間は出さない。
          * 単語のカード（zIndex 35）と一時停止の表示（40）より下に重ねる（一時停止中は押せない）
          */}
        {!isSheetOpen && (
          <View style={[styles.readAloudWrapper, { bottom: closedSheetHeight + READ_ALOUD_BAR_GAP }]}>
            {readAloudEntitlements.can_follow_highlight && readAloud.playback !== null && !autoScroll.isFollowing && <ReturnToReadingButton onPress={resumeFollowing} />}
            <ReadAloudBar
              availability={readAloud.availability}
              blocks={attempt.blocks}
              canChangeRate={readAloudEntitlements.can_change_playback_rate}
              playback={readAloud.playback}
              progress={readAloud.progress}
              rate={readAloud.rate}
              onRateCycle={readAloud.cycleRate}
              onStop={stopReadAloud}
              onToggle={toggleReadAloud}
            />
          </View>
        )}

        {wordCard && (
          <View style={[styles.wordCardWrapper, { bottom: closedSheetHeight + READ_ALOUD_BAR_SPACE }]}>
            <WordCard content={wordCard} onClose={closeWordCard} />
          </View>
        )}

        <QuestionSheet
          answers={answers}
          currentIndex={currentIndex}
          isOpen={isSheetOpen}
          questions={questions}
          translatedQuestionIds={translatedQuestions}
          onChoose={chooseAnswer}
          onMove={moveQuestion}
          onOpenSubmitConfirm={openSubmitConfirm}
          onToggle={toggleSheet}
          onToggleTranslation={toggleQuestionTranslation}
        />

        {/**
          * 本文・設問シート・単語のカードを覆い隠し（透かさない）、上部バーは隠さない（再開のボタンがあるため）
          */}
        {isPaused && <PauseOverlay onResume={() => setIsPaused(false)} />}
      </View>

      <SubmitConfirmModal
        errorMessage={submitError}
        isSubmitting={isSubmitting}
        isVisible={isConfirmOpen}
        unansweredCount={questions.length - answeredCount}
        onCancel={() => setIsConfirmOpen(false)}
        onSubmit={submit}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
  },
  content: {
    paddingLeft: 4,
    paddingRight: 20,
    paddingTop: 24,
  },
  footer: {
    borderColor: THEME_COLORS.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 6,
    marginLeft: PASSAGE_GUTTER_WIDTH,
    marginTop: 16,
    paddingTop: 12,
  },
  hint: {
    color: THEME_COLORS.fgFaint,
    fontSize: 11,
  },
  readAloudWrapper: {
    left: 12,
    pointerEvents: "box-none",
    position: "absolute",
    right: 12,
    zIndex: 30,
  },
  screen: {
    flex: 1,
  },
  wordCardWrapper: {
    left: 12,
    position: "absolute",
    right: 12,
    zIndex: 35,
  },
})
