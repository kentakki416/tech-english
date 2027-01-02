import type { StarterVocabularyEntry, VocabularyPartOfSpeech } from "@repo/domain"

/**
 * 品詞で読みを決めるときの品詞（最初の束の品詞のうち、品詞で読みが変わる語が取るもの）
 */
export type PronouncedPartOfSpeech = Extract<VocabularyPartOfSpeech, "動詞" | "名詞" | "形容詞">

/**
 * 見出し語の読み方
 *
 * - asWritten: 見出し語のまま読む
 * - letters: 1 文字ずつ読む（letters は読む文字を大文字で 1 つずつ）
 * - partOfSpeech: 最初の束の品詞の読みで読む
 * - phonemes: 句の語ごとに読みを決める（ipa は IPA の記号。null の語は書いたまま読む）
 */
export type WordPronunciation =
  | { kind: "asWritten" }
  | { kind: "letters"; letters: string[] }
  | { kind: "partOfSpeech"; partOfSpeech: PronouncedPartOfSpeech }
  | { kind: "phonemes"; words: { ipa: string | null; text: string }[] }

/**
 * 1 文字ずつ読む略語の、例文の中の表記（2 文字以上の大文字の英字だけ。LGTM・ETA など）
 */
const UPPERCASE_ABBREVIATION_PATTERN = /^[A-Z]{2,}$/

/**
 * 1 文字ずつ読む、1 文字ごとにピリオドを打つ略語の見出し語（e.g.・i.e.・a.k.a.）
 */
const DOTTED_ABBREVIATION_PATTERN = /^(?:[a-z]\.){2,}$/

/**
 * 品詞で読みが変わる見出し語（強く読む所や母音が品詞で変わる）
 */
const PART_OF_SPEECH_DEPENDENT_LEMMAS: ReadonlySet<string> = new Set([
  "address",
  "affect",
  "aggregate",
  "discard",
  "duplicate",
  "elaborate",
  "exploit",
  "extract",
  "intercept",
  "offset",
  "overflow",
  "rerun",
  "resume",
])

/**
 * 品詞の指定では読みが決まらない句の、語ごとの読み（IPA。米国の英語）
 */
const PHRASE_PRONUNCIATIONS: ReadonlyMap<string, { ipa: string | null; text: string }[]> = new Map([
  // live は形容詞の /laɪv/（動詞の /lɪv/ ではない）
  ["go live", [{ ipa: null, text: "go" }, { ipa: "ˈlaɪv", text: "live" }]],
  // tear は「裂く」の /tɛɹ/（「涙」の /tɪɹ/ ではない）
  ["tear down", [{ ipa: "ˈtɛɹ", text: "tear" }, { ipa: null, text: "down" }]],
])

/**
 * 最初の束の品詞が、品詞で読みを決めるときの品詞（動詞・名詞・形容詞）かを判定する
 */
const isPronouncedPartOfSpeech = (partOfSpeech: VocabularyPartOfSpeech): partOfSpeech is PronouncedPartOfSpeech =>
  partOfSpeech === "動詞" || partOfSpeech === "名詞" || partOfSpeech === "形容詞"

/**
 * 見出し語の発音をどう読むかを決める。例文の表記が大文字だけの略語と 1 文字ごとにピリオドを打つ略語は 1 文字ずつ、
 * 品詞で読みが変わる語は最初の束の品詞で、品詞で読みが決まらない句は語ごとの IPA で読み、それ以外は見出し語のまま読む
 */
export const determineWordPronunciation = (input: {
  lemma: string
  /**
   * 見出し語の最初の束の行。最初の束に無い語（調べた単語・用語集だけの語）は undefined
   */
  starterEntry: Pick<StarterVocabularyEntry, "partOfSpeech" | "surface"> | undefined
}): WordPronunciation => {
  const { lemma, starterEntry } = input
  const isUppercaseAbbreviation = starterEntry !== undefined
    && UPPERCASE_ABBREVIATION_PATTERN.test(starterEntry.surface)
    && starterEntry.surface.toLowerCase() === lemma
  if (isUppercaseAbbreviation || DOTTED_ABBREVIATION_PATTERN.test(lemma)) {
    return { kind: "letters", letters: lemma.replace(/[^a-z]/g, "").toUpperCase().split("") }
  }

  if (starterEntry && PART_OF_SPEECH_DEPENDENT_LEMMAS.has(lemma) && isPronouncedPartOfSpeech(starterEntry.partOfSpeech)) {
    return { kind: "partOfSpeech", partOfSpeech: starterEntry.partOfSpeech }
  }

  const phraseWords = PHRASE_PRONUNCIATIONS.get(lemma)
  if (phraseWords) return { kind: "phonemes", words: phraseWords }

  return { kind: "asWritten" }
}
