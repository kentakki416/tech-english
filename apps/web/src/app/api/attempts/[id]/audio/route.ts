import { NextRequest, NextResponse } from "next/server"

import { getAttemptAudioPathParamSchema } from "@repo/api-schema"

import { attemptApi } from "@/features/attempt/attempt.api"
import { ApiClientError } from "@/libs/api-client"

/**
 * 挑戦（id）の読み上げの音声のマニフェスト（パートの url と単語の時刻）を api から取って返す BFF。id が不正なら 400、
 * api の失敗はその status（api に届かなければ 500）で返す。挑戦の取得のレスポンスを重くしないよう、挑戦とは別に取る。
 * mp3 そのものはブラウザが url（本番は CloudFront、開発は api の /media/*）から直接読む
 */
export const GET = async (_req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const parsed = getAttemptAudioPathParamSchema.safeParse(await params)
  if (!parsed.success) return NextResponse.json({ error: "Invalid id" }, { status: 400 })

  try {
    return NextResponse.json(await attemptApi.getAudio(parsed.data.id))
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch audio" },
      { status: error instanceof ApiClientError ? error.status : 500 },
    )
  }
}
