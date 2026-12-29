import { render, screen } from "@testing-library/react"

import type { PassageAttributionResponse } from "@repo/api-schema"

import { AttributionNote } from "@/components/features/attempt/AttributionNote"

const ATTRIBUTION: PassageAttributionResponse = {
  commit_sha: "046f17d04295ba047bb5739026b4ac3110f17028",
  license_spdx: "CC-BY-4.0",
  license_url: "https://github.com/reactjs/react.dev/blob/main/LICENSE-DOCS.md",
  page_url: "https://react.dev/learn/adding-interactivity",
  permalink_url: "https://github.com/reactjs/react.dev/blob/046f17d04295ba047bb5739026b4ac3110f17028/src/content/learn/adding-interactivity.md",
  retrieved_at: "2026-10-01T00:00:00.000Z",
  source_kind: "github",
  source_name: "React Docs",
}

describe("AttributionNote", () => {
  describe("正常系", () => {
    it("出典の頁・ライセンス・コミットを、別のタブで開くリンクで出す", () => {
      render(<AttributionNote attribution={ATTRIBUTION} />)

      expect(screen.getByRole("link", { name: "React Docs" }).getAttribute("href")).toBe(ATTRIBUTION.page_url)
      expect(screen.getByRole("link", { name: "CC-BY-4.0" }).getAttribute("target")).toBe("_blank")
      expect(screen.getByRole("link", { name: "046f17d" }).getAttribute("href")).toBe(ATTRIBUTION.permalink_url)
    })

    it("ライセンスの名前は、狭い幅でも「CC-」と「BY-4.0」のように途中で折らない", () => {
      render(<AttributionNote attribution={ATTRIBUTION} />)

      /**
       * jsdom はスタイルを計算しないので、折らないクラスで確かめる
       */
      const license = screen.getByRole("link", { name: "CC-BY-4.0" })
      expect(license.querySelector(".whitespace-nowrap")?.textContent).toBe("CC-BY-4.0")
    })
  })

  describe("異常系", () => {
    it("コミットが無いときは、取得した日の時点を出す", () => {
      render(<AttributionNote attribution={{ ...ATTRIBUTION, commit_sha: null, permalink_url: null }} />)

      expect(screen.getByText(/2026-10-01 時点/)).toBeTruthy()
      expect(screen.queryByRole("link", { name: "046f17d" })).toBeNull()
    })
  })
})
