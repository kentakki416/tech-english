import type { GlossaryEntry } from "@repo/domain"

/**
 * 用語集の項目の位置（ブロック・開始・終わり）を、insert した項目の id を引くキーの文字列（`block:start:end`）にする
 */
export const buildGlossaryPositionKey = (entry: Pick<GlossaryEntry, "blockIndex" | "endOffset" | "startOffset">): string =>
  `${entry.blockIndex}:${entry.startOffset}:${entry.endOffset}`
