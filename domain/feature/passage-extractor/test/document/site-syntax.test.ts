import { removeSiteSyntax } from "../../src/document/site-syntax"

describe("removeSiteSyntax", () => {
  describe("正常系", () => {
    it.each([
      ["VitePress", "::: tip NOTE\nBody text.\n:::\n"],
      ["Docusaurus", ":::note\n\nBody text.\n\n:::\n"],
      ["Starlight のラベル", ":::note[TypeScript users]\nBody text.\n:::\n"],
      ["MyST", ":::{note}\nBody text.\n:::\n"],
      ["入れ子", "::::tabs\nBody text.\n::::\n"],
      ["インデント", "  :::note\n  Body text.\n  :::\n"],
      ["PyMdown", "/// note\nBody text.\n///\n"],
      ["PyMdown のタブ", "//// tab | Python\nBody text.\n////\n"],
      ["Nuxt の MDC", "::tip\nBody text.\n::\n"],
      ["Nuxt の MDC の属性", "::note{to=\"/docs\"}\nBody text.\n::\n"],
    ])("%s の囲みの行を消し、本文を残す", (_label, source) => {
      expect(removeSiteSyntax(source).trim()).toBe("Body text.")
    })

    it("Hugo の mermaid の図を、言語が mermaid のコードブロックにする", () => {
      const source = "Before.\n\n{{< mermaid >}}\ngraph TD\n    a[App] --> |calls|b[API]\n{{</ mermaid >}}\n\nAfter."

      expect(removeSiteSyntax(source)).toBe("Before.\n\n```mermaid\ngraph TD\n    a[App] --> |calls|b[API]\n```\n\nAfter.")
    })

    it.each([
      ["FastAPI の取り込み", "{* ../../docs_src/app/tutorial001.py hl[1,6:11] *}"],
      ["MkDocs の取り込み", "{!> ../../docs_src/app.py !}"],
      ["VitePress の目次", "[[TOC]]"],
      ["Nuxt の行内の部品", ":read-more{title=\"Nuxt rendering modes\" to=\"/docs/guide/concepts/rendering\"}"],
      ["見出しから離れたアンカー", "{ #stream }"],
    ])("%s の行を消す", (_label, line) => {
      expect(removeSiteSyntax(`Before.\n\n${line}\n\nAfter.`)).toBe("Before.\n\n\nAfter.")
    })

    it.each([
      ["バッククォート", "```text\n:::note\n{* file *}\n```"],
      ["チルダ", "~~~text\n:::note\n~~~"],
      ["閉じの長いフェンス", "````md\n```\n:::note\n```\n````"],
    ])("%s のコードブロックの中は消さない", (_label, source) => {
      expect(removeSiteSyntax(source)).toBe(source)
    })

    it.each([
      ["空白なし", "## Why Composition API? {#why-composition-api}", "## Why Composition API?"],
      ["空白あり", "# Concurrency and Burgers { #concurrency-and-burgers }", "# Concurrency and Burgers"],
      ["末尾の空白", "### Title {#title}  ", "### Title"],
      ["インデント", " ### group.instance.id {#group-instance-id}", " ### group.instance.id"],
      ["BOM", "\uFEFF# Plugins {#plugins}", "\uFEFF# Plugins"],
      ["Nuxt のバッジ", "## definePageMeta :badge[v4.4]{color=\"info\" variant=\"subtle\"}", "## definePageMeta"],
      ["ドットを含む", "# Vue.js Privacy Policy {#vue.js-privacy-policy}", "# Vue.js Privacy Policy"],
      ["英数字以外の記号を含む", "#### Web Accessibility Initiative (WAI-ARIA) {#web-accessibility-initiative-–-aria}", "#### Web Accessibility Initiative (WAI-ARIA)"],
    ])("見出しのアンカーを消す（%s）", (_label, line, expected) => {
      expect(removeSiteSyntax(line)).toBe(expected)
    })

    it.each([
      ["見出しでない行", "Use {#id} to link."],
      ["アンカーでない波括弧", "## Using {name} in templates"],
      ["文中のアンカー", "## Title {#id} continues"],
    ])("%s は変えない", (_label, line) => {
      expect(removeSiteSyntax(line)).toBe(line)
    })

    it("コードブロックの中の見出しのアンカーは消さない", () => {
      const source = "```md\n## Title {#id}\n```"

      expect(removeSiteSyntax(source)).toBe(source)
    })

    it("名前のある MDC の YAML の属性を閉じの --- まで消す", () => {
      expect(removeSiteSyntax("::card\n---\ntitle: Nuxt Vercel ISR\nto: https://example.com\n---\nBody text.\n::")).toBe("Body text.")
    })

    it("閉じの :: の後の区切り線は属性として扱わない", () => {
      expect(removeSiteSyntax("::\n---\nAfter.")).toBe("---\nAfter.")
    })

    it("空白の無い Hugo のショートコードの開始に空白を入れる", () => {
      expect(removeSiteSyntax("{{<note>}} Body. {{</note>}}")).toBe("{{< note>}} Body. {{< /note>}}")
    })

    it("MDX のコメントの閉じを含む行は消さない", () => {
      const source = "{/* :::note\nHidden.\n::: */}"

      expect(removeSiteSyntax(source)).toBe(source)
    })

    it("コードブロックの後の記法は消す", () => {
      expect(removeSiteSyntax("```\ncode\n```\n:::note\nBody.\n:::")).toBe("```\ncode\n```\nBody.")
    })

    it.each([
      ["link のタグ", "Raise the [`threads` setting]({% link docs/guide/settings.md %}#threads) first.", "Raise the [`threads` setting]() first."],
      ["post_url のタグ", "Read [the release notes]({% post_url 2024-01-01-release %}).", "Read [the release notes]()."],
      ["% の前に空白のあるタグ", "An [unnamed record]({ % link docs/records.md %}#rows) is flat.", "An [unnamed record]() is flat."],
      ["URL の中の変数", "Get the [JAR file](https://example.com/app/{{ site.app_version }}/app-{{ site.app_version }}.jar).", "Get the [JAR file]()."],
      ["画像", "![Build graph]({% link images/graph.png %})", "![Build graph]()"],
      ["1 行に 2 つ", "Use [reads]({% link a.md %}) or [writes]({% link b.md %}).", "Use [reads]() or [writes]()."],
    ])("リンク先が Liquid のリンクは、リンク先を空にする（%s）", (_label, line, expected) => {
      expect(removeSiteSyntax(line)).toBe(expected)
    })

    it.each([
      ["インラインコードの中", "Write `[text]({% link docs/a.md %})` to link a page."],
      ["Hugo のショートコード", "See [Pods]({{< ref \"docs/pods\" >}}) first."],
      ["Liquid でないリンク先", "Call [the endpoint](https://example.com/users/{id}) first."],
    ])("%s のリンク先は変えない", (_label, line) => {
      expect(removeSiteSyntax(line)).toBe(line)
    })

    it("コードブロックの中の Liquid のリンク先は変えない", () => {
      const source = "```md\n[text]({% link docs/a.md %})\n```"

      expect(removeSiteSyntax(source)).toBe(source)
    })

    it.each([
      ["変数", "{{ site.data.snippets.linux_note }}"],
      ["取り込み", "{% include deployments.html %}"],
      ["条件の始まり", "{% if site.data.versions.size > 0 %}"],
      ["空白の制御つきの終わり", "{%- endif -%}"],
      ["1 行に 2 つ", "{% endif %} {% endfor %}"],
    ])("Liquid のタグか変数だけの行を消す（%s）", (_label, line) => {
      expect(removeSiteSyntax(`Before.\n\n${line}\n\nAfter.`)).toBe("Before.\n\n\nAfter.")
    })

    it("Liquid の繰り返しは、入れ子も含めて中身ごと消す", () => {
      const source = [
        "- `node` latest release",
        "{% for vers in site.data.versions %}",
        "- `{{vers}}` latest {{vers}}.x release",
        "{% for arch in site.data.arches %}",
        "Built for {{ arch }}.",
        "{% endfor %}",
        "{% endfor %}",
        "",
        "After.",
      ].join("\n")

      expect(removeSiteSyntax(source)).toBe("- `node` latest release\n\nAfter.")
    })

    it("閉じの無い Liquid の繰り返しは、タグの行だけを消して後ろの本文を残す", () => {
      expect(removeSiteSyntax("{% for vers in site.data.versions %}\nKeep this paragraph.")).toBe("Keep this paragraph.")
    })

    it("入れ子の閉じが行の中にある Liquid の繰り返しは、外の繰り返しの閉じまでを消して後ろの本文を残す", () => {
      const source = "{% for os in site.data.os %}\n{% for vers in os.versions %}\n- `{{ vers }}` on {{ os.name }}{% endfor %}\n{% endfor %}\n\nKeep this paragraph."

      expect(removeSiteSyntax(source)).toBe("\nKeep this paragraph.")
    })

    it("閉じが行の中にある Liquid の繰り返しは、その行で終わり、後ろの別の繰り返しとの間の本文を残す", () => {
      const source = [
        "{% for x in site.xs %}",
        "- `{{ x }}` build{% endfor %}",
        "",
        "This paragraph explains how builds work.",
        "",
        "{% for y in site.ys %}",
        "- {{ y }}",
        "{% endfor %}",
        "",
        "After.",
      ].join("\n")

      expect(removeSiteSyntax(source)).toBe("\nThis paragraph explains how builds work.\n\n\nAfter.")
    })

    it("コードブロックの中の {% endfor %} は、閉じの無い Liquid の繰り返しの閉じとみなさない", () => {
      const codeBlock = "```liquid\n{% for i in items %}\n{{ i }}\n{% endfor %}\n```"

      expect(removeSiteSyntax(`{% for x in site.xs %}\n\nKeep this paragraph.\n\n${codeBlock}\n\nAfter code.`))
        .toBe(`\nKeep this paragraph.\n\n${codeBlock}\n\nAfter code.`)
    })

    it("Liquid の highlight を、その言語のコードブロックにする", () => {
      const source = "Before.\n\n{% highlight yaml %}\naddons:\n  hostname: short-name\n{% endhighlight %}\n\nAfter."

      expect(removeSiteSyntax(source)).toBe("Before.\n\n```yaml\naddons:\n  hostname: short-name\n```\n\nAfter.")
    })

    it.each([
      ["文の中の変数", "Use {{ title }} here."],
      ["Hugo のショートコード", "{{% tab name=\"apply\" %}}"],
    ])("%s の行は Liquid のタグか変数だけの行とみなさない", (_label, line) => {
      expect(removeSiteSyntax(line)).toBe(line)
    })

    it("コードブロックの中の Liquid のタグの行は消さない", () => {
      const source = "```liquid\n{% include note.html %}\n{% for item in items %}\n{{ item }}\n{% endfor %}\n```"

      expect(removeSiteSyntax(source)).toBe(source)
    })

    it("文の途中の記号と、取り込みでない波括弧は消さない", () => {
      const source = "Use a::b::c here.\n\n{foo}\n\nRatio 2:::1\n\n:smile: is an emoji."

      expect(removeSiteSyntax(source)).toBe(source)
    })
  })
})
