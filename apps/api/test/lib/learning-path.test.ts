import { type GrammarContentStatus, filterVisibleGrammarCatalog } from "@repo/domain"
import { loadGrammarCatalog } from "@repo/grammar-content"

import { buildLearningPathUnits, isDefinedPathTileKey } from "../../src/lib/learning-path"
import { buildGrammarCatalogFixture } from "../fixture/grammar-catalog"

/**
 * 公開した章（本番のボードに出る章）のマスのキーの並び。章を公開したら（main にマージしたら）ここの後ろに行を足し、既存の行は書き換えない
 * （公開した章に節を差し込むと、終えた人のユニットが終わっていないことになり、ユニットの完了の XP が下がるため）
 */
const RELEASED_UNIT_TILE_KEYS: { chapterKey: string; tileKeys: string[] }[] = [
  { chapterKey: "sentence-core", tileKeys: ["sentence-core.subject-verb", "sentence-core.three-patterns", "sentence-core.strip-modifiers", "sentence-core.practice", "sentence-core.test"] },
  { chapterKey: "noun-phrases", tileKeys: ["noun-phrases.noun-groups", "noun-phrases.a-and-the", "noun-phrases.plural-and-uncountable", "noun-phrases.practice", "noun-phrases.test"] },
  { chapterKey: "present-simple-specs", tileKeys: ["present-simple-specs.why-present", "present-simple-specs.third-person-s", "present-simple-specs.negation-questions", "present-simple-specs.practice", "present-simple-specs.test"] },
  { chapterKey: "imperatives", tileKeys: ["imperatives.basics", "imperatives.do-not-and-make-sure", "imperatives.steps-and-conditions", "imperatives.practice", "imperatives.test"] },
  { chapterKey: "modal-strength", tileKeys: ["modal-strength.can-could", "modal-strength.must-should", "modal-strength.may-might", "modal-strength.practice", "modal-strength.test"] },
  { chapterKey: "passive-voice", tileKeys: ["passive-voice.basics", "passive-voice.tenses-and-modals", "passive-voice.by-and-phrases", "passive-voice.practice", "passive-voice.test"] },
  { chapterKey: "prepositions", tileKeys: ["prepositions.in-on-at", "prepositions.by-with-for", "prepositions.of-and-collocations", "prepositions.practice", "prepositions.test"] },
  { chapterKey: "phrasal-verbs", tileKeys: ["phrasal-verbs.basics", "phrasal-verbs.object-position", "phrasal-verbs.particles", "phrasal-verbs.practice", "phrasal-verbs.test"] },
  { chapterKey: "participle-modifiers", tileKeys: ["participle-modifiers.past-participle", "participle-modifiers.present-participle", "participle-modifiers.find-the-verb", "participle-modifiers.practice", "participle-modifiers.test"] },
  { chapterKey: "relative-pronouns", tileKeys: ["relative-pronouns.which-that-who", "relative-pronouns.omitted-and-whose", "relative-pronouns.commas", "relative-pronouns.practice", "relative-pronouns.test"] },
  { chapterKey: "relative-adverbs", tileKeys: ["relative-adverbs.where-and-when", "relative-adverbs.preposition-which", "relative-adverbs.preposition-at-end", "relative-adverbs.practice", "relative-adverbs.test"] },
  { chapterKey: "to-infinitive", tileKeys: ["to-infinitive.after-nouns", "to-infinitive.purpose-and-result", "to-infinitive.after-verbs", "to-infinitive.practice", "to-infinitive.test"] },
  { chapterKey: "gerunds", tileKeys: ["gerunds.subject-and-object", "gerunds.after-prepositions", "gerunds.tell-apart", "gerunds.practice", "gerunds.test"] },
  { chapterKey: "noun-compounds", tileKeys: ["noun-compounds.stacked-nouns", "noun-compounds.hyphenated-modifiers", "noun-compounds.numbers-and-units", "noun-compounds.practice", "noun-compounds.test"] },
  { chapterKey: "conditions", tileKeys: ["conditions.unless", "conditions.as-long-as-and-provided", "conditions.shortened-conditions", "conditions.practice", "conditions.test"] },
  { chapterKey: "time-and-reason", tileKeys: ["time-and-reason.when-and-while", "time-and-reason.because-and-so-that", "time-and-reason.since-and-as", "time-and-reason.practice", "time-and-reason.test"] },
  { chapterKey: "contrast", tileKeys: ["contrast.however-and-but", "contrast.although-and-even-if", "contrast.whereas-and-instead", "contrast.practice", "contrast.test"] },
  { chapterKey: "noun-clauses", tileKeys: ["noun-clauses.that-clauses", "noun-clauses.whether-and-if", "noun-clauses.what-and-how", "noun-clauses.practice", "noun-clauses.test"] },
  { chapterKey: "reference-tracking", tileKeys: ["reference-tracking.it-and-they", "reference-tracking.this-and-these", "reference-tracking.former-and-such", "reference-tracking.practice", "reference-tracking.test"] },
  { chapterKey: "present-perfect", tileKeys: ["present-perfect.state-now", "present-perfect.since-and-for", "present-perfect.past-or-perfect", "present-perfect.practice", "present-perfect.test"] },
  { chapterKey: "progressive-and-future", tileKeys: ["progressive-and-future.in-progress", "progressive-and-future.will-and-going-to", "progressive-and-future.schedules", "progressive-and-future.practice", "progressive-and-future.test"] },
  { chapterKey: "subjunctive-and-politeness", tileKeys: ["subjunctive-and-politeness.unreal-if", "subjunctive-and-politeness.would-have", "subjunctive-and-politeness.soft-reviews", "subjunctive-and-politeness.practice", "subjunctive-and-politeness.test"] },
  { chapterKey: "inanimate-subjects", tileKeys: ["inanimate-subjects.allow-and-make", "inanimate-subjects.prevent-show-take", "inanimate-subjects.formal-it", "inanimate-subjects.practice", "inanimate-subjects.test"] },
  { chapterKey: "comparison-and-quantity", tileKeys: ["comparison-and-quantity.comparatives", "comparison-and-quantity.bounds", "comparison-and-quantity.multiples", "comparison-and-quantity.practice", "comparison-and-quantity.test"] },
  { chapterKey: "negation-scope", tileKeys: ["negation-scope.all-or-some", "negation-scope.necessarily-and-because", "negation-scope.only-and-no-longer", "negation-scope.practice", "negation-scope.test"] },
  { chapterKey: "reference-style", tileKeys: ["reference-style.verb-first", "reference-style.no-verb", "reference-style.headings-and-output", "reference-style.practice", "reference-style.test"] },
  { chapterKey: "lists-and-insertions", tileKeys: ["lists-and-insertions.parallel-lists", "lists-and-insertions.insertions", "lists-and-insertions.eg-ie-and-colons", "lists-and-insertions.practice", "lists-and-insertions.test"] },
]

/**
 * fixture の章の status を statuses で書き換え、本番と同じく下書きを出さずに学習パスのユニットを組んで、ユニットの key の並びを返す
 */
const listVisibleUnitKeys = (statuses: Partial<Record<string, GrammarContentStatus>>) => {
  const fixture = buildGrammarCatalogFixture()
  const catalog = {
    parts: fixture.parts.map((part) => ({
      ...part,
      chapters: part.chapters.map((chapter) => ({ ...chapter, status: statuses[chapter.key] ?? chapter.status })),
    })),
  }
  return buildLearningPathUnits(filterVisibleGrammarCatalog(catalog, { includeDrafts: false })).map((unit) => unit.key)
}

describe("buildLearningPathUnits", () => {
  describe("正常系", () => {
    it("章を 1 ユニットにし、マスを節の順 + 章末テストにして、名前・説明・所要時間・節の種類をカタログから入れる", () => {
      const units = buildLearningPathUnits(filterVisibleGrammarCatalog(buildGrammarCatalogFixture(), { includeDrafts: false }))

      expect(units).toEqual([
        {
          chapterKey: "alpha",
          description: "alpha の説明",
          key: "alpha",
          tiles: [
            { key: "alpha.one", kind: "grammar_section", minutes: 3, sectionKey: "alpha.one", sectionKind: "read", title: "alpha.one の名前" },
            { key: "alpha.two", kind: "grammar_section", minutes: 5, sectionKey: "alpha.two", sectionKind: "practice", title: "alpha.two の名前" },
            { chapterKey: "alpha", key: "alpha.test", kind: "grammar_test", minutes: 10, title: "章末テスト：alpha" },
          ],
          title: "alpha の章",
        },
      ])
    })

    it.each([
      ["第 1 章だけ公開なら第 1 章だけ", {}, ["alpha"]],
      ["第 1・2 章が公開なら 2 つ", { beta: "published" }, ["alpha", "beta"]],
      ["第 1〜3 章が公開なら、部をまたいで 3 つ", { beta: "published", gamma: "published" }, ["alpha", "beta", "gamma"]],
    ] as const)("第 1 章から続く分だけユニットにする: %s", (_label, statuses, expected) => {
      expect(listVisibleUnitKeys(statuses)).toEqual(expected)
    })

    it("下書きも出すと、実際の教材の全部の章が本の順に並び、マスのキーが一意", () => {
      const catalog = loadGrammarCatalog()
      const units = buildLearningPathUnits(catalog)
      const tileKeys = units.flatMap((unit) => unit.tiles.map((tile) => tile.key))

      expect(units.map((unit) => unit.key)).toEqual(catalog.parts.flatMap((part) => part.chapters.map((chapter) => chapter.key)))
      expect(new Set(tileKeys).size).toBe(tileKeys.length)
    })

    it("公開した章のマスのキーの並びが変わっていない（章を後ろに足すのだけ許す）", () => {
      const units = buildLearningPathUnits(filterVisibleGrammarCatalog(loadGrammarCatalog(), { includeDrafts: false }))

      expect(units.map((unit) => ({ chapterKey: unit.chapterKey, tileKeys: unit.tiles.map((tile) => tile.key) }))).toEqual(RELEASED_UNIT_TILE_KEYS)
    })
  })

  describe("異常系", () => {
    it.each([
      ["見える章が無ければユニットは無い", { alpha: "draft" }, []],
      ["第 2 章が下書きなら、公開した第 3 章は出さない（境界値）", { gamma: "published" }, ["alpha"]],
      ["第 1 章が下書きなら、ほかが公開でも出さない", { alpha: "draft", beta: "published", gamma: "published" }, []],
    ] as const)("途中の章が見えなければ、そこから後ろを出さない: %s", (_label, statuses, expected) => {
      expect(listVisibleUnitKeys(statuses)).toEqual(expected)
    })
  })
})

describe("isDefinedPathTileKey", () => {
  const units = buildLearningPathUnits(filterVisibleGrammarCatalog(buildGrammarCatalogFixture(), { includeDrafts: false }))

  describe("正常系", () => {
    it.each([["alpha.one"], ["alpha.test"]])("今のユニットにあるマスのキー %s は true", (tileKey) => {
      expect(isDefinedPathTileKey(units, tileKey)).toBe(true)
    })
  })

  describe("異常系", () => {
    it.each([["beta.one"], ["alpha"], ["passive-voice.basics"]])("今のユニットに無いキー %s は false（下書きの章・章のキー・消えた節）", (tileKey) => {
      expect(isDefinedPathTileKey(units, tileKey)).toBe(false)
    })
  })
})
