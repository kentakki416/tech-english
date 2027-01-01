import { render, screen } from "@testing-library/react"

import { PassageInlineText } from "@/components/features/passage/PassageInlineText"

describe("PassageInlineText", () => {
  describe("正常系", () => {
    it("空白を含むコードも空白の無いコードも、直後の句読点ごと行の幅までの inline-block の箱に入れる", () => {
      render(<p><PassageInlineText text="When `i = 2047` is updated to `i = 2048`, the `INSERT` fails." /></p>)

      const spacedCodeBoxes = screen.getAllByText(/^i = 204[78]$/).map(code => code.parentElement)
      expect(spacedCodeBoxes.map(box => box?.className.split(" "))).toEqual([
        expect.arrayContaining(["inline-block", "max-w-full", "break-words"]),
        expect.arrayContaining(["inline-block", "max-w-full", "break-words"]),
      ])
      expect(spacedCodeBoxes.map(box => box?.textContent)).toEqual(["i = 2047", "i = 2048,"])
      const wordCodeBox = screen.getByText("INSERT").parentElement
      expect(wordCodeBox?.className.split(" ")).toEqual(expect.arrayContaining(["inline-block", "max-w-full", "break-words"]))
      expect(wordCodeBox?.textContent).toBe("INSERT")
    })

    it("空白の無いコードは、前後の括弧・句読点と同じ箱に入れて句読点の前に折れる所を作らず、文字は変えない", () => {
      const { container } = render(<p><PassageInlineText canHangAfter text="Rename `docker-compose.yaml` (`--force-recreate`)." /></p>)

      expect(screen.getByText("docker-compose.yaml").closest(".inline-block")?.textContent).toBe("docker-compose.yaml")
      const flagBox = [...container.querySelectorAll("code")].find(code => code.textContent === "--force-recreate")?.parentElement
      expect(flagBox?.className.split(" ")).toEqual(expect.arrayContaining(["inline-block", "max-w-full", "break-words"]))
      expect(flagBox?.textContent).toBe("(--force-recreate).")
      expect(container.querySelector("wbr")).toBeNull()
      expect(container.textContent).toBe("Rename docker-compose.yaml (--force-recreate).")
    })

    it("canHangAfter なら、語句のコードと直後の句読点を、行の外へはみ出せる中身の幅の箱に入れ、句読点の前では折らない", () => {
      render(<p><PassageInlineText canHangAfter text="Run `npm install`." /></p>)

      // jsdom は幅を計算しないので、箱の幅を決めるクラスを探し、句点がコードと同じ箱にあり、句点の前に折れる所（wbr）が無いことを確かめる
      const hangingBox = screen.getByText("npm install").closest(".w-max")
      expect(hangingBox?.textContent).toBe("npm install.")
      expect(hangingBox?.querySelector("wbr")).toBeNull()
    })

    it("canHangAfter が無い日本語の文では、語句のコードの箱を行の幅までにし、直後の句読点の前で折らない", () => {
      const { container } = render(<p><PassageInlineText text="`npm install` を実行する（`npm ci`）。" /></p>)

      const codeBox = screen.getByText("npm ci").parentElement
      expect(codeBox?.className.split(" ")).toEqual(expect.arrayContaining(["inline-block", "max-w-full"]))
      expect(codeBox?.textContent).toBe("（npm ci）。")
      expect(container.querySelector(".w-max")).toBeNull()
      expect(container.querySelector("wbr")).toBeNull()
    })
  })
})
