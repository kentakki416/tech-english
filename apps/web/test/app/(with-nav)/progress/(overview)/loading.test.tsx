import { render } from "@testing-library/react"

import ProgressLoading from "@/app/(with-nav)/progress/(overview)/loading"

describe("進捗の骨組み", () => {
  describe("正常系", () => {
    // jsdom はスタイルを計算しないので、箱の高さは高さのクラスで確かめる
    it("左の列の学習カレンダーより前に、予定を決めるカードの高さの箱を列の幅ごとに置く", () => {
      const { container } = render(<ProgressLoading />)
      const [planBlock, calendarBlock] = container.querySelector("main .space-y-10")?.children ?? []

      expect(planBlock?.querySelector("[aria-hidden]")?.className.split(/\s+/)).toEqual(expect.arrayContaining(["h-61", "@xs:h-56", "@sm:h-45", "@lg:h-40"]))
      expect(calendarBlock?.querySelectorAll(".grid-cols-7 > *")).toHaveLength(35)
    })
  })
})
