import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { PassageFilters } from "@/components/features/passage/PassageFilters"
import { DEFAULT_PASSAGE_LIST_CONDITION } from "@/features/passage/passage-query"

import { stubScrollAreaWidths } from "../../../helpers/stub-scroll-area-widths"

const { push, replace } = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }))

vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace }) }))

/**
 * 絞り込みなし・新しい順の一覧の上に、絞り込みと並べ替えを描く
 */
const renderFilters = () =>
  render(
    <PassageFilters condition={DEFAULT_PASSAGE_LIST_CONDITION} tags={["react"]} totalCount={12}>
      <p>一覧</p>
    </PassageFilters>,
  )

describe("PassageFilters", () => {
  afterEach(() => {
    push.mockReset()
    replace.mockReset()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  describe("正常系", () => {
    it("並べ替えを替えると、戻るボタンで前の並びに戻れるよう、条件を付けた URL を履歴に積む", async () => {
      const user = userEvent.setup()
      renderFilters()

      await user.click(screen.getByRole("button", { name: "語数の少ない順" }))

      expect(push).toHaveBeenCalledWith("/passages?sort=shortest", { scroll: false })
      expect(replace).not.toHaveBeenCalled()
    })

    it.each([
      ["難易度", "Hard", "/passages?difficulty=3"],
      ["状態", "未挑戦のみ", "/passages?unattempted_only=true"],
      ["技術タグ", "react", "/passages?tag=react"],
    ])("%s の札（%s）を押すと、絞り込みを付けた URL を履歴に積む", async (_group, name, path) => {
      const user = userEvent.setup()
      renderFilters()

      await user.click(screen.getByRole("button", { name }))

      expect(push).toHaveBeenCalledWith(path, { scroll: false })
    })

    it("技術タグの札が枠より広いときは、「技術タグ」の区画にして Tab で移れるようにする（矢印キーで横に送れる）", () => {
      stubScrollAreaWidths({ clientWidth: 296, scrollWidth: 730 })
      renderFilters()

      expect(screen.getByRole("region", { name: "技術タグ" }).getAttribute("tabindex")).toBe("0")
    })

    it("今と同じ並べ替えを押しても、履歴を積まない", async () => {
      const user = userEvent.setup()
      renderFilters()

      await user.click(screen.getByRole("button", { name: "新しい順" }))

      expect(push).not.toHaveBeenCalled()
    })
  })
})
