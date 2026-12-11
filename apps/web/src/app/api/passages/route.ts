import { NextRequest, NextResponse } from "next/server"

import { parsePassageSearchParams } from "@/features/passage/passage-query"
import { passageApi } from "@/features/passage/passage.api"
import { ApiClientError } from "@/libs/api-client"

/**
 * 問題一覧の続き（cursor より後）を、画面の URL と同じ絞り込みで api から取って返す BFF。絞り込みは parsePassageSearchParams で解釈し、
 * cursor は api がそのまま検証する。api の失敗はその status で返す
 */
export const GET = async (req: NextRequest) => {
  const filter = parsePassageSearchParams(req.nextUrl.searchParams)
  const cursor = req.nextUrl.searchParams.get("cursor") ?? undefined

  try {
    return NextResponse.json(await passageApi.getList({ ...filter, cursor }))
  } catch (error) {
    if (error instanceof ApiClientError) {
      return NextResponse.json({ error: "Failed to fetch passages" }, { status: error.status })
    }
    throw error
  }
}
