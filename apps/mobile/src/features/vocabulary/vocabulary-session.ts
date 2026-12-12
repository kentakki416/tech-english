import type { GetVocabularySessionResponse } from "@repo/api-schema"

type VocabularyCard = GetVocabularySessionResponse["cards"][number]

/**
 * 1 回の最大枚数（API の VOCABULARY_SESSION_SIZE と同じ値。mobile は @repo/domain に依存しないので、表示の目安としてここに置く。web と同じ）
 */
export const VOCABULARY_SESSION_SIZE = 10

export const VOCABULARY_INTERVAL_LABELS = ["3 日後", "7 日後", "30 日後"]

/**
 * 最初の束の例文の出典のうち、この教材のために書いた例文を表す値
 */
const SELF_WRITTEN_CITATION = "自作"

/**
 * カードの表の下に出す出どころを返す。問題で出会った単語は問題の題名、最初の束の単語は例文の出典（この教材のために書いた例文は
 * 「オリジナルの例文」）。どちらも無ければ null
 */
export const describeCardSource = (card: Pick<VocabularyCard, "citation" | "passage">): string | null => {
  if (card.passage) return `${card.passage.title} より`
  if (card.citation === null) return null
  /**
   * 「自作」のまま出すと、学ぶ人が自分の作った例文と読み違えるので言い換える
   */
  return card.citation === SELF_WRITTEN_CITATION ? "オリジナルの例文" : `例文：${card.citation}`
}

/**
 * カードの意味の出どころの札を返す。英和辞書の意味だけが一般的な意味で、用語集と最初の束の意味はカードの文での意味
 */
export const describeMeaningSource = (meaningSource: VocabularyCard["meaning_source"]): string =>
  meaningSource === "dictionary" ? "英和辞書（一般的な意味）" : "この文での意味"
