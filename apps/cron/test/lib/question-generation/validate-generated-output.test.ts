import { validateGeneratedOutput } from "../../../src/lib/question-generation"

import { buildGeneratedOutput, buildQuestion, PASSAGE } from "./helpers"

const PASSAGE_INPUT = { blocks: PASSAGE.blocks, wordCount: PASSAGE.wordCount }

describe("validateGeneratedOutput", () => {
  describe("正常系", () => {
    it("Zod・設問数・選択肢・ブロック番号の検査に合格すれば、Zod で読んだ出力を返す", () => {
      const output = buildGeneratedOutput()

      const result = validateGeneratedOutput(output, PASSAGE_INPUT)

      expect(result).toEqual({ ok: true, output })
    })

    it("選択肢の前後の空白は Zod が取り除く", () => {
      const output = buildGeneratedOutput({
        questions: [
          buildQuestion({ choices: ["  First ", "Second", "Third", "Fourth"] }),
          buildQuestion(),
          buildQuestion(),
        ],
      })

      const result = validateGeneratedOutput(output, PASSAGE_INPUT)

      expect(result.ok && result.output.questions[0].choices[0]).toBe("First")
    })

    it("isSuitable = false なら設問・和訳・用語集が空でも合格（以降の検査をしない）", () => {
      const output = buildGeneratedOutput({
        glossary: [],
        isSuitable: false,
        questions: [],
        translations: [],
        unsuitableReason: "ライセンス文だけで、読解の題材にならない",
      })

      const result = validateGeneratedOutput(output, PASSAGE_INPUT)

      expect(result).toEqual({ ok: true, output })
    })

    it("300 語なら 3 問で合格する", () => {
      const result = validateGeneratedOutput(buildGeneratedOutput(), { ...PASSAGE_INPUT, wordCount: 300 })

      expect(result.ok).toBe(true)
    })

    it("詳細の設問の正解が本文と同じ単語の並びを 4 語まで含むのは合格（Q3 の \"are returned right away\"）", () => {
      const output = buildGeneratedOutput()

      expect(output.questions[2].choices[2]).toBe("They are returned right away.")
      expect(validateGeneratedOutput(output, PASSAGE_INPUT).ok).toBe(true)
    })

    it("詳細でない設問の正解と、詳細の設問の誤りの選択肢は、本文と同じ並びが長くても見ない", () => {
      const output = buildGeneratedOutput()
      const copiedSentence = "4xx errors are returned right away."
      output.questions[0].choices[0] = copiedSentence
      output.questions[2].choices[0] = copiedSentence

      expect(validateGeneratedOutput(output, PASSAGE_INPUT).ok).toBe(true)
    })

    it("正解がいちばん長くても、ほかの選択肢との差が 2 割未満なら合格し、語義の設問は差を見ない", () => {
      const output = buildGeneratedOutput()
      output.questions[0].choices = [
        "To explain when automatic retries are safe and how they work.",
        "To list the HTTP status codes that a server can return.",
        "To describe how to charge a credit card twice by mistake.",
        "To compare the performance of two HTTP clients in Go.",
      ]
      output.questions[1].choices[1] = "safe to repeat because repeating it has exactly the same effect as sending it once"

      expect(validateGeneratedOutput(output, PASSAGE_INPUT).ok).toBe(true)
    })
  })

  describe("異常系", () => {
    it("語義以外の設問の正解が、ほかのどの選択肢よりも 2 割以上長ければ、長さを示して誤りの選択肢を詳しくする理由で不合格", () => {
      const output = buildGeneratedOutput()
      output.questions[2].choices = [
        "They are retried with backoff.",
        "They are retried with jitter.",
        "The client hands them back to the caller at once without retrying.",
        "They become 5xx errors.",
      ]

      const result = validateGeneratedOutput(output, PASSAGE_INPUT)

      expect(result).toEqual({
        errors: [
          "questions.2.choices: the correct choice (66 characters) is at least 20% longer than every wrong choice (the longest has 30), so its length gives the answer away; give the wrong choices as many conditions and details as the correct one",
        ],
        ok: false,
      })
    })

    it("301 語で 3 問なら、4 問が必要という理由で不合格", () => {
      const result = validateGeneratedOutput(buildGeneratedOutput(), { ...PASSAGE_INPUT, wordCount: 301 })

      expect(result).toEqual({ errors: ["questions: expected 4 questions but got 3"], ok: false })
    })

    it("Zod に合わなければ、issue の path と message を理由にする", () => {
      const output = buildGeneratedOutput({
        questions: [
          buildQuestion({ choices: ["A", "B", "C"] }),
          buildQuestion({ vocabularyTarget: { blockIndex: 2, surface: "idempotent" } }),
          buildQuestion(),
        ],
      })

      const result = validateGeneratedOutput(output, PASSAGE_INPUT)

      expect(result.ok).toBe(false)
      expect(!result.ok && result.errors).toEqual([
        expect.stringMatching(/^questions\.0\.choices: /),
        "questions.1.vocabularyTarget: vocabularyTarget must be null for non-vocabulary questions",
      ])
    })

    it("語義設問に選択肢の和訳があれば、再生成の指示になる理由で不合格", () => {
      const output = buildGeneratedOutput()
      output.questions[1].choicesJa = ["速い", "繰り返しても安全", "拒否される", "POST だけ"]

      const result = validateGeneratedOutput(output, PASSAGE_INPUT)

      expect(result.ok).toBe(false)
      expect(!result.ok && result.errors).toEqual(["questions.1.choicesJa: choicesJa must be null for vocabulary questions"])
    })

    it("オブジェクトでなければ不合格", () => {
      const result = validateGeneratedOutput("not an object", PASSAGE_INPUT)

      expect(result.ok).toBe(false)
      expect(!result.ok && result.errors.length).toBeGreaterThan(0)
    })

    it("選択肢が大文字小文字と前後の空白だけ違って重複していれば不合格", () => {
      const output = buildGeneratedOutput({
        questions: [
          buildQuestion(),
          buildQuestion({ choices: ["Use a cache", "use a CACHE ", "Retry later", "Give up"] }),
          buildQuestion(),
        ],
      })

      const result = validateGeneratedOutput(output, PASSAGE_INPUT)

      expect(result).toEqual({
        errors: ["questions.1.choices: choices must be distinct (ignoring case and surrounding spaces)"],
        ok: false,
      })
    })

    it("根拠のブロック番号が範囲外・code ブロックなら不合格", () => {
      const output = buildGeneratedOutput({
        questions: [
          buildQuestion({ evidence: { blockIndex: 7, quote: "Retries" } }),
          buildQuestion({ evidence: { blockIndex: 5, quote: "retry" } }),
          buildQuestion(),
        ],
      })

      const result = validateGeneratedOutput(output, PASSAGE_INPUT)

      expect(result).toEqual({
        errors: [
          "questions.0.evidence.blockIndex: block 7 does not exist (the passage has blocks 0-6)",
          "questions.1.evidence.blockIndex: block 5 is a code block; refer to a block of prose",
        ],
        ok: false,
      })
    })

    it("詳細の設問の正解が本文と同じ単語の並びをちょうど 5 語含めば不合格", () => {
      const output = buildGeneratedOutput()
      output.questions[2].choices[2] = "Such errors are returned right away."

      const result = validateGeneratedOutput(output, PASSAGE_INPUT)

      expect(result).toEqual({
        errors: [
          "questions.2.choices: the correct choice repeats 5 consecutive words of block 6 (\"errors are returned right away\"); restate the fact in different words",
        ],
        ok: false,
      })
    })

    it("詳細の設問の正解が本文と同じ単語の並びを 5 語以上含めば、写した語を示して言い換えを求める理由で不合格", () => {
      const output = buildGeneratedOutput()
      output.questions[2].choices[2] = "4xx errors are returned right away."

      const result = validateGeneratedOutput(output, PASSAGE_INPUT)

      expect(result).toEqual({
        errors: [
          "questions.2.choices: the correct choice repeats 6 consecutive words of block 6 (\"4xx errors are returned right away\"); restate the fact in different words",
        ],
        ok: false,
      })
    })

    it("語義設問の対象の語句が対象のブロックに無ければ、根拠より先に、対象の語句を本文のとおりに写す理由で不合格", () => {
      const output = buildGeneratedOutput()
      output.questions[1].vocabularyTarget = { blockIndex: 2, surface: "Idempotent" }

      const result = validateGeneratedOutput(output, PASSAGE_INPUT)

      expect(result).toEqual({
        errors: [
          "questions.1.vocabularyTarget.surface: \"Idempotent\" is not in block 2; copy the target exactly as written in the block",
        ],
        ok: false,
      })
    })

    it("語義設問の根拠が対象の語句と別のブロックを指せば不合格", () => {
      const output = buildGeneratedOutput()
      output.questions[1].evidence = { blockIndex: 1, quote: "Network calls fail for many reasons" }

      const result = validateGeneratedOutput(output, PASSAGE_INPUT)

      expect(result).toEqual({
        errors: [
          "questions.1.evidence.blockIndex: block 1 is not the block of vocabularyTarget (block 2); quote the sentence that contains the target",
        ],
        ok: false,
      })
    })

    it("語義設問の根拠の引用が対象の語句を含まなければ不合格", () => {
      const output = buildGeneratedOutput()
      output.questions[1].evidence = { blockIndex: 2, quote: "the client attaches an idempotency key" }

      const result = validateGeneratedOutput(output, PASSAGE_INPUT)

      expect(result).toEqual({
        errors: [
          "questions.1.evidence.quote: the quote does not contain vocabularyTarget \"idempotent\"; quote the sentence that contains the target",
        ],
        ok: false,
      })
    })

    it("語義設問の対象のブロック番号が code ブロックなら不合格（根拠が対象と同じブロックかは見ない）", () => {
      const output = buildGeneratedOutput({
        questions: [
          buildQuestion(),
          buildQuestion({ choicesJa: null, type: "vocabulary", vocabularyTarget: { blockIndex: 5, surface: "retry" } }),
          buildQuestion(),
        ],
      })

      const result = validateGeneratedOutput(output, PASSAGE_INPUT)

      expect(result).toEqual({
        errors: ["questions.1.vocabularyTarget.blockIndex: block 5 is a code block; refer to a block of prose"],
        ok: false,
      })
    })
  })
})
