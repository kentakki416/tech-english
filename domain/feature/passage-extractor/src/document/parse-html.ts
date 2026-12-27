import { Readability } from "@mozilla/readability"
import { JSDOM, VirtualConsole } from "jsdom"
import type { Nodes, Root } from "mdast"
import rehypeParse from "rehype-parse"
import rehypeRemark, { type Options } from "rehype-remark"
import { unified } from "unified"

/**
 * 本文から常に取り除く要素（サイトのナビゲーション・フッター・スクリプトなど）
 */
const REMOVED_SELECTORS = ["nav", "header", "footer", "aside", "script", "style", "button", "[aria-hidden=\"true\"]"]

/**
 * mdast のノードか、その子孫にコードか引用があるかを判定する
 */
const hasCodeOrQuote = (node: Nodes): boolean =>
  node.type === "code" || node.type === "blockquote" || ("children" in node && node.children.some(hasCodeOrQuote))

/**
 * 図（画像・グラフと、その題名・キャプション）は本文に残さない。画像のノードにするのは、捨てた内容として
 * 「:」で終わる段落の続きの判定に効かせるため。コードと引用を `<figure>` で包むサイトがあるので、
 * それらを含む図は中身を残し、キャプションだけ捨てる
 */
const FIGURE_HANDLERS: NonNullable<Options["handlers"]> = {
  /**
   * 図のキャプション（`<figcaption>`）を捨てる
   */
  figcaption: () => undefined,
  /**
   * 図（`<figure>`）を、コードか引用を含めば中身のノードに、含まなければ空の画像のノードにする
   */
  figure: (state, node) => {
    const children = state.toFlow(state.all(node))
    return children.some(hasCodeOrQuote) ? children : { type: "image", url: "" }
  },
}

/**
 * mermaid の図の定義を持つ要素（`<pre class="mermaid">`・`<div class="mermaid">`）を、中身の無い図の要素に置き換える（document を書き換える）
 */
const replaceMermaidWithFigures = (document: Document): void => {
  document.querySelectorAll(".mermaid").forEach((element) => {
    element.replaceWith(document.createElement("figure"))
  })
}

/**
 * 空白の連続を 1 つにし、前後の空白を除く
 */
const normalizeWhitespace = (text: string): string => text.replace(/\s+/g, " ").trim()

/**
 * root の下の、セレクタに合う要素をすべて DOM から取り除く（root を書き換える）
 */
const removeElements = (root: ParentNode, selectors: string[]): void => {
  for (const selector of selectors) {
    root.querySelectorAll(selector).forEach((element) => {
      element.remove()
    })
  }
}

/**
 * CSS セレクタ（contentSelector）で本文の要素を選び、常に取り除く要素（REMOVED_SELECTORS）と除外のセレクタの要素を除いた HTML を返す。要素が無ければ null
 */
const selectContentHtml = (document: Document, contentSelector: string, excludeSelectors: string[]): string | null => {
  const content = document.querySelector(contentSelector)
  /**
   * 要素が無ければ本文 0 語になり、URL から追加の確認で気付ける
   */
  if (!content) return null
  removeElements(content, [...REMOVED_SELECTORS, ...excludeSelectors])
  return content.innerHTML
}

/**
 * Readability で本文を推定し、その HTML を返す。常に取り除く要素（REMOVED_SELECTORS）と除外のセレクタの要素は先に除き、推定できなければ null
 */
const extractContentHtmlWithReadability = (document: Document, excludeSelectors: string[]): string | null => {
  /**
   * Readability は DOM を書き換えるので複製に対して行う
   */
  const clone = document.cloneNode(true) as Document
  removeElements(clone, [...REMOVED_SELECTORS, ...excludeSelectors])
  /**
   * Readability は既定で class を消すので keepClasses を指定する（`<code class="language-go">` の lang を rehype-remark が読むため）
   */
  return new Readability(clone, { keepClasses: true }).parse()?.content ?? null
}

/**
 * HTML の文書を読み、本文を mdast の木にしてタイトルと返す。本文は contentSelector があればその要素、無ければ Readability で推定する。
 * タイトルは `<title>` → 最初の h1 の順で、どちらも無ければ null。不正な CSS セレクタは jsdom が throw する
 */
export const parseHtml = (
  html: string,
  options: { contentSelector: string | null; excludeSelectors: string[]; url: string },
): { root: Root; title: string | null } => {
  /**
   * jsdom は既定でスクリプトを実行せず外部リソースも読まない。runScripts / resources は指定しない。
   * CSS の解析エラーなどを標準エラーに流さないよう、出力先の無い VirtualConsole を渡す
   */
  const dom = new JSDOM(html, { url: options.url, virtualConsole: new VirtualConsole() })
  try {
    const { document } = dom.window
    /**
     * 図の定義の文字を本文とコードに入れず、ほかの図と同じく除いた図として扱うため
     */
    replaceMermaidWithFigures(document)
    const title = normalizeWhitespace(document.title)
      || normalizeWhitespace(document.querySelector("h1")?.textContent ?? "")
      || null
    const contentHtml = options.contentSelector
      ? selectContentHtml(document, options.contentSelector, options.excludeSelectors)
      : extractContentHtmlWithReadability(document, options.excludeSelectors)
    const processor = unified().use(rehypeParse, { fragment: true }).use(rehypeRemark, { handlers: FIGURE_HANDLERS })
    const root = processor.runSync(processor.parse(contentHtml ?? ""))
    return { root, title }
  } finally {
    dom.window.close()
  }
}
