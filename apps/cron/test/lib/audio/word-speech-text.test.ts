import { createHash } from "node:crypto"

import { determineWordPronunciation, loadStarterVocabularyCatalog } from "@repo/starter-vocabulary"

import { buildWordSpeechText, calculateWordTextHash } from "../../../src/lib/audio"

describe("buildWordSpeechText", () => {
  describe("正常系", () => {
    it("見出し語のまま読む語は、見出し語をそのままプレーンテキストにする", () => {
      expect(buildWordSpeechText("escape hatch", { kind: "asWritten" })).toEqual({ text: "escape hatch", textType: "text" })
    })

    it.each([
      ["lgtm", ["L", "G", "T", "M"], "L G T M"],
      ["e.g.", ["E", "G"], "E G"],
    ])("1 文字ずつ読む %s は、文字を空白で区切った sub の alias の SSML にする", (lemma, letters, alias) => {
      expect(buildWordSpeechText(lemma, { kind: "letters", letters })).toEqual({
        text: `<speak><sub alias="${alias}">${lemma}</sub></speak>`,
        textType: "ssml",
      })
    })

    it.each([
      ["動詞", "amazon:VB"],
      ["名詞", "amazon:NN"],
      ["形容詞", "amazon:JJ"],
    ] as const)("品詞で読む語は、品詞（%s）に当たる w の role（%s）の SSML にする", (partOfSpeech, role) => {
      expect(buildWordSpeechText("duplicate", { kind: "partOfSpeech", partOfSpeech })).toEqual({
        text: `<speak><w role="${role}">duplicate</w></speak>`,
        textType: "ssml",
      })
    })

    it("語ごとの IPA で読む句は、IPA のある語だけを phoneme で囲んだ SSML にする", () => {
      expect(buildWordSpeechText("go live", { kind: "phonemes", words: [{ ipa: null, text: "go" }, { ipa: "ˈlaɪv", text: "live" }] })).toEqual({
        text: "<speak>go <phoneme alphabet=\"ipa\" ph=\"ˈlaɪv\">live</phoneme></speak>",
        textType: "ssml",
      })
    })

    it("最初の束で見出し語のまま読む語は、text_hash が voice と見出し語のハッシュのまま", () => {
      for (const entry of loadStarterVocabularyCatalog().entries) {
        const pronunciation = determineWordPronunciation({ lemma: entry.lemma, starterEntry: entry })
        if (pronunciation.kind !== "asWritten") continue
        const speech = buildWordSpeechText(entry.lemma, pronunciation)

        expect(speech).toEqual({ text: entry.lemma, textType: "text" })
        expect(calculateWordTextHash({ speechText: speech.text, voiceId: "Joanna" }))
          .toBe(createHash("sha256").update(`Joanna\n${entry.lemma}`).digest("hex"))
      }
    })
  })
})
