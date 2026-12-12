import {
  assertLegalTextReleasable,
  listUnresolvedMarkLines,
  splitByUnresolvedMarks,
} from "@/features/legal/unresolved-marks"

const MARKED_TEXT = "この規約は、【オーナーが記入：運営者の氏名または屋号】が提供します。\n\n本サービスを利用してください。"

describe("splitByUnresolvedMarks", () => {
  describe("正常系", () => {
    it("【】の印とそれ以外を、元の順に分ける", () => {
      expect(splitByUnresolvedMarks("運営者：【オーナーが記入：氏名】（以下「運営者」）")).toEqual([
        { isUnresolvedMark: false, text: "運営者：" },
        { isUnresolvedMark: true, text: "【オーナーが記入：氏名】" },
        { isUnresolvedMark: false, text: "（以下「運営者」）" },
      ])
    })

    it("印が 2 つ並んでも、それぞれを印にする", () => {
      expect(splitByUnresolvedMarks("【A】【B】")).toEqual([
        { isUnresolvedMark: true, text: "【A】" },
        { isUnresolvedMark: true, text: "【B】" },
      ])
    })

    it("印が無ければ、全体を 1 つの印でない部分にする", () => {
      expect(splitByUnresolvedMarks("日本法に従って解釈します。")).toEqual([{ isUnresolvedMark: false, text: "日本法に従って解釈します。" }])
    })
  })

  describe("異常系", () => {
    it("閉じ括弧の無い書きかけの印は、行の終わりまでを印にする", () => {
      expect(splitByUnresolvedMarks("期限：【オーナーが決める\n次の行")).toEqual([
        { isUnresolvedMark: false, text: "期限：" },
        { isUnresolvedMark: true, text: "【オーナーが決める" },
        { isUnresolvedMark: false, text: "\n次の行" },
      ])
    })

    it("空の文字は空の配列にする", () => {
      expect(splitByUnresolvedMarks("")).toEqual([])
    })
  })
})

describe("listUnresolvedMarkLines", () => {
  describe("正常系", () => {
    it("【が残っている行だけを返す", () => {
      expect(listUnresolvedMarkLines(MARKED_TEXT)).toEqual(["この規約は、【オーナーが記入：運営者の氏名または屋号】が提供します。"])
    })
  })

  describe("異常系", () => {
    it("【が無ければ空の配列を返す", () => {
      expect(listUnresolvedMarkLines("本サービスを利用してください。")).toEqual([])
    })
  })
})

describe("assertLegalTextReleasable", () => {
  describe("正常系", () => {
    it("手元のビルドの条件（LEGAL_PLACEHOLDER_CHECK が無い）では、【を残した文面でも通す", () => {
      expect(() => assertLegalTextReleasable({ isPlaceholderCheckEnabled: false, text: MARKED_TEXT, title: "利用規約" })).not.toThrow()
    })

    it("本番のデプロイの条件でも、【が無い文面は通す", () => {
      expect(() => assertLegalTextReleasable({ isPlaceholderCheckEnabled: true, text: "本サービスを利用してください。", title: "利用規約" })).not.toThrow()
    })
  })

  describe("異常系", () => {
    it("本番のデプロイの条件（LEGAL_PLACEHOLDER_CHECK=true）では、【を残した文面で落とし、文書の名前と残っている行を知らせる", () => {
      expect(() => assertLegalTextReleasable({ isPlaceholderCheckEnabled: true, text: MARKED_TEXT, title: "利用規約" }))
        .toThrow(/「利用規約」.*1 行残っています[\s\S]*【オーナーが記入：運営者の氏名または屋号】/)
    })
  })
})
