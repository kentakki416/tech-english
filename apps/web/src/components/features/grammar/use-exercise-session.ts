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
import { countTrailingCorrectStreak } from "@/features/grammar/correct-streak"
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
 * activeSeconds は、節を開いてから完了までに数えた秒数
 */
export type CompletedResult = Extract<CompleteGrammarSectionActionResult, { status: "completed" }> & { activeSeconds: number }

/**
 * 節の確認問題を解く状態（答えた記録・完了の条件・今出す問題・送信の状態・完了の結果）を持ち、答える・送り直す・次へ進む・解き直す・完了する操作を返す。
 * 答えは 1 問ごとに送り、送れなかった答え・完了は同じ client_activity_id と秒数のまま送り直す。web のサーバーに届かず Server Action が投げたときも、送れなかったとして扱う。
 * 頁を開いてから採点が返った答えの正誤を並べ、その末尾で続けて正解した数（correctStreak）も返す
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
  const [answerCorrectness, setAnswerCorrectness] = useState<boolean[]>([])
  // 次の問題へ進んだか。進んだ後だけ問いにフォーカスを移す（開いた直後に移すと、本文を読む前にページが確認問題まで飛ぶ）
  const [hasAdvanced, setHasAdvanced] = useState(false)
  const activeSeconds = useActiveSeconds({ initialSeconds: 0, isRunning: completedResult === null })
  const sentSecondsRef = useRef(0)
  // 送信の返事を待つ間に Enter を続けて押しても、描き直す前の state では止められないので ref で止める
  const isSendingRef = useRef(false)

  const flow = resolveExerciseFlowState({ completedAt, completion, exerciseKeys, feedback, records, reviewIndex })

  /**
   * 前に送ってから数えた秒数を返し、前に送った秒数（ref）を今に進める。呼ぶたびに進めるので、同じ秒数を 2 回は返さない
   */
  const takeActiveSeconds = (): number => {
    const seconds = Math.max(0, activeSeconds - sentSecondsRef.current)
    sentSecondsRef.current = activeSeconds
    return seconds
  }

  /**
   * 答えを Server Action で送り、返事が届いたら答えた記録・完了の条件・正誤の並びを更新して正誤の帯を出し、正誤の音を鳴らす。
   * 送れなかったら sendStatus を failed にし、送った答えを送り直すために残す。送信中は何もしない
   */
  const sendAnswer = async (answerToSend: PendingAnswer) => {
    if (isSendingRef.current) return
    isSendingRef.current = true
    setPendingAnswer(answerToSend)
    setSendStatus("sending")
    const response = await answerGrammarExerciseAction(sectionKey, {
      active_seconds: answerToSend.activeSeconds,
      answer: answerToSend.answer,
      client_activity_id: answerToSend.clientActivityId,
      exercise_key: answerToSend.exerciseKey,
    }).catch((): AnswerGrammarExerciseActionResult => ({ status: "failed" }))
    isSendingRef.current = false
    if (response.status === "failed") {
      setSendStatus("failed")
      return
    }
    setRecords(previous => applyAnswerToRecords(previous, { answer: answerToSend.answer, exerciseKey: answerToSend.exerciseKey, result: response.result }))
    setCompletion(response.completion)
    setAnswerCorrectness(previous => [...previous, response.result.is_correct])
    setFeedback({ answer: answerToSend.answer, exerciseKey: answerToSend.exerciseKey, phase: answerToSend.phase, result: response.result })
    setPendingAnswer(null)
    setSendStatus("idle")
    if (response.result.is_correct) sound.playCorrect()
    else sound.playWrong()
  }

  /**
   * 今出している問題の答えを、新しい client_activity_id と前に送ってから数えた秒数を付けて送る。答えている問題が無いとき・送信中・送れなかった答えが残っているときは何もしない
   */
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

  /**
   * 送れなかった答えを、同じ client_activity_id と秒数のまま送り直す。送れなかった答えが無ければ何もしない
   */
  const resendAnswer = () => {
    if (pendingAnswer && sendStatus === "failed") void sendAnswer(pendingAnswer)
  }

  /**
   * 正誤の帯を閉じて次の問題へ進み、進んだこと（hasAdvanced）を記録する。解き直しの中なら、解き直す位置を 1 つ進める。帯が出ていなければ何もしない
   */
  const goNext = () => {
    if (flow.kind !== "feedback") return
    setFeedback(null)
    setHasAdvanced(true)
    if (reviewIndex !== null) setReviewIndex(reviewIndex + 1)
  }

  /**
   * 完了済みの節を、節の最初の問題から解き直し始める。帯を閉じ、進んだこと（hasAdvanced）を記録する
   */
  const startReview = () => {
    setFeedback(null)
    setHasAdvanced(true)
    setReviewIndex(0)
  }

  /**
   * 節の完了を Server Action で記録し、記録できたら完了の結果（節を開いてから数えた秒数を含む）を持って、ページのサーバーの描画を取り直す（router.refresh）。
   * 記録できなかったら completeStatus を failed か not_ready にし、次に呼んだときは同じ client_activity_id と秒数で送り直す。送信中は何もしない
   */
  const complete = async () => {
    if (isSendingRef.current) return
    isSendingRef.current = true
    const completionToSend = pendingComplete ?? { activeSeconds: takeActiveSeconds(), clientActivityId: crypto.randomUUID() }
    setPendingComplete(completionToSend)
    setCompleteStatus("sending")
    const response = await completeGrammarSectionAction(sectionKey, {
      active_seconds: completionToSend.activeSeconds,
      client_activity_id: completionToSend.clientActivityId,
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
    correctStreak: countTrailingCorrectStreak(answerCorrectness),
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
