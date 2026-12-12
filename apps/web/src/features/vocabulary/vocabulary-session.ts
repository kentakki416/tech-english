import type { GetVocabularySessionResponse, GetVocabularySummaryResponse } from "@repo/api-schema"

import { hasReachedVocabularyCardLimit } from "./vocabulary-limit"

type VocabularyCard = GetVocabularySessionResponse["cards"][number]

/**
 * 1 回の最大枚数（API の VOCABULARY_SESSION_SIZE と同じ値。web は @repo/domain を import できないので、表示の目安としてここに置く）
 */
export const VOCABULARY_SESSION_SIZE = 10

export const VOCABULARY_INTERVAL_LABELS = ["3 日後", "7 日後", "30 日後"]

/**
 * 今日の新しい単語を 1 日の上限まで出し終え、まだ出ていない単語が残っているか（新しい単語は明日また出る）。
 * Free のカードの数の上限で止まっている日は、明日も出ないので false
 */
export const hasReachedDailyNewWordLimit = (summary: Pick<GetVocabularySummaryResponse, "new_count" | "today_new_count" | "usage">): boolean =>
  summary.today_new_count === 0 && summary.new_count > 0 && !hasReachedVocabularyCardLimit(summary)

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
