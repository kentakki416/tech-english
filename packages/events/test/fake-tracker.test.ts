import { FakeEventTracker } from "../src/fake-tracker"

describe("FakeEventTracker", () => {
  describe("正常系", () => {
    it("track したイベントを順に貯める", () => {
      const tracker = new FakeEventTracker()

      tracker.track({ name: "path_tile_completed", source: "api", userId: 1 })
      tracker.trackAll([
        { name: "path_unit_completed", source: "api", userId: 1 },
        { name: "plan_limit_reached", source: "api", userId: 1 },
      ])

      expect(tracker.inputs.map((i) => i.name)).toEqual([
        "path_tile_completed",
        "path_unit_completed",
        "plan_limit_reached",
      ])
    })
  })
})
