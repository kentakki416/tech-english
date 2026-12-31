import { COLLECT_SOURCE_QUEUE_NAME, TRACK_EVENT_QUEUE_NAME } from "@repo/queue"

export const JOB_COUNTS_RECORD_INTERVAL_MS = 30_000

/**
 * この worker が処理するすべての queue の名前
 */
export const QUEUE_NAMES: readonly string[] = [COLLECT_SOURCE_QUEUE_NAME, TRACK_EVENT_QUEUE_NAME]
