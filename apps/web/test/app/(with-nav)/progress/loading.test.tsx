import { render } from "@testing-library/react"

import ProgressLoading from "@/app/(with-nav)/progress/(overview)/loading"
import { StudyPlanPrompt } from "@/components/features/learning-record/StudyPlanPrompt"

/**
 * 要素の class から、角丸の指定（`rounded-` で始まるもの）だけを返す
 */
const pickRadiusClasses = (element: Element | null | undefined) => (element?.className ?? "").split(/\s+/).filter(name => name.startsWith("rounded-"))

describe("進捗の骨組み", () => {
  describe("正常系", () => {
    it("左の列の学習カレンダーより前に、予定を決めるカードと同じ角丸の箱を置く（読み込んだ後に学習カレンダーより下が下へずれない）", () => {
      const skeleton = render(<ProgressLoading />)
      const prompt = render(<StudyPlanPrompt href="/welcome" />)
      const [planBlock, calendarBlock] = skeleton.container.querySelector("main .space-y-10")?.children ?? []

      expect(pickRadiusClasses(planBlock?.querySelector("[aria-hidden]"))).toEqual(pickRadiusClasses(prompt.container.firstElementChild))
      expect(calendarBlock?.querySelectorAll(".grid-cols-7 > *")).toHaveLength(35)
    })
  })
})
