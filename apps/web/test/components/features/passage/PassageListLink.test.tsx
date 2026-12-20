import { render, screen } from "@testing-library/react"

import { PassageListLink } from "@/components/features/passage/PassageListLink"
import { RememberPassageListCondition } from "@/components/features/passage/RememberPassageListCondition"
import { DEFAULT_PASSAGE_LIST_CONDITION } from "@/features/passage/passage-query"

describe("PassageListLink", () => {
  afterEach(() => {
    window.sessionStorage.clear()
  })

  describe("正常系", () => {
    it("一覧で選んだ絞り込みと並べ替えの一覧へのリンクを出す", () => {
      const { unmount } = render(<RememberPassageListCondition condition={{ ...DEFAULT_PASSAGE_LIST_CONDITION, difficulty: [1], sort: "easiest" }} />)
      unmount()

      render(<PassageListLink className="">読解の一覧に戻る</PassageListLink>)

      expect(screen.getByRole("link", { name: "読解の一覧に戻る" }).getAttribute("href")).toBe("/passages?difficulty=1&sort=easiest")
    })

    it("一覧を開かずに来たら、条件の無い一覧へのリンクを出す", () => {
      render(<PassageListLink className="">読解の一覧に戻る</PassageListLink>)

      expect(screen.getByRole("link", { name: "読解の一覧に戻る" }).getAttribute("href")).toBe("/passages")
    })
  })
})
