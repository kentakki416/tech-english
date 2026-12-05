import { existsSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { render, screen } from "@testing-library/react"

import { EmptyStateLumi, Lumi } from "@/components/ui/Lumi"
import { LUMI_POSES } from "@/components/ui/lumi-poses"

const PUBLIC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../public")

const hasPublicFile = (src: string): boolean => existsSync(path.join(PUBLIC_DIR, src))

describe("Lumi", () => {
  describe("正常系", () => {
    it("alt を渡さなければ、飾りとして読み上げから外れる", () => {
      render(<Lumi pose="read" size={120} />)

      expect(screen.queryByRole("img")).toBeNull()
      expect(screen.getByRole("presentation").getAttribute("alt")).toBe("")
    })

    it("alt を渡すと、その名前の画像として読み上げる", () => {
      render(<Lumi alt="本を読むルミ" pose="read" size={120} />)

      expect(screen.getByRole("img", { name: "本を読むルミ" })).toBeTruthy()
    })

    it("既定では動く版を出し、動きを減らす設定のときだけ静止画に替える", () => {
      const { container } = render(<Lumi pose="idle" size={96} />)

      const source = container.querySelector("picture > source")
      expect(screen.getByRole("presentation").getAttribute("src")).toBe("/characters/lumi/lumi-idle-motion.svg")
      expect(source?.getAttribute("media")).toBe("(prefers-reduced-motion: reduce)")
      expect(source?.getAttribute("srcset")).toBe("/characters/lumi/lumi-idle.svg")
    })

    it("isAnimated が false なら picture を使わず静止画だけを出す", () => {
      const { container } = render(<Lumi isAnimated={false} pose="idle" size={32} />)

      expect(container.querySelector("picture")).toBeNull()
      expect(screen.getByRole("presentation").getAttribute("src")).toBe("/characters/lumi/lumi-idle.svg")
    })

    it.each(LUMI_POSES)("%s は静止画と動く版の両方のファイルがある", (pose) => {
      const { container } = render(<Lumi pose={pose} size={120} />)

      const motionSrc = screen.getByRole("presentation").getAttribute("src") ?? ""
      const stillSrc = container.querySelector("picture > source")?.getAttribute("srcset") ?? ""
      expect([motionSrc, stillSrc]).toEqual([`/characters/lumi/lumi-${pose}-motion.svg`, `/characters/lumi/lumi-${pose}.svg`])
      expect([hasPublicFile(motionSrc), hasPublicFile(stillSrc)]).toEqual([true, true])
    })

    it("className は img に付き、picture と source は並べ方に関わらない", () => {
      const { container } = render(<Lumi className="size-16" pose="read" size={120} />)

      expect(screen.getByRole("presentation").className).toContain("size-16")
      expect(container.querySelector("picture")?.className).toBe("contents")
      expect(container.querySelector("picture > source")?.className).toBe("hidden")
    })

    it("isEager でなければ遅れて読み込み、読み込む前から大きさの分の場所を取る", () => {
      render(<Lumi pose="idle" size={96} />)

      const image = screen.getByRole("presentation")
      expect(image.getAttribute("loading")).toBe("lazy")
      expect([image.getAttribute("width"), image.getAttribute("height")]).toEqual(["96", "96"])
    })

    it("isEager のときは遅らせずに読み込む", () => {
      render(<Lumi isEager pose="idle" size={96} />)

      expect(screen.getByRole("presentation").getAttribute("loading")).toBe("eager")
    })

    it("空の状態のルミは、遅らせずに動く版を読み、飾りとして読み上げから外れる", () => {
      render(<EmptyStateLumi pose="think" />)

      const image = screen.getByRole("presentation")
      expect(image.getAttribute("src")).toBe("/characters/lumi/lumi-think-motion.svg")
      expect(image.getAttribute("loading")).toBe("eager")
    })

    it("画像の外に動きのクラスを付けない（待機の動きは SVG の中）", () => {
      const { container } = render(<Lumi pose="idle" size={96} />)

      expect(container.innerHTML).not.toContain("animate-")
    })
  })
})
