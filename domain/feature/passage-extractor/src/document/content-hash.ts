import { createHash } from "node:crypto"

import type { PassageBlock } from "@repo/domain"

/**
 * 本文候補が同じ本文かを比べるハッシュを求める。ブロックのテキストをつなぎ、空白の連続を 1 つにして前後の空白を除き、小文字にしたものの SHA-256（16 進）を返す
 */
export const calculateContentHash = (blocks: PassageBlock[]): string => {
  const normalizedText = blocks.map((block) => block.text).join(" ").replace(/\s+/g, " ").trim().toLowerCase()
  return createHash("sha256").update(normalizedText).digest("hex")
}
