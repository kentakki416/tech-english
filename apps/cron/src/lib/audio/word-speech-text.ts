import type { StarterVocabularyEntry, VocabularyPartOfSpeech } from "@repo/domain"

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
 * 1 文字ずつ読む略語の、例文の中の表記（2 文字以上の大文字の英字だけ。LGTM・ETA など）
 */
const UPPERCASE_ABBREVIATION_PATTERN = /^[A-Z]{2,}$/

/**
 * 1 文字ずつ読む、1 文字ごとにピリオドを打つ略語の見出し語（e.g.・i.e.）
 */
const DOTTED_ABBREVIATION_PATTERN = /^(?:[a-z]\.){2,}$/

/**
 * 品詞で読みが変わる見出し語（強く読む所や母音が品詞で変わる）。最初の束の品詞で読ませる
 */
const PART_OF_SPEECH_DEPENDENT_LEMMAS: ReadonlySet<string> = new Set([
  "aggregate",
  "duplicate",
  "elaborate",
  "exploit",
  "offset",
  "overflow",
  "rerun",
])

/**
 * 最初の束の品詞に当たる、Polly の `<w role>` の値
 */
const POLLY_WORD_ROLES: Partial<Record<VocabularyPartOfSpeech, string>> = {
  動詞: "amazon:VB",
  名詞: "amazon:NN",
  形容詞: "amazon:JJ",
}

/**
 * 品詞の指定では読みが決まらない句の、`<speak>` の中身。読みを IPA（Polly の英語〈米国〉の記号）で決める
 */
const PHRASE_SSML_BODIES: ReadonlyMap<string, string> = new Map([
  // live は形容詞の /laɪv/（動詞の /lɪv/ ではない）
  ["go live", "go <phoneme alphabet=\"ipa\" ph=\"ˈlaɪv\">live</phoneme>"],
  // tear は「壊す」の /tɛɹ/（「涙」の /tɪɹ/ ではない）
  ["tear down", "<phoneme alphabet=\"ipa\" ph=\"ˈtɛɹ\">tear</phoneme> down"],
])

/**
 * 略語の見出し語の英字を、大文字にして空白で区切る（lgtm → L G T M、e.g. → E G）
 */
const spellOutLetters = (lemma: string): string => lemma.replace(/[^a-z]/g, "").toUpperCase().split("").join(" ")

/**
 * SSML の中身を `<speak>` で囲み、音声合成に SSML として渡す文にする
 */
const wrapSsml = (ssmlBody: string): WordSpeechText => ({ text: `<speak>${ssmlBody}</speak>`, textType: "ssml" })

/**
 * 見出し語の発音を作るときに音声合成に渡す文を作る。
 * 1 文字ずつ読む略語は `<sub alias>` で文字を区切った読みを、品詞で読みが変わる語は最初の束の品詞の `<w role>` を、
 * 読みを決めた句は `<phoneme>` を付けた SSML にし、それ以外は見出し語をそのままプレーンテキストで返す
 */
export const buildWordSpeechText = (input: {
  lemma: string
  /**
   * 見出し語の最初の束の行。最初の束に無い語（調べた単語・用語集だけの語）は undefined
   */
  starterEntry: Pick<StarterVocabularyEntry, "partOfSpeech" | "surface"> | undefined
}): WordSpeechText => {
  const { lemma, starterEntry } = input
  const isUppercaseAbbreviation = starterEntry !== undefined
    && UPPERCASE_ABBREVIATION_PATTERN.test(starterEntry.surface)
    && starterEntry.surface.toLowerCase() === lemma
  // say-as の characters は neural の声では使えず、その文だけ standard の声になるので、sub の alias で文字を区切って読ませる
  if (isUppercaseAbbreviation || DOTTED_ABBREVIATION_PATTERN.test(lemma)) return wrapSsml(`<sub alias="${spellOutLetters(lemma)}">${lemma}</sub>`)

  const wordRole = starterEntry && PART_OF_SPEECH_DEPENDENT_LEMMAS.has(lemma) ? POLLY_WORD_ROLES[starterEntry.partOfSpeech] : undefined
  if (wordRole) return wrapSsml(`<w role="${wordRole}">${lemma}</w>`)

  const phraseSsmlBody = PHRASE_SSML_BODIES.get(lemma)
  if (phraseSsmlBody) return wrapSsml(phraseSsmlBody)

  return { text: lemma, textType: "text" }
}
