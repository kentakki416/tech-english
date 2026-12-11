import type { EnqueueOptions, JobQueue } from "@repo/queue"

/**
 * 積んだジョブを配列に持つだけの Queue。Queue の抽象（JobQueue）の外側だけを差し替え、Redis 自体はモックしない
 * （@repo/events の FakeEventTracker と同じ扱い）
 */
export class FakeJobQueue<T> implements JobQueue<T> {
  public readonly enqueued: { data: T; options: EnqueueOptions | undefined }[] = []

  /**
   * Queue の接続を閉じる。この Queue は何もしない
   */
  public async close(): Promise<void> {
    /**
     * 閉じる接続が無い
     */
  }

  /**
   * ジョブを Redis に積まず、data と options の組で enqueued の末尾に足す
   */
  public async enqueue(data: T, options?: EnqueueOptions): Promise<void> {
    this.enqueued.push({ data, options })
  }

  /**
   * enqueued に溜めたジョブを、同じ配列のまま空にする
   */
  public clear(): void {
    this.enqueued.length = 0
  }
}
