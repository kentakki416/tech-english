import { VOCABULARY_SESSION_SIZE } from "@/features/vocabulary/vocabulary-session"

export type CompletionMotion = "celebrate" | "cheer" | "encourage"

export type LumiReactionContent = {
  alt: string
  heading: string
  message: string
  motion: CompletionMotion
}

/**
 * 完了の画面のルミの動きを、正解の割合で決める。全部正解なら celebrate、半分以上なら cheer、それ未満は encourage。
 * 数が 0 のときは全部できたとは言わない（celebrate にしない）
 */
export const resolveCompletionMotion = ({ correctCount, totalCount }: { correctCount: number, totalCount: number }): CompletionMotion => {
  if (totalCount > 0 && correctCount === totalCount) return "celebrate"
  if (correctCount * 2 >= totalCount) return "cheer"
  return "encourage"
}

/**
 * 読解の問題を提出した後の結果の画面に出す、ルミの動き・見出し・ひとこと・画像の代わりの文を、正解の数で決める
 */
export const resolveReadingReaction = ({ correctCount, questionCount }: { correctCount: number, questionCount: number }): LumiReactionContent => {
  const motion = resolveCompletionMotion({ correctCount, totalCount: questionCount })
  switch (motion) {
  case "celebrate":
    return { alt: "全問正解して跳ねて喜ぶルミ", heading: "全問正解", message: "根拠まで正しく読めています", motion }
  case "cheer":
    return { alt: "よく読めて跳ねて喜ぶルミ", heading: "よく読めました", message: `間違えた ${questionCount - correctCount} 問の根拠を確かめておきましょう`, motion }
  case "encourage":
    return { alt: "うなずいて手を握り、励ますルミ", heading: "おつかれさまでした", message: "根拠の文を見直すと、次はもっと読めます", motion }
  }
}

/**
 * 単語帳の 1 回分を終えた後の画面に出す、ルミの動き・見出し・ひとこと・画像の代わりの文を、覚えていた枚数で決める
 */
export const resolveSessionReaction = ({ answerCount, rememberedCount }: { answerCount: number, rememberedCount: number }): LumiReactionContent => {
  const forgotCount = answerCount - rememberedCount
  const motion = resolveCompletionMotion({ correctCount: rememberedCount, totalCount: answerCount })
  switch (motion) {
  case "celebrate":
    return { alt: "全部覚えていて跳ねて喜ぶルミ", heading: "全部覚えていました", message: "この調子で、明日の分も続けましょう", motion }
  case "cheer":
    return { alt: "単語を進めて跳ねて喜ぶルミ", heading: "今日の単語を進めました", message: `まだの ${forgotCount} 語は、明日もう一度出ます`, motion }
  case "encourage":
    return { alt: "うなずいて手を握り、励ますルミ", heading: "おつかれさまでした", message: `まだの ${forgotCount} 語は、明日もう一度出ます`, motion }
  }
}

/**
 * 「連続 N 日目」の文の、日数の前と後の語
 */
export const STREAK_DAY_WORDS = { after: "日目", before: "連続" } as const

/**
 * 連続学習日数を「連続 N 日目」の文にする
 */
export const describeStreakDay = (current: number): string => `${STREAK_DAY_WORDS.before} ${current} ${STREAK_DAY_WORDS.after}`

/**
 * 間違えた設問の解説へのリンクの文（「間違えた N 問の解説を見る」）を作る
 */
export const describeWrongAnswersLink = (wrongCount: number): string => `間違えた ${wrongCount} 問の解説を見る`

/**
 * 単語帳の今日の残りの枚数を文にする。0 なら「今日の単語はこれで終わりです」
 */
export const describeRemainingCards = (remainingCount: number): string =>
  remainingCount === 0 ? "今日の単語はこれで終わりです" : `今日の残り ${remainingCount} 枚`

/**
 * 単語帳の次の 1 回分を始めるボタンの文を「次の N 枚へ」にする。N は今日の残りと 1 回の最大枚数の小さいほう
 */
export const describeNextSessionLabel = (remainingCount: number): string =>
  // 押すと「まだ」の語ではなく次のカードが始まるので、「もう 1 回」と書かない
  `次の ${Math.min(remainingCount, VOCABULARY_SESSION_SIZE)} 枚へ`
