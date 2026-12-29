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
