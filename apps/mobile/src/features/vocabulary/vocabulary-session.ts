import type { GetVocabularySessionResponse, GetVocabularySummaryResponse } from "@repo/api-schema"

import { hasReachedVocabularyCardLimit } from "./vocabulary-limit"

type VocabularyCard = GetVocabularySessionResponse["cards"][number]

/**
 * 1 回の最大枚数（API の VOCABULARY_SESSION_SIZE と同じ値。mobile は @repo/domain に依存しないので、表示の目安としてここに置く。web と同じ）
 */
export const VOCABULARY_SESSION_SIZE = 10

export const VOCABULARY_INTERVAL_LABELS = ["3 日後", "7 日後", "30 日後"]

/**
 * 今日の新しい単語を 1 日の上限まで出し終え、まだ出ていない単語が残っているか（新しい単語は明日また出る。web と同じ）。
 * Free のカードの数の上限で止まっている日は、明日も出ないので false
 */
export const hasReachedDailyNewWordLimit = (summary: Pick<GetVocabularySummaryResponse, "new_count" | "today_new_count" | "usage">): boolean =>
  summary.today_new_count === 0 && summary.new_count > 0 && !hasReachedVocabularyCardLimit(summary)

/**
 * 単語帳の今日の残りの枚数を文にする。0 なら「今日の単語はこれで終わりです」
 */
export const describeRemainingCards = (remainingCount: number): string =>
  remainingCount === 0 ? "今日の単語はこれで終わりです" : `今日の残り ${remainingCount} 枚`

/**
 * 単語帳の次の 1 回分を始めるボタンの文を「次の N 枚へ」にする。N は今日の残りと 1 回の最大枚数の小さいほう
 */
export const describeNextSessionLabel = (remainingCount: number): string => {
  /**
   * 押すと「まだ」の語ではなく次のカードが始まるので、「もう 1 回」と書かない
   */
  return `次の ${Math.min(remainingCount, VOCABULARY_SESSION_SIZE)} 枚へ`
}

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

/**
 * カードの意味を短くしてあるか（英和辞書の意味で、短い意味が全文と違うか）を返す
 */
export const isMeaningShortened = (card: Pick<VocabularyCard, "meaning_ja" | "short_meaning_ja">): boolean => card.short_meaning_ja !== card.meaning_ja
