const FRONTMATTER_PATTERN = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/

const CODE_FENCE = "```"

export const splitSectionSource = (source: string): { body: string, frontmatter: string } | null => {
  const match = FRONTMATTER_PATTERN.exec(source)
  return match ? { body: match[2], frontmatter: match[1] } : null
}

/**
 * remark-directive は閉じていない `:::note` を文書の終わりまでの囲みとして読み、エラーにしない。
 * そのため行で数える（0 でなければ対応が取れていない）。コードブロックの中の行は数えない
 */
export const countNoteBalance = (body: string): number =>
  body.split("\n").reduce(
    ({ depth, isInCodeBlock }, line) => {
      if (line.startsWith(CODE_FENCE)) return { depth, isInCodeBlock: !isInCodeBlock }
      if (isInCodeBlock) return { depth, isInCodeBlock }
      const trimmed = line.trim()
      if (trimmed.startsWith(":::note")) return { depth: depth + 1, isInCodeBlock }
      if (trimmed === ":::") return { depth: depth - 1, isInCodeBlock }
      return { depth, isInCodeBlock }
    },
    { depth: 0, isInCodeBlock: false },
  ).depth
