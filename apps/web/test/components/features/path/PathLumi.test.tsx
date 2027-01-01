import { render } from "@testing-library/react"
import type { ComponentProps } from "react"

import { PathLumi } from "@/components/features/path/PathLumi"
import type { MotionSettingLumi } from "@/components/ui/MotionSettingLumi"

// 絵の部品に onLoad を渡したかを、絵の代わりに描く印で見る
vi.mock("@/components/ui/MotionSettingLumi", () => ({
  MotionSettingLumi: ({ onLoad, pose }: ComponentProps<typeof MotionSettingLumi>) => <i data-has-on-load={String(onLoad !== undefined)} data-pose={pose} />,
}))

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

    it("隠して先に読む絵（jump の絵と preloadPoses）にだけ onLoad を渡し、今の絵と替える前の絵には渡さない", () => {
      const { container } = render(
        <PathLumi
          fadingPose="celebrate"
          hasJumpPose
          offset={0}
          pose="idle"
          preloadPoses={["celebrate", "idle"]}
          stand={{ x: 0, y: 0 }}
          top={0}
        />,
      )

      /**
       * selector の箱の中の絵ごとに、onLoad を渡したか（"true"・"false"）を並べて返す
       */
      const readHasOnLoad = (selector: string) => Array.from(container.querySelectorAll<HTMLElement>(`${selector} [data-pose]`), pose => pose.dataset.hasOnLoad)
      expect({
        fading: readHasOnLoad("[data-lumi-part='fading']"),
        idle: readHasOnLoad("[data-lumi-part='idle']"),
        jump: readHasOnLoad("[data-lumi-part='jump']"),
        preload: readHasOnLoad("span[hidden]"),
      }).toEqual({ fading: ["false"], idle: ["false"], jump: ["true"], preload: ["true", "true"] })
    })
  })
})
