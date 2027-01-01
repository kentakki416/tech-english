import { INLINE_CODE_PATTERN } from "./passage-rules"

const CODE_FENCE_PATTERN = /^\s*(`{3,}|~{3,})/

/**
 * `:::note`・`:::`・`::: tip NOTE`・`:::{note}`（VitePress・Docusaurus・Starlight・MyST の囲み）と、
 * `/// note`・`//// tab | Python`（PyMdown の囲み）。
 * `:::` で始まっても MDX のコメントの閉じを含む行は消さない（消すとコメントが閉じず、読めていた文書が構文エラーになる）
 */
const CONTAINER_MARKER_PATTERN = /^\s*(:{3,}|\/{3,})(?!.*\*\/\})/

/**
 * `::note`・`::`・`:read-more{to="..."}`（Nuxt の MDC）
 */
const MDC_LINE_PATTERN = /^\s*(::[a-zA-Z-]*(\{.*\})?|:[a-zA-Z][\w-]*(\[.*\])?\{.*\})\s*$/

/**
 * `{* ../../docs_src/app.py *}`・`{!> file !}`（MkDocs の取り込み）
 */
const INCLUDE_LINE_PATTERN = /^\s*\{([*!]).*\1\}\s*$/

/**
 * `[[TOC]]`（VitePress の目次）
 */
const TABLE_OF_CONTENTS_LINE_PATTERN = /^\s*\[\[toc\]\]\s*$/i

/**
 * 名前のある MDC の開始の行。次の行が `---` なら、閉じの `---` までが YAML の属性
 */
const MDC_BLOCK_OPENING_PATTERN = /^\s*::[a-zA-Z]/

const MDC_PROPS_DELIMITER = "---"

/**
 * 空白の無い `{{<note>}}` の開始。`<note>` が HTML として読まれて `{{}}` が残るので、空白を入れて文字列のまま読ませる
 * （残った `{{}}` を後で消すと、文書が説明している `{{ }}` まで消える）
 */
const HUGO_SHORTCODE_OPENING_PATTERN = /\{\{<(?=[/\w])/g

/**
 * 1 行の Hugo の図（`{{< figure src="/images/cluster.svg" alt="..." >}}`）
 */
const HUGO_FIGURE_LINE_PATTERN = /^\s*\{\{<\s*figure\b.*>\}\}\s*$/

/**
 * Hugo の図の行の代わりに置く画像の要素。本文には残らず、図を除いた所として跡の段落の判定に使われる
 */
const FIGURE_PLACEHOLDER = "<img alt=\"\">"

const LEADING_WHITESPACE_PATTERN = /^\s*/

/**
 * サイトの記法のブロックの始まりと終わりの行。始まりの 1 つ目のグループをコードの言語にする
 */
type SiteCodeBlockSyntax = { closing: RegExp; opening: RegExp }

/**
 * コードブロックに置き換えるサイトの記法のブロック
 */
const SITE_CODE_BLOCK_SYNTAXES: readonly SiteCodeBlockSyntax[] = [
  // Hugo の mermaid の図（`{{< mermaid >}}` 〜 `{{< /mermaid >}}`）
  { closing: /^\s*\{\{<\s*\/\s*mermaid\s*>\}\}\s*$/, opening: /^\s*\{\{<\s*(mermaid)\b[^>]*>\}\}\s*$/ },
  // Liquid のコード（`{% highlight yaml %}` 〜 `{% endhighlight %}`）
  { closing: /^\s*\{%-?\s*endhighlight\s*-?%\}\s*$/, opening: /^\s*\{%-?\s*highlight\s+([\w+#.-]+)[^%]*%\}\s*$/ },
]

/**
 * JS の `\s` は BOM（U+FEFF）にも一致するので、ファイルの先頭の見出しも合う
 */
const HEADING_LINE_PATTERN = /^\s*#{1,6}\s/

const HEADING_ANCHOR_PATTERN = /^\{\s*#[^\s{}]+\s*\}$/

/**
 * `:badge[v4.4]{color="info"}`（Nuxt の見出しの末尾の部品）
 */
const HEADING_BADGE_PATTERN = /:[a-zA-Z][\w-]*\[[^\]]*\]\{[^}]*\}\s*$/

/**
 * Liquid のタグか変数（`{% link docs/a.md %}`・`{ % link … %}`・`{{ site.version }}`）を含むリンク先（`](…)`）。
 * 空白を含むので Markdown のリンクにならず、`[text](…)` のまま文に残る。Hugo のショートコード（`{{<`・`{{%`）は含めない
 */
const LIQUID_LINK_DESTINATION_PATTERN = /\]\((?=[^()\n]*(?:(?<!\{)\{\s*%|\{\{(?![<%])))[^()\n]*\)/g

/**
 * 行のインラインコード（`code`）をキャプチャするもの。split に渡し、奇数番目の要素をインラインコードにする
 */
const INLINE_CODE_SPAN_PATTERN = new RegExp(`(${INLINE_CODE_PATTERN.source})`)

/**
 * Liquid のタグか変数だけの行（`{{ site.data.snippets.linux_note }}`・`{% include deployments.html %}`・`{% if … %}`・`{% endif %}`）。
 * 取り込む中身と変数の値は分からないので、埋めずに消す。Hugo のショートコード（`{{<`・`{{%`）は含めない
 */
const LIQUID_ONLY_LINE_PATTERN = /^\s*(?:(?:\{%[^%]*%\}|\{\{(?![<%])[^{}]*\}\})\s*)+$/

/**
 * Liquid の繰り返しの始まり（`{% for vers in site.data.versions %}`）と終わり（`{% endfor %}`）だけの行
 */
const LIQUID_LOOP_OPENING_PATTERN = /^\s*\{%-?\s*for\b[^%]*%\}\s*$/

const LIQUID_LOOP_CLOSING_PATTERN = /^\s*\{%-?\s*endfor\s*-?%\}\s*$/

/**
 * 行がまるごと消すサイトの記法（囲みの印・MDC・取り込み・目次・見出しのアンカー・Liquid のタグか変数だけの行）かを判定する
 */
const isSiteSyntaxLine = (line: string): boolean =>
  CONTAINER_MARKER_PATTERN.test(line)
  || MDC_LINE_PATTERN.test(line)
  || INCLUDE_LINE_PATTERN.test(line)
  || TABLE_OF_CONTENTS_LINE_PATTERN.test(line)
  || HEADING_ANCHOR_PATTERN.test(line.trim())
  || LIQUID_ONLY_LINE_PATTERN.test(line)

/**
 * pattern に当たる最後の行の番号を返す。無ければ -1
 */
const findLastMatchingIndex = (lines: string[], pattern: RegExp): number =>
  lines.reduce((lastIndex, line, index) => (pattern.test(line) ? index : lastIndex), -1)

/**
 * 見出しの行なら、末尾の `{#id}`・`{ #id }` と `:badge[...]{...}` を消す。見出しでない行はそのまま返す
 */
const removeHeadingSuffix = (line: string): string => {
  if (!HEADING_LINE_PATTERN.test(line)) return line
  const trimmed = line.trimEnd()
  const anchorStart = trimmed.lastIndexOf("{")
  const withoutAnchor = anchorStart !== -1 && HEADING_ANCHOR_PATTERN.test(trimmed.slice(anchorStart)) ? trimmed.slice(0, anchorStart).trimEnd() : trimmed
  return withoutAnchor.replace(HEADING_BADGE_PATTERN, "").trimEnd()
}

/**
 * 行のインラインコードの外にある、Liquid のタグか変数を含むリンク先を空にした行を返す。`[text]()` のリンクとして読まれ、リンクの文字だけが本文に残る
 */
const removeLiquidLinkDestinations = (line: string): string =>
  line
    .split(INLINE_CODE_SPAN_PATTERN)
    .map((part, index) => (index % 2 === 1 ? part : part.replace(LIQUID_LINK_DESTINATION_PATTERN, "]()")))
    .join("")

/**
 * サイトのビルドが処理する記法を消す。囲みの中の本文は残す。コードブロックの中は消さない。1 行の Hugo の図は画像の要素に、
 * 閉じのある Hugo の mermaid の図と Liquid の highlight はコードブロックに置き換え、閉じのある Liquid の繰り返しは中身ごと消す。
 * リンク先が Liquid のリンクは、リンク先を空にする
 */
export const removeSiteSyntax = (source: string): string => {
  let openFence: string | null = null
  let mdcPropsState: "after_opening" | "inside" | "outside" = "outside"
  let openCodeBlockSyntax: SiteCodeBlockSyntax | null = null
  let liquidLoopDepth = 0
  const lines = source.split("\n")
  const lastClosingIndexes = SITE_CODE_BLOCK_SYNTAXES.map((syntax) => findLastMatchingIndex(lines, syntax.closing))
  const lastLoopClosingIndex = findLastMatchingIndex(lines, LIQUID_LOOP_CLOSING_PATTERN)
  return lines
    .flatMap((line, index) => {
      if (openCodeBlockSyntax !== null) {
        if (!openCodeBlockSyntax.closing.test(line)) return [line]
        openCodeBlockSyntax = null
        return ["```"]
      }
      if (liquidLoopDepth > 0) {
        if (LIQUID_LOOP_OPENING_PATTERN.test(line)) liquidLoopDepth += 1
        if (LIQUID_LOOP_CLOSING_PATTERN.test(line)) liquidLoopDepth -= 1
        // 入れ子の閉じが行の中にあると深さが 0 に戻らないので、最後の閉じの行で繰り返しを終え、後ろの本文を消さない
        if (index === lastLoopClosingIndex) liquidLoopDepth = 0
        return []
      }
      if (mdcPropsState === "inside") {
        if (line.trim() === MDC_PROPS_DELIMITER) mdcPropsState = "outside"
        return []
      }
      if (mdcPropsState === "after_opening" && line.trim() === MDC_PROPS_DELIMITER) {
        mdcPropsState = "inside"
        return []
      }
      mdcPropsState = "outside"
      const fenceMarker = CODE_FENCE_PATTERN.exec(line)?.[1] ?? null
      if (openFence !== null) {
        if (fenceMarker !== null && fenceMarker[0] === openFence[0] && fenceMarker.length >= openFence.length) openFence = null
        return [line]
      }
      if (fenceMarker !== null) {
        openFence = fenceMarker
        return [line]
      }
      if (MDC_BLOCK_OPENING_PATTERN.test(line)) mdcPropsState = "after_opening"
      // 画像の要素の HTML のブロックは空行まで続き、すぐ下の行の本文を飲み込むため、後ろに空行を置く。字下げは箇条書きの中の図のために残す
      if (HUGO_FIGURE_LINE_PATTERN.test(line)) return [`${LEADING_WHITESPACE_PATTERN.exec(line)?.[0] ?? ""}${FIGURE_PLACEHOLDER}`, ""]
      // 閉じの無いブロックをコードブロックにすると文書の終わりまでがコードになり、後ろの本文が消えるため、閉じがあるときだけ置き換える
      const syntaxIndex = SITE_CODE_BLOCK_SYNTAXES.findIndex((syntax, i) => index < lastClosingIndexes[i] && syntax.opening.test(line))
      if (syntaxIndex !== -1) {
        openCodeBlockSyntax = SITE_CODE_BLOCK_SYNTAXES[syntaxIndex]
        return [`\`\`\`${openCodeBlockSyntax.opening.exec(line)?.[1] ?? ""}`]
      }
      // 繰り返しの中身は値の分からない変数で作る本文なので消す。閉じの無い繰り返しで文書の終わりまで消さないよう、閉じがあるときだけにする
      if (LIQUID_LOOP_OPENING_PATTERN.test(line) && index < lastLoopClosingIndex) {
        liquidLoopDepth = 1
        return []
      }
      if (isSiteSyntaxLine(line)) return []
      return [removeLiquidLinkDestinations(removeHeadingSuffix(line)).replace(HUGO_SHORTCODE_OPENING_PATTERN, "{{< ")]
    })
    .join("\n")
}
