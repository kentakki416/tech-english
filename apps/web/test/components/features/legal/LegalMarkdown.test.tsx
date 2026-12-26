import { render, screen } from "@testing-library/react"

import { LegalMarkdown } from "@/components/features/legal/LegalMarkdown"

import { stubScrollAreaWidths } from "../../../helpers/stub-scroll-area-widths"

const MARKDOWN = `# 特定商取引法に基づく表記

| 項目 | 内容 |
| --- | --- |
| 販売事業者 | 【オーナーが記入：運営者の氏名】 |
| 支払いの時期 | 月額：申し込みのとき。<br>年額：無料体験の終わり。 |

<script>alert(1)</script>
`

describe("LegalMarkdown", () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  describe("正常系", () => {
    it("見出しと表を描き、【】の印を mark で囲む", () => {
      const { container } = render(<LegalMarkdown markdown={MARKDOWN} />)

      expect(screen.getByRole("heading", { level: 1, name: "特定商取引法に基づく表記" })).toBeTruthy()
      expect(screen.getByRole("columnheader", { name: "内容" })).toBeTruthy()
      expect(Array.from(container.querySelectorAll("mark"), mark => mark.textContent)).toEqual(["【オーナーが記入：運営者の氏名】"])
    })

    it("表が枠より広いときは、見出しの行から作った名前の区画にして Tab で移れるようにする", () => {
      stubScrollAreaWidths({ clientWidth: 300, scrollWidth: 480 })
      render(<LegalMarkdown markdown={MARKDOWN} />)

      expect(screen.getByRole("region", { name: "表：項目・内容" }).getAttribute("tabindex")).toBe("0")
    })

    it("見出しの行が同じ表が 2 つはみ出しても、直前の見出しを名前に足して区画を見分けられるようにする", () => {
      stubScrollAreaWidths({ clientWidth: 300, scrollWidth: 480 })
      render(<LegalMarkdown markdown={`# プライバシーポリシー

## 1. 運営者

| 項目 | 内容 |
| --- | --- |
| 名称 | tech-english |

## 6. 安全管理措置

| 項目 | 内容 |
| --- | --- |
| 通信 | TLS で暗号化する |
`}
      />)

      expect(screen.getAllByRole("region").map(region => region.getAttribute("aria-label"))).toEqual([
        "表：1. 運営者・項目・内容",
        "表：6. 安全管理措置・項目・内容",
      ])
    })

    it("表のセルの <br> を改行にする", () => {
      render(<LegalMarkdown markdown={MARKDOWN} />)

      const cell = screen.getByRole("cell", { name: /月額：申し込みのとき。/ })
      expect(cell.querySelector("br")).not.toBeNull()
      expect(cell.textContent).toBe("月額：申し込みのとき。年額：無料体験の終わり。")
    })
  })

  describe("異常系", () => {
    it("改行でない HTML は描かない", () => {
      const { container } = render(<LegalMarkdown markdown={MARKDOWN} />)

      expect(container.querySelector("script")).toBeNull()
      expect(container.textContent).not.toContain("alert(1)")
    })
  })
})
