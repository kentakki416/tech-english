import type { EventTracker, TrackEventInput } from "@repo/events"

/**
 * 送出したイベントを inputs に貯めるだけで、どこにも送らない EventTracker
 */
export class FakeEventTracker implements EventTracker {
  public readonly inputs: TrackEventInput[] = []

  public async flush(): Promise<void> {
    // 送出を貯めるだけなので、待つものは無い
  }

  public track(input: TrackEventInput): void {
    this.inputs.push(input)
  }

  public trackAll(inputs: TrackEventInput[]): void {
    this.inputs.push(...inputs)
  }
}
