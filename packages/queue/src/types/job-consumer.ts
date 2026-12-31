export type JobMessage<T> = {
  /**
   * これまでに失敗した回数。初回の実行で 0
   */
  attemptsMade: number
  data: T
  id: string
}

/**
 * 実装は冪等であること。中断 / リトライで複数回実行されうる
 */
export type JobProcessor<T> = (message: JobMessage<T>) => Promise<void>

export type StartWorkerOptions<T> = {
  /**
   * 省略すると 1
   */
  concurrency?: number
  processor: JobProcessor<T>
  queueName: string
}

export interface JobConsumer {
  /**
   * 新しいジョブの取得を止め、処理中のジョブが終わるのを待ってから resolve する
   */
  close(): Promise<void>
}
