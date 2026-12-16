import { render, screen } from "@testing-library/react"

import { StudyPlanPrompt } from "@/components/features/learning-record/StudyPlanPrompt"

describe("StudyPlanPrompt", () => {
  describe("正常系", () => {
    it("ルミは指さす姿の動く版で、動きを減らす設定では静止画に替える", () => {
      const { container } = render(<StudyPlanPrompt href="/welcome" />)

      expect(screen.getByRole("presentation").getAttribute("src")).toBe("/characters/lumi/lumi-point-motion.svg")
      expect(container.querySelector("picture > source")?.getAttribute("srcset")).toBe("/characters/lumi/lumi-point.svg")
    })

    it("小さな形では、ルミを指さす姿の静止画にする", () => {
      const { container } = render(<StudyPlanPrompt isCompact HeadingTag="h3" href="/settings" />)

      expect(container.querySelector("picture")).toBeNull()
      expect(screen.getByRole("presentation").getAttribute("src")).toBe("/characters/lumi/lumi-point.svg")
    })
  })
})
