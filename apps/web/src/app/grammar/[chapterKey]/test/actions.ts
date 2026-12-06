"use server"

import { refresh, updateTag } from "next/cache"

import {
  type SubmitGrammarTestRequest,
  submitGrammarTestRequestSchema,
  type SubmitGrammarTestResponse,
} from "@repo/api-schema"

import { GRAMMAR_CONTENT_CACHE_TAG } from "@/features/grammar/grammar-content.api"
import { grammarProgressApi } from "@/features/grammar/grammar-progress.api"
import { ApiClientError } from "@/libs/api-client"

/**
 * invalid は答えが今の問題とそろわない（教材が直った・下書きで隠れた）ときで、送り直しても通らない
 */
export type SubmitGrammarTestActionResult =
  | { response: SubmitGrammarTestResponse, status: "submitted" }
  | { status: "failed" }
  | { status: "invalid" }

/**
 * 採点できたら refresh() で端末の画面のキャッシュだけを捨てる（ブラウザで戻った章のトップに、採点の前の最高点を出さない）。
 * revalidatePath は使わない。問題の公開のキャッシュまで捨て、採点のたびに IP で数える公開の取得が走るため。
 * 400・404 は画面の問題（キャッシュ）が api の今の教材とずれているときなので、そのときだけ教材のキャッシュを捨て、読み込み直すと今の問題が出るようにする
 */
export const submitGrammarTestAction = async (
  chapterKey: string,
  input: SubmitGrammarTestRequest,
): Promise<SubmitGrammarTestActionResult> => {
  const parsed = submitGrammarTestRequestSchema.safeParse(input)
  if (!parsed.success) return { status: "invalid" }
  try {
    const response = await grammarProgressApi.submitTest(chapterKey, parsed.data)
    refresh()
    return { response, status: "submitted" }
  } catch (error) {
    if (error instanceof ApiClientError && (error.status === 400 || error.status === 404)) {
      updateTag(GRAMMAR_CONTENT_CACHE_TAG)
      return { status: "invalid" }
    }
    return { status: "failed" }
  }
}
