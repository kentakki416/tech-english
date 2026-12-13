import { describeCompletedTiles } from "@/features/learning-reward/path-progress"

const TILE = { is_unit_completed: false, key: "passive-voice.basics", title: "受動態の基本", unit_title: "受動態", was_stranded: false }

describe("describeCompletedTiles", () => {
  describe("正常系", () => {
    it("ユニットの途中のマス 1 つはマスの名前を出す", () => {
      expect(describeCompletedTiles([TILE])).toEqual({
        detail: "受動態の「受動態の基本」を終えました。ボードに戻ると、次のマスへ進みます",
        heading: "マスを 1 つ進めました",
      })
    })

    it("2 つ進んだら数と最後のマスの名前を出す（先に終えていた節を続けて埋めたとき）", () => {
      expect(describeCompletedTiles([TILE, { ...TILE, key: "passive-voice.tenses-and-modals", title: "時制と助動詞の受動態" }])).toEqual({
        detail: "受動態の「時制と助動詞の受動態」まで終えました。ボードに戻ると、次のマスへ進みます",
        heading: "マスを 2 つ進めました",
      })
    })

    it("取り残しのマスだけを埋めたら、未完了のマスを終えたことと、現在地が進まないことを出す", () => {
      expect(describeCompletedTiles([{ ...TILE, was_stranded: true }])).toEqual({
        detail: "受動態の「受動態の基本」を終えました。ボードの現在地はそのままです",
        heading: "未完了のマスを 1 つ終えました",
      })
    })

    it("取り残しのマスに続けて現在地のマスも埋めたら、マスの進みを出す", () => {
      expect(describeCompletedTiles([{ ...TILE, was_stranded: true }, { ...TILE, key: "relative-clauses.basics", title: "関係詞の基本", unit_title: "関係詞" }])).toEqual({
        detail: "関係詞の「関係詞の基本」まで終えました。ボードに戻ると、次のマスへ進みます",
        heading: "マスを 2 つ進めました",
      })
    })

    it("どれかがユニットを終えたらユニットの完了を出す（取り残しのマスで終えたときも）", () => {
      expect(describeCompletedTiles([TILE, { ...TILE, is_unit_completed: true, key: "passive-voice.test", title: "章末テスト" }])).toEqual({
        detail: "受動態のマスをすべて終えました。ボードに戻ると、お祝いが始まります",
        heading: "ユニットを完了しました",
      })
      expect(describeCompletedTiles([{ ...TILE, is_unit_completed: true, was_stranded: true }])?.heading).toBe("ユニットを完了しました")
    })
  })

  describe("異常系", () => {
    it("章末テストの合格の印がまだでユニットを終えたら、ユニットの完了と書かず、印は後から付けられると書く", () => {
      expect(describeCompletedTiles([{ ...TILE, is_unit_completed: true, key: "passive-voice.test", title: "章末テスト" }], { isTestPassed: false })).toEqual({
        detail: "合格の印は、もう一度受けるといつでも付けられます。ボードに戻ると、進んだマスを確かめられます",
        heading: "受動態のマスをすべて終えました",
      })
    })

    it("合格の印がまだでも、ユニットを終えていなければマスの進みを出す", () => {
      expect(describeCompletedTiles([TILE], { isTestPassed: false })?.heading).toBe("マスを 1 つ進めました")
    })

    it("埋まったマスが無ければ null", () => {
      expect(describeCompletedTiles([])).toBeNull()
    })
  })
})
