const FRONTMATTER_PATTERN = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/

const CODE_FENCE = "```"

/**
 * 節の Markdown を frontmatter と本文に分ける。`---` で囲んだ frontmatter が先頭に無ければ null。
 * bodyFirstLine は本文の 1 行目のファイルの行（先頭の `---`・frontmatter の行・閉じる `---` の後）
 */
export const splitSectionSource = (source: string): { body: string, bodyFirstLine: number, frontmatter: string } | null => {
  const match = FRONTMATTER_PATTERN.exec(source)
  return match ? { body: match[2], bodyFirstLine: match[1].split("\n").length + 3, frontmatter: match[1] } : null
}

/**
 * 本文の `:::note` の数から閉じる `:::` の数を引いた差を返す（0 でなければ対応が取れていない）。コードブロックの中の行は数えない
 */
export const countNoteBalance = (body: string): number =>
  /**
   * remark-directive は閉じていない `:::note` を文書の終わりまでの囲みとして読み、エラーにしないので、木ではなく行で数える
   */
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
