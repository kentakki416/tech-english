import { splitNowrapHyphenWords } from "@/libs/nowrap-hyphen-words"

describe("splitNowrapHyphenWords", () => {
  describe("正常系", () => {
    it("空白の後ろのハイフンと、その後ろの英字を 1 つの部品に分ける", () => {
      expect(splitNowrapHyphenWords("名詞と -ing の関係")).toEqual([
        { isNowrapWord: false, text: "名詞と " },
        { isNowrapWord: true, text: "-ing" },
        { isNowrapWord: false, text: " の関係" },
      ])
    })

    it("2 つ続くハイフンも、後ろの英字と 1 つの部品にする", () => {
      expect(splitNowrapHyphenWords("run the tests with --verbose")).toEqual([
        { isNowrapWord: false, text: "run the tests with " },
        { isNowrapWord: true, text: "--verbose" },
      ])
    })

    it.each([
      ["文の頭", "-ing の形", ["-ing"]],
      ["開き括弧の後ろ", "（-ing の形だけ）", ["-ing"]],
      ["読点の後ろ", "名詞、-ed の語", ["-ed"]],
      ["スラッシュの後ろ", "-s / -es / -ies", ["-s", "-es", "-ies"]],
    ])("%sのハイフンも、語頭のハイフンとして分ける", (_position, text, words) => {
      expect(splitNowrapHyphenWords(text).filter(part => part.isNowrapWord).map(part => part.text)).toEqual(words)
    })

    it("語の中のハイフンと、後ろが英字でないハイフンは分けない", () => {
      const text = "long-running の値は -1 で、e-mail は - のまま"

      expect(splitNowrapHyphenWords(text)).toEqual([{ isNowrapWord: false, text }])
    })

    it("数字の間のハイフンの語（節の番号）を、1 つの部品に分ける", () => {
      expect(splitNowrapHyphenWords("（動名詞。13-1・13-2）")).toEqual([
        { isNowrapWord: false, text: "（動名詞。" },
        { isNowrapWord: true, text: "13-1" },
        { isNowrapWord: false, text: "・" },
        { isNowrapWord: true, text: "13-2" },
        { isNowrapWord: false, text: "）" },
      ])
    })

    it("3 つ以上の数字をハイフンでつないだ語も、途中で分けずに 1 つの部品にする", () => {
      expect(splitNowrapHyphenWords("2027-01-02 に更新")).toEqual([
        { isNowrapWord: true, text: "2027-01-02" },
        { isNowrapWord: false, text: " に更新" },
      ])
    })

    it("英字と数字の間のハイフンは、数字の間のハイフンとして分けない", () => {
      const text = "UTF-8 と v2-beta"

      expect(splitNowrapHyphenWords(text)).toEqual([{ isNowrapWord: false, text }])
    })

    it("語頭のハイフンの語の中のハイフンから後ろは、語の中のハイフンとして分けない", () => {
      expect(splitNowrapHyphenWords("--dry-run")).toEqual([
        { isNowrapWord: true, text: "--dry" },
        { isNowrapWord: false, text: "-run" },
      ])
    })
  })
})
