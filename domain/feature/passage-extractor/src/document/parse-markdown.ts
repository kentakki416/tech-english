import type { Heading, Root, Yaml } from "mdast"
import remarkFrontmatter from "remark-frontmatter"
import remarkGfm from "remark-gfm"
import remarkMdx from "remark-mdx"
import remarkParse from "remark-parse"
import { unified } from "unified"
import { parseDocument } from "yaml"

import { convertPhrasingToText } from "./convert-mdast-to-blocks"
import { convertHtmlComponentsToJsx, removeMdxComments } from "./markdown-jsx"
import { removeSiteSyntax } from "./site-syntax"

/**
 * frontmatter（YAML）の `title` を返す。YAML が壊れている・title が文字列でないときは null（throw しない）
 */
const findFrontmatterTitle = (root: Root): string | null => {
  const frontmatter = root.children.find((node): node is Yaml => node.type === "yaml")
  if (!frontmatter) return null
  try {
    const document = parseDocument(frontmatter.value)
    if (document.errors.length > 0) return null
    const data: unknown = document.toJS()
    if (typeof data !== "object" || data === null || !("title" in data)) return null
    const { title } = data
    return typeof title === "string" && title.trim() ? title.trim() : null
  } catch {
    return null
  }
}

/**
 * 最上位の見出しのうち、深さが depth の最初のもののテキストを返す。無いか空なら null
 */
const findFirstHeadingText = (root: Root, depth: Heading["depth"]): string | null => {
  const heading = root.children.find((node): node is Heading => node.type === "heading" && node.depth === depth)
  return (heading && convertPhrasingToText(heading.children)) || null
}

/**
 * MDX の文書（frontmatter と GFM を含む）を mdast の木に読む
 */
const parseMdx = (source: string): Root =>
  unified().use(remarkParse).use(remarkFrontmatter, ["yaml", "toml"]).use(remarkGfm).use(remarkMdx).parse(source)

/**
 * `.md` を素の Markdown として mdast の木に読む。MDX のコメント（見出しのアンカーなど）を消して読み直し（コードの中は消さない）、
 * HTML ブロックで書かれたコンポーネントを mdxJsxFlowElement にまとめる（HTML ブロックの中の Markdown は断片として同じ手順で読む）
 */
const parsePlainMarkdown = (source: string, options: { isFragment: boolean }): Root => {
  const processor = unified().use(remarkParse)
  // 断片はファイルの先頭ではないので frontmatter を読まない
  if (!options.isFragment) processor.use(remarkFrontmatter, ["yaml", "toml"])
  processor.use(remarkGfm)
  const rootWithComments = processor.parse(source)
  // react.dev のように MDX の書き方（コメント・コンポーネント）が混ざった `.md` もあるので、それも扱う
  const sourceWithoutComments = removeMdxComments(source, rootWithComments)
  const root = sourceWithoutComments === source ? rootWithComments : processor.parse(sourceWithoutComments)
  /**
   * HTML ブロックの中の Markdown の断片を、frontmatter を読まずに同じ手順で読み、ノード列を返す
   */
  const parseFragment = (fragment: string) => parsePlainMarkdown(fragment, { isFragment: true }).children
  return { ...root, children: convertHtmlComponentsToJsx(root.children, parseFragment) }
}

/**
 * Markdown / MDX の文書を、サイトのビルドが処理する記法を消してから mdast の木に読み、タイトルと返す。
 * タイトルは frontmatter の title → 最初の h1 の順で、どちらも無ければ null。MDX の構文エラーは remark-mdx が throw する（ここでは握りつぶさない）
 */
export const parseMarkdown = (source: string, options: { isMdx: boolean }): { root: Root; title: string | null } => {
  // MDX の `{* ... *}` や見出しの `{#id}` は式として読まれて構文エラーになるので、読む前に消す
  const sourceWithoutSiteSyntax = removeSiteSyntax(source)
  const root = options.isMdx ? parseMdx(sourceWithoutSiteSyntax) : parsePlainMarkdown(sourceWithoutSiteSyntax, { isFragment: false })
  return { root, title: findFrontmatterTitle(root) ?? findFirstHeadingText(root, 1) }
}
