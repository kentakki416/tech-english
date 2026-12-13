"use server"

import { updateTag } from "next/cache"

import {
  type GradeTrialPassageRequest,
  gradeTrialPassagePathParamSchema,
  gradeTrialPassageRequestSchema,
  type GradeTrialPassageResponse,
} from "@repo/api-schema"

import { TRIAL_PASSAGE_CACHE_TAG, trialApi } from "@/features/trial/trial.api"
import { ApiClientError } from "@/libs/api-client"

/**
 * replaced は試せる問題が入れ替わった（api の 404）、busy は api のレート制限（429）、failed はそれ以外（検証の失敗・通信の失敗）。
 * 採点は何も保存しないので、どれも送り直してよい
 */
export type GradeTrialPassageError = "busy" | "failed" | "replaced"

export type GradeTrialPassageActionResult = { error: GradeTrialPassageError } | { result: GradeTrialPassageResponse }

/**
 * ログインせずに試した問題（passageId）の回答を api で採点し、設問ごとの結果を返す。試せる問題が入れ替わっていれば、
 * 試せる問題のキャッシュを捨てて replaced を返す。api のレート制限に当たれば busy、入力が不正なとき・ほかの失敗は failed を返す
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
    if (error instanceof ApiClientError && error.status === 404) {
      /**
       * 捨てると、この action の応答と一緒に頁が今の試せる問題で描き直される。捨てないと、キャッシュの期限まで入れ替わる前の問題が出続ける
       */
      updateTag(TRIAL_PASSAGE_CACHE_TAG)
      return { error: "replaced" }
    }
    if (error instanceof ApiClientError && error.status === 429) return { error: "busy" }
    return { error: "failed" }
  }
}
