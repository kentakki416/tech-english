import path from "node:path"

import { buildStarterVocabularyCatalog } from "../src/builder/build-starter-vocabulary-catalog"
import { readContentFiles } from "../src/builder/read-content-files"
import { determineWordPronunciation } from "../src/pronunciation"

describe("determineWordPronunciation", () => {
  describe("正常系", () => {
    it.each([
      ["lgtm", "LGTM", ["L", "G", "T", "M"]],
      ["ptal", "PTAL", ["P", "T", "A", "L"]],
      ["fyi", "FYI", ["F", "Y", "I"]],
      ["imo", "IMO", ["I", "M", "O"]],
      ["wip", "WIP", ["W", "I", "P"]],
      ["eta", "ETA", ["E", "T", "A"]],
    ])("例文で大文字だけの略語 %s は、1 文字ずつ読む", (lemma, surface, letters) => {
      expect(determineWordPronunciation({ lemma, starterEntry: { partOfSpeech: "熟語", surface } })).toEqual({ kind: "letters", letters })
    })

    it.each([
      ["e.g.", ["E", "G"]],
      ["i.e.", ["I", "E"]],
      ["a.k.a.", ["A", "K", "A"]],
    ])("1 文字ごとにピリオドを打つ略語 %s は、最初の束に無くても 1 文字ずつ読む", (lemma, letters) => {
      expect(determineWordPronunciation({ lemma, starterEntry: { partOfSpeech: "熟語", surface: lemma } })).toEqual({ kind: "letters", letters })
      expect(determineWordPronunciation({ lemma, starterEntry: undefined })).toEqual({ kind: "letters", letters })
    })

    it.each([
      ["address", "動詞"],
      ["affect", "動詞"],
      ["aggregate", "動詞"],
      ["discard", "動詞"],
      ["elaborate", "動詞"],
      ["exploit", "動詞"],
      ["extract", "動詞"],
      ["intercept", "動詞"],
      ["overflow", "動詞"],
      ["rerun", "動詞"],
      ["resume", "動詞"],
      ["duplicate", "名詞"],
      ["offset", "名詞"],
      ["duplicate", "形容詞"],
    ] as const)("品詞で読みが変わる %s は、最初の束の品詞（%s）で読む", (lemma, partOfSpeech) => {
      expect(determineWordPronunciation({ lemma, starterEntry: { partOfSpeech, surface: lemma } })).toEqual({ kind: "partOfSpeech", partOfSpeech })
    })

    it("品詞では読みが決まらない句（go live・tear down）は、読みが紛れる語を IPA で読む", () => {
      expect(determineWordPronunciation({ lemma: "go live", starterEntry: { partOfSpeech: "熟語", surface: "goes live" } })).toEqual({
        kind: "phonemes",
        words: [{ ipa: null, text: "go" }, { ipa: "ˈlaɪv", text: "live" }],
      })
      expect(determineWordPronunciation({ lemma: "tear down", starterEntry: { partOfSpeech: "句動詞", surface: "tears down" } })).toEqual({
        kind: "phonemes",
        words: [{ ipa: "ˈtɛɹ", text: "tear" }, { ipa: null, text: "down" }],
      })
    })

    it("最初の束で見出し語のまま読まないのは、略語 8 語と読みが変わる 15 語だけ", () => {
      const { catalog } = buildStarterVocabularyCatalog({ files: readContentFiles(path.join(__dirname, "../content")) })
      const notAsWrittenLemmas = (catalog?.entries ?? [])
        .filter((entry) => determineWordPronunciation({ lemma: entry.lemma, starterEntry: entry }).kind !== "asWritten")
        .map((entry) => entry.lemma)

      expect(notAsWrittenLemmas.sort()).toEqual([
        "address",
        "affect",
        "aggregate",
        "discard",
        "duplicate",
        "e.g.",
        "elaborate",
        "eta",
        "exploit",
        "extract",
        "fyi",
        "go live",
        "i.e.",
        "imo",
        "intercept",
        "lgtm",
        "offset",
        "overflow",
        "ptal",
        "rerun",
        "resume",
        "tear down",
        "wip",
      ])
    })
  })

  describe("異常系", () => {
    it.each([
      ["先頭だけ大文字", "reopen", "Reopening"],
      ["大文字が 1 文字", "a", "A"],
      ["大文字の表記が見出し語と違う（活用・複数形）", "api", "APIS"],
      ["大文字と小文字が混ざる", "oauth", "OAuth"],
    ])("例文の表記が%sなら、略語として読まない", (_case, lemma, surface) => {
      expect(determineWordPronunciation({ lemma, starterEntry: { partOfSpeech: "名詞", surface } })).toEqual({ kind: "asWritten" })
    })

    it("大文字の略語でも、最初の束に無い見出し語（調べた単語・用語集だけの語）は見出し語のまま読む", () => {
      expect(determineWordPronunciation({ lemma: "lgtm", starterEntry: undefined })).toEqual({ kind: "asWritten" })
    })

    it("品詞で読みが変わる語でも、最初の束に無いか、品詞が動詞・名詞・形容詞でなければ見出し語のまま読む", () => {
      expect(determineWordPronunciation({ lemma: "offset", starterEntry: undefined })).toEqual({ kind: "asWritten" })
      expect(determineWordPronunciation({ lemma: "offset", starterEntry: { partOfSpeech: "熟語", surface: "offset" } })).toEqual({ kind: "asWritten" })
    })
  })
})
