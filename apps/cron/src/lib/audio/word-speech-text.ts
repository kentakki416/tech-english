import type { PronouncedPartOfSpeech, WordPronunciation } from "@repo/starter-vocabulary"

/**
 * 音声合成に渡す文の形式（Polly の TextType）。ssml は `<speak>` で囲んだ SSML
 */
export type SpeechTextType = "ssml" | "text"

export type WordSpeechText = {
  /**
   * 音声合成に渡す文
   */
  text: string
  textType: SpeechTextType
}

/**
 * 品詞で読みを決めるときの品詞に当たる、Polly の `<w role>` の値
 */
const POLLY_WORD_ROLES: Record<PronouncedPartOfSpeech, string> = {
  動詞: "amazon:VB",
  名詞: "amazon:NN",
  形容詞: "amazon:JJ",
}

/**
 * SSML の中身を `<speak>` で囲み、音声合成に SSML として渡す文にする
 */
const wrapSsml = (ssmlBody: string): WordSpeechText => ({ text: `<speak>${ssmlBody}</speak>`, textType: "ssml" })

/**
 * 見出し語と読み方から、発音を作るときに音声合成に渡す文を作る。
 * 1 文字ずつ読む語は `<sub alias>` で文字を区切った読みを、品詞で読む語は `<w role>` を、語ごとの IPA で読む句は `<phoneme>` を付けた SSML にし、
 * 見出し語のまま読む語は見出し語をそのままプレーンテキストで返す
 */
export const buildWordSpeechText = (lemma: string, pronunciation: WordPronunciation): WordSpeechText => {
  switch (pronunciation.kind) {
  case "asWritten":
    return { text: lemma, textType: "text" }
  case "letters":
    // say-as の characters は neural の声では使えず、その文だけ standard の声になるので、sub の alias で文字を区切って読ませる
    return wrapSsml(`<sub alias="${pronunciation.letters.join(" ")}">${lemma}</sub>`)
  case "partOfSpeech":
    return wrapSsml(`<w role="${POLLY_WORD_ROLES[pronunciation.partOfSpeech]}">${lemma}</w>`)
  case "phonemes":
    return wrapSsml(pronunciation.words
      .map((word) => (word.ipa === null ? word.text : `<phoneme alphabet="ipa" ph="${word.ipa}">${word.text}</phoneme>`))
      .join(" "))
  }
}
