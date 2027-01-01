import { render } from "@testing-library/react"

import { PathLumi } from "@/components/features/path/PathLumi"

describe("PathLumi", () => {
  describe("正常系", () => {
    it("今の絵・替える前の絵・jump の絵の箱は、跳ぶ前から will-change: transform を付け、跳び終えて動きを外しても合成の層から外さない", () => {
      render(
        <PathLumi
          fadingPose="celebrate"
          hasJumpPose
          offset={0}
          pose="idle"
          preloadPoses={[]}
          stand={{ x: 0, y: 0 }}
          top={0}
        />,
      )

      for (const part of ["idle", "fading", "jump"]) {
        expect(document.querySelector(`[data-lumi-part='${part}']`)?.classList.contains("will-change-transform")).toBe(true)
      }
    })
  })
})
