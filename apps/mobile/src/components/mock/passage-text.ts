import type { MockGlossaryEntry } from "@/libs/mock-data"

/**
 * 本文の 1 区切り（単語・空白・記号・インラインコード）。用語集の語句なら glossaryId を持つ。本番は api が分けて返し、モックは同じ形をここで作る
 */
export type Segment = {
  glossaryId?: number
  kind: "code" | "punct" | "space" | "word"
  text: string
}

const WORD_PATTERN = /([A-Za-z][A-Za-z'’-]*)|(\s+)|([^A-Za-z\s]+)/g

/**
 * 文を単語・空白・記号のセグメントに分ける
 */
const tokenizeWords = (text: string): Segment[] => {
  const tokens: Segment[] = []
  for (const match of text.matchAll(WORD_PATTERN)) {
    if (match[1]) tokens.push({ kind: "word", text: match[1] })
    else if (match[2]) tokens.push({ kind: "space", text: match[2] })
    else tokens.push({ kind: "punct", text: match[3] })
  }
  return tokens
}

/**
 * 用語集の語句（熟語を含む）を 1 つのセグメントにまとめ、残りを単語に分ける
 */
const segmentProse = (text: string, entries: MockGlossaryEntry[]): Segment[] => {
  const glossaryMatches = entries
    .map(entry => ({ entry, index: text.indexOf(entry.surface) }))
    .filter(match => match.index >= 0)
    .sort((a, b) => a.index - b.index)

  const segments: Segment[] = []
  let unsegmentedStart = 0
  for (const match of glossaryMatches) {
    if (match.index < unsegmentedStart) continue
    segments.push(...tokenizeWords(text.slice(unsegmentedStart, match.index)))
    segments.push({ glossaryId: match.entry.id, kind: "word", text: match.entry.surface })
    unsegmentedStart = match.index + match.entry.surface.length
  }
  segments.push(...tokenizeWords(text.slice(unsegmentedStart)))
  return segments
}

/**
 * ブロックの本文をセグメントに分ける。バッククォートで囲まれた部分はインラインコードにし、それ以外は用語集の語句・単語・空白・記号に分ける
 */
export const segmentText = (text: string, entries: MockGlossaryEntry[]): Segment[] =>
  text
    .split(/(`[^`]+`)/)
    .filter(Boolean)
    .flatMap(part =>
      part.startsWith("`") && part.endsWith("`")
        ? [{ kind: "code" as const, text: part.slice(1, -1) }]
        : segmentProse(part, entries),
    )

/**
 * dictionary で word を引く。小文字にした語そのまま → 語尾の規則を外した候補の順に試し、見つからなければ null を返す
 */
export const lookUpDictionary = (
  word: string,
  dictionary: Record<string, string>,
): { lemma: string, meaningJa: string } | null => {
  const lowerWord = word.toLowerCase().replace(/['’]s$/, "")
  const lemmaCandidates = [
    lowerWord,
    lowerWord.replace(/ies$/, "y"),
    lowerWord.replace(/es$/, ""),
    lowerWord.replace(/s$/, ""),
    lowerWord.replace(/ed$/, ""),
    lowerWord.replace(/ed$/, "e"),
    lowerWord.replace(/ing$/, ""),
    lowerWord.replace(/ing$/, "e"),
    lowerWord.replace(/d$/, ""),
  ]
  const lemma = lemmaCandidates.find(candidate => dictionary[candidate])
  return lemma ? { lemma, meaningJa: dictionary[lemma] } : null
}
