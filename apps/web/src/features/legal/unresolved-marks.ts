/**
 * オーナーが埋める・決めるところの印。閉じ括弧の無い書きかけも見つけられるよう、開き括弧だけで探す
 */
const UNRESOLVED_MARK_OPEN = "【"

/**
 * 印の範囲（【から】まで）。閉じ括弧が無ければ行の終わりまで
 */
const UNRESOLVED_MARK_PATTERN = /【[^】\n]*】?/g

export type MarkedTextPart = {
  isUnresolvedMark: boolean
  text: string
}

/**
 * text を、【】の印の部分とそれ以外の部分に分けて、元の順に返す。空の部分は返さない
 */
export const splitByUnresolvedMarks = (text: string): MarkedTextPart[] => {
  const parts: MarkedTextPart[] = []
  let cursor = 0
  for (const match of text.matchAll(UNRESOLVED_MARK_PATTERN)) {
    if (match.index > cursor) parts.push({ isUnresolvedMark: false, text: text.slice(cursor, match.index) })
    parts.push({ isUnresolvedMark: true, text: match[0] })
    cursor = match.index + match[0].length
  }
  if (cursor < text.length) parts.push({ isUnresolvedMark: false, text: text.slice(cursor) })
  return parts
}

/**
 * text のうち、【】の印が残っている行を返す
 */
export const listUnresolvedMarkLines = (text: string): string[] =>
  text.split("\n").filter(line => line.includes(UNRESOLVED_MARK_OPEN))

/**
 * 【】の印が残った文面を出すのを止めるビルドなら true を返す。Vercel の本番のデプロイ（`VERCEL_ENV=production`）だけ true にする
 */
export const shouldRejectUnresolvedMarks = (vercelEnv: string | undefined): boolean => {
  /**
   * 手元の `pnpm build` は Lighthouse を測るのに使い、プレビューのデプロイは文面を確かめるのに使うので、下書きの文面のままでも通す
   */
  return vercelEnv === "production"
}

/**
 * 本番のデプロイのビルドで、法務の文書に【】の印が残っていたら throw してビルドを落とす。それ以外のビルドでは何もしない
 */
export const assertLegalTextReleasable = ({ text, title, vercelEnv }: { text: string, title: string, vercelEnv: string | undefined }): void => {
  if (!shouldRejectUnresolvedMarks(vercelEnv)) return
  const markedLines = listUnresolvedMarkLines(text)
  if (markedLines.length === 0) return
  throw new Error(`「${title}」に、オーナーが埋める・決めるところの印（【）が ${markedLines.length} 行残っています。埋めてから本番にデプロイしてください。\n${markedLines.join("\n")}`)
}
