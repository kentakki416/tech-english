import { convertMdastToBlocks } from "../../src/document/convert-mdast-to-blocks"
import { parseMarkdown } from "../../src/document/parse-markdown"

/**
 * Markdown（isMdx なら MDX）の文書を読み、本文のブロックの列に変換する
 */
const convertMarkdown = (source: string, isMdx = false) => convertMdastToBlocks(parseMarkdown(source, { isMdx }).root)

describe("convertMdastToBlocks", () => {
  describe("正常系", () => {
    it("インラインコードはバッククォートつきで残し、リンクはテキストだけ、強調は外す", () => {
      const blocks = convertMarkdown("Call `useState` from **the [hooks guide](https://example.com/hooks)** ~~today~~.\n")

      expect(blocks).toEqual([{ text: "Call `useState` from the hooks guide today.", type: "paragraph" }])
    })

    it.each([
      ["インラインコード", "Use the `{{ }}` syntax."],
      ["JSX の属性のインラインコード", "`style={{}}` is not a special syntax."],
      ["本文", "It is a {{ }} tag."],
    ])("文書が説明している空の波括弧は消さない（%s）", (_label, text) => {
      expect(convertMarkdown(text)).toEqual([{ text, type: "paragraph" }])
    })

    it("空白の無い Hugo のショートコードは `{{}}` を残さず、値の入った `{{ title }}` は変えない", () => {
      expect(convertMarkdown("{{<note>}} The kubelet only collects its containers. {{</note>}} Use {{ title }} here.")).toEqual([
        { text: "The kubelet only collects its containers. Use {{ title }} here.", type: "paragraph" },
      ])
    })

    it("Hugo のショートコードを消し、glossary_tooltip は text の語に置き換え、ショートコードだけの段落は捨てる", () => {
      const blocks = convertMarkdown([
        "{{< note >}}",
        "",
        "Create a {{< glossary_tooltip text=\"Pod\" term_id=\"pod\" >}} before you {{% tab name=\"apply\" %}} apply the file.",
        "",
        "{{< /note >}}",
      ].join("\n"))

      expect(blocks).toEqual([{ text: "Create a Pod before you apply the file.", type: "paragraph" }])
    })

    it("glossary_tooltip は引数の順序・改行によらず text に置き換え、text が無ければ term_id にする", () => {
      const blocks = convertMarkdown([
        "The {{< glossary_tooltip term_id=\"kube-scheduler\" text=\"scheduler\" >}} assigns Pods to",
        "{{< glossary_tooltip text=\"nodes\"",
        "term_id=\"node\" >}}, and the {{< glossary_tooltip term_id=\"kubelet\" >}} runs them.",
      ].join("\n"))

      expect(blocks).toEqual([{ text: "The scheduler assigns Pods to nodes, and the kubelet runs them.", type: "paragraph" }])
    })

    it.each([
      ["語にくっついた値", "If you need the images for a release (such as v{{< skew latestVersion >}}, the newest release), visit the download page."],
      ["文の途中の値", "The current version is {{< param \"version\" >}} for this page."],
      ["文の終わりの値", "The current version is {{< param \"version\" >}}."],
    ])("値を埋める Hugo のショートコードを文の中に持つ段落は、値が分からないので段落ごと落とす（%s）", (_, sentence) => {
      const blocks = convertMarkdown(`{{< note >}}\n${sentence}\n{{< /note >}}\n\nThe next paragraph stays.\n`)

      expect(blocks).toEqual([{ text: "The next paragraph stays.", type: "paragraph" }])
    })

    it("箇条書きの項目の中の、値を埋めるショートコードを持つ段落も落とす", () => {
      const blocks = convertMarkdown("- The kubelet pulls the image.\n\n  The default is v{{< skew currentVersion >}} here.\n")

      expect(blocks).toEqual([{ text: "The kubelet pulls the image.", type: "list_item" }])
    })

    it("値を埋めるショートコードを持つ項目の先頭の段落は、項目の見出しにせずに落とす", () => {
      const blocks = convertMarkdown("- The latest version is v{{< skew latestVersion >}}\n\n  Upgrade one minor version at a time.\n")

      expect(blocks).toEqual([{ text: "Upgrade one minor version at a time.", type: "list_item" }])
    })

    it.each([
      ["段落の頭の feature-state", "{{< feature-state for_k8s_version=\"v1.30\" state=\"beta\" >}}\nThe kubelet can pull images in parallel.", "The kubelet can pull images in parallel."],
      ["文の中の glossary_tooltip", "Create a {{< glossary_tooltip text=\"Pod\" term_id=\"pod\" >}} first.", "Create a Pod first."],
      ["同じ段落に閉じのある囲み", "The kubelet runs. {{< hint >}} Check the logs. {{< /hint >}}", "The kubelet runs. Check the logs."],
    ])("%sは値を埋めるショートコードとみなさない", (_, source, expected) => {
      expect(convertMarkdown(source)).toEqual([{ text: expected, type: "paragraph" }])
    })

    it("Kramdown の属性の並びを、属性だけの行・行の末尾・インラインコードの直後から消し、属性だけの段落は捨てる", () => {
      const blocks = convertMarkdown([
        "```yaml",
        "language: ruby",
        "```",
        "{: data-file=\".travis.yml\"}",
        "",
        "The spill folder is `⟨name⟩.tmp`{:.language-sql .highlight} by default.",
        "",
        "- Ruby, Go, and Python are supported",
        "{: .toc-list}",
        "",
        "> Logs are kept for a week.",
        "{: .beta }",
        "",
        "![Web client](/images/web.png){:.app}{:.official}",
        "",
        "The official client runs in the browser.",
      ].join("\n"))

      expect(blocks).toEqual([
        { lang: "yaml", text: "language: ruby", type: "code" },
        { text: "The spill folder is `⟨name⟩.tmp` by default.", type: "paragraph" },
        { text: "Ruby, Go, and Python are supported", type: "list_item" },
        { text: "Logs are kept for a week.", type: "quote" },
        { text: "The official client runs in the browser.", type: "paragraph" },
      ])
    })

    it.each([
      ["インラインコードの中の属性", "Add `{: .note}` under a paragraph to style it."],
      ["インラインコードの中の書式の指定", "The `{:02d}` format pads a number with zeros."],
      ["本文の Elixir のタプル", "The call returns {:ok, value} when it works."],
      ["本文の小数の書式の指定", "Use {:.2f} to round the value."],
    ])("%sは Kramdown の属性の並びとみなさない", (_label, text) => {
      expect(convertMarkdown(text)).toEqual([{ text, type: "paragraph" }])
    })

    it("Liquid のタグを文の中に持つ段落は、タグが作る文が分からないので段落ごと落とす", () => {
      const blocks = convertMarkdown([
        "Report problems in the tracker and cc {% for m in page.maintainers %}<a href=\"https://example.com/{{m}}\">@{{m}}</a> {% endfor %}.",
        "",
        "The next paragraph stays.",
      ].join("\n"))

      expect(blocks).toEqual([{ text: "The next paragraph stays.", type: "paragraph" }])
    })

    it("インラインコードの中の Liquid のタグは、段落を落とす理由にしない", () => {
      const text = "Write `{% include note.html %}` to reuse a note."

      expect(convertMarkdown(text)).toEqual([{ text, type: "paragraph" }])
    })

    it.each([
      ["Tip", "> Tip To see the plan, run the query with `EXPLAIN`.", "Tip: To see the plan, run the query with `EXPLAIN`."],
      ["インラインコードが続く Warning", "> Warning `VACUUM` does not free the space.", "Warning: `VACUUM` does not free the space."],
      ["Bestpractice", "> Bestpractice Avoid storing numbers as strings.", "Best practice: Avoid storing numbers as strings."],
      ["後ろに段落が続く強調の Note", "> **Note**\n>\n> The type system exists only while you write code.", "Note: The type system exists only while you write code."],
      ["BETA", "> BETA Custom builds are a beta feature.", "BETA: Custom builds are a beta feature."],
    ])("引用の頭の注意書きの語の後ろに「:」を足す（%s）", (_label, source, text) => {
      expect(convertMarkdown(source)).toEqual([{ text, type: "quote" }])
    })

    it.each([
      ["文の一部の Note that", "> Note that the cache is cleared on each deploy.", { text: "Note that the cache is cleared on each deploy.", type: "quote" }],
      ["動詞の Note", "> Note the `set -e` at the top of the script.", { text: "Note the `set -e` at the top of the script.", type: "quote" }],
      ["「:」のある語", "> Tip: Keep the cache small.", { text: "Tip: Keep the cache small.", type: "quote" }],
      ["引用でない段落", "Warning The file is large.", { text: "Warning The file is large.", type: "paragraph" }],
    ])("%s は注意書きの語とみなさない", (_label, source, block) => {
      expect(convertMarkdown(source)).toEqual([block])
    })

    it("GitHub の注記マーカー（[!NOTE]）を消して quote にする", () => {
      const blocks = convertMarkdown("> [!NOTE]\n> Use the **latest** version.\n")

      expect(blocks).toEqual([{ text: "Use the latest version.", type: "quote" }])
    })

    it("引用の中の段落はつないで 1 つの quote にし、段落以外の子は再帰で変換する", () => {
      const blocks = convertMarkdown("> First line.\n>\n> Second line.\n>\n> - quoted item\n")

      expect(blocks).toEqual([
        { text: "First line. Second line.", type: "quote" },
        { text: "quoted item", type: "list_item" },
      ])
    })

    it("箇条書きの入れ子は 1 段に平坦化し、項目の中のコードは code ブロックにする", () => {
      const blocks = convertMarkdown([
        "- Parent item",
        "  - Child item",
        "    - Grandchild item",
        "- Item with code",
        "",
        "  ```bash",
        "  make build",
        "  ```",
        "",
        "  Text after the code.",
      ].join("\n"))

      expect(blocks).toEqual([
        { text: "Parent item", type: "list_item" },
        { text: "Child item", type: "list_item" },
        { text: "Grandchild item", type: "list_item" },
        { text: "Item with code", type: "list_item" },
        { lang: "bash", text: "make build", type: "code" },
        { text: "Text after the code.", type: "list_item" },
      ])
    })

    it("箇条書きの項目の先頭の短い段落の後ろに段落が続けば、項目の見出しのブロックに分ける", () => {
      const blocks = convertMarkdown([
        "The guide has three parts:",
        "",
        "- **The Basics**",
        "",
        "  This part explains the core ideas.",
        "",
        "  It also covers the common errors.",
        "",
        "- [Test Runner](https://runner.example.dev/)",
        "",
        "  The runner shares the build config.",
        "",
        "1. Whitebox: Unit Tests",
        "",
        "   These tests know the inner details.",
      ].join("\n"))

      expect(blocks).toEqual([
        { text: "The guide has three parts:", type: "paragraph" },
        { isListItemLabel: true, text: "The Basics", type: "heading" },
        { text: "This part explains the core ideas. It also covers the common errors.", type: "list_item" },
        { isListItemLabel: true, text: "Test Runner", type: "heading" },
        { text: "The runner shares the build config.", type: "list_item" },
        { isListItemLabel: true, text: "Whitebox: Unit Tests", type: "heading" },
        { text: "These tests know the inner details.", type: "list_item" },
      ])
    })

    it.each([
      ["文で終わる段落", "- The first step is done.\n\n  Then run the second step."],
      ["後ろが入れ子の箇条書き", "- Use a public registry\n  - No setup is needed."],
      ["英単語が上限を超える段落", "- One two three four five six seven eight nine\n\n  Then run the second step."],
      ["段落が 1 つだけの項目", "- Use a public registry"],
    ])("箇条書きの項目の先頭が%sなら、見出しに分けない", (_, source) => {
      const blocks = convertMarkdown(source)

      expect(blocks.every(({ type }) => type === "list_item")).toBe(true)
    })

    it("次の同じか上の階層の見出しまでに中身の無い見出しを落とし、下の階層の見出しに中身があれば残す", () => {
      const blocks = convertMarkdown([
        "## Sponsors",
        "",
        "### Gold Sponsors",
        "",
        "![first logo](/first.png)",
        "",
        "### Silver Sponsors",
        "",
        "<img src=\"/second.png\">",
        "",
        "## Settings",
        "",
        "### Providers",
        "",
        "A provider records the traces.",
        "",
        "### Exporters",
      ].join("\n"))

      expect(blocks).toEqual([
        { headingDepth: 2, text: "Settings", type: "heading" },
        { headingDepth: 3, text: "Providers", type: "heading" },
        { text: "A provider records the traces.", type: "paragraph" },
      ])
    })

    it("ショートコードを消して空になった節の見出しを落とす", () => {
      const blocks = convertMarkdown([
        "### api-server",
        "",
        "{{< glossary_definition term_id=\"api-server\" length=\"all\" >}}",
        "",
        "### scheduler",
        "",
        "The scheduler picks a node for each Pod.",
      ].join("\n"))

      expect(blocks).toEqual([
        { headingDepth: 3, text: "scheduler", type: "heading" },
        { text: "The scheduler picks a node for each Pod.", type: "paragraph" },
      ])
    })

    it("除いた図のすぐ前の段落の最後の文と、すぐ後の段落の最初の文が図を指せば、その文だけを落とす", () => {
      const blocks = convertMarkdown([
        "Each layer stores only the changes. The layers form a stack. The diagram below shows the stack.",
        "",
        "![layers](/layers.png)",
        "",
        "In the diagram above, the top layer is writable. The lower layers are read-only.",
      ].join("\n"))

      expect(blocks).toEqual([
        { text: "Each layer stores only the changes. The layers form a stack.", type: "paragraph" },
        { text: "The lower layers are read-only.", type: "paragraph" },
      ])
    })

    it("除いた動く例を指す 1 文の段落は段落ごと落とす", () => {
      const blocks = convertMarkdown([
        "The counter does not update (you can try it!).",
        "",
        "<Sandpack>",
        "",
        "```js",
        "let count = 0",
        "```",
        "",
        "</Sandpack>",
        "",
        "Here is why it fails.",
      ].join("\n"), true)

      expect(blocks).toEqual([])
    })

    it("除いた図のすぐ後の段落が 3 文以上なら、最初の文が図を指しても落とさない", () => {
      const after = "In this example, the list has no keys. Instead, it uses the index. That works for static lists."
      const blocks = convertMarkdown(`The list renders three rows.\n\n<Sandpack>\n\n\`\`\`js\nconst rows = []\n\`\`\`\n\n</Sandpack>\n\n${after}\n`, true)

      expect(blocks).toEqual([
        { text: "The list renders three rows.", type: "paragraph" },
        { text: after, type: "paragraph" },
      ])
    })

    it.each([
      ["除いた所に接していない文", "The table below lists the ports. Each port is open.\n\nThe server listens on them.\n\n![ports](/ports.png)\n\nNext text."],
      ["指す語の無い文", "The server listens on two ports.\n\n![ports](/ports.png)\n\nFor example, the API uses port 8080."],
    ])("%sは落とさない", (_, source) => {
      const texts = convertMarkdown(source).map(({ text }) => text)

      expect(texts).toEqual(source.split("\n\n").filter((paragraph) => !paragraph.startsWith("![")))
    })

    it.each([
      ["動詞の「figure out」", "The browser parses `A` before it can figure out that it also needs `C`.\n\n![chunks](/chunks.png)\n\nThis results in an extra roundtrip."],
      ["木の下を表す「below it」", "Context lets a parent share data with any component in the tree below it.\n\n![tree](/tree.png)\n\nEach heading reads the value."],
      ["木の上を表す「above them」", "The tree has many levels.\n\n![tree](/tree.png)\n\nThe components use the nearest provider above them."],
      ["数の大小の「above 10 MB」", "The server rejects requests above 10 MB.\n\n![limits](/limits.png)\n\nSmaller requests pass."],
    ])("%sは図を指す語とみなさず、除いた図に接していても文を落とさない", (_, source) => {
      const texts = convertMarkdown(source).map(({ text }) => text)

      expect(texts).toEqual(source.split("\n\n").filter((paragraph) => !paragraph.startsWith("![")))
    })

    it("除いた図の間の段落は、末尾の図を指す文を落とす前の文の数で、先頭の文を落とすかを決める", () => {
      const blocks = convertMarkdown("![before](/before.png)\n\nIn this example, the list has no keys. Instead, it uses the index. The diagram below shows the result.\n\n![after](/after.png)\n")

      expect(blocks).toEqual([{ text: "In this example, the list has no keys. Instead, it uses the index.", type: "paragraph" }])
    })

    it("リンクだけの段落・項目と、ラベルと「:」の後ろがリンクだけの段落を落とし、導入だけの「:」の段落と空になった見出しも落とす", () => {
      const blocks = convertMarkdown([
        "# Toolkit",
        "",
        "**Docs**: [https://toolkit.example.dev](https://toolkit.example.dev)",
        "",
        "The toolkit builds small services.",
        "",
        "https://toolkit.example.dev/start",
        "",
        "See also:",
        "",
        "- [Install guide](/install)",
        "- [FAQ](/faq), [Contact](/contact)",
        "",
        "## Related pages",
        "",
        "- [Deploy guide](/deploy)",
      ].join("\n"))

      expect(blocks).toEqual([
        { headingDepth: 1, text: "Toolkit", type: "heading" },
        { text: "The toolkit builds small services.", type: "paragraph" },
      ])
    })

    it("リンクのほかに語が残る段落・項目は残す", () => {
      const blocks = convertMarkdown("Read the [install guide](/install) first.\n\n- [Parser](/parser) for the input data.\n")

      expect(blocks).toEqual([
        { text: "Read the install guide first.", type: "paragraph" },
        { text: "Parser for the input data.", type: "list_item" },
      ])
    })

    it("文をまるごとリンクにして文の終わりの記号で終わる項目は残し、ラベルの後ろのリンクは文の終わりの記号があっても落とす", () => {
      const blocks = convertMarkdown("- Restrict access to the store.\n- [Consider using an external secret store](/store).\n\nDocs: [Secret store](/store).\n")

      expect(blocks).toEqual([
        { text: "Restrict access to the store.", type: "list_item" },
        { text: "Consider using an external secret store.", type: "list_item" },
      ])
    })

    it("リンクでない項目のある一覧では、リンクだけの項目も一覧の中身として残す", () => {
      const blocks = convertMarkdown("- Warnings for common errors\n- [Reactivity debugging hooks](/hooks)\n- Devtools integration\n")

      expect(blocks).toEqual([
        { text: "Warnings for common errors", type: "list_item" },
        { text: "Reactivity debugging hooks", type: "list_item" },
        { text: "Devtools integration", type: "list_item" },
      ])
    })

    it("文字がインラインコードのリンクだけの項目は、名前の一覧の中身として残す", () => {
      const blocks = convertMarkdown("- [`extends`](https://example.com/tsconfig#extends)\n- [`jsx`](https://example.com/tsconfig#jsx)\n")

      expect(blocks).toEqual([
        { text: "`extends`", type: "list_item" },
        { text: "`jsx`", type: "list_item" },
      ])
    })

    it("強調で包んだ、文字がインラインコードのリンクだけの項目も残す", () => {
      const blocks = convertMarkdown("- **[`extends`](https://example.com/tsconfig#extends)**\n- [**`jsx`**](https://example.com/tsconfig#jsx)\n")

      expect(blocks).toEqual([
        { text: "`extends`", type: "list_item" },
        { text: "`jsx`", type: "list_item" },
      ])
    })

    it("リンクの文字の後ろにコードを持つ項目は、リンクだけの項目とみなさない", () => {
      const blocks = convertMarkdown("- [Run the build](/build)\n\n  ```sh\n  npm run build\n  ```\n")

      expect(blocks).toEqual([
        { text: "Run the build", type: "list_item" },
        { lang: "sh", text: "npm run build", type: "code" },
      ])
    })

    it("項目の見出しの後ろが画像だけなら見出しを出さず、一覧の外の段落を見出しの中身にしない", () => {
      const blocks = convertMarkdown("- **Architecture**\n\n  ![diagram](/diagram.png)\n\nThe control plane manages the cluster.\n")

      expect(blocks).toEqual([{ text: "The control plane manages the cluster.", type: "paragraph" }])
    })

    it("言語が mermaid のコードは図として除き、手前の「:」で終わる段落も落とす", () => {
      const blocks = convertMarkdown("Each role depends on the one before it, as follows:\n\n```mermaid\ngraph TB\nuser --> admin\n```\n\nThe admin role has every permission.\n")

      expect(blocks).toEqual([{ text: "The admin role has every permission.", type: "paragraph" }])
    })

    it("lang の無いコードは lang の key を持たず、空のコードは捨てる", () => {
      const blocks = convertMarkdown("```\nplain text\n```\n\n```js\n```\n")

      expect(blocks).toStrictEqual([{ text: "plain text", type: "code" }])
    })

    it("表・画像だけの段落・HTML・区切り線・脚注の定義を捨て、インラインの HTML はテキストだけ残す", () => {
      const blocks = convertMarkdown([
        "<div align=\"center\">Banner</div>",
        "",
        "![logo](/logo.png)",
        "",
        "| a | b |",
        "| --- | --- |",
        "| 1 | 2 |",
        "",
        "---",
        "",
        "Press <kbd>Ctrl</kbd> to continue.[^1]",
        "",
        "[^1]: A footnote.",
      ].join("\n"))

      expect(blocks).toEqual([{ text: "Press Ctrl to continue.", type: "paragraph" }])
    })

    it("改行は空白にし、空白の連続は 1 つにする", () => {
      const blocks = convertMarkdown("First   line  \nsecond line\nthird line\n")

      expect(blocks).toEqual([{ text: "First line second line third line", type: "paragraph" }])
    })

    it("MDX のインラインの JSX は子のテキストを残し、式は捨てる", () => {
      const blocks = convertMarkdown("Press <Kbd>Enter</Kbd> to save {props.name} now.\n", true)

      expect(blocks).toEqual([{ text: "Press Enter to save now.", type: "paragraph" }])
    })

    it("「:」で終わる 1 文の段落は、後ろの <Sandpack> を捨てたら段落ごと落とす", () => {
      const blocks = convertMarkdown([
        "Here is the result:",
        "",
        "<Sandpack>",
        "",
        "```js",
        "const a = 1",
        "```",
        "",
        "</Sandpack>",
        "",
        "Next paragraph.",
      ].join("\n"), true)

      expect(blocks).toEqual([{ text: "Next paragraph.", type: "paragraph" }])
    })

    it.each([
      ["表", "| a | b |\n| --- | --- |\n| 1 | 2 |"],
      ["画像だけの段落", "![diagram](/diagram.png)"],
      ["HTML", "<div>Banner</div>"],
      ["リンクで包んだ画像の段落", "[![diagram](/diagram.png)](/diagram.png)"],
    ])("「:」で終わる段落の後ろの%sを捨てたら、その後ろにコードが続いても段落を落とす", (_, dropped) => {
      const blocks = convertMarkdown(`For example:\n\n${dropped}\n\n\`\`\`sh\nnpm test\n\`\`\`\n`)

      expect(blocks).toEqual([{ lang: "sh", text: "npm test", type: "code" }])
    })

    it.each([
      ["段落", "Next."],
      ["見出し", "## Next"],
      ["取り込みの記法（消した後に何も残らない）", "{* ../../src/app.py hl[3] *}"],
    ])("「:」で終わる段落の後ろが%sなら、その段落を落とす", (_, next) => {
      const blocks = convertMarkdown(`Create a file named \`app.py\`:\n\n${next}\n\nThe server starts quickly.\n`)

      expect(blocks.map(({ text }) => text)).not.toEqual(expect.arrayContaining([expect.stringContaining("Create a file named")]))
      expect(blocks[blocks.length - 1]).toEqual({ text: "The server starts quickly.", type: "paragraph" })
    })

    it("「:」で終わる段落が複数の文なら、最後の文だけを落とす", () => {
      const blocks = convertMarkdown("The tool reads the config first. Then it prints the result:\n\n![output](/output.png)\n")

      expect(blocks).toEqual([{ text: "The tool reads the config first.", type: "paragraph" }])
    })

    it("略語（e.g.・i.e.）の後ろでは文を区切らず、最後の文をまるごと落とす", () => {
      const blocks = convertMarkdown("The tool reads the config first. Use a bundler (e.g. Vite) or a runner (i.e. Vitest) like this:\n\n![output](/output.png)\n")

      expect(blocks).toEqual([{ text: "The tool reads the config first.", type: "paragraph" }])
    })

    it("文書の最後の「:」で終わる段落は落とす", () => {
      expect(convertMarkdown("Keep this sentence.\n\nRun this command:\n")).toEqual([{ text: "Keep this sentence.", type: "paragraph" }])
    })

    it("「:」で終わる文に指す語が無く数語の断片でもなければ、取り込みの記法を消した後も「:」を「.」にして残し、節の見出しも残る", () => {
      const blocks = convertMarkdown([
        "## Import `BaseModel`",
        "",
        "First, you need to import `BaseModel` from `pydantic`:",
        "",
        "{* ../../docs_src/body/tutorial001.py hl[4] *}",
        "",
        "## Create your data model",
        "",
        "Then you declare your data model as a class that inherits from `BaseModel`.",
      ].join("\n"))

      expect(blocks).toEqual([
        { headingDepth: 2, text: "Import `BaseModel`", type: "heading" },
        { text: "First, you need to import `BaseModel` from `pydantic`.", type: "paragraph" },
        { headingDepth: 2, text: "Create your data model", type: "heading" },
        { text: "Then you declare your data model as a class that inherits from `BaseModel`.", type: "paragraph" },
      ])
    })

    it("「:」で終わる文に指す語が無ければ、後ろの <Sandpack> を捨てても「:」を「.」にして残す", () => {
      const sentence = "In React, it's done by calling `createRoot` with the target DOM node, and then calling its `render` method with your component"
      const blocks = convertMarkdown(`${sentence}:\n\n<Sandpack>\n\n\`\`\`js\nconst root = createRoot(node)\n\`\`\`\n\n</Sandpack>\n`, true)

      expect(blocks).toEqual([{ text: `${sentence}.`, type: "paragraph" }])
    })

    it.each([
      ["前置詞・like", "You will see a simple page like:"],
      ["be 動詞", "In summary, the current supported Vite versions are:"],
      ["目的語の無い動詞", "Then you trigger the autocomplete with `Ctrl+Space` and you see:"],
      ["example", "An example from the official Pydantic docs:"],
    ])("「:」の直前で文が切れている・例を指す「:」で終わる文（%s）は、後ろに続くものが無ければ落とす", (_, sentence) => {
      const blocks = convertMarkdown(`Open the page in your browser. ${sentence}\n\n![page](/page.png)\n`)

      expect(blocks).toEqual([{ text: "Open the page in your browser.", type: "paragraph" }])
    })

    it("インラインコードの中の「.」では文を区切らず、「:」で終わる最後の文だけを落とす", () => {
      const blocks = convertMarkdown("The tool writes to stdout. Run `printf 'Hello. World.'` as follows:\n\n## Next\n\nMore text.\n")

      expect(blocks[0]).toEqual({ text: "The tool writes to stdout.", type: "paragraph" })
    })

    it("箇条書きの項目は、「:」の直前で文が切れていれば落とし、そうでなければ「:」を「.」にする", () => {
      const blocks = convertMarkdown("- Learn about scheduling of Pods that use volumes in:\n\nThe scheduler picks a node.\n\n- Read the scheduler configuration reference:\n\nNext paragraph.\n")

      expect(blocks).toEqual([
        { text: "The scheduler picks a node.", type: "paragraph" },
        { text: "Read the scheduler configuration reference.", type: "list_item" },
        { text: "Next paragraph.", type: "paragraph" },
      ])
    })

    it("複数の文の段落の最後の「:」で終わる文に指す語が無ければ、後ろが見出しでも「:」を「.」にして残す", () => {
      const source = "Show the time in a label. When the user presses \"Start\", you'll use `setInterval` in order to update the time every 10 milliseconds:"
      const blocks = convertMarkdown(`${source}\n\n## Next steps\n\nRead the guide.\n`)

      expect(blocks[0]).toEqual({ text: source.replace(/:$/, "."), type: "paragraph" })
    })

    it("末尾の絵文字のショートコードの「:」は変えない", () => {
      expect(convertMarkdown("Happy hacking :rocket:\n")).toEqual([{ text: "Happy hacking :rocket:", type: "paragraph" }])
    })

    it.each([
      ["コード", "```sh\nnpm install\n```"],
      ["箇条書き", "* one"],
      ["引用", "> quoted"],
      ["ショートコードだけの段落とコード", "{{< tabs >}}\n\n```yaml\nkind: Pod\n```"],
      ["区切り線とコード", "---\n\n```yaml\nkind: Pod\n```"],
      ["HTML のコメントとコード", "<!-- generated -->\n\n```yaml\nkind: Pod\n```"],
      ["囲みのタグだけの HTML とコード", "<div class=\"tabs\">\n\n```yaml\nkind: Pod\n```\n\n</div>"],
    ])("「:」で終わる段落の後ろに%sが続けば「:」のまま", (_, next) => {
      const blocks = convertMarkdown(`Apply the manifest:\n\n${next}\n`)

      expect(blocks[0]).toEqual({ text: "Apply the manifest:", type: "paragraph" })
    })

    it("「:」で終わる段落の後ろに、箇条書きが続く「:」で終わる段落があれば、どちらも残す", () => {
      const blocks = convertMarkdown("The full install adds these packages:\n\nUsed by the parser:\n\n* a validator\n")

      expect(blocks).toEqual([
        { text: "The full install adds these packages:", type: "paragraph" },
        { text: "Used by the parser:", type: "paragraph" },
        { text: "a validator", type: "list_item" },
      ])
    })

    it("定義の一覧（term の次の行の「: definition」）は「term: definition」の箇条書きの項目にし、手前の「:」で終わる段落を残す", () => {
      const blocks = convertMarkdown([
        "The policy takes one of these values:",
        "",
        "`IfMissing`",
        ": the file is fetched only when it is missing.",
        "",
        "Every time",
        ": the file is fetched on each start.",
      ].join("\n"))

      expect(blocks).toEqual([
        { text: "The policy takes one of these values:", type: "paragraph" },
        { text: "`IfMissing`: the file is fetched only when it is missing.", type: "list_item" },
        { text: "Every time: the file is fetched on each start.", type: "list_item" },
      ])
    })

    it("<Note> の中の「:」で終わる段落も、後ろの <Sandpack> を捨てたら落とす", () => {
      const blocks = convertMarkdown([
        "<Note>",
        "",
        "Keep this sentence.",
        "",
        "Try this:",
        "",
        "<Sandpack>",
        "",
        "```js",
        "const a = 1",
        "```",
        "",
        "</Sandpack>",
        "",
        "</Note>",
      ].join("\n"), true)

      expect(blocks).toEqual([{ text: "Keep this sentence.", type: "paragraph" }])
    })

    it("箇条書きの項目の末尾の「:」は、後ろに続くブロックが無ければ項目を残して「.」にし、末尾が「:」でない段落は変えない", () => {
      const blocks = convertMarkdown([
        "* Document it in the schema:",
        "",
        "<Sandpack>",
        "",
        "```js",
        "const a = 1",
        "```",
        "",
        "</Sandpack>",
        "",
        "The counter starts at zero.",
        "",
        "<Sandpack>",
        "",
        "```js",
        "const a = 1",
        "```",
        "",
        "</Sandpack>",
      ].join("\n"), true)

      expect(blocks).toEqual([
        { text: "Document it in the schema.", type: "list_item" },
        { text: "The counter starts at zero.", type: "paragraph" },
      ])
    })

    it("箇条書きの項目の末尾の「:」は、入れ子の項目が続けば「:」のまま", () => {
      const blocks = convertMarkdown("* The map holds:\n  * a name\n  * a price\n")

      expect(blocks[0]).toEqual({ text: "The map holds:", type: "list_item" })
    })
  })

  describe("異常系", () => {
    it("空の文書は空配列", () => {
      expect(convertMarkdown("")).toEqual([])
    })
  })
})
