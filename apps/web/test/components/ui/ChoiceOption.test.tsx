import { render, screen } from "@testing-library/react"

import { ChoiceOption } from "@/components/ui/ChoiceOption"

describe("ChoiceOption", () => {
  describe("正常系", () => {
    it("onSelect を渡すとボタンで、名前に記号と選択肢の文が入り、選択中は aria-pressed が true", () => {
      render(<ChoiceOption index={1} lang="en" state="selected" onSelect={vi.fn()}>is thrown</ChoiceOption>)
      expect(screen.getByRole("button", { name: "B is thrown", pressed: true })).toBeTruthy()
    })

    it("英文の選択肢の文に lang=\"en\"、和文に lang=\"ja\"", () => {
      render(
        <>
          <ChoiceOption index={0} lang="en" state="default">is thrown</ChoiceOption>
          <ChoiceOption index={1} lang="ja" state="default">無効にされる</ChoiceOption>
        </>,
      )
      expect(screen.getByText("is thrown").getAttribute("lang")).toBe("en")
      expect(screen.getByText("無効にされる").getAttribute("lang")).toBe("ja")
    })

    it("translation を渡すと、選択肢の文の下に和訳を lang=\"ja\" で添える", () => {
      render(<ChoiceOption index={0} lang="en" state="default" translation="エラーを記録する" onSelect={vi.fn()}>It logs the error.</ChoiceOption>)

      expect(screen.getByText("エラーを記録する").getAttribute("lang")).toBe("ja")
      expect(screen.getByText("It logs the error.").getAttribute("lang")).toBe("en")
    })

    it("正解は「正解」、選んだ不正解は「あなたの回答」の文字を出す（色だけに頼らない）", () => {
      render(
        <>
          <ChoiceOption index={0} lang="en" state="correct">is thrown</ChoiceOption>
          <ChoiceOption index={1} isUserChoice lang="en" state="wrong">throws</ChoiceOption>
        </>,
      )
      expect(screen.getByText("正解")).toBeTruthy()
      expect(screen.getByText("あなたの回答")).toBeTruthy()
    })
  })

  describe("異常系", () => {
    it("onSelect を渡さないとボタンにしない（採点の後は押せない）", () => {
      render(<ChoiceOption index={0} lang="en" state="muted">is throwing</ChoiceOption>)
      expect(screen.queryByRole("button")).toBeNull()
    })
  })
})
