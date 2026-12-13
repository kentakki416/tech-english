import { render, screen } from "@testing-library/react"

import { CharacterMotionProvider } from "@/components/ui/character-motion"
import { EmptyStateLumi, MotionSettingLumi } from "@/components/ui/MotionSettingLumi"

describe("MotionSettingLumi", () => {
  describe("正常系", () => {
    it("動きを止める設定がオフなら、Lumi と同じく動く版と、動きを減らす設定の静止画を出す", () => {
      const { container } = render(
        <CharacterMotionProvider isStopped={false}>
          <MotionSettingLumi pose="idle" size={96} />
        </CharacterMotionProvider>,
      )

      expect(screen.getByRole("presentation").getAttribute("src")).toBe("/characters/lumi/lumi-idle-motion.svg")
      expect(container.querySelector("picture > source")?.getAttribute("srcset")).toBe("/characters/lumi/lumi-idle.svg")
    })

    it("動きを止める設定がオンなら、最初の描画から picture を使わず静止画だけを出す", () => {
      const { container } = render(
        <CharacterMotionProvider isStopped>
          <MotionSettingLumi pose="idle" size={96} />
        </CharacterMotionProvider>,
      )

      expect(container.querySelector("picture")).toBeNull()
      expect(screen.getByRole("presentation").getAttribute("src")).toBe("/characters/lumi/lumi-idle.svg")
    })

    it("isAnimated が false なら、動きを止める設定がオフでも静止画を出す", () => {
      render(
        <CharacterMotionProvider isStopped={false}>
          <MotionSettingLumi isAnimated={false} pose="oops" size={128} />
        </CharacterMotionProvider>,
      )

      expect(screen.getByRole("presentation").getAttribute("src")).toBe("/characters/lumi/lumi-oops.svg")
    })

    it("provider の外では動く版を出す", () => {
      render(<MotionSettingLumi pose="read" size={80} />)

      expect(screen.getByRole("presentation").getAttribute("src")).toBe("/characters/lumi/lumi-read-motion.svg")
    })

    it("空の状態のルミは、遅らせずに動く版を読み、飾りとして読み上げから外れる", () => {
      render(<EmptyStateLumi pose="think" />)

      const image = screen.getByRole("presentation")
      expect(image.getAttribute("src")).toBe("/characters/lumi/lumi-think-motion.svg")
      expect(image.getAttribute("loading")).toBe("eager")
    })

    it("空の状態のルミも、動きを止める設定がオンなら静止画にする", () => {
      render(
        <CharacterMotionProvider isStopped>
          <EmptyStateLumi pose="think" />
        </CharacterMotionProvider>,
      )

      expect(screen.getByRole("presentation").getAttribute("src")).toBe("/characters/lumi/lumi-think.svg")
    })
  })
})
