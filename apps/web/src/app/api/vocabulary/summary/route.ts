import { NextResponse } from "next/server"

import { vocabularyApi } from "@/features/vocabulary/vocabulary.api"
import { ApiClientError } from "@/libs/api-client"

/**
 * 単語帳のトップの数（今日出す復習と新しい単語の数・上限の使った数など）を、api から取って返す BFF。
 * api の失敗はその status（api に届かなければ 500）で返す
 */
export const GET = async () => {
  try {
    return NextResponse.json(await vocabularyApi.getSummary())
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch vocabulary summary" },
      { status: error instanceof ApiClientError ? error.status : 500 },
    )
  }
}
