/**
 * 和訳の中で英語のまま書いてよい部分：インラインコードと、引用符（「」『』""“”）で囲んだ語句
 */
const EXEMPT_SPAN_PATTERN = /`[^`]*`|「[^」]*」|『[^』]*』|"[^"]*"|“[^”]*”/g

/**
 * 和訳の中の英語の 1 語（英数字の並び。Node.js・don't・opt-in のように間の記号でつながったものは 1 語）。
 * opt-in の in のような、つながった語の一部を機能語とみなさないよう、文の長さの数え方（splitIntoEnglishWords）よりも長くつなぐ
 */
const ENGLISH_WORD_SOURCE = String.raw`[A-Za-z0-9]+(?:['’.-][A-Za-z0-9]+)*`

const ENGLISH_WORD_PATTERN = new RegExp(ENGLISH_WORD_SOURCE, "g")

/**
 * 空白だけで区切られて続く英語の語の並び
 */
const ENGLISH_RUN_PATTERN = new RegExp(`${ENGLISH_WORD_SOURCE}(?:\\s+${ENGLISH_WORD_SOURCE})*`, "g")

/**
 * 英語の文を作る機能語（冠詞・前置詞・接続詞・助動詞・代名詞など）
 */
const ENGLISH_FUNCTION_WORDS: ReadonlySet<string> = new Set([
  "a", "about", "after", "all", "also", "an", "and", "any", "are", "as", "at", "be", "because", "been", "before", "but", "by",
  "can", "could", "did", "do", "does", "each", "for", "from", "had", "has", "have", "he", "her", "his", "how", "if", "in",
  "into", "is", "it", "its", "may", "more", "most", "must", "no", "not", "of", "on", "only", "or", "our", "should", "so",
  "some", "such", "than", "that", "the", "their", "them", "then", "there", "these", "they", "this", "those", "to", "was",
  "we", "were", "what", "when", "where", "which", "while", "who", "why", "will", "with", "would", "you", "your",
])

/**
 * 教材の文章の部分を指す語。技術の語ではないので、和訳では必ず訳す（「段落 3」「本文」「筆者」）
 */
const PASSAGE_REFERENCE_WORDS: ReadonlySet<string> = new Set([
  "author", "paragraph", "paragraphs", "passage", "sentence", "sentences",
])

/**
 * 元の英文と比べる単語（小文字の英数字の並び。don't のように間のアポストロフィは含める）。
 * 和訳にバッククォート無しで書いたコードの名前も本文と照らせるよう、splitIntoEnglishWords と違ってインラインコードを 1 語にまとめない
 */
const SOURCE_WORD_PATTERN = /[a-z0-9]+(?:['’][a-z0-9]+)*/g

/**
 * 英文を、元の英文と比べるための小文字の単語の並びにする。バッククォートと記号は区切りで、アポストロフィは ' にそろえる
 */
const splitIntoSourceWords = (text: string): string[] => text.toLowerCase().replace(/’/g, "'").match(SOURCE_WORD_PATTERN) ?? []

/**
 * 語が機能語かを判定する。aren't のような否定の短縮形と、it's・we're のようにアポストロフィの前が機能語の短縮形も機能語とみなす
 */
const isFunctionWord = (word: string): boolean => {
  const lowerWord = word.toLowerCase().replace(/’/g, "'")
  return ENGLISH_FUNCTION_WORDS.has(lowerWord) || lowerWord.endsWith("n't") || ENGLISH_FUNCTION_WORDS.has(lowerWord.split("'")[0])
}

/**
 * 語が略語（2 文字以上の大文字と数字だけ。API・IT・OR）かを判定する
 */
const isAcronym = (word: string): boolean => word.length >= 2 && /^[A-Z0-9]+$/.test(word)

/**
 * 和訳の元の英文（本文のブロックの text など）を、英単語の並びを含むかを比べる形の文字列にする。
 * 各英文を小文字の単語を空白 1 つでつないだ形にし、前後に空白を付けて改行で区切る（英文をまたいだ並びには当たらない）
 */
export const joinSourceWords = (texts: string[]): string =>
  texts.map((text) => ` ${splitIntoSourceWords(text).join(" ")} `).join("\n")

/**
 * 英語の並びが訳し忘れかを判定する。文章の部分を指す語（paragraph など）を含むか、
 * 機能語を含み、元の英文（sourceWords）に同じ単語の並びが無ければ訳し忘れ。略語は機能語とみなさない
 */
const isUntranslatedRun = (run: string, sourceWords: string): boolean => {
  const words = run.match(ENGLISH_WORD_PATTERN) ?? []
  if (words.some((word) => PASSAGE_REFERENCE_WORDS.has(word.toLowerCase()))) return true
  if (!words.some((word) => !isAcronym(word) && isFunctionWord(word))) return false
  return !sourceWords.includes(` ${splitIntoSourceWords(run).join(" ")} `)
}

/**
 * 和訳（設問文・選択肢・解説）に英語の地の文が残っていれば、その英語の並びを出てきた順に重複なく返す（無ければ []）。
 *
 * インラインコードと引用符で囲んだ語句は外してから見る。訳し忘れとみなすのは、文章の部分を指す語（paragraph など）を含む並びと、
 * 機能語（the・is・to など）を含み、元の英文（sourceWords。joinSourceWords で作る）に同じ単語の並びが無いもの。
 * 機能語の無い語（製品名・props・import のような技術の語）と、元の英文から引いた並びは残っていてよい
 */
export const findUntranslatedEnglish = (textJa: string, sourceWords: string): string[] => {
  const runs = textJa.replace(EXEMPT_SPAN_PATTERN, " ").match(ENGLISH_RUN_PATTERN) ?? []
  return [...new Set(runs.filter((run) => isUntranslatedRun(run, sourceWords)))]
}
