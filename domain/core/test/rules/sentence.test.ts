import { calculateAverageSentenceLength, extractSentence, splitIntoEnglishWords } from "../../src/rules/sentence"

/**
 * 本文（text）で語句（surface）が最初に出てくる位置を求め、その語句を含む 1 文を extractSentence で切り出す
 */
const extractSentenceAround = (text: string, surface: string) => {
  const start = text.indexOf(surface)
  return extractSentence(text, { end: start + surface.length, start })
}

/**
 * 切り出した文から、強調する語句（highlightStart から highlightEnd まで）を取り出す
 */
const sliceHighlightedText = (result: ReturnType<typeof extractSentence>) => result.text.slice(result.highlightStart, result.highlightEnd)

describe("extractSentence", () => {
  const BLOCK = "Effects run after rendering. You can opt out of re-running them. They are an escape hatch!"

  describe("正常系", () => {
    it("3 文のブロックで 2 文目の単語を渡すと 2 文目だけが返り、強調の位置が文の中を指す", () => {
      const result = extractSentenceAround(BLOCK, "opt out of")

      expect(result).toEqual({ blockEndOffset: 64, blockStartOffset: 29, highlightEnd: 18, highlightStart: 8, text: "You can opt out of re-running them." })
      expect(BLOCK.slice(result.blockStartOffset, result.blockEndOffset)).toBe(result.text)
      expect(sliceHighlightedText(result)).toBe("opt out of")
    })

    it("1 文目と、ブロックの端まで続く最後の文と、1 文だけのブロックを切り出す", () => {
      expect(extractSentenceAround(BLOCK, "rendering").text).toBe("Effects run after rendering.")
      expect(extractSentenceAround(BLOCK, "escape hatch").text).toBe("They are an escape hatch!")
      expect(extractSentenceAround("Just one sentence here", "one").text).toBe("Just one sentence here")
    })

    it("? と ! で区切り、直後に空白の無い .（Object.is・v1.2）では区切らない", () => {
      expect(extractSentenceAround("Is it fast? Use Object.is to compare v1.2 values. Done!", "compare").text).toBe("Use Object.is to compare v1.2 values.")
    })

    it("インラインコードの中の . では区切らない", () => {
      expect(extractSentenceAround("Call `a. b` before you mount it. Then render.", "mount").text).toBe("Call `a. b` before you mount it.")
    })

    it.each(["e.g.", "i.e.", "etc.", "vs."])("%s の後では区切らない", (abbreviation) => {
      const text = `Use a tool, ${abbreviation} a linter, to check it. Next sentence.`
      expect(extractSentenceAround(text, "linter").text).toBe(`Use a tool, ${abbreviation} a linter, to check it.`)
    })

    it.each([
      ["\"", "The client shows a message saying \"Please retry.\" The server accepts it."],
      ["”", "The client shows a message saying “Please retry.” The server accepts it."],
      ["’", "The client shows a message saying ‘Please retry.’ The server accepts it."],
      [")", "The client shows a message (Please retry.) The server accepts it."],
    ])("文の終わりの記号の後に閉じる記号（%s）が続き、次の語が小文字で始まらなければ、その後の空白で区切り、閉じる記号は前の文に入れる", (_closingMark, text) => {
      const firstSentence = text.slice(0, text.indexOf(" The server"))

      expect(extractSentenceAround(text, "Please").text).toBe(firstSentence)
      expect(extractSentenceAround(text, "server").text).toBe("The server accepts it.")
    })

    it.each([
      "The button will show \"Reconnecting...\" instead of \"Save\" when it reconnects.",
      "Check the section \"In a hurry?\" in the docs when you start.",
      "Remove the node (and their children!) from the tree when it closes.",
    ])("閉じる記号の後の語が小文字で始まれば、文の途中の引用・括弧なので区切らない：%s", (sentence) => {
      const text = `${sentence} Next sentence.`

      expect(extractSentenceAround(text, "when").text).toBe(sentence)
    })

    it("略語の後に閉じる記号が続き、次の語が大文字でも区切らない", () => {
      const text = "Tools (ESLint, Prettier, etc.) VS Code can run are listed here. Next sentence."
      expect(extractSentenceAround(text, "listed").text).toBe("Tools (ESLint, Prettier, etc.) VS Code can run are listed here.")
    })

    it("文の前後の空白（改行を含む）を除く。ブロック上の位置も除いた後の文を指す", () => {
      const block = "First line.\n  Second line is here.  \n"
      const result = extractSentenceAround(block, "Second")
      expect(result.text).toBe("Second line is here.")
      expect(sliceHighlightedText(result)).toBe("Second")
      expect(block.slice(result.blockStartOffset, result.blockEndOffset)).toBe("Second line is here.")
    })
  })

  describe("長い文（境界値）", () => {
    /**
     * x を並べた length 文字の 1 文（末尾はピリオド）の、wordStart の位置に word を置いた文を作る
     */
    const buildSentence = (length: number, word: string, wordStart: number) => {
      const filler = "x".repeat(length)
      return `${filler.slice(0, wordStart)}${word}${filler.slice(wordStart + word.length, length - 1)}.`
    }

    it("240 文字ちょうどの文は切らない", () => {
      const text = buildSentence(240, "word", 120)
      expect(text).toHaveLength(240)
      expect(extractSentenceAround(text, "word").text).toBe(text)
    })

    it("241 文字の文は 240 文字に切られ、切った側にだけ … が付き、強調が単語を指す", () => {
      const text = buildSentence(241, "word", 120)
      const result = extractSentenceAround(text, "word")

      expect(result.text).toBe(`…${text.slice(1)}`)
      expect(sliceHighlightedText(result)).toBe("word")
    })

    it("長い文の真ん中の単語は、前後を切って両側に … が付く", () => {
      const result = extractSentenceAround(buildSentence(600, "word", 300), "word")

      expect(result.text.startsWith("…")).toBe(true)
      expect(result.text.endsWith("…")).toBe(true)
      expect(result.text).toHaveLength(242)
      expect(sliceHighlightedText(result)).toBe("word")
    })

    it("切った文のブロック上の位置は、… を除いた出す部分を指す（1 文の読み上げの区間に使う）", () => {
      const text = `Intro sentence. ${buildSentence(600, "word", 300)}`
      const result = extractSentenceAround(text, "word")

      expect(result.blockEndOffset - result.blockStartOffset).toBe(240)
      expect(`…${text.slice(result.blockStartOffset, result.blockEndOffset)}…`).toBe(result.text)
    })

    it("単語が長い文の先頭にあれば後ろにだけ、末尾にあれば前にだけ … が付く", () => {
      const head = extractSentenceAround(buildSentence(400, "word", 0), "word")
      expect(head.text.startsWith("…")).toBe(false)
      expect(head.text.endsWith("…")).toBe(true)
      expect(sliceHighlightedText(head)).toBe("word")

      const tail = extractSentenceAround(buildSentence(400, "word", 390), "word")
      expect(tail.text.startsWith("…")).toBe(true)
      expect(tail.text.endsWith("…")).toBe(false)
      expect(sliceHighlightedText(tail)).toBe("word")
    })
  })
})

describe("calculateAverageSentenceLength", () => {
  describe("正常系", () => {
    it("段落と引用の文の語の数を平均し、それがあれば箇条書きの項目と、見出し・code は数えない", () => {
      const blocks = [
        { text: "A heading that is not counted", type: "heading" as const },
        { text: "Effects run after rendering. You can opt out of re-running them.", type: "paragraph" as const },
        { text: "Keep it short.", type: "list_item" as const },
        { text: "Read the docs first.", type: "quote" as const },
        { text: "const a = 1. const b = 2", type: "code" as const },
      ]

      expect(calculateAverageSentenceLength(blocks)).toBe(5.3)
    })

    it("段落と引用の文が無ければ、箇条書きの項目を 1 文ずつ数える", () => {
      const blocks = [
        { text: "Keep it short.", type: "list_item" as const },
        { text: "Read the docs first.", type: "list_item" as const },
      ]

      expect(calculateAverageSentenceLength(blocks)).toBe(3.5)
    })

    it("インラインコードは中身によらず 1 語と数える", () => {
      expect(calculateAverageSentenceLength([{ text: "Call `client.retry({ attempts: 3 })` now. Then stop.", type: "paragraph" }])).toBe(2.5)
    })

    it("閉じ引用符の後の文末でも文を区切る（8 語の文が 2 つなら 8）", () => {
      const text = "The client shows a message saying \"Please retry.\" The server will accept another request very soon."
      expect(calculateAverageSentenceLength([{ text, type: "paragraph" }])).toBe(8)
    })

    it("小数第 1 位に丸める", () => {
      expect(calculateAverageSentenceLength([{ text: "Stop. Wait. Try again.", type: "paragraph" }])).toBe(1.3)
    })
  })

  describe("異常系", () => {
    it("英単語のある文が無ければ 0", () => {
      expect(calculateAverageSentenceLength([{ text: "Title", type: "heading" }, { text: "x = 1", type: "code" }])).toBe(0)
      expect(calculateAverageSentenceLength([{ text: "……", type: "paragraph" }])).toBe(0)
    })
  })
})

describe("splitIntoEnglishWords", () => {
  describe("正常系", () => {
    it("英数字の並びを 1 語とし、間のアポストロフィは残してハイフン・ピリオドで切る。インラインコードはバッククォートを含めて 1 語", () => {
      expect(splitIntoEnglishWords("Don't re-run `client.retry({ attempts: 3 })` on 4xx errors, e.g. 404."))
        .toEqual(["Don't", "re", "run", "`client.retry({ attempts: 3 })`", "on", "4xx", "errors", "e", "g", "404"])
    })
  })

  describe("異常系", () => {
    it("英数字もインラインコードも無ければ []", () => {
      expect(splitIntoEnglishWords("リトライする。")).toEqual([])
    })
  })
})
