import type { NextFunction, Request, Response } from "express"

import { convertErrorToMessage } from "@repo/errors"
import type { EventTracker } from "@repo/events"
import { logger } from "@repo/logger"

/**
 * Queue が遅くてもレスポンスを止めすぎないように、flush を待つ時間に上限を置く
 */
const FLUSH_TIMEOUT_MS = 3000

/**
 * EventTracker が送出待ちのイベントを送り切るのを、FLUSH_TIMEOUT_MS まで待つ。
 * 上限に達したら warn を残して返る（送出中のイベントは失われうる）
 */
const waitForFlush = async (eventTracker: EventTracker): Promise<void> => {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<"timeout">((resolve) => {
    timer = setTimeout(() => resolve("timeout"), FLUSH_TIMEOUT_MS)
  })
  const flushOutcome = await Promise.race([eventTracker.flush().then(() => "flushed" as const), timeout])
  clearTimeout(timer)

  if (flushOutcome === "timeout") {
    logger.warn("event flush timed out before response", { timeoutMs: FLUSH_TIMEOUT_MS })
  }
}

/**
 * レスポンスを送り終える前に、EventTracker の送出待ちのイベントを送り切る middleware を作る。
 * `res.end` を差し替え、flush を待って（上限は FLUSH_TIMEOUT_MS。失敗しても）から元の `end` を呼ぶ
 */
export const flushEventsBeforeResponse = (eventTracker: EventTracker) =>
  (_req: Request, res: Response, next: NextFunction): void => {
    const originalEnd = res.end.bind(res) as (...args: unknown[]) => Response
    res.end = ((...args: unknown[]) => {
      void waitForFlush(eventTracker)
        .catch((err: unknown) => {
          /**
           * flush は reject しない契約だが、万一 reject してもレスポンスは必ず返す。
           * イベントは副次処理なので warn に留める
           */
          logger.warn("event flush failed before response", {
            error: convertErrorToMessage(err),
          })
        })
        .finally(() => originalEnd(...args))
      return res
    }) as Response["end"]
    next()
  }

export const forTesting = { FLUSH_TIMEOUT_MS, waitForFlush }
