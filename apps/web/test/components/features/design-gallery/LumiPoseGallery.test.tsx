import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { LumiPoseGallery } from "@/components/features/design-gallery/LumiPoseGallery"
import { LUMI_POSES } from "@/components/ui/lumi-poses"

/**
 * 見出しが pose のポーズのカード（li）を返す。無ければ例外を投げる
 */
const findPoseCard = (pose: string): HTMLElement => {
  const card = screen.getByRole("heading", { name: pose }).closest("li")
  if (!card) throw new Error(`${pose} の札が無い`)
  return card
}

describe("LumiPoseGallery", () => {
  describe("正常系", () => {
    it.each(LUMI_POSES)("%s を動く版と静止画で並べる", (pose) => {
      const { container } = render(<LumiPoseGallery />)

      const card = findPoseCard(pose)
      const sources = within(card).getAllByRole("presentation").map(image => image.getAttribute("src"))
      expect(sources).toEqual([`/characters/lumi/lumi-${pose}-motion.svg`, `/characters/lumi/lumi-${pose}.svg`])
      expect(container.querySelectorAll("li")).toHaveLength(LUMI_POSES.length)
    })

    it("大きさを選ぶと、全部のポーズの動く版と静止画をその大きさにする", async () => {
      const user = userEvent.setup()
      render(<LumiPoseGallery />)

      await user.click(screen.getByRole("button", { name: "64px" }))

      const widths = screen.getAllByRole("presentation").map(image => image.getAttribute("width"))
      expect(widths).toHaveLength(LUMI_POSES.length * 2)
      expect(new Set(widths)).toEqual(new Set(["64"]))
    })
  })
})
