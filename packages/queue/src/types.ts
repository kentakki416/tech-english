/**
 * Queue 実装に依存しない型定義。ジョブハンドラはこれだけを import し、
 * BullMQ 等の実装を直接触らない（別実装への差し替えを可能にするため）。
 */

export type JobMessage<T> = {
  /**
   * 0 オリジン（初回の実行で 0）
   */
  attemptsMade: number
  data: T
  id: string
}

/**
 * 実装は冪等であること。中断 / リトライで複数回実行されうる
 */
export type JobProcessor<T> = (message: JobMessage<T>) => Promise<void>

/**
 * 実装によっては一部が無視される (best-effort)。jobId はデデュープに使われる
 */
export type EnqueueOptions = {
  delayMs?: number
  jobId?: string
}

export interface JobQueue<T> {
  /**
   * queue の接続を閉じる
   */
  close(): Promise<void>
  /**
   * ジョブを queue に入れる。delayMs だけ遅らせて処理し、同じ jobId のジョブが既にあれば入れない（実装によっては無視される）
   */
  enqueue(data: T, options?: EnqueueOptions): Promise<void>
}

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
   * 新規取得を止め、in-flight ジョブの完了を待ってから resolve する
   */
  close(): Promise<void>
}
