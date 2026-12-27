import type {
  GrammarCatalog,
  GrammarCatalogChapter,
  GrammarCatalogExample,
  GrammarCatalogExercise,
  GrammarCatalogFigure,
  GrammarCatalogSection,
  GrammarCatalogTest,
  Plan,
} from "@repo/domain"

/**
 * 公開の設問に入ってはいけないキー（カタログの camelCase とレスポンスの snake_case の両方）
 */
export const GRAMMAR_ANSWER_KEYS = ["accepted", "answer", "answers", "explanationJa", "explanation_ja", "mistakeJa", "mistake_ja"]

/**
 * 本文の段落・表などに入れる文字の連なり（GrammarCatalogRun）を作る。既定は太字でも code でもない
 */
const buildTextRun = (text: string, overrides: { bold?: boolean; code?: boolean } = {}) => ({ bold: false, code: false, text, ...overrides })

/**
 * id を埋め込んだ英文と和訳の例文を作る。"is used" を強調した区切り（enSegments）を持ち、code・場面の説明は無い
 */
const buildExample = (id: string, source: GrammarCatalogExample["source"]): GrammarCatalogExample => ({
  id,
  code: null,
  contextJa: null,
  en: `This value [[is used]] in ${id}.`,
  enSegments: [
    { highlight: false, text: "This value " },
    { highlight: true, text: "is used" },
    { highlight: false, text: ` in ${id}.` },
  ],
  ja: `この値は ${id} で使われる。`,
  source,
})

const SENTENCE_DIAGRAM: GrammarCatalogFigure = {
  id: "alpha-structure",
  captionJa: "受動態の骨組み",
  kind: "sentence_diagram",
  segments: [
    { labelJa: "主語", role: "subject", text: "The request" },
    { labelJa: "be 動詞", role: "be", text: "was" },
    { labelJa: "過去分詞", role: "past_participle", text: "rejected" },
  ],
  sentence: "The request was rejected.",
}

const ILLUSTRATION: GrammarCatalogFigure = {
  id: "alpha-lumi",
  alt: "本を読むルミ",
  captionJa: null,
  height: 240,
  kind: "illustration",
  src: "/grammar/illustrations/alpha-lumi.svg",
  width: 320,
}

/**
 * 正解が 0 番（"is called"）の 4 択の設問を作る。解説・よくある間違いは key を埋め込んだ文で、ヒント・場面の説明は無い
 */
const buildChoiceExercise = (key: string): GrammarCatalogExercise => ({
  answer: 0,
  choices: ["is called", "calls", "called", "calling"],
  contextJa: null,
  explanationJa: `${key} の解説`,
  hintJa: null,
  key,
  mistakeJa: `${key} のよくある間違い`,
  promptJa: "空所に入る最も適切なものを選んでください。",
  sentence: "The handler ____ on every change.",
  source: "docs",
  type: "choice",
})

const ALPHA_ONE_EXERCISES: GrammarCatalogExercise[] = [
  { ...buildChoiceExercise("alpha-choice"), contextJa: "設定の説明", hintJa: "本文の表を見る" },
  {
    answers: [["This", "setting", "is", "ignored."]],
    contextJa: null,
    explanationJa: "並べ替えの解説",
    hintJa: null,
    key: "alpha-reorder",
    mistakeJa: "並べ替えのよくある間違い",
    promptJa: "並べ替えてください。",
    source: "error_message",
    tokens: ["is", "ignored.", "This", "setting"],
    type: "reorder",
  },
  {
    accepted: ["is called", "gets called"],
    contextJa: null,
    explanationJa: "穴埋めの解説",
    hintJa: null,
    key: "alpha-fill",
    mistakeJa: "穴埋めのよくある間違い",
    promptJa: "（ ）の動詞を正しい形にしてください。",
    sentence: "The handler ____ (call) on every change.",
    source: "api_reference",
    type: "fill_blank",
  },
]

/**
 * 公開した読む節を作る。既定は段落 1 つの本文と、4 択の設問 1 つ（key は `{節の key}-q`）を持つ。overrides で項目を上書きする
 */
const buildSection = (overrides: Partial<GrammarCatalogSection> & Pick<GrammarCatalogSection, "chapterKey" | "key" | "name">): GrammarCatalogSection => ({
  blocks: [{ runs: [buildTextRun("本文")], type: "paragraph" }],
  examples: [],
  exercises: [buildChoiceExercise(`${overrides.key}-q`)],
  figures: [],
  kind: "read",
  minutes: 9,
  number: 1,
  status: "published",
  summary: `${overrides.key} の要約`,
  title: `${overrides.key} の名前`,
  ...overrides,
})

/**
 * 章の章末テストを、正解が 0 番の 4 択の設問 exerciseCount 問（key は q-1 から）で作る
 */
const buildTest = (chapterKey: string, exerciseCount: number, status: GrammarCatalogTest["status"]): GrammarCatalogTest => ({
  chapterKey,
  exercises: Array.from({ length: exerciseCount }, (_, index) => buildChoiceExercise(`q-${index + 1}`)),
  key: `${chapterKey}.test`,
  minutes: 10,
  status,
  title: `章末テスト：${chapterKey}`,
})

/**
 * 公開した第 1 章 alpha を作る。1 つめの節（読む）は本文のブロックの全種類と設問の 3 形式を、2 つめの節（練習）は 4 択の設問 2 つを持つ。
 * 章末テストは 4 択の設問 testExerciseCount 問。requiredPlan は章の問題を解けるプラン
 */
const buildAlphaChapter = ({ requiredPlan, testExerciseCount }: { requiredPlan: Plan; testExerciseCount: number }): GrammarCatalogChapter => {
  const alphaOneExamples = [buildExample("alpha-docs-1", "docs"), buildExample("alpha-docs-2", "docs"), buildExample("alpha-error", "error_message")]
  return {
    description: "alpha の説明",
    goalsJa: ["alpha のゴール 1", "alpha のゴール 2"],
    key: "alpha",
    number: 1,
    requiredPlan,
    sections: [
      buildSection({
        blocks: [
          { anchor: "alpha-heading", level: 2, text: "見出し", type: "heading" },
          { runs: [buildTextRun("本文の "), buildTextRun("太字", { bold: true }), buildTextRun("code", { code: true })], type: "paragraph" },
          { items: [[buildTextRun("1 つめ")], [buildTextRun("2 つめ")]], ordered: false, type: "list" },
          { header: [[buildTextRun("形")], [buildTextRun("意味")]], rows: [[[buildTextRun("is called")], [buildTextRun("呼ばれる")]]], type: "table" },
          { lang: "ts", text: "handler()", type: "code" },
          { example: alphaOneExamples[0], type: "example" },
          { figure: SENTENCE_DIAGRAM, type: "figure" },
          { figure: ILLUSTRATION, type: "figure" },
          {
            blocks: [{ runs: [buildTextRun("注意の段落")], type: "paragraph" }, { items: [[buildTextRun("注意の項目")]], ordered: true, type: "list" }],
            tone: "pitfall",
            type: "note",
          },
        ],
        chapterKey: "alpha",
        examples: alphaOneExamples,
        exercises: ALPHA_ONE_EXERCISES,
        figures: [SENTENCE_DIAGRAM, ILLUSTRATION],
        key: "alpha.one",
        kind: "read",
        minutes: 3,
        name: "one",
        number: 1,
      }),
      buildSection({
        chapterKey: "alpha",
        examples: [buildExample("alpha-error-2", "error_message"), buildExample("alpha-log", "log")],
        exercises: [buildChoiceExercise("alpha-two-1"), buildChoiceExercise("alpha-two-2")],
        key: "alpha.two",
        kind: "practice",
        minutes: 5,
        name: "two",
        number: 2,
      }),
    ],
    status: "published",
    test: buildTest("alpha", testExerciseCount, "published"),
    title: "alpha の章",
  }
}

/**
 * 実際の教材に依存しない小さなカタログ。章 alpha（第 1 章・公開）・beta（第 2 章・下書き）・gamma（第 3 章・下書き・Pro）。
 * alpha の 1 つめの節は本文のブロックの全種類と、設問の 3 形式を持つ。testExerciseCount は alpha の章末テストの設問の数（どれも正解が 0 番の 4 択）、
 * alphaRequiredPlan は alpha の問題を解けるプラン（既定は free）
 */
export const buildGrammarCatalogFixture = ({
  alphaRequiredPlan = "free",
  testExerciseCount = 3,
}: { alphaRequiredPlan?: Plan; testExerciseCount?: number } = {}): GrammarCatalog => ({
  parts: [
    {
      chapters: [
        buildAlphaChapter({ requiredPlan: alphaRequiredPlan, testExerciseCount }),
        {
          description: "beta の説明",
          goalsJa: ["beta のゴール"],
          key: "beta",
          number: 2,
          requiredPlan: "free",
          sections: [buildSection({ chapterKey: "beta", key: "beta.one", name: "one", status: "draft" })],
          status: "draft",
          test: buildTest("beta", 2, "draft"),
          title: "beta の章",
        },
      ],
      key: "basics",
      level: "basic",
      title: "基礎編",
    },
    {
      chapters: [
        {
          description: "gamma の説明",
          goalsJa: ["gamma のゴール"],
          key: "gamma",
          number: 3,
          requiredPlan: "pro",
          sections: [buildSection({ chapterKey: "gamma", key: "gamma.one", name: "one", status: "draft" })],
          status: "draft",
          test: buildTest("gamma", 2, "draft"),
          title: "gamma の章",
        },
      ],
      key: "modifiers",
      level: "intermediate",
      title: "中級編",
    },
  ],
})
