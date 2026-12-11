import type { PassageBlock } from "@repo/domain"

import { buildSpeechText } from "./speech-text"

/**
 * 本文のブロックのうち読み上げるものを、元の blockIndex と本文の組で並べる。code のブロックと、
 * 読み上げ用テキストが空白だけのブロック（バッククォートだけなど）は除く
 */
export const listReadAloudBlocks = (blocks: PassageBlock[]): { blockIndex: number; text: string }[] =>
  blocks.flatMap((block, blockIndex) => {
    if (block.type === "code") return []
    if (buildSpeechText(block.text).speechText.trim() === "") return []
    return [{ blockIndex, text: block.text }]
  })
