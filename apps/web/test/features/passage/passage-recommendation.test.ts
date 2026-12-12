import { EMPTY_PASSAGE_FILTER } from "@/features/passage/passage-query"
import { buildPassageRecommendation } from "@/features/passage/passage-recommendation"

describe("buildPassageRecommendation", () => {
  describe("正常系", () => {
    it("未挑戦から選ばれたら、その問題の開始確認へ「おすすめの 1 問」で送る", () => {
      expect(buildPassageRecommendation({ id: 12, is_attempted: false }, EMPTY_PASSAGE_FILTER, 30)).toEqual({
        href: "/passages/12",
        label: "おすすめの 1 問",
        note: null,
      })
    })

    it("未挑戦が残っていなければ、全部に挑戦したことを知らせて、解き直しとして出す", () => {
      expect(buildPassageRecommendation({ id: 7, is_attempted: true }, EMPTY_PASSAGE_FILTER, 30)).toEqual({
        href: "/passages/7",
        label: "おすすめの解き直し",
        note: "全部の問題に挑戦しました",
      })
    })

    it.each([
      ["難易度", { ...EMPTY_PASSAGE_FILTER, difficulty: [2 as const] }],
      ["タグ", { ...EMPTY_PASSAGE_FILTER, tag: ["react"] }],
    ])("%s で絞り込んでいれば、その条件の中で全部に挑戦したと知らせる", (_label, filter) => {
      expect(buildPassageRecommendation({ id: 7, is_attempted: true }, filter, 3)?.note).toBe("この条件の問題は全部挑戦しました")
    })

    it("未挑戦のみの絞り込みは、api が選ぶ範囲を変えないので「この条件」に数えない", () => {
      expect(buildPassageRecommendation({ id: 7, is_attempted: true }, { ...EMPTY_PASSAGE_FILTER, unattemptedOnly: true }, 0)?.note)
        .toBe("全部の問題に挑戦しました")
    })
  })

  describe("異常系", () => {
    it("選べなかったが一覧に問題があれば（取得の失敗）、押したときに選ぶ頁へ同じ絞り込みで送る", () => {
      expect(buildPassageRecommendation(null, { ...EMPTY_PASSAGE_FILTER, difficulty: [1] }, 5)).toEqual({
        href: "/passages/random?difficulty=1",
        label: "おすすめの 1 問",
        note: null,
      })
    })

    it("選べず一覧も空なら、ボタンを出さない", () => {
      expect(buildPassageRecommendation(null, EMPTY_PASSAGE_FILTER, 0)).toBeNull()
    })
  })
})
