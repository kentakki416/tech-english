import type { AttemptBlock } from "@repo/api-schema"

import { listPassageCodeLabels } from "@/features/passage/passage-code-label"

/**
 * 見出しのブロックを、元の本文（text）とセグメントから作る。セグメントを省くと text を 1 語のセグメントにする
 */
const buildHeading = (text: string, segments: AttemptBlock["segments"] = [{ kind: "word", text }]): AttemptBlock => ({
  lang: null,
  paragraph_number: null,
  segments,
  text,
  translation_ja: null,
  type: "heading",
})

/**
 * lang の言語のコードのブロックを作る
 */
const buildCode = (lang: string | null): AttemptBlock => ({
  lang,
  paragraph_number: null,
  segments: [],
  text: "const value = 1",
  translation_ja: null,
  type: "code",
})

const PARAGRAPH: AttemptBlock = {
  lang: null,
  paragraph_number: 1,
  segments: [{ kind: "word", text: "Run" }],
  text: "Run",
  translation_ja: null,
  type: "paragraph",
}

describe("listPassageCodeLabels", () => {
  describe("正常系", () => {
    it("コードの名前に、いちばん近い前の見出しと言語を足し、コード以外は undefined にする", () => {
      expect(listPassageCodeLabels([
        buildHeading("Install"),
        PARAGRAPH,
        buildCode("bash"),
        buildHeading("Usage"),
        buildCode("bash"),
      ])).toEqual([undefined, undefined, "コード：Install・bash", undefined, "コード：Usage・bash"])
    })

    it("同じ見出しの下に同じ言語のコードが並ぶときは、その名前の中で上から何番目かを足し、言語の違うコードには足さない", () => {
      expect(listPassageCodeLabels([
        buildHeading("Usage"),
        buildCode("ts"),
        buildCode("bash"),
        buildCode("ts"),
      ])).toEqual([undefined, "コード：Usage・ts・1 番目", "コード：Usage・bash", "コード：Usage・ts・2 番目"])
    })

    it("見出しのインラインコードは、画面と同じくバッククォートを除いた文字で足す", () => {
      expect(listPassageCodeLabels([
        buildHeading("Using `useState`", [{ kind: "word", text: "Using" }, { kind: "space", text: " " }, { kind: "code", text: "useState" }]),
        buildCode("js"),
      ])).toEqual([undefined, "コード：Using useState・js"])
    })
  })

  describe("異常系", () => {
    it("最初の見出しより前のコードは言語だけ、言語の無いコードは見出しだけにする", () => {
      expect(listPassageCodeLabels([buildCode("js"), buildHeading("Usage"), buildCode(null)])).toEqual(["コード：js", undefined, "コード：Usage"])
    })

    it("同じ文字の見出しが 2 つあり、その下に同じ言語のコードがあるときも、本文の中で上から何番目かで名前を分ける", () => {
      expect(listPassageCodeLabels([
        buildHeading("Example"),
        buildCode("js"),
        buildHeading("Example"),
        buildCode("js"),
      ])).toEqual([undefined, "コード：Example・js・1 番目", undefined, "コード：Example・js・2 番目"])
    })

    it("同じ名前のコードが 10 個以上あっても、何番目かを「10 番目」の形で足す", () => {
      const codeLabels = listPassageCodeLabels([buildHeading("Install"), ...Array.from({ length: 11 }, () => buildCode("bash"))])

      expect(codeLabels.slice(-2)).toEqual(["コード：Install・bash・10 番目", "コード：Install・bash・11 番目"])
    })
  })
})
