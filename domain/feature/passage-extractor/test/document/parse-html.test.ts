import { convertMdastToBlocks } from "../../src/document/convert-mdast-to-blocks"
import { parseHtml } from "../../src/document/parse-html"

import { readFixture } from "./helpers"

const GO_DOC_URL = "https://go.example.dev/doc/tidy"

describe("parseHtml", () => {
  describe("正常系", () => {
    it("go-doc.html：本文のセレクタの要素から nav / 除外セレクタ / aria-hidden を除き、language-go のコードを lang つきにする", () => {
      const { root, title } = parseHtml(readFixture("go-doc.html"), {
        contentSelector: "main article",
        excludeSelectors: [".feedback"],
        url: GO_DOC_URL,
      })

      expect(title).toBe("Writing Tidy Go Programs")
      expect(convertMdastToBlocks(root)).toEqual([
        { headingDepth: 1, text: "Writing Tidy Go Programs", type: "heading" },
        { text: "This page explains how to organize a small Go program. Read the modules guide first.", type: "paragraph" },
        { headingDepth: 2, text: "Packages", type: "heading" },
        { text: "Every Go file starts with a `package` clause.", type: "paragraph" },
        {
          lang: "go",
          text: "package main\n\nimport \"fmt\"\n\nfunc main() {\n\tfmt.Println(\"hello\")\n}",
          type: "code",
        },
        { text: "Keep package names short.", type: "list_item" },
        { text: "Avoid repeating the package name in exported names.", type: "list_item" },
        { text: "See also an external style guide, email us, open the menu, and the blog post.", type: "paragraph" },
      ])
    })

    it("article-no-selector.html：セレクタが無ければ Readability で本文だけを取り出し、language-* のコードを lang つきにする", () => {
      const { root, title } = parseHtml(readFixture("article-no-selector.html"), {
        contentSelector: null,
        excludeSelectors: [],
        url: "https://docs.example.dev/docs/cache/edge",
      })

      expect(title).toBe("Caching Responses at the Edge")
      expect(convertMdastToBlocks(root)).toEqual([
        { headingDepth: 2, text: "How the cache decides", type: "heading" },
        {
          text: "When a request arrives, the edge server first looks for a stored copy of the response. If a fresh copy exists, the server returns it immediately, and the origin never sees the request. This keeps response times low, reduces the load on your servers, and makes traffic spikes much easier to handle.",
          type: "paragraph",
        },
        {
          text: "A stored copy stays fresh for the number of seconds given in the `max-age` directive. After that, the edge server asks the origin whether the copy is still valid, usually by sending the previous validator in a conditional request. If nothing has changed, the origin answers with a short status code, and the copy becomes fresh again without transferring the body.",
          type: "paragraph",
        },
        { text: "You can check the directives that a response carries by requesting only its headers:", type: "paragraph" },
        { lang: "sh", text: "curl -sI https://docs.example.dev/assets/app.css | grep -i cache-control", type: "code" },
        { headingDepth: 2, text: "Choosing what to cache", type: "heading" },
        {
          text: "Static files, such as images, fonts, and compiled scripts, are the easiest place to start, because their content rarely changes and their names often include a version. Pages that depend on the signed-in user, on the other hand, should not be stored in a shared cache, since one visitor could otherwise see the data of another.",
          type: "paragraph",
        },
        {
          text: "For everything in between, measure first. Look at which responses are requested most often, decide how stale each one may become, and set the directives to match. Small, careful steps usually work better than a single large change to every route.",
          type: "paragraph",
        },
      ])
    })

    it("Readability で取り出すときも除外セレクタに合う要素を取り除く", () => {
      const { root } = parseHtml(readFixture("article-no-selector.html"), {
        contentSelector: null,
        excludeSelectors: ["h2"],
        url: "https://docs.example.dev/docs/cache/edge",
      })

      const blocks = convertMdastToBlocks(root)
      expect(blocks.length).toBeGreaterThan(0)
      expect(blocks.filter((block) => block.type === "heading")).toEqual([])
    })

    it("js-rendered.html：本文が空なら空の mdast になり、script は実行されない", () => {
      const { root, title } = parseHtml(readFixture("js-rendered.html"), {
        contentSelector: null,
        excludeSelectors: [],
        url: "https://app.example.dev/docs",
      })

      expect(title).toBe("Dashboard Docs")
      expect(convertMdastToBlocks(root)).toEqual([])
    })

    it("図は題名・画像・キャプションごと本文に残さない", () => {
      const { root } = parseHtml(
        "<main><p>Before.</p><figure><div>Score against tokens</div><div role=\"img\" aria-label=\"A chart\"><svg><text>0.5</text></svg></div><figcaption><b>FIG 1</b><span>The four elements</span></figcaption></figure><p>After.</p></main>",
        { contentSelector: "main", excludeSelectors: [], url: "https://docs.example.dev/" },
      )

      expect(convertMdastToBlocks(root)).toEqual([
        { text: "Before.", type: "paragraph" },
        { text: "After.", type: "paragraph" },
      ])
    })

    it.each([
      [
        "コード",
        "<figure><figcaption>app.js</figcaption><pre><code class=\"language-js\">run()</code></pre></figure>",
        { lang: "js", text: "run()", type: "code" },
      ],
      [
        "div の中のコード",
        "<figure><div class=\"highlight\"><pre><code class=\"language-js\">run()</code></pre></div><figcaption>app.js</figcaption></figure>",
        { lang: "js", text: "run()", type: "code" },
      ],
      [
        "引用",
        "<figure><blockquote><p>Keep it short.</p></blockquote><figcaption>A reviewer</figcaption></figure>",
        { text: "Keep it short.", type: "quote" },
      ],
    ])("%sを包む figure は中身を残してキャプションだけ捨てる", (_, figure, block) => {
      const { root } = parseHtml(
        `<main><p>For example:</p>${figure}</main>`,
        { contentSelector: "main", excludeSelectors: [], url: "https://docs.example.dev/" },
      )

      expect(convertMdastToBlocks(root)).toEqual([{ text: "For example:", type: "paragraph" }, block])
    })

    it("箇条書きの項目の中のコードを包む figure も中身を残す", () => {
      const { root } = parseHtml(
        "<main><figure><ul><li><pre><code class=\"language-js\">run()</code></pre></li></ul><figcaption>app.js</figcaption></figure></main>",
        { contentSelector: "main", excludeSelectors: [], url: "https://docs.example.dev/" },
      )

      expect(convertMdastToBlocks(root)).toEqual([{ lang: "js", text: "run()", type: "code" }])
    })

    it("<title> が無ければ最初の h1 をタイトルにする", () => {
      const { title } = parseHtml("<main><h1>  Heading   Title </h1><p>Body.</p></main>", {
        contentSelector: "main",
        excludeSelectors: [],
        url: "https://docs.example.dev/",
      })

      expect(title).toBe("Heading Title")
    })

    it.each([
      ["表", "<table><tr><th>a</th></tr><tr><td>1</td></tr></table>"],
      ["リンクで包んだ画像", "<a href=\"/diagram.png\"><img src=\"/diagram.png\" alt=\"\"></a>"],
      ["図", "<figure><img src=\"/diagram.png\" alt=\"\"><figcaption>FIG 1 A diagram</figcaption></figure>"],
      ["画像の無い図", "<figure><div>Score against tokens</div><figcaption>FIG 1 A chart</figcaption></figure>"],
    ])("「:」で終わる段落の後ろの%sを捨てたら、後ろにコードが続いてもその段落を落とす", (_, dropped) => {
      const { root } = parseHtml(
        `<main><p>For example:</p>${dropped}<pre><code>npm run build</code></pre></main>`,
        { contentSelector: "main", excludeSelectors: [], url: "https://docs.example.dev/" },
      )

      expect(convertMdastToBlocks(root)).toEqual([{ text: "npm run build", type: "code" }])
    })
  })

  describe("mermaid", () => {
    it.each([
      ["pre", "<pre class=\"mermaid\">graph TD; a --> b</pre>"],
      ["div", "<div class=\"mermaid\">graph TD; a --> b</div>"],
    ])("class が mermaid の %s を図として除き、手前の「:」で終わる段落も落とす", (_, mermaid) => {
      const { root } = parseHtml(
        `<main><p>The flow looks like this:</p>${mermaid}<p>Each step runs once.</p></main>`,
        { contentSelector: "main", excludeSelectors: [], url: "https://docs.example.dev/" },
      )

      expect(convertMdastToBlocks(root)).toEqual([{ text: "Each step runs once.", type: "paragraph" }])
    })
  })

  describe("異常系", () => {
    it("本文のセレクタに合う要素が無ければ空の mdast になる", () => {
      const { root } = parseHtml(readFixture("go-doc.html"), {
        contentSelector: "#does-not-exist",
        excludeSelectors: [],
        url: GO_DOC_URL,
      })

      expect(root.children).toEqual([])
    })

    it("不正な本文のセレクタは throw する", () => {
      expect(() => parseHtml(readFixture("go-doc.html"), {
        contentSelector: "main[",
        excludeSelectors: [],
        url: GO_DOC_URL,
      })).toThrow()
    })

    it("不正な除外セレクタは throw する", () => {
      expect(() => parseHtml(readFixture("go-doc.html"), {
        contentSelector: null,
        excludeSelectors: ["[["],
        url: GO_DOC_URL,
      })).toThrow()
    })
  })
})
