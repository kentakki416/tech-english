import { render } from "@testing-library/react"

import { PathLumi } from "@/components/features/path/PathLumi"

describe("PathLumi", () => {
  describe("正常系", () => {
    it("今の絵・替える前の絵・jump の絵の箱には、動かしていない間も will-change: transform を付ける", () => {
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

      const parts = ["fading", "idle", "jump"]
      expect(Object.fromEntries(parts.map(part => [part, document.querySelector(`[data-lumi-part='${part}']`)?.classList.contains("will-change-transform")])))
        .toEqual({ fading: true, idle: true, jump: true })
    })
  })
})
