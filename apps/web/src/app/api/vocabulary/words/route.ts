import { NextRequest, NextResponse } from "next/server"

import { getVocabularyWordsQueryStringSchema } from "@repo/api-schema"

import { vocabularyApi } from "@/features/vocabulary/vocabulary.api"
import { ApiClientError } from "@/libs/api-client"

/**
 * 単語の一覧の続き（区分 status の cursor より後。q があればその文字で始まる見出し語）を、api から取って返す BFF。件数は api の既定（20 語）に任せる。
 * クエリが不正なら 400、api の失敗はその status（api に届かなければ 500）で返す
 */
export const GET = async (req: NextRequest) => {
  const parsed = getVocabularyWordsQueryStringSchema.safeParse(Object.fromEntries(req.nextUrl.searchParams))
  if (!parsed.success) return NextResponse.json({ error: "Invalid query" }, { status: 400 })

  const { cursor, q, status } = parsed.data
  try {
    return NextResponse.json(await vocabularyApi.getWords({ cursor, q, status }))
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch vocabulary words" },
      { status: error instanceof ApiClientError ? error.status : 500 },
    )
  }
}
