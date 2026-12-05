import {
  convertGrammarCatalogToResponse,
  convertGrammarSectionToResponse,
  convertGrammarTestToResponse,
} from "../../../src/controller/grammar/mapper"
import { buildGrammarCatalogFixture, GRAMMAR_ANSWER_KEYS } from "../../fixture/grammar-catalog"

const catalog = buildGrammarCatalogFixture()
const alpha = catalog.parts[0].chapters[0]

describe("convertGrammarSectionToResponse", () => {
  describe("正常系", () => {
    it("設問を公開の形にし、4 択・並べ替え・穴埋めのどれにも正解・解説・よくある間違いのキーが無い", () => {
      const { exercises } = convertGrammarSectionToResponse(alpha.sections[0])

      expect(exercises).toEqual([
        {
          choices: ["is called", "calls", "called", "calling"],
          context_ja: "設定の説明",
          hint_ja: "本文の表を見る",
          key: "alpha-choice",
          prompt_ja: "空所に入る最も適切なものを選んでください。",
          sentence: "The handler ____ on every change.",
          source: "docs",
          type: "choice",
        },
        {
          context_ja: null,
          hint_ja: null,
          key: "alpha-reorder",
          prompt_ja: "並べ替えてください。",
          source: "error_message",
          tokens: ["is", "ignored.", "This", "setting"],
          type: "reorder",
        },
        {
          context_ja: null,
          hint_ja: null,
          key: "alpha-fill",
          prompt_ja: "（ ）の動詞を正しい形にしてください。",
          sentence: "The handler ____ (call) on every change.",
          source: "api_reference",
          type: "fill_blank",
        },
      ])
      for (const exercise of exercises) {
        expect(Object.keys(exercise).filter((key) => GRAMMAR_ANSWER_KEYS.includes(key))).toEqual([])
      }
    })

    it("4 択の選択肢は教材の順のまま（並べ替えは web が行う）", () => {
      const { exercises } = convertGrammarSectionToResponse(alpha.sections[0])

      expect(exercises[0]).toMatchObject({ choices: ["is called", "calls", "called", "calling"] })
    })

    it("本文のブロックを snake_case の形にする（例文・構文図・挿絵・メモの中の段落と箇条書き）", () => {
      const { blocks, ...section } = convertGrammarSectionToResponse(alpha.sections[0])

      expect(section).toMatchObject({ chapter_key: "alpha", key: "alpha.one", kind: "read", minutes: 3, name: "one", number: 1 })
      expect(blocks.map((block) => block.type)).toEqual(["heading", "paragraph", "list", "table", "code", "example", "figure", "figure", "note"])
      expect(blocks[5]).toEqual({
        example: {
          id: "alpha-docs-1",
          code: null,
          context_ja: null,
          en_segments: [
            { highlight: false, text: "This value " },
            { highlight: true, text: "is used" },
            { highlight: false, text: " in alpha-docs-1." },
          ],
          ja: "この値は alpha-docs-1 で使われる。",
          source: "docs",
        },
        type: "example",
      })
      expect(blocks[6]).toEqual({
        figure: {
          id: "alpha-structure",
          caption_ja: "受動態の骨組み",
          kind: "sentence_diagram",
          segments: [
            { label_ja: "主語", role: "subject", text: "The request" },
            { label_ja: "be 動詞", role: "be", text: "was" },
            { label_ja: "過去分詞", role: "past_participle", text: "rejected" },
          ],
          sentence: "The request was rejected.",
        },
        type: "figure",
      })
      expect(blocks[7]).toEqual({
        figure: {
          id: "alpha-lumi",
          alt: "本を読むルミ",
          caption_ja: null,
          height: 240,
          kind: "illustration",
          src: "/grammar/illustrations/alpha-lumi.svg",
          width: 320,
        },
        type: "figure",
      })
      expect(blocks[8]).toEqual({
        blocks: [
          { runs: [{ bold: false, code: false, text: "注意の段落" }], type: "paragraph" },
          { items: [[{ bold: false, code: false, text: "注意の項目" }]], ordered: true, type: "list" },
        ],
        tone: "pitfall",
        type: "note",
      })
    })
  })
})

describe("convertGrammarTestToResponse", () => {
  describe("正常系", () => {
    it("章末テストの設問にも正解・解説・よくある間違いのキーが無い", () => {
      const response = convertGrammarTestToResponse(alpha.test)

      expect(response).toMatchObject({ chapter_key: "alpha", key: "alpha.test", minutes: 10 })
      expect(response.exercises).toHaveLength(3)
      for (const exercise of response.exercises) {
        expect(Object.keys(exercise).filter((key) => GRAMMAR_ANSWER_KEYS.includes(key))).toEqual([])
      }
    })
  })
})

describe("convertGrammarCatalogToResponse", () => {
  describe("正常系", () => {
    it("章の所要時間・設問の数・よく出る場面・必要なプランと、節の番号・名前・種類を返す", () => {
      const response = convertGrammarCatalogToResponse(catalog)

      expect(response.parts[0].chapters[0]).toEqual({
        description: "alpha の説明",
        exercise_count: 5,
        goals_ja: ["alpha のゴール 1", "alpha のゴール 2"],
        key: "alpha",
        minutes: 8,
        number: 1,
        required_plan: "free",
        sections: [
          {
            exercise_count: 3,
            key: "alpha.one",
            kind: "read",
            minutes: 3,
            name: "one",
            number: 1,
            summary: "alpha.one の要約",
            title: "alpha.one の名前",
          },
          {
            exercise_count: 2,
            key: "alpha.two",
            kind: "practice",
            minutes: 5,
            name: "two",
            number: 2,
            summary: "alpha.two の要約",
            title: "alpha.two の名前",
          },
        ],
        test: { exercise_count: 3, key: "alpha.test", minutes: 10, title: "章末テスト：alpha" },
        title: "alpha の章",
        top_sources: ["docs", "error_message"],
      })
      expect(response.parts.map((part) => ({
        chapters: part.chapters.map((chapter) => ({ key: chapter.key, required_plan: chapter.required_plan })),
        key: part.key,
        level: part.level,
      }))).toEqual([
        { chapters: [{ key: "alpha", required_plan: "free" }, { key: "beta", required_plan: "free" }], key: "basics", level: "basic" },
        { chapters: [{ key: "gamma", required_plan: "pro" }], key: "modifiers", level: "intermediate" },
      ])
    })
  })
})
