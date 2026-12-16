import {
  findSurfaceRange,
  type ExtractedSentence,
  extractSentence,
  shortenDictionaryMeaning,
  type VocabularyMeaningSource,
} from "@repo/domain"

import type { VocabularyEncounter } from "../repository"

export type VocabularyCardView = {
  /**
   * 最初の束の例文の出典（自作の例文は「自作」）。問題の本文の 1 文は null（passage が出どころ）
   */
  citation: string | null
  lemma: string
  meaningJa: string
  meaningSource: VocabularyMeaningSource
  noteJa: string | null
  partOfSpeech: string | null
  /**
   * 単語に出会った問題。最初の束の語は null
   */
  passage: { id: number; title: string } | null
  sentence: ExtractedSentence | null
  /**
   * 1 文を切り出したブロックの index（1 文の読み上げの区間を求めるのに使う。レスポンスには出さない）。1 文が無い・最初の束の例文なら null
   */
  sentenceBlockIndex: number | null
  shortMeaningJa: string
  /**
   * 答える前の段階。新しい単語は null
   */
  stage: number | null
  surface: string
}

/**
 * 単語に出会った問題の本文のブロック（code 以外）を前から探し、語句（surface）が最初に見つかった位置の 1 文とそのブロックの index を返す。
 * どのブロックにも無ければ null を返す
 */
const findSentenceBySurface = (encounter: VocabularyEncounter): { blockIndex: number; sentence: ExtractedSentence } | null => {
  for (const [blockIndex, block] of (encounter.passage?.blocks ?? []).entries()) {
    if (block.type === "code") continue
    const range = findSurfaceRange(block.text, encounter.surface)
    if (range) return { blockIndex, sentence: extractSentence(block.text, { end: range.endOffset, start: range.startOffset }) }
  }
  return null
}

/**
 * 最初の束の例文を、表記（surface）の最初の出現を強調の範囲にしたカードの 1 文にする。表記が見つからなければ null
 */
const buildStarterSentence = (sentence: string, surface: string): ExtractedSentence | null => {
  const range = findSurfaceRange(sentence, surface)
  if (!range) return null
  /**
   * 例文は 2 文のこともあり、extractSentence で 1 文に切り出すと前後の文脈が欠けるので、例文の全体を使う
   */
  return { blockEndOffset: sentence.length, blockStartOffset: 0, highlightEnd: range.endOffset, highlightStart: range.startOffset, text: sentence }
}

/**
 * 単語のカードの表示（意味・品詞・1 文）を作る。用語集の行があれば文脈での意味と位置を、最初の束の語ならその意味と例文を、
 * どちらも無ければ英和辞書の意味と本文の検索を使う。意味が無ければ null を返す
 */
export const buildVocabularyCard = (encounter: VocabularyEncounter, stage: number | null): VocabularyCardView | null => {
  const base = {
    citation: null,
    lemma: encounter.lemma,
    passage: encounter.passage && { id: encounter.passage.id, title: encounter.passage.title },
    stage,
  }
  const { glossary, starter } = encounter
  if (glossary) {
    const block = encounter.passage?.blocks?.[glossary.blockIndex]
    return {
      ...base,
      meaningJa: glossary.meaningJa,
      meaningSource: "glossary",
      noteJa: glossary.noteJa,
      partOfSpeech: glossary.partOfSpeech,
      sentence: block ? extractSentence(block.text, { end: glossary.endOffset, start: glossary.startOffset }) : null,
      sentenceBlockIndex: block ? glossary.blockIndex : null,
      shortMeaningJa: glossary.meaningJa,
      surface: glossary.surface,
    }
  }
  if (starter) {
    return {
      ...base,
      citation: starter.citation,
      meaningJa: starter.meaningJa,
      meaningSource: "starter",
      noteJa: starter.noteJa,
      partOfSpeech: starter.partOfSpeech,
      sentence: buildStarterSentence(starter.sentence, encounter.surface),
      sentenceBlockIndex: null,
      shortMeaningJa: starter.meaningJa,
      surface: encounter.surface,
    }
  }
  /**
   * Repository が意味のある見出し語だけを返すので、通常は来ない
   */
  if (encounter.dictionaryMeaningJa === null) return null
  const found = findSentenceBySurface(encounter)
  return {
    ...base,
    meaningJa: encounter.dictionaryMeaningJa,
    meaningSource: "dictionary",
    noteJa: null,
    partOfSpeech: null,
    sentence: found?.sentence ?? null,
    sentenceBlockIndex: found?.blockIndex ?? null,
    shortMeaningJa: shortenDictionaryMeaning({ headword: encounter.lemma, meaningJa: encounter.dictionaryMeaningJa }),
    surface: encounter.surface,
  }
}
