import type { TrackEventInput } from "./event"
import type { EventTracker } from "./tracker"

export class FakeEventTracker implements EventTracker {
  public readonly inputs: TrackEventInput[] = []

  /**
   * 待つ送出が無いので、すぐに終わる
   */
  public async flush(): Promise<void> {
    /**
     * 送出を貯めるだけなので、待つものは無い
     */
  }

  /**
   * 送出したイベントを inputs に貯める
   */
  public track(input: TrackEventInput): void {
    this.inputs.push(input)
  }

  /**
   * 送出したイベントをまとめて inputs に貯める
   */
  public trackAll(inputs: TrackEventInput[]): void {
    this.inputs.push(...inputs)
  }
}
