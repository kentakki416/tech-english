"use server"

import {
  type SubmitGrammarTestRequest,
  submitGrammarTestRequestSchema,
  type SubmitGrammarTestResponse,
} from "@repo/api-schema"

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
 * revalidatePath は呼ばない。章末テストのキャッシュした取得（問題）まで捨て、採点のたびに IP で数える公開の取得が走るため。
 * 章のトップと章の一覧は cookie を読む動的な画面なので、開き直せば新しい最高点が出る
 */
export const submitGrammarTestAction = async (
  chapterKey: string,
  input: SubmitGrammarTestRequest,
): Promise<SubmitGrammarTestActionResult> => {
  const parsed = submitGrammarTestRequestSchema.safeParse(input)
  if (!parsed.success) return { status: "invalid" }
  try {
    return { response: await grammarProgressApi.submitTest(chapterKey, parsed.data), status: "submitted" }
  } catch (error) {
    if (error instanceof ApiClientError && (error.status === 400 || error.status === 404)) return { status: "invalid" }
    return { status: "failed" }
  }
}
