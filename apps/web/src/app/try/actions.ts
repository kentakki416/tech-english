"use server"

import {
  type GradeTrialPassageRequest,
  gradeTrialPassagePathParamSchema,
  gradeTrialPassageRequestSchema,
  type GradeTrialPassageResponse,
} from "@repo/api-schema"

import { trialApi } from "@/features/trial/trial.api"
import { ApiClientError } from "@/libs/api-client"

/**
 * replaced は試せる問題が入れ替わった（api の 404）、failed はそれ以外（検証の失敗・通信の失敗。採点は何も保存しないので送り直してよい）
 */
export type GradeTrialPassageActionResult = { error: "failed" | "replaced" } | { result: GradeTrialPassageResponse }

/**
 * ログインせずに試した問題（passageId）の回答を api で採点し、設問ごとの結果を返す。試せる問題が入れ替わっていれば replaced、
 * 入力が不正なとき・ほかの失敗は failed を返す
 */
export const gradeTrialPassageAction = async (passageId: number, input: GradeTrialPassageRequest): Promise<GradeTrialPassageActionResult> => {
  /**
   * 問題の ID も回答もクライアントを経由するので検証する
   */
  const parsedId = gradeTrialPassagePathParamSchema.safeParse({ id: passageId })
  const parsedInput = gradeTrialPassageRequestSchema.safeParse(input)
  if (!parsedId.success || !parsedInput.success) return { error: "failed" }

  try {
    return { result: await trialApi.grade(parsedId.data.id, parsedInput.data) }
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) return { error: "replaced" }
    return { error: "failed" }
  }
}
