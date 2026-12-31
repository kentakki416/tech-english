import { findChoicePositionReferences } from "../../../src/lib/question-generation"

describe("findChoicePositionReferences", () => {
  describe("正常系", () => {
    it("選択肢を内容で指す解説なら []", () => {
      expect(findChoicePositionReferences("段落 2 によると、リトライが安全なのは冪等なときだけ。「4xx をリトライする」は本文と逆で、残りの選択肢も誤り。")).toEqual([])
    })

    it.each([
      ["2 つ目の選択肢は誤り。", "2 つ目の選択肢"],
      ["2つ目の選択肢は誤り。", "2つ目の選択肢"],
      ["3番目の選択肢は誤り。", "3番目の選択肢"],
      ["最初の選択肢は誤り。", "最初の選択肢"],
      ["最後の選択肢も誤り。", "最後の選択肢"],
      ["A の選択肢は誤り。", "A の選択肢"],
      ["1 つ目は誤り。", "1 つ目"],
      ["2 つ目は誤っている。", "2 つ目"],
      ["B が正解。", "B"],
      ["A は正しくない。", "A"],
      ["C も間違っている。", "C"],
      ["D は不適切。", "D"],
    ])("順番・記号に「の選択肢」か正誤の語が続けば当たる（正誤の語は返さない）：%s", (explanationJa, reference) => {
      expect(findChoicePositionReferences(explanationJa)).toEqual([reference])
    })

    it.each([
      ["選択肢 A は本文と逆。", "選択肢 A"],
      ["選択肢Bは本文と逆。", "選択肢B"],
      ["選択肢 3 は本文と逆。", "選択肢 3"],
      ["選択肢 1 つ目は本文と逆。", "選択肢 1"],
    ])("「選択肢」に記号・番号が続けば当たる：%s", (explanationJa, reference) => {
      expect(findChoicePositionReferences(explanationJa)).toEqual([reference])
    })

    it.each([
      ["(A) は本文と逆。", "(A)"],
      ["（D）は本文と逆。", "（D）"],
    ])("括弧で囲んだ記号は当たる：%s", (explanationJa, reference) => {
      expect(findChoicePositionReferences(explanationJa)).toEqual([reference])
    })

    it.each([
      ["正解は B。", "正解は B"],
      ["正解は 3 番目。", "正解は 3 番目"],
    ])("「正解は」に記号・順番が続けば当たる：%s", (explanationJa, reference) => {
      expect(findChoicePositionReferences(explanationJa)).toEqual([reference])
    })

    it("いくつもあれば出てきた順に、同じ語句は 1 つにして返す", () => {
      expect(findChoicePositionReferences("選択肢 C と 2 つ目の選択肢は誤り。選択肢 C は本文に無い。")).toEqual(["選択肢 C", "2 つ目の選択肢"])
    })
  })

  describe("異常系", () => {
    it.each([
      ["選択肢を指さない順番", "前半は 2 つ目の限界と合う。2番目のファイルが1番目になる。"],
      ["英数字の語の一部の記号", "合計の 4 GB は正しい。RPC は誤りではない。A/B テストも誤りではない。"],
      ["選択肢の数", "選択肢 4 つのうち、選択肢 3 個は本文に無い。4つの選択肢を比べる。"],
      ["選択肢に続く英単語", "選択肢 API の呼び出しは誤り。"],
      ["括弧の中の語", "(API) と (上限) は本文の語。"],
      ["選択肢の数より後の記号", "選択肢 E と F の選択肢と (G) は無い。"],
    ])("%s は当たらない", (_case, explanationJa) => {
      expect(findChoicePositionReferences(explanationJa)).toEqual([])
    })
  })
})
