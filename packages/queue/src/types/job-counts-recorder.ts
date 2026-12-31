export type JobCountsRecorderOptions = {
  intervalMs: number
  queueNames: readonly string[]
}

export type JobCountsRecorder = {
  /**
   * ジョブの数の記録を止める
   */
  close(): Promise<void>
}
