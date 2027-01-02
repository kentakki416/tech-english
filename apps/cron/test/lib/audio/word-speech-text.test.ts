import { createHash } from "node:crypto"

import { loadStarterVocabularyCatalog } from "@repo/starter-vocabulary"

import { buildWordSpeechText, calculateWordTextHash } from "../../../src/lib/audio"

describe("buildWordSpeechText", () => {
  describe("正常系", () => {
    it.each([
      ["lgtm", "LGTM", "L G T M"],
      ["ptal", "PTAL", "P T A L"],
      ["fyi", "FYI", "F Y I"],
      ["imo", "IMO", "I M O"],
      ["wip", "WIP", "W I P"],
      ["eta", "ETA", "E T A"],
    ])("例文で大文字だけの略語 %s は、文字を空白で区切った sub の alias で読ませる", (lemma, surface, alias) => {
      expect(buildWordSpeechText({ lemma, starterEntry: { partOfSpeech: "熟語", surface } })).toEqual({
        text: `<speak><sub alias="${alias}">${lemma}</sub></speak>`,
        textType: "ssml",
      })
    })

    it.each([
      ["e.g.", "E G"],
      ["i.e.", "I E"],
    ])("1 文字ごとにピリオドを打つ略語 %s は、最初の束に無くても文字で読ませる", (lemma, alias) => {
      const expected = { text: `<speak><sub alias="${alias}">${lemma}</sub></speak>`, textType: "ssml" }

      expect(buildWordSpeechText({ lemma, starterEntry: { partOfSpeech: "熟語", surface: lemma } })).toEqual(expected)
      expect(buildWordSpeechText({ lemma, starterEntry: undefined })).toEqual(expected)
    })

    it.each([
      ["aggregate", "動詞", "amazon:VB"],
      ["elaborate", "動詞", "amazon:VB"],
      ["exploit", "動詞", "amazon:VB"],
      ["overflow", "動詞", "amazon:VB"],
      ["rerun", "動詞", "amazon:VB"],
      ["duplicate", "名詞", "amazon:NN"],
      ["offset", "名詞", "amazon:NN"],
      ["duplicate", "形容詞", "amazon:JJ"],
    ] as const)("品詞で読みが変わる %s は、最初の束の品詞（%s）の w の role を付ける", (lemma, partOfSpeech, role) => {
      expect(buildWordSpeechText({ lemma, starterEntry: { partOfSpeech, surface: lemma } })).toEqual({
        text: `<speak><w role="${role}">${lemma}</w></speak>`,
        textType: "ssml",
      })
    })

    it("品詞では読みが決まらない句（go live・tear down）は、その語を IPA の phoneme で読ませる", () => {
      expect(buildWordSpeechText({ lemma: "go live", starterEntry: { partOfSpeech: "熟語", surface: "goes live" } })).toEqual({
        text: "<speak>go <phoneme alphabet=\"ipa\" ph=\"ˈlaɪv\">live</phoneme></speak>",
        textType: "ssml",
      })
      expect(buildWordSpeechText({ lemma: "tear down", starterEntry: { partOfSpeech: "句動詞", surface: "tears down" } })).toEqual({
        text: "<speak><phoneme alphabet=\"ipa\" ph=\"ˈtɛɹ\">tear</phoneme> down</speak>",
        textType: "ssml",
      })
    })

    it("最初の束で読ませ方を変えるのは略語 8 語と読みが変わる 9 語だけで、ほかの語は見出し語のまま（text_hash も voice と見出し語のハッシュのまま）", () => {
      const ssmlLemmas: string[] = []
      for (const entry of loadStarterVocabularyCatalog().entries) {
        const speech = buildWordSpeechText({ lemma: entry.lemma, starterEntry: entry })
        if (speech.textType === "ssml") {
          ssmlLemmas.push(entry.lemma)
          continue
        }
        expect(speech.text).toBe(entry.lemma)
        expect(calculateWordTextHash({ speechText: speech.text, voiceId: "Joanna" }))
          .toBe(createHash("sha256").update(`Joanna\n${entry.lemma}`).digest("hex"))
      }

      expect(ssmlLemmas.sort()).toEqual([
        "aggregate",
        "duplicate",
        "e.g.",
        "elaborate",
        "eta",
        "exploit",
        "fyi",
        "go live",
        "i.e.",
        "imo",
        "lgtm",
        "offset",
        "overflow",
        "ptal",
        "rerun",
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
    ])("例文の表記が%sなら、略語として読ませない", (_case, lemma, surface) => {
      expect(buildWordSpeechText({ lemma, starterEntry: { partOfSpeech: "名詞", surface } })).toEqual({ text: lemma, textType: "text" })
    })

    it("大文字の略語でも、最初の束に無い見出し語（調べた単語・用語集だけの語）は見出し語のまま", () => {
      expect(buildWordSpeechText({ lemma: "lgtm", starterEntry: undefined })).toEqual({ text: "lgtm", textType: "text" })
    })

    it("品詞で読みが変わる語でも、最初の束に無いか、品詞が動詞・名詞・形容詞でなければ見出し語のまま", () => {
      expect(buildWordSpeechText({ lemma: "offset", starterEntry: undefined })).toEqual({ text: "offset", textType: "text" })
      expect(buildWordSpeechText({ lemma: "offset", starterEntry: { partOfSpeech: "熟語", surface: "offset" } }))
        .toEqual({ text: "offset", textType: "text" })
    })
  })
})
