import { numberParagraphs, type Passage } from "@repo/domain"

/**
 * XML の属性値に入れる文字列の `&` `"` `<` `>` を文字参照にし、引用符や `<` が要素の区切りと紛れないようにする
 */
const escapeAttributeValue = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/**
 * 属性の並びを ` name="value"` をつないだ文字列にする。値が undefined の属性は付けず、値はエスケープする
 */
const buildAttributes = (attributes: [string, number | string | undefined][]): string =>
  attributes
    .flatMap(([name, value]) => (value === undefined ? [] : [` ${name}="${escapeAttributeValue(String(value))}"`]))
    .join("")

export type PassagePromptInput = Pick<Passage, "blocks" | "title" | "wordCount"> & {
  /**
   * 作る設問の数。無ければ question_count の属性を付けない
   */
  questionCount?: number
}

/**
 * 本文を、ブロック番号（`index`。0 始まり）と段落番号（`paragraph`。1 始まりで、見出しとコードには付かない）を付けた `<block>` の XML にする。
 * コードには `lang` と、和訳しない印の `translate="no"` を付け、和訳（translationJa）は渡さない
 */
export const buildPassagePrompt = (input: PassagePromptInput): string => {
  const paragraphNumbers = numberParagraphs(input.blocks)
  const blockElements = input.blocks.map((block, index) => {
    const isCode = block.type === "code"
    const attributes = buildAttributes([
      ["index", index],
      ["type", block.type],
      ["paragraph", paragraphNumbers[index] ?? undefined],
      ["lang", isCode && block.lang ? block.lang : undefined],
      ["translate", isCode ? "no" : undefined],
    ])
    // ブロックの本文はエスケープしない（コードの `<` `&` をそのままモデルに見せる）
    return `<block${attributes}>${block.text}</block>`
  })
  const passageAttributes = buildAttributes([
    ["title", input.title],
    ["word_count", input.wordCount],
    ["question_count", input.questionCount],
  ])
  return [`<passage${passageAttributes}>`, ...blockElements, "</passage>"].join("\n")
}
