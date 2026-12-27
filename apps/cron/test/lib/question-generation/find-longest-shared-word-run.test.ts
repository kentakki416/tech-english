import type { PassageBlock } from "@repo/domain"

import { findLongestSharedWordRun, splitIntoWords } from "../../../src/lib/question-generation"

import { PASSAGE } from "./helpers"

describe("splitIntoWords", () => {
  describe("正常系", () => {
    it("小文字にした英単語の並びにする。記号・バッククォートは区切りで、単語の間のアポストロフィは残す", () => {
      expect(splitIntoWords("Don't call `retry()` on 4xx errors, OK?")).toEqual(["don't", "call", "retry", "on", "4xx", "errors", "ok"])
    })

    it("英単語が無ければ []", () => {
      expect(splitIntoWords("リトライする。")).toEqual([])
    })
  })
})

describe("findLongestSharedWordRun", () => {
  describe("正常系", () => {
    it("本文と共通する連続した単語の並びのうち最も長いものを、ブロックの番号と一緒に返す（大文字小文字と記号は見ない）", () => {
      const result = findLongestSharedWordRun("They say: 4XX errors are returned right away, always.", PASSAGE.blocks)

      expect(result).toEqual({ blockIndex: 6, words: ["4xx", "errors", "are", "returned", "right", "away"] })
    })

    it("言い換えた文なら、共通の並びは短い", () => {
      const result = findLongestSharedWordRun("Such errors come back immediately.", PASSAGE.blocks)

      expect(result).toEqual({ blockIndex: 6, words: ["errors"] })
    })

    it("インラインコードは中身によらずバッククォートを含めて 1 語と数える", () => {
      const blocks: PassageBlock[] = [{ text: "Run `kube-controller-manager --leader-elect` on every control plane node.", type: "paragraph" }]

      expect(findLongestSharedWordRun("Run `kube-controller-manager --leader-elect` on every node.", blocks)).toEqual({
        blockIndex: 0,
        words: ["run", "`kube-controller-manager --leader-elect`", "on", "every"],
      })
    })

    it("code ブロックの単語とは比べない（code にだけある並びは当たらない）", () => {
      expect(findLongestSharedWordRun("if response status 500 return response", PASSAGE.blocks)).toBeNull()
    })

    it("同じ長さの並びが複数のブロックにあれば、前のブロックを返す", () => {
      const blocks: PassageBlock[] = [
        { text: "Caches expire quickly.", type: "paragraph" },
        { text: "Tokens expire quickly too.", type: "paragraph" },
      ]

      expect(findLongestSharedWordRun("They expire quickly.", blocks)).toEqual({ blockIndex: 0, words: ["expire", "quickly"] })
    })
  })

  describe("異常系", () => {
    it("共通の単語が無ければ null", () => {
      expect(findLongestSharedWordRun("Nothing matches here", [{ text: "Caches expire.", type: "paragraph" }])).toBeNull()
    })

    it("英単語の無い文なら null", () => {
      expect(findLongestSharedWordRun("。", PASSAGE.blocks)).toBeNull()
    })
  })
})
