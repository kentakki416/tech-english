import { splitLeadingHyphenWords } from "@/libs/leading-hyphen"

describe("splitLeadingHyphenWords", () => {
  describe("正常系", () => {
    it("空白の後ろのハイフンと、その後ろの英字を 1 つの部品に分ける", () => {
      expect(splitLeadingHyphenWords("名詞と -ing の関係")).toEqual([
        { isLeadingHyphenWord: false, text: "名詞と " },
        { isLeadingHyphenWord: true, text: "-ing" },
        { isLeadingHyphenWord: false, text: " の関係" },
      ])
    })

    it("2 つ続くハイフンも、後ろの英字と 1 つの部品にする", () => {
      expect(splitLeadingHyphenWords("run the tests with --verbose")).toEqual([
        { isLeadingHyphenWord: false, text: "run the tests with " },
        { isLeadingHyphenWord: true, text: "--verbose" },
      ])
    })

    it.each([
      ["文の頭", "-ing の形", ["-ing"]],
      ["開き括弧の後ろ", "（-ing の形だけ）", ["-ing"]],
      ["読点の後ろ", "名詞、-ed の語", ["-ed"]],
      ["スラッシュの後ろ", "-s / -es / -ies", ["-s", "-es", "-ies"]],
    ])("%sのハイフンも、語頭のハイフンとして分ける", (_position, text, words) => {
      expect(splitLeadingHyphenWords(text).filter(part => part.isLeadingHyphenWord).map(part => part.text)).toEqual(words)
    })

    it("語の中のハイフンと、後ろが英字でないハイフンは分けない", () => {
      const text = "long-running の値は -1 で、e-mail は - のまま"

      expect(splitLeadingHyphenWords(text)).toEqual([{ isLeadingHyphenWord: false, text }])
    })

    it("数字の間のハイフンの語（節の番号）を、1 つの部品に分ける", () => {
      expect(splitLeadingHyphenWords("（動名詞。13-1・13-2）")).toEqual([
        { isLeadingHyphenWord: false, text: "（動名詞。" },
        { isLeadingHyphenWord: true, text: "13-1" },
        { isLeadingHyphenWord: false, text: "・" },
        { isLeadingHyphenWord: true, text: "13-2" },
        { isLeadingHyphenWord: false, text: "）" },
      ])
    })

    it("英字と数字の間のハイフンは、数字の間のハイフンとして分けない", () => {
      const text = "UTF-8 と v2-beta と -1"

      expect(splitLeadingHyphenWords(text)).toEqual([{ isLeadingHyphenWord: false, text }])
    })

    it("語頭のハイフンの語の中のハイフンから後ろは、語の中のハイフンとして分けない", () => {
      expect(splitLeadingHyphenWords("--dry-run")).toEqual([
        { isLeadingHyphenWord: true, text: "--dry" },
        { isLeadingHyphenWord: false, text: "-run" },
      ])
    })
  })
})
