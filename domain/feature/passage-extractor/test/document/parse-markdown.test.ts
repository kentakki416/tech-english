import { convertMdastToBlocks } from "../../src/document/convert-mdast-to-blocks"
import { parseMarkdown } from "../../src/document/parse-markdown"

import { readFixture } from "./helpers"

describe("parseMarkdown", () => {
  describe("正常系", () => {
    it("サイト用の記法の行を消す。MDX の `{* ... *}` も構文エラーにならない", () => {
      const source = "# Title {#title}\n\n:::note\nKept body.\n:::\n\n{* ../../docs_src/app.py *}\n"

      const { root, title } = parseMarkdown(source, { isMdx: true })

      expect(title).toBe("Title")
      expect(convertMdastToBlocks(root)).toEqual([
        { headingDepth: 1, text: "Title", type: "heading" },
        { text: "Kept body.", type: "paragraph" },
      ])
    })

    it("guide.mdx：frontmatter の title を使い、import 文・JSX・表・画像を捨て、lang つきのコードと入れ子のリストを残す", () => {
      const { root, title } = parseMarkdown(readFixture("guide.mdx"), { isMdx: true })

      expect(title).toBe("Keeping Component State Small")
      expect(convertMdastToBlocks(root)).toEqual([
        { headingDepth: 1, text: "Managing State", type: "heading" },
        {
          text: "State lets a component remember information between renders. When you call `setCount`, the component renders again with the new value.",
          type: "paragraph",
        },
        { headingDepth: 2, text: "Choosing the state structure", type: "heading" },
        { text: "Keep the state as small as you can. You can read more in the state guide.", type: "paragraph" },
        { text: "Group related state together", type: "list_item" },
        { text: "Avoid redundant state", type: "list_item" },
        { text: "Avoid duplicated state", type: "list_item" },
        { text: "Avoid deeply nested state", type: "list_item" },
        { text: "Install the helper package:", type: "list_item" },
        { lang: "sh", text: "npm install tiny-state", type: "code" },
        { lang: "js", text: "const [count, setCount] = useState(0)", type: "code" },
      ])
    })

    it("book.md：frontmatter が無ければ最初の h1 をタイトルにし、h2 / h3 / h4 の見出しを深さつきで残す", () => {
      const { root, title } = parseMarkdown(readFixture("book.md"), { isMdx: false })

      expect(title).toBe("Borrowing Without Fear")
      expect(convertMdastToBlocks(root)).toEqual([
        { headingDepth: 1, text: "Borrowing Without Fear", type: "heading" },
        {
          text: "This chapter explains how a program can lend a value to a function without giving it away.",
          type: "paragraph",
        },
        { headingDepth: 2, text: "What Is Borrowing?", type: "heading" },
        {
          text: "A borrow is a temporary view of a value. The owner keeps the value, and the borrower must give it back before the owner changes it.",
          type: "paragraph",
        },
        { headingDepth: 3, text: "Shared and Exclusive Borrows", type: "heading" },
        {
          text: "Many readers can look at a value at the same time, but only one writer can change it.",
          type: "paragraph",
        },
        { headingDepth: 4, text: "A Small Example", type: "heading" },
        { text: "The compiler checks every borrow before the program runs.", type: "paragraph" },
        {
          lang: "rust",
          text: "let name = String::from(\"Ferris\");\nlet length = measure(&name);",
          type: "code",
        },
        { headingDepth: 2, text: "Common Mistakes", type: "heading" },
        {
          text: "Returning a borrow of a local value is a frequent mistake, because the value disappears when the function ends.",
          type: "paragraph",
        },
      ])
    })

    it.each([
      [".md", false],
      [".mdx", true],
    ])("components.md を %s として読む：MDX のコメントを消し、文章を包むコンポーネントは中身を残し、コード・図・演習とページの目次・まとめ（YouWillLearn・Recap）のコンポーネントは中身ごと捨てる", (_, isMdx) => {
      const { root, title } = parseMarkdown(readFixture("components.md"), { isMdx })

      expect(title).toBe("Sharing Data Between Screens")
      expect(convertMdastToBlocks(root)).toEqual([
        {
          text: "Screens often need the same piece of data. This page shows how to keep that data in one place and pass it down.",
          type: "paragraph",
        },
        { headingDepth: 2, text: "Lift the data up", type: "heading" },
        { text: "When two screens read the same value, move the value to their closest common parent.", type: "paragraph" },
        { lang: "jsx", text: "<Profile>{/* children go here */}</Profile>", type: "code" },
        { text: "Keep only one copy of each value. Two copies drift apart over time.", type: "paragraph" },
        { headingDepth: 4, text: "Why not copy the data?", type: "heading" },
        { text: "Copies look simple at first, but every update must reach both of them.", type: "paragraph" },
        {
          text: "Do not store a value that you can compute from other values. The text `{/* kept */}` in inline code stays.",
          type: "paragraph",
        },
      ])
    })

    it(".md の h1 の MDX のコメントはタイトルに残さない", () => {
      const { title } = parseMarkdown("# Getting Started {/*getting-started*/}\n\nBody text.\n", { isMdx: false })

      expect(title).toBe("Getting Started")
    })

    it(".md の複数行の MDX のコメント（コメントアウトした節）は中身ごと消す", () => {
      const source = "Before the comment.\n\n{/*\n## Old Section\n\nOld text.\n*/}\n\nAfter the comment.\n"

      expect(convertMdastToBlocks(parseMarkdown(source, { isMdx: false }).root)).toEqual([
        { text: "Before the comment.", type: "paragraph" },
        { text: "After the comment.", type: "paragraph" },
      ])
    })

    it(".md の引用・箇条書きの中のコンポーネントも同じ規則で扱う", () => {
      const source = [
        "> <Note>",
        "> Quoted note text.",
        "> </Note>",
        ">",
        "> <Sandpack>",
        ">",
        "> ```js",
        "> const quoted = true",
        "> ```",
        ">",
        "> </Sandpack>",
        "",
        "- Item text.",
        "",
        "  <Pitfall>",
        "  Item pitfall text.",
        "  </Pitfall>",
        "",
        "  <Diagram name=\"item\">",
        "  Diagram caption.",
        "  </Diagram>",
      ].join("\n")

      expect(convertMdastToBlocks(parseMarkdown(source, { isMdx: false }).root)).toEqual([
        { text: "Quoted note text.", type: "paragraph" },
        { text: "Item text.", type: "list_item" },
        { text: "Item pitfall text.", type: "paragraph" },
      ])
    })

    it.each([
      [".md", false],
      [".mdx", true],
    ])("%s の自己終了のコンポーネントも捨てた内容に数え、後ろにコードが続いても手前の「:」で終わる段落を落とす", (_, isMdx) => {
      const source = "Look at this:\n\n<Diagram name=\"copies\" />\n\n```js\nconst a = 1\n```\n"

      expect(convertMdastToBlocks(parseMarkdown(source, { isMdx }).root)).toEqual([{ lang: "js", text: "const a = 1", type: "code" }])
    })

    it("1 行の Hugo の図を除いた所とみなし、すぐ後の図を指す文を落とす", () => {
      const source = [
        "A cluster has a control plane and nodes.",
        "",
        "{{< figure src=\"/images/cluster.svg\" alt=\"The parts of a cluster\" caption=\"Figure 1\" >}}",
        "",
        "The diagram in Figure 1 shows one example. The real layout can vary.",
      ].join("\n")

      expect(convertMdastToBlocks(parseMarkdown(source, { isMdx: false }).root)).toEqual([
        { text: "A cluster has a control plane and nodes.", type: "paragraph" },
        { text: "The real layout can vary.", type: "paragraph" },
      ])
    })

    it("Hugo の mermaid の図の定義を、本文の段落とコードに入れない", () => {
      const source = "The autoscaler talks to two systems.\n\n{{< mermaid >}}\ngraph TD\n    na[Autoscaler]\n\n    na --> |reads Pods|k8s\n{{</ mermaid >}}\n\n### Implementations\n\nTwo autoscalers exist.\n"

      expect(convertMdastToBlocks(parseMarkdown(source, { isMdx: false }).root)).toEqual([
        { text: "The autoscaler talks to two systems.", type: "paragraph" },
        { headingDepth: 3, text: "Implementations", type: "heading" },
        { text: "Two autoscalers exist.", type: "paragraph" },
      ])
    })

    it.each([
      ["空行を挟まない", "{{< figure src=\"/images/cluster.svg\" >}}\nKeep this paragraph."],
      ["空行を挟む", "{{< figure src=\"/images/cluster.svg\" >}}\n\nKeep this paragraph."],
    ])("1 行の Hugo の図のすぐ下の本文を、%sときも残す", (_, source) => {
      expect(convertMdastToBlocks(parseMarkdown(source, { isMdx: false }).root)).toEqual([
        { text: "Keep this paragraph.", type: "paragraph" },
      ])
    })

    it("閉じの無い Hugo の mermaid の後ろの見出しと本文を残す", () => {
      const source = "{{< mermaid >}}\ngraph TD\n\n## Next\n\nKeep this paragraph.\n"

      expect(convertMdastToBlocks(parseMarkdown(source, { isMdx: false }).root)).toContainEqual({ text: "Keep this paragraph.", type: "paragraph" })
    })

    it("リンク先が Liquid のリンクは、リンクの文字だけを本文に残す", () => {
      const source = [
        "Raise the [`threads` setting]({% link docs/guide/settings.md %}#threads) when a query is slow.",
        "",
        "> Get the [JAR file](https://example.com/app/{{ site.app_version }}/app.jar) before you start.",
      ].join("\n")

      expect(convertMdastToBlocks(parseMarkdown(source, { isMdx: false }).root)).toEqual([
        { text: "Raise the `threads` setting when a query is slow.", type: "paragraph" },
        { text: "Get the JAR file before you start.", type: "quote" },
      ])
    })

    it("Liquid の変数・タグだけの段落と繰り返しの中身を落とし、highlight はコードにする", () => {
      const source = [
        "{{ site.data.snippets.linux_note }}",
        "",
        "Pick the runtime for your build.",
        "",
        "- `node` latest stable release",
        "- `lts/*` latest LTS release",
        "{% for vers in site.data.node_versions %}",
        "- `{{vers}}` latest {{vers}}.x release",
        "{% endfor %}",
        "",
        "{% highlight yaml %}",
        "addons:",
        "  hostname: short-name",
        "{% endhighlight %}",
      ].join("\n")

      expect(convertMdastToBlocks(parseMarkdown(source, { isMdx: false }).root)).toEqual([
        { text: "Pick the runtime for your build.", type: "paragraph" },
        { text: "`node` latest stable release", type: "list_item" },
        { text: "`lts/*` latest LTS release", type: "list_item" },
        { lang: "yaml", text: "addons:\n  hostname: short-name", type: "code" },
      ])
    })

    it("frontmatter の title が文字列でなければ最初の h1 をタイトルにする", () => {
      const { title } = parseMarkdown("---\ntitle: 42\n---\n\n## Second\n\n# First Heading\n", { isMdx: false })

      expect(title).toBe("First Heading")
    })

    it("TOML の frontmatter は本文にせず、タイトルは h1 から取る", () => {
      const { root, title } = parseMarkdown("+++\ntitle = \"Toml Title\"\n+++\n\n# Heading Title\n\nBody text.\n", { isMdx: false })

      expect(title).toBe("Heading Title")
      expect(convertMdastToBlocks(root)).toEqual([
        { headingDepth: 1, text: "Heading Title", type: "heading" },
        { text: "Body text.", type: "paragraph" },
      ])
    })

    it("frontmatter の title も h1 も無ければ null", () => {
      const { title } = parseMarkdown("## Only a Subheading\n\nBody text.\n", { isMdx: false })

      expect(title).toBeNull()
    })
  })

  describe("異常系", () => {
    it("壊れた .mdx は throw する", () => {
      const source = "# Title\n\n<Sandpack>\n\nThe component is never closed.\n"

      expect(() => parseMarkdown(source, { isMdx: true })).toThrow()
    })

    it("同じ内容でも .md として読めば throw しない", () => {
      const source = "# Title\n\n<Sandpack>\n\nThe component is never closed.\n"

      expect(() => parseMarkdown(source, { isMdx: false })).not.toThrow()
    })

    it(".md の閉じられていないコンポーネントはタグだけ無かったことにして中身を残し、対応する開始タグの無い終了タグは無視する", () => {
      const source = "<Sandpack>\n\nText after an unclosed tag.\n\n</Note>\n\nText after a stray closing tag.\n"

      expect(convertMdastToBlocks(parseMarkdown(source, { isMdx: false }).root)).toEqual([
        { text: "Text after an unclosed tag.", type: "paragraph" },
        { text: "Text after a stray closing tag.", type: "paragraph" },
      ])
    })

    it("壊れた YAML の frontmatter は throw せず、最初の h1 をタイトルにする", () => {
      const source = "---\ntitle: [this list is never closed\n---\n\n# Fallback Title\n\nBody text.\n"

      const { title } = parseMarkdown(source, { isMdx: false })

      expect(title).toBe("Fallback Title")
    })
  })
})
