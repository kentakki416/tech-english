"use client"

import { useRouter } from "next/navigation"
import { useRef, useState } from "react"

import type { GrammarAnswerResponse, GrammarSectionCompletionStateResponse } from "@repo/api-schema"

import {
  answerGrammarExerciseAction,
  type AnswerGrammarExerciseActionResult,
  completeGrammarSectionAction,
  type CompleteGrammarSectionActionResult,
} from "@/app/(with-nav)/grammar/[chapterKey]/[sectionName]/actions"
import {
  type AnsweringPhase,
  applyAnswerToRecords,
  type ExerciseFeedback,
  type ExerciseRecord,
  resolveExerciseFlowState,
} from "@/features/grammar/exercise-flow"
import { useSoundEffects } from "@/libs/sound-effects"
import { useActiveSeconds } from "@/libs/use-active-seconds"

type PendingAnswer = {
  activeSeconds: number
  answer: GrammarAnswerResponse
  clientActivityId: string
  exerciseKey: string
  phase: AnsweringPhase
}

type PendingComplete = {
  activeSeconds: number
  clientActivityId: string
}

export type SendStatus = "failed" | "idle" | "sending"

export type CompleteStatus = "failed" | "idle" | "not_ready" | "sending"

/**
 * activeSeconds は節を開いてから完了までに数えた秒数（完了の区画の「時間」の札）
 */
export type CompletedResult = Extract<CompleteGrammarSectionActionResult, { status: "completed" }> & { activeSeconds: number }

/**
 * 確認問題の区画の状態。答えは 1 問ごとに送り、送れなかった答え・完了は同じ client_activity_id と秒数のまま送り直す。
 * web のサーバーに届かず Server Action が投げたときも、送れなかったとして扱う
 */
export function useExerciseSession({
  completedAt,
  exerciseKeys,
  initialCompletion,
  initialRecords,
  sectionKey,
}: {
  completedAt: string | null
  exerciseKeys: readonly string[]
  initialCompletion: GrammarSectionCompletionStateResponse
  initialRecords: ExerciseRecord[]
  sectionKey: string
}) {
  const router = useRouter()
  const sound = useSoundEffects()
  const [records, setRecords] = useState(initialRecords)
  const [completion, setCompletion] = useState(initialCompletion)
  const [feedback, setFeedback] = useState<ExerciseFeedback | null>(null)
  const [pendingAnswer, setPendingAnswer] = useState<PendingAnswer | null>(null)
  const [sendStatus, setSendStatus] = useState<SendStatus>("idle")
  const [reviewIndex, setReviewIndex] = useState<number | null>(null)
  const [pendingComplete, setPendingComplete] = useState<PendingComplete | null>(null)
  const [completeStatus, setCompleteStatus] = useState<CompleteStatus>("idle")
  const [completedResult, setCompletedResult] = useState<CompletedResult | null>(null)
  /**
   * 次の問題へ進んだか。進んだ後だけ問いにフォーカスを移す（開いた直後に移すと、本文を読む前にページが確認問題まで飛ぶ）
   */
  const [hasAdvanced, setHasAdvanced] = useState(false)
  const activeSeconds = useActiveSeconds({ initialSeconds: 0, isRunning: completedResult === null })
  const sentSecondsRef = useRef(0)
  /**
   * 送信の返事を待つ間に Enter を続けて押しても、描き直す前の state では止められないので ref で止める
   */
  const isSendingRef = useRef(false)

  const flow = resolveExerciseFlowState({ completedAt, completion, exerciseKeys, feedback, records, reviewIndex })

  /**
   * 前に送ってからの秒数を返し、前に送った秒数（ref）を今に進める。答え・完了を新しく送るときに 1 回だけ呼ぶ
   */
  const takeActiveSeconds = (): number => {
    const seconds = Math.max(0, activeSeconds - sentSecondsRef.current)
    sentSecondsRef.current = activeSeconds
    return seconds
  }

  const sendAnswer = async (target: PendingAnswer) => {
    if (isSendingRef.current) return
    isSendingRef.current = true
    setPendingAnswer(target)
    setSendStatus("sending")
    const response = await answerGrammarExerciseAction(sectionKey, {
      active_seconds: target.activeSeconds,
      answer: target.answer,
      client_activity_id: target.clientActivityId,
      exercise_key: target.exerciseKey,
    }).catch((): AnswerGrammarExerciseActionResult => ({ status: "failed" }))
    isSendingRef.current = false
    if (response.status === "failed") {
      setSendStatus("failed")
      return
    }
    setRecords(previous => applyAnswerToRecords(previous, { answer: target.answer, exerciseKey: target.exerciseKey, result: response.result }))
    setCompletion(response.completion)
    setFeedback({ answer: target.answer, exerciseKey: target.exerciseKey, phase: target.phase, result: response.result })
    setPendingAnswer(null)
    setSendStatus("idle")
    if (response.result.is_correct) sound.playCorrect()
    else sound.playWrong()
  }

  const submitAnswer = (answer: GrammarAnswerResponse) => {
    if (flow.kind !== "answering" || sendStatus !== "idle" || isSendingRef.current) return
    void sendAnswer({
      activeSeconds: takeActiveSeconds(),
      answer,
      clientActivityId: crypto.randomUUID(),
      exerciseKey: flow.exerciseKey,
      phase: flow.phase,
    })
  }

  const resendAnswer = () => {
    if (pendingAnswer && sendStatus === "failed") void sendAnswer(pendingAnswer)
  }

  const goNext = () => {
    if (flow.kind !== "feedback") return
    setFeedback(null)
    setHasAdvanced(true)
    if (reviewIndex !== null) setReviewIndex(reviewIndex + 1)
  }

  const startReview = () => {
    setFeedback(null)
    setHasAdvanced(true)
    setReviewIndex(0)
  }

  const complete = async () => {
    if (isSendingRef.current) return
    isSendingRef.current = true
    const target = pendingComplete ?? { activeSeconds: takeActiveSeconds(), clientActivityId: crypto.randomUUID() }
    setPendingComplete(target)
    setCompleteStatus("sending")
    const response = await completeGrammarSectionAction(sectionKey, {
      active_seconds: target.activeSeconds,
      client_activity_id: target.clientActivityId,
    }).catch((): CompleteGrammarSectionActionResult => ({ status: "failed" }))
    isSendingRef.current = false
    if (response.status !== "completed") {
      setCompleteStatus(response.status)
      return
    }
    setCompletedResult({ ...response, activeSeconds: sentSecondsRef.current })
    setPendingComplete(null)
    setCompleteStatus("idle")
    router.refresh()
  }

  return {
    complete,
    completedResult,
    completeStatus,
    completion,
    flow,
    goNext,
    hasAdvanced,
    records,
    resendAnswer,
    sendStatus,
    startReview,
    submitAnswer,
  }
}
