import { buildGrammarPageMetadata } from "@/features/grammar/grammar-metadata"

describe("buildGrammarPageMetadata", () => {
  describe("正常系", () => {
    it("題名・説明・正規の URL を、SNS で共有したときの表示にも入れる", () => {
      const metadata = buildGrammarPageMetadata({ description: "受動態の説明", path: "/grammar/passive-voice", title: "第 1 章 受動態 | 文法" })

      expect(metadata).toEqual({
        alternates: { canonical: "/grammar/passive-voice" },
        description: "受動態の説明",
        openGraph: {
          description: "受動態の説明",
          locale: "ja_JP",
          siteName: "tech-english",
          title: "第 1 章 受動態 | 文法",
          type: "article",
          url: "/grammar/passive-voice",
        },
        title: "第 1 章 受動態 | 文法",
      })
    })

    it("説明の英語を囲むバッククォートを外す", () => {
      expect(buildGrammarPageMetadata({ description: "`is called` / `was rejected`。される側を主語にする文", path: "/grammar/passive-voice", title: "受動態" }).description)
        .toBe("is called / was rejected。される側を主語にする文")
    })
  })
})
