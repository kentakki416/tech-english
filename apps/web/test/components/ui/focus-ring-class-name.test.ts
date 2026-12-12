import { FOCUS_RING_CLASS, PEER_FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"

describe("PEER_FOCUS_RING_CLASS", () => {
  describe("正常系", () => {
    it("FOCUS_RING_CLASS の各クラスに peer- を付けたものと同じ（輪の見た目を変えたときに片方だけ古く残らない）", () => {
      const peerClasses = FOCUS_RING_CLASS.split(" ").map(className => `peer-${className}`)

      expect(PEER_FOCUS_RING_CLASS.split(" ")).toEqual(peerClasses)
    })
  })
})
