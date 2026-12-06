"use client"

import { useMemo, useState } from "react"

import type { GetGrammarTestProgressResponse, GetGrammarTestResponse, SubmitGrammarTestRequest } from "@repo/api-schema"

import { submitGrammarTestAction } from "@/app/grammar/[chapterKey]/test/actions"
import { buildChoiceOrders } from "@/features/grammar/choice-order"
import { formatGrammarChapterLabel } from "@/features/grammar/grammar-toc"
import { buildGrammarTestFingerprint, type GrammarTestChapter, isGrammarTestProgressFresh } from "@/features/grammar/test-flow"
import {
  buildGrammarTestProgressKey,
  clearGrammarTestProgress,
  readGrammarTestProgress,
  type SavedGrammarTestProgress,
} from "@/features/grammar/test-progress-storage"
import type { ResultLink } from "@/features/learning-reward/path-progress"
import { useIsClient } from "@/libs/use-is-client"

import { GrammarTestAnswering, type GrammarTestSessionStart, type GrammarTestSubmitted } from "./GrammarTestAnswering"
import { GrammarTestIntro } from "./GrammarTestIntro"
import { GrammarTestResult } from "./GrammarTestResult"
import { GrammarTestTopBar } from "./GrammarTestTopBar"

type Phase =
  | { kind: "answering", start: GrammarTestSessionStart }
  | { kind: "intro" }
  | { kind: "result", previousBestCorrectCount: number | null, submitted: GrammarTestSubmitted, xpTotalBefore: number | null }

/**
 * 使えない保存は無いものとする（次に始めたときに消す）
 */
const readFreshSavedProgress = (storageKey: string, fingerprint: string): SavedGrammarTestProgress | null => {
  const stored = readGrammarTestProgress(storageKey)
  if (stored === null) return null
  const isFresh = isGrammarTestProgressFresh({ fingerprint, now: Date.now(), savedAt: stored.savedAt, savedFingerprint: stored.exercisesFingerprint })
  return isFresh ? stored : null
}

/**
 * 章末テストの画面の全体（始める前 → 答えている → 結果）。答えている途中の答えは端末に 24 時間保存し、閉じても続きから受けられる
 */
export function GrammarTestRunner({
  chapter,
  chapterHref,
  nextChapter,
  nextChapterUp,
  progress,
  test,
  timeZone,
  userId,
  xpTotal,
}: {
  chapter: GrammarTestChapter
  chapterHref: string
  nextChapter: ResultLink | null
  nextChapterUp: GrammarTestChapter | null
  progress: GetGrammarTestProgressResponse
  test: GetGrammarTestResponse
  timeZone: string
  /**
   * 端末の保存のキーと、4 択の表示の順を決める種
   */
  userId: number
  /**
   * 開いたときの XP の累計（取れなかったら null）
   */
  xpTotal: number | null
}) {
  const storageKey = buildGrammarTestProgressKey(userId, test.chapter_key)
  const chapterLabel = formatGrammarChapterLabel(chapter)
  const title = `${chapterLabel} 章末テスト`
  const choiceOrders = useMemo(() => buildChoiceOrders(test.exercises, userId), [test.exercises, userId])
  const fingerprint = useMemo(() => buildGrammarTestFingerprint(test.exercises), [test.exercises])
  const [phase, setPhase] = useState<Phase>({ kind: "intro" })
  /**
   * サーバーの描画とハイドレーションで「続きから」の有無が食い違わないよう、端末の保存はハイドレーションの後に読む
   */
  const isClient = useIsClient()
  /**
   * 続けて受け直したときに「最高点を更新しました」を比べる相手。採点のたびにその回の後の最高点に替える
   */
  const [bestCorrectCount, setBestCorrectCount] = useState(progress.best_correct_count)
  /**
   * 続けて受け直したときの XP の累計の元。採点のたびにその回で得た XP を足す
   */
  const [currentXpTotal, setCurrentXpTotal] = useState(xpTotal)

  const startNew = () => {
    clearGrammarTestProgress(storageKey)
    setPhase({ kind: "answering", start: { activeSeconds: 0, answers: {}, clientActivityId: crypto.randomUUID(), currentIndex: 0, exercisesFingerprint: fingerprint, isSubmitPending: false } })
  }

  const resume = (from: SavedGrammarTestProgress) => {
    setPhase({
      kind: "answering",
      start: {
        activeSeconds: from.activeSeconds,
        answers: from.answers,
        clientActivityId: from.clientActivityId,
        currentIndex: from.currentIndex,
        exercisesFingerprint: from.exercisesFingerprint,
        isSubmitPending: from.isSubmitPending,
      },
    })
  }

  const showResult = (submitted: GrammarTestSubmitted) => {
    setPhase({ kind: "result", previousBestCorrectCount: bestCorrectCount, submitted, xpTotalBefore: currentXpTotal })
    setBestCorrectCount(submitted.response.best_correct_count)
    setCurrentXpTotal(total => total === null ? null : total + submitted.response.rewards.xp.earned)
    window.scrollTo({ top: 0 })
  }

  const submit = async (input: SubmitGrammarTestRequest) => submitGrammarTestAction(test.chapter_key, input)

  if (phase.kind === "answering") {
    return (
      <GrammarTestAnswering
        key={phase.start.clientActivityId}
        chapterHref={chapterHref}
        choiceOrders={choiceOrders}
        start={phase.start}
        storageKey={storageKey}
        test={test}
        title={title}
        onSubmit={submit}
        onSubmitted={showResult}
      />
    )
  }

  return (
    <>
      <GrammarTestTopBar answering={null} chapterHref={chapterHref} exerciseCount={test.exercises.length} isResult={phase.kind === "result"} title={title} />
      <main className="mx-auto max-w-[720px] px-4 py-6 sm:px-6 sm:py-8">
        {phase.kind === "intro" ? (
          <GrammarTestIntro
            chapterLabel={chapterLabel}
            choiceOrders={choiceOrders}
            progress={progress}
            saved={isClient ? readFreshSavedProgress(storageKey, fingerprint) : null}
            test={test}
            timeZone={timeZone}
            onRestart={startNew}
            onResume={resume}
            onStart={startNew}
          />
        ) : (
          <GrammarTestResult
            activeSeconds={phase.submitted.activeSeconds}
            chapter={chapter}
            chapterHref={chapterHref}
            choiceOrders={choiceOrders}
            nextChapter={nextChapter}
            nextChapterUp={nextChapterUp}
            previousBestCorrectCount={phase.previousBestCorrectCount}
            result={phase.submitted.response}
            test={test}
            xpTotal={phase.xpTotalBefore}
            onRetake={startNew}
          />
        )}
      </main>
    </>
  )
}
