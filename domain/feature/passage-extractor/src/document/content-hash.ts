import { createHash } from "node:crypto"

import type { PassageBlock } from "@repo/domain"

/**
 * 本文候補が同じ本文かを比べるハッシュを求める。ブロックごとの種類とテキスト（空白の連続を 1 つにして前後の空白を除き、小文字にしたもの）を
 * 改行でつなぎ、その SHA-256（16 進）を返す
 */
export const calculateContentHash = (blocks: PassageBlock[]): string => {
  /**
   * 見出しを段落から分けただけの切り分け直しも、別の本文として前の本文候補と置き換えるため、ブロックの種類と区切りを含める
   */
  const normalizedText = blocks
    .map((block) => `${block.type}:${block.text.replace(/\s+/g, " ").trim().toLowerCase()}`)
    .join("\n")
  return createHash("sha256").update(normalizedText).digest("hex")
}
