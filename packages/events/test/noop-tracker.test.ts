import { NoopEventTracker } from "../src/noop-tracker"

describe("NoopEventTracker", () => {
  describe("正常系", () => {
    it("track / trackAll は例外を投げずにイベントを捨てる", () => {
      const tracker = new NoopEventTracker()

      expect(() => {
        tracker.track({ name: "path_tile_completed", source: "api", userId: 1 })
        tracker.trackAll([
          { name: "path_unit_completed", source: "api", userId: 1 },
          { name: "plan_limit_reached", source: "api", userId: 1 },
        ])
      }).not.toThrow()
    })

    it("flush はすぐ resolve する", async () => {
      const tracker = new NoopEventTracker()
      tracker.track({ name: "path_tile_completed", source: "api", userId: 1 })

      await expect(tracker.flush()).resolves.toBeUndefined()
    })
  })
})
