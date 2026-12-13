import "server-only"

import { cache } from "react"

import type { GetGrammarProgressResponse } from "@repo/api-schema"

import { getAccessToken } from "@/libs/auth"
import { redirectIfSessionRejected } from "@/libs/session"

import { grammarProgressApi } from "./grammar-progress.api"

/**
 * ログインしていない人の文法の進み。どの節も始めておらず、鍵の章も無い（確認問題の場所にはログインの案内を出すので、Pro の案内は出さない）
 */
const SIGNED_OUT_GRAMMAR_PROGRESS: GetGrammarProgressResponse = { locked_chapter_keys: [], sections: [], tests: [] }

/**
 * 自分の文法の進みを api から取得する。ログインしていなければ api を呼ばずに、何も始めていない進みを返す。
 * api が期限内の access token を拒んだらログイン画面へ移す。1 回の表示の中で何度呼んでも、api には 1 回だけ取りに行く
 */
export const loadGrammarProgress = cache(async (): Promise<GetGrammarProgressResponse> => {
  if ((await getAccessToken()) === null) return SIGNED_OUT_GRAMMAR_PROGRESS
  return grammarProgressApi.get().catch(redirectIfSessionRejected)
})
