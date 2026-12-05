import { VOCABULARY_SESSION_SIZE } from "@/features/vocabulary/vocabulary-session"

export type CompletionMotion = "celebrate" | "cheer" | "encourage"

export type LumiReactionContent = {
  alt: string
  heading: string
  message: string
  motion: CompletionMotion
}

/**
 * 数が 0 のときは全部できたとは言わない
 */
export const resolveCompletionMotion = ({ correctCount, totalCount }: { correctCount: number, totalCount: number }): CompletionMotion => {
  if (totalCount > 0 && correctCount === totalCount) return "celebrate"
  if (correctCount * 2 >= totalCount) return "cheer"
  return "encourage"
}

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

export const describeStreakDay = (current: number): string => `連続 ${current} 日目`

export const describeWrongAnswersLink = (wrongCount: number): string => `間違えた ${wrongCount} 問の解説を見る`

export const describeRemainingCards = (remainingCount: number): string =>
  remainingCount === 0 ? "今日の単語はこれで終わりです" : `今日の残り ${remainingCount} 枚`

/**
 * 押すと「まだ」の語ではなく次のカードが始まるので、「もう 1 回」と書かない
 */
export const describeNextSessionLabel = (remainingCount: number): string =>
  `次の ${Math.min(remainingCount, VOCABULARY_SESSION_SIZE)} 枚へ`
