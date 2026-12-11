export const COLLECT_SOURCE_QUEUE_NAME = "collect-source"

export type CollectSourceJobData = {
  runId: number
}

/**
 * 英文の収集のジョブの jobId を、収集の実行の記録（runId）から作る。同じ記録の重複 enqueue を防ぐため、同じ runId なら同じ jobId にする
 */
export const buildCollectSourceJobId = (runId: number): string => `collect-source-run-${runId}`
