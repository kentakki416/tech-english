import type { TrackEventInput } from "./types/event"
import type { EventTracker } from "./types/event-tracker"

/**
 * イベントを送らずに捨てる EventTracker
 */
export class NoopEventTracker implements EventTracker {
  public async flush(): Promise<void> {
    // 送出しないので、待たずにすぐ終わる
  }

  public track(_input: TrackEventInput): void {
    // 捨てる
  }

  public trackAll(_inputs: TrackEventInput[]): void {
    // 捨てる
  }
}
