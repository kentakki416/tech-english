import {
  IRREGULAR_WORD_FORMS,
  PREFERRED_WORD_FORM_BASES,
  SHORT_MEANING_MAX_GLOSSES,
  SHORT_MEANING_MAX_LENGTH,
  TECH_SHORT_MEANINGS,
} from "../const/dictionary"
import type { AttemptWordLookup } from "../types/attempt"
import type { DictionaryEntry } from "../types/dictionary"

/**
 * 語尾を外した後に残す語幹の最短の長さ（is → i、ped → p のような 1 文字の候補を作らない）
 */
const MIN_STEM_LENGTH = 2

/**
 * 語幹の末尾が「子音 + 母音 1 つ + 子音（w / x / y 以外）」（語頭なら「母音 + 子音」）か。
 * この形で終わる 1 音節の原形は語尾を付けるときに子音を重ねる（stop → stopped）ので、重ねずに付いているなら
 * e で終わる語が原形のことが多い（coding → code、used → use、notes → note）
 */
const SHORT_VOWEL_ENDING_PATTERN = /(?:^|[^aeiou])[aeiou][^aeiouwxy]$/

/**
 * 語幹の末尾で同じ子音が重なっているか（runn・stopp）
 */
const DOUBLED_CONSONANT_PATTERN = /([^aeiou])\1$/

/**
 * -es が語尾として付く語幹の末尾（s・x・z・ch・sh・o）。ほかの文字で終わる語幹の -es は、e で終わる原形に -s が付いたもの（routes → route、sees → see）
 */
const ES_SUFFIX_STEM_ENDING_PATTERN = /(?:[sxzo]|[cs]h)$/

/**
 * 語幹が母音で終わるか。e で終わる原形に -ed・-er・-est を付けると e が 1 つになるので、母音で終わる語幹は e を補ったものが原形のことが多い（tied → tie）
 */
const VOWEL_ENDING_PATTERN = /[aeiou]$/

/**
 * 辞書を引く語を見出し語の形にそろえる。前後の空白を除いて小文字にし、’ を ' に、末尾の 's と ' を除いた語を返す（React's → react、users' → users）
 */
const normalizeWord = (word: string): string =>
  word.trim().toLowerCase().replace(/’/g, "'").replace(/'s$/, "").replace(/'+$/, "")

/**
 * 語をキーにした表 table から key の値を引く。表に無ければ null
 */
const findInWordTable = (table: Readonly<Record<string, string>>, key: string): string | null =>
  /**
   * Object.prototype のキー（constructor など）を拾わないよう、自分のプロパティだけを見る
   */
  Object.prototype.hasOwnProperty.call(table, key) ? table[key] ?? null : null

/**
 * 変化した語の原形を、不規則変化の表（IRREGULAR_WORD_FORMS）から引く。表に無ければ null
 */
const findIrregularBase = (word: string): string | null => findInWordTable(IRREGULAR_WORD_FORMS, word)

/**
 * e で始まる語尾（-es / -ed / -er / -est）と -ing を外した語幹から、辞書を引く原形の候補を並べる。語幹が MIN_STEM_LENGTH より短ければ空。
 * prefersE か語幹が SHORT_VOWEL_ENDING_PATTERN に当たるなら e を補った語幹を先に、それ以外は外したままを先にし（singing → sing、doing → do）、
 * undoubleConsonant なら重なった子音を 1 つにしたものを最後に足す（running → run）
 */
const generateStemCandidates = (stem: string, options: { prefersE: boolean; undoubleConsonant: boolean }): string[] => {
  if (stem.length < MIN_STEM_LENGTH) return []
  const withE = `${stem}e`
  const stemWithAndWithoutE = options.prefersE || SHORT_VOWEL_ENDING_PATTERN.test(stem) ? [withE, stem] : [stem, withE]
  const undoubledStems = options.undoubleConsonant && DOUBLED_CONSONANT_PATTERN.test(stem) ? [stem.slice(0, -1)] : []
  return [...stemWithAndWithoutE, ...undoubledStems]
}

/**
 * word が suffix（-ed / -er / -est）で終わるとき、suffix を外した語幹から原形の候補を返す（母音で終わる語幹は e を補ったものを先に）。
 * suffix で終わらなければ空
 */
const generateEdErEstCandidates = (word: string, suffix: string): string[] => {
  if (!word.endsWith(suffix)) return []
  const stem = word.slice(0, -suffix.length)
  return generateStemCandidates(stem, { prefersE: VOWEL_ENDING_PATTERN.test(stem), undoubleConsonant: true })
}

/**
 * 語が suffix（-ies / -ied / -ier / -iest）で終わるとき、suffix を外して y を付けた原形の候補を返す（libraries → library）。
 * suffix で終わらない・語幹が MIN_STEM_LENGTH より短いときは空
 */
const generateYCandidates = (word: string, suffix: string): string[] => {
  if (!word.endsWith(suffix)) return []
  const stem = word.slice(0, -suffix.length)
  return stem.length < MIN_STEM_LENGTH ? [] : [`${stem}y`]
}

/**
 * 変化した語を、語尾の規則で原形に戻した候補を、辞書を引く順に並べる。
 * -ies → y / -es → なし・e（= -s を外したもの。s・x・z・ch・sh・o 以外で終わる語幹は e を先に）/ -s → なし（-ss は除く）/ -ied → y /
 * -ing → なし・e・子音の重なりを 1 つに / -ier・-iest → y / -ed・-er・-est → なし・e（母音で終わる語幹は e を先に）・子音の重なりを 1 つに /
 * -ers → -s を外した形に語尾の規則を当てた候補を最後に（browsers → browse、identifiers → identify）
 */
const generateSuffixCandidates = (word: string): string[] => {
  const esStem = word.slice(0, -2)
  const pluralCandidates = word.endsWith("es")
    ? generateStemCandidates(esStem, { prefersE: !ES_SUFFIX_STEM_ENDING_PATTERN.test(esStem), undoubleConsonant: false })
    : word.endsWith("s") && !word.endsWith("ss") && word.length - 1 >= MIN_STEM_LENGTH
      ? [word.slice(0, -1)]
      : []
  return [
    ...generateYCandidates(word, "ies"),
    ...pluralCandidates,
    ...generateYCandidates(word, "ied"),
    ...generateEdErEstCandidates(word, "ed"),
    ...(word.endsWith("ing") ? generateStemCandidates(word.slice(0, -3), { prefersE: false, undoubleConsonant: true }) : []),
    ...generateYCandidates(word, "ier"),
    ...generateYCandidates(word, "iest"),
    ...generateEdErEstCandidates(word, "er"),
    ...generateEdErEstCandidates(word, "est"),
    /**
     * -er の名詞の複数形（browsers・identifiers）は、-er の形（browser）が辞書に無いことが多いので、-s を外した形にも語尾の規則を当てる。
     * 最後に置くのは、-s を外した形などが辞書にある語の引く見出し語を変えないため
     */
    ...(word.endsWith("ers") ? generateSuffixCandidates(word.slice(0, -1)) : []),
  ]
}

/**
 * 1 語の辞書を引く候補を、PREFERRED_WORD_FORM_BASES の原形 → 見出し語そのまま → 不規則変化の表の原形 → 語尾の規則で戻した原形の順に並べる
 */
const generateWordCandidates = (word: string): string[] => {
  const preferredBase = findInWordTable(PREFERRED_WORD_FORM_BASES, word)
  const irregularBase = findIrregularBase(word)
  return [
    ...(preferredBase === null ? [] : [preferredBase]),
    word,
    ...(irregularBase === null ? [] : [irregularBase]),
    ...generateSuffixCandidates(word),
  ]
}

/**
 * ハイフンつきの語で、前に付くだけで意味の中心ではない部分（re-render の re など）。部分の候補から除く
 */
const HYPHEN_PREFIXES = new Set(["anti", "co", "cross", "de", "inter", "multi", "non", "post", "pre", "re", "self", "sub", "un"])

/**
 * 単語を辞書で引く候補を、引く順（前ほど優先する）に重複なく並べる。語は normalizeWord でそろえてから候補を作る。
 * ハイフンつきの語は、全体の候補 → 各部分の候補（前から。接頭辞の部分は除く）の順につなげる（re-render → re-render …、render …）
 */
export const generateLookupCandidates = (word: string): string[] => {
  const normalizedWord = normalizeWord(word)
  const hyphenParts = normalizedWord.includes("-")
    ? normalizedWord.split("-").filter((part) => part.length > 0 && !HYPHEN_PREFIXES.has(part))
    : []
  const candidates = [normalizedWord, ...hyphenParts].flatMap(generateWordCandidates).filter((candidate) => candidate.length > 0)
  return [...new Set(candidates)]
}

/**
 * 引いた単語に出す辞書の項目を決める。entries のうち、見出し語が candidates の順で最初に合ったものを返し、どれも無ければ null
 */
export const pickFirstEntry = (candidates: string[], entries: DictionaryEntry[]): DictionaryEntry | null => {
  const entryByHeadword = new Map(entries.map((entry) => [entry.headword, entry]))
  for (const candidate of candidates) {
    const entry = entryByHeadword.get(candidate)
    if (entry) return entry
  }
  return null
}

/**
 * 英和辞書（EJDict-hand）の意味の語義の区切り
 */
const SENSE_SEPARATOR_PATTERN = /\s+\/\s+/

const GLOSS_SEPARATOR_PATTERN = /[,;、]/

/**
 * 中身ごと外す注記。用法の《米》《+『to』+『名』》、補足の (…の)・(brightness)、省ける部分の [高]、品詞の {名}、分野の 【哲】
 */
const NOTE_PATTERN = /《[^《》]*》|\([^()]*\)|\[[^[\]]*\]|\{[^{}]*\}|【[^【】]*】/g

/**
 * 〈U〉〈C〉 のような英字だけの文法の記号
 */
const GRAMMAR_LABEL_PATTERN = /^[A-Za-z]+$/

/**
 * 目的語を表す〈〉（〈人〉を・〈物〉から）の後に続く助詞。〈〉の後に助詞が無ければ、〈略〉〈自〉〈数学〉のような記号とみなす
 */
const PLACEHOLDER_PARTICLES = ["を", "に", "の", "と", "が", "で", "へ", "から", "より"]

/**
 * 英字 2 文字で始まる訳語。A型フレーム・Tシャツのように英字 1 文字で始まるものは日本語の訳語として扱う
 */
const ENGLISH_LED_GLOSS_PATTERN = /^[A-Za-z]{2}/

/**
 * 英語で始まっても訳語として残す、変化形の案内（speakの過去・sayの過去・過去分詞・childの複数形）
 */
const INFLECTION_GUIDE_PATTERN = /^[A-Za-z][A-Za-z' .-]*の(?:過去|現在分詞|複数|単数|三人称|二人称|比較級|最上級|短縮|縮約|女性形|強調形|強意形|異形)/

/**
 * text から NOTE_PATTERN の注記を外す。入れ子の注記（(…(…))）も外れるよう、外れなくなるまで繰り返す
 */
const removeNotes = (text: string): string => {
  const removed = text.replace(NOTE_PATTERN, "")
  return removed === text ? text : removeNotes(removed)
}

/**
 * 〈〉を、辞書の目的語の書き方の「…」にそろえる。中身が を・に で終われば「…を」「…に」、後ろに助詞が続けば「…」にし、
 * 文法の記号（〈C〉〈略〉）と主語（〈機械などが〉）は外す
 */
const replaceAngleBracket = (match: string, content: string, offset: number, text: string): string => {
  if (GRAMMAR_LABEL_PATTERN.test(content) || content.endsWith("が")) return ""
  if (content.endsWith("を") || content.endsWith("に")) return `…${content.slice(-1)}`
  const following = text.slice(offset + match.length)
  return PLACEHOLDER_PARTICLES.some((particle) => following.startsWith(particle)) ? "…" : ""
}

/**
 * 語義 1 つから記号と注記を外し、最初の訳語を返す。続く「…」は 1 つにまとめ、「…」だけの訳語は飛ばす。訳語が残らなければ null
 */
const findHeadGloss = (sense: string): string | null => {
  const plainSense = removeNotes(sense)
    .replace(/〈([^〈〉]*)〉/g, replaceAngleBracket)
    .replace(/[『』]/g, "")
    .replace(/…+/g, "…")
  const glosses = plainSense
    .split(GLOSS_SEPARATOR_PATTERN)
    .map((gloss) => gloss.replace(/\s+/g, " ").trim())
    .filter((gloss) => gloss.length > 0 && gloss !== "…")
  return glosses[0] ?? null
}

/**
 * 訳語が英語で始まる略語・記号の説明（clear air turbulence晴天乱流・heliumの化学記号）かを返す。変化形の案内（speakの過去）は含めない
 */
const isEnglishLedGloss = (gloss: string): boolean => ENGLISH_LED_GLOSS_PATTERN.test(gloss) && !INFLECTION_GUIDE_PATTERN.test(gloss)

/**
 * text が SHORT_MEANING_MAX_LENGTH を超えるなら、末尾を「…」にして SHORT_MEANING_MAX_LENGTH 文字に切る
 */
const truncateShortMeaning = (text: string): string =>
  text.length > SHORT_MEANING_MAX_LENGTH ? `${text.slice(0, SHORT_MEANING_MAX_LENGTH - 1)}…` : text

/**
 * 英和辞書の意味（『』《》〈〉 付きの全文）を、記号を外した短い意味にする。
 * 語義ごとに記号と注記を外した最初の訳語を取り、同じ訳語と、ほかに訳語があるときの英語で始まる訳語を除いて、前から SHORT_MEANING_MAX_GLOSSES 個まで
 * 「、」でつなげて SHORT_MEANING_MAX_LENGTH 文字に収まるところまで並べる。最初の訳語だけで超えるなら末尾を「…」にして切り、
 * どの語義にも訳語が残らなければ元の全文を切って返す
 */
const shortenGeneralMeaning = (meaningJa: string): string => {
  const headGlosses = [
    ...new Set(
      meaningJa
        .trim()
        .split(SENSE_SEPARATOR_PATTERN)
        .map(findHeadGloss)
        .filter((gloss): gloss is string => gloss !== null),
    ),
  ]
  /**
   * EJDict-hand は大文字の略語（CAT = clear air turbulence）や元素記号の語義を同じ見出し語の先頭に入れているため
   */
  const japaneseGlosses = headGlosses.filter((gloss) => !isEnglishLedGloss(gloss))
  const [firstGloss, ...restGlosses] = (japaneseGlosses.length > 0 ? japaneseGlosses : headGlosses).slice(0, SHORT_MEANING_MAX_GLOSSES)
  if (firstGloss === undefined) return truncateShortMeaning(meaningJa.trim())
  let shortMeaning = truncateShortMeaning(firstGloss)
  for (const gloss of restGlosses) {
    const extended = `${shortMeaning}、${gloss}`
    if (extended.length > SHORT_MEANING_MAX_LENGTH) break
    shortMeaning = extended
  }
  return shortMeaning
}

/**
 * 英和辞書の項目の短い意味を返す。見出し語が技術の文脈の短い意味の表（TECH_SHORT_MEANINGS）にあればその訳を、
 * 無ければ意味の全文を shortenGeneralMeaning で短くしたものを返す
 */
export const shortenDictionaryMeaning = (entry: Pick<DictionaryEntry, "headword" | "meaningJa">): string =>
  findInWordTable(TECH_SHORT_MEANINGS, entry.headword) ?? shortenGeneralMeaning(entry.meaningJa)

/**
 * 読解で調べた単語の短い意味を返す。英和辞書の意味は見出し語（lemma）と合わせて shortenDictionaryMeaning で短くし、
 * 用語集の意味はそのまま返す。意味が無ければ null
 */
export const shortenWordLookupMeaning = (lookup: Pick<AttemptWordLookup, "lemma" | "source"> & { meaningJa: string | null }): string | null => {
  if (lookup.meaningJa === null) return null
  /**
   * 用語集の意味は、その文での意味を 1 つだけ短く書いたもの
   */
  return lookup.source === "dictionary" ? shortenDictionaryMeaning({ headword: lookup.lemma, meaningJa: lookup.meaningJa }) : lookup.meaningJa
}
