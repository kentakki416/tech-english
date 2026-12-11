import type { PassageChunk, WebsiteSource } from "@repo/domain"

import { calculateContentHash } from "./content-hash"
import { convertMdastToBlocks } from "./convert-mdast-to-blocks"
import { convertUppercaseHeadings } from "./convert-uppercase-headings"
import { parseHtml } from "./parse-html"
import { parseMarkdown } from "./parse-markdown"
import { countEnglishWords } from "./passage-rules"
import { splitIntoChunks } from "./split-into-chunks"

export type ExtractDocumentInput =
  | { content: string; fallbackTitle: string; format: "markdown" | "mdx" }
  | (Pick<WebsiteSource, "contentSelector" | "excludeSelectors"> & {
    content: string
    fallbackTitle: string
    format: "html"
    url: string
  })

export type ExtractedDocument = {
  candidates: PassageChunk[]
  /**
   * 条件を満たさなかった塊も含む（試し実行の表示用）
   */
  chunks: PassageChunk[]
  /**
   * 文書全体のブロックのハッシュ
   */
  contentHash: string
  title: string
  wordCount: number
}

/**
 * 文書を形式（HTML / Markdown / MDX）ごとに読み、mdast の木とタイトル（見つからなければ null）を返す
 */
const parseDocument = (input: ExtractDocumentInput): ReturnType<typeof parseHtml> => {
  if (input.format === "html") {
    return parseHtml(input.content, {
      contentSelector: input.contentSelector,
      excludeSelectors: input.excludeSelectors,
      url: input.url,
    })
  }
  return parseMarkdown(input.content, { isMdx: input.format === "mdx" })
}

/**
 * 文書（Markdown / MDX / HTML）から本文を抽出し、本文候補に切り分ける。条件を満たした本文候補と全部の塊、タイトル（見つからなければ fallbackTitle）、
 * 文書全体のブロックのハッシュと英単語数を返す。DB も外部 API も使わない。壊れた MDX・不正な CSS セレクタは throw する
 */
export const extractDocument = (input: ExtractDocumentInput): ExtractedDocument => {
  const { root, title: parsedTitle } = parseDocument(input)
  const title = parsedTitle ?? input.fallbackTitle
  const blocks = convertUppercaseHeadings(convertMdastToBlocks(root))
  const chunks = splitIntoChunks(blocks, title)
  return {
    candidates: chunks.filter((chunk) => chunk.rejectReasons.length === 0),
    chunks,
    contentHash: calculateContentHash(blocks),
    title,
    wordCount: countEnglishWords(blocks),
  }
}
