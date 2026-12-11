import type { GetGrammarCatalogResponse, GrammarChapter, GrammarSectionSummary } from "@repo/api-schema"

/**
 * 目次の節（キーは `{章のキー}.{節の名前}`）を作る
 */
const buildSection = (chapterKey: string, number: number, name: string, title: string, kind: GrammarSectionSummary["kind"] = "read"): GrammarSectionSummary => ({
  exercise_count: 3,
  key: `${chapterKey}.${name}`,
  kind,
  minutes: 9,
  name,
  number,
  summary: `${title}の要約`,
  title,
})

/**
 * 目次の章を作る。節は sections の順に番号を振り、最後の節だけを解く節にする
 */
const buildChapter = (key: string, number: number, title: string, sections: [string, string][]): GrammarChapter => ({
  description: `${title}の説明`,
  exercise_count: 12,
  goals_ja: [],
  key,
  minutes: 36,
  number,
  required_plan: "free",
  sections: sections.map(([name, sectionTitle], index) =>
    buildSection(key, index + 1, name, sectionTitle, index === sections.length - 1 ? "practice" : "read"),
  ),
  test: { exercise_count: 9, key: `${key}.test`, minutes: 10, title: `章末テスト：${title}` },
  title,
  top_sources: [],
})

/**
 * 第 1 部に 2 章（文の骨組み〈1〉・受動態〈6〉）、各 4 節（読む 3・解く 1）
 */
export const buildGrammarCatalog = (): GetGrammarCatalogResponse => ({
  parts: [
    {
      chapters: [
        buildChapter("sentence-core", 1, "文の骨組み", [["svo", "主語と動詞"], ["svc", "補語"], ["svoo", "目的語 2 つ"], ["practice", "練習"]]),
        buildChapter("passive-voice", 6, "受動態", [
          ["basics", "受動態の基本"],
          ["tenses-and-modals", "時制と助動詞"],
          ["by-and-phrases", "by と決まった言い回し"],
          ["practice", "練習"],
        ]),
      ],
      key: "basics",
      level: "basic",
      title: "基礎編",
    },
  ],
})
