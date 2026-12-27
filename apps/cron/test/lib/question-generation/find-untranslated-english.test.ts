import { findUntranslatedEnglish, joinSourceWords } from "../../../src/lib/question-generation"

import { PASSAGE } from "./helpers"

const SOURCE_WORDS = joinSourceWords(PASSAGE.blocks.map((block) => block.text))

describe("joinSourceWords", () => {
  describe("正常系", () => {
    it("英文ごとに小文字の単語を空白 1 つでつなぎ、前後に空白を付けて改行で区切る。単語の間のアポストロフィは残し、インラインコードの中の語も 1 語ずつ並べる", () => {
      expect(joinSourceWords(["Don't retry 4XX errors.", "`client.get()` is idempotent"])).toBe(" don't retry 4xx errors \n client get is idempotent ")
    })
  })
})

describe("findUntranslatedEnglish", () => {
  describe("正常系", () => {
    it("日本語だけなら []", () => {
      expect(findUntranslatedEnglish("本文によると、リトライが安全なのはどんなときか。", SOURCE_WORDS)).toEqual([])
    })

    it("機能語の無い英語（製品名・技術の語・数字を含む語）は残っていてよい", () => {
      expect(findUntranslatedEnglish("React の props を import し、4xx の HTTP エラーを返す。", SOURCE_WORDS)).toEqual([])
    })

    it("機能語を含んでも、元の英文と同じ単語の並びなら本文から引いたものとして残っていてよい（大文字小文字と記号は見ない）", () => {
      expect(findUntranslatedEnglish("Under the hood は「内部では」の意味。opt in to は選んで有効にすること。", SOURCE_WORDS)).toEqual([])
    })

    it("インラインコードと引用符（「」『』\"\"“”）の中の英語は見ない", () => {
      const textJa = "`retry: true` を付ける。「this is fine」『as is』\"the paragraph\" “and so on” のように書く。"

      expect(findUntranslatedEnglish(textJa, SOURCE_WORDS)).toEqual([])
    })

    it("略語（2 文字以上の大文字）は機能語とみなさない", () => {
      expect(findUntranslatedEnglish("IT 部門は AND と OR の条件を使う。", SOURCE_WORDS)).toEqual([])
    })

    it("元の英文に足した英文（語義の設問の選択肢）から引いた並びも残っていてよい", () => {
      const sourceWords = joinSourceWords([...PASSAGE.blocks.map((block) => block.text), "to make use of"])

      expect(findUntranslatedEnglish("make use of が最も近い。", sourceWords)).toEqual([])
    })
  })

  describe("異常系", () => {
    it("文章の部分を指す語（paragraph など）を含む並びは、元の英文にあっても訳し忘れ", () => {
      const sourceWords = joinSourceWords(["The next paragraph explains retries."])

      expect(findUntranslatedEnglish("paragraph 2 の内容と合う。author の意図は passage の最後にある。", sourceWords))
        .toEqual(["paragraph 2", "author", "passage"])
    })

    it("機能語を含み、元の英文に同じ並びが無い英語は訳し忘れ", () => {
      expect(findUntranslatedEnglish("リトライは is not always safe と書かれている。", SOURCE_WORDS)).toEqual(["is not always safe"])
    })

    it("否定の短縮形（aren't）と、アポストロフィの前が機能語の短縮形（it’s）も機能語とみなす", () => {
      expect(findUntranslatedEnglish("4xx は aren't retried で、it’s fine とある。", SOURCE_WORDS)).toEqual(["aren't retried", "it’s fine"])
    })

    it("同じ並びは 1 回だけ、出てきた順に返す", () => {
      expect(findUntranslatedEnglish("of the client と for the server、また of the client。", SOURCE_WORDS))
        .toEqual(["of the client", "for the server"])
    })
  })
})
