import { buildChoiceOptionClassName, type ChoiceOptionStyle } from "@/components/ui/choice-option-class-name"
import type { ChoiceOptionState } from "@/components/ui/choice-option-state"

const STATES: ChoiceOptionState[] = ["correct", "default", "muted", "selected", "wrong"]

const ALL_STYLES: ChoiceOptionStyle[] = STATES.flatMap(state =>
  [false, true].flatMap(isInteractive =>
    [false, true].flatMap(isJustGraded =>
      [false, true].map(isUserChoice => ({ isInteractive, isJustGraded, isUserChoice, state })),
    ),
  ),
)

/**
 * 接頭辞（`bg-`・`active:` など）が同じクラスを取り出す。トークンの名前は見ず、同じ性質のクラスの数と組だけを比べるため
 */
const pickClasses = (className: string, prefix: string): string[] => className.split(" ").filter(token => token.startsWith(prefix))

/**
 * 地の色のクラスを取り出す。面の光のグラデーション（`bg-linear-*`）は地の色の上に重ねる絵なので、地の色に数えない
 */
const pickBackgroundColorClasses = (className: string): string[] => pickClasses(className, "bg-").filter(token => !token.startsWith("bg-linear-"))

/**
 * 押していない形（立体）か押している形（沈んだまま）かを、影のクラスで見分ける
 */
const resolveRestingShape = (className: string): "pressed" | "raised" =>
  pickClasses(className, "shadow-").includes("shadow-pressable-pressed") ? "pressed" : "raised"

/**
 * 押せるか・採点の直後か・自分の答えかを、渡さなければ false にして、選択肢のクラスを組み立てる
 */
const buildClassName = (style: Partial<ChoiceOptionStyle> & Pick<ChoiceOptionStyle, "state">): string =>
  buildChoiceOptionClassName({ isInteractive: false, isJustGraded: false, isUserChoice: false, ...style })

describe("buildChoiceOptionClassName", () => {
  describe("正常系", () => {
    it("どの組み合わせでも、地の色・厚みの色・影のクラスを 1 つずつだけ付ける（同じ性質のクラスを重ねない）", () => {
      for (const style of ALL_STYLES) {
        const className = buildChoiceOptionClassName(style)

        expect(pickBackgroundColorClasses(className)).toHaveLength(1)
        expect(pickClasses(className, "[--wall:")).toHaveLength(1)
        expect(pickClasses(className, "shadow-")).toHaveLength(1)
      }
    })

    it("どの組み合わせでも、厚みの分の下の余白と、強制カラーで輪郭になる枠を付ける", () => {
      for (const style of ALL_STYLES) {
        const className = buildChoiceOptionClassName(style)

        expect(pickClasses(className, "mb-")).toHaveLength(1)
        expect(className.split(" ")).toContain("border-2")
      }
    })

    it("どの組み合わせでも、高さ 500px 以下では上下の余白を詰め、押せる高さを 48px（44px 以上）残す", () => {
      for (const style of ALL_STYLES) {
        const shortScreenClasses = pickClasses(buildChoiceOptionClassName(style), "[@media(max-height:500px)]:")

        expect(shortScreenClasses.toSorted()).toEqual(["[@media(max-height:500px)]:min-h-12", "[@media(max-height:500px)]:py-2"])
      }
    })

    it("押せる選択肢は、選んだものだけを沈めたままにし、ほかは押すと沈む立体にする", () => {
      expect(resolveRestingShape(buildClassName({ isInteractive: true, state: "selected" }))).toBe("pressed")
      expect(resolveRestingShape(buildClassName({ isInteractive: true, state: "default" }))).toBe("raised")
      expect(pickClasses(buildClassName({ isInteractive: true, state: "default" }), "active:")).not.toEqual([])
    })

    it("押せる選択肢は、押している間に押せる範囲を上へ広げる（沈んだ面の上の帯で離しても click が届く）", () => {
      expect(pickClasses(buildClassName({ isInteractive: true, state: "default" }), "active:after:")).not.toEqual([])
    })

    it("選んで沈む向きは、行き過ぎない ease-out にする（選んだ深さを越えて沈まない）", () => {
      expect(pickClasses(buildClassName({ isInteractive: true, state: "selected" }), "ease-")).toEqual(["ease-out"])
    })

    it("選んだ選択肢の厚みの色は既定と同じにする（選び直して戻るときに、厚みの色が行き過ぎて移らない）", () => {
      expect(pickClasses(buildClassName({ isInteractive: true, state: "selected" }), "[--wall:")).toEqual(pickClasses(buildClassName({ isInteractive: true, state: "default" }), "[--wall:"))
    })

    it("押せない選択肢は、答えた不正解を沈めたまま、正解と控えめを立体のまま出す", () => {
      expect(resolveRestingShape(buildClassName({ isUserChoice: true, state: "wrong" }))).toBe("pressed")
      expect(resolveRestingShape(buildClassName({ state: "correct" }))).toBe("raised")
      expect(resolveRestingShape(buildClassName({ state: "muted" }))).toBe("raised")
    })

    it("採点の直後の自分の答えた正解だけ、出た瞬間を沈んだ形にし、戻りの動きではねて戻す", () => {
      const className = buildClassName({ isJustGraded: true, isUserChoice: true, state: "correct" })

      expect(pickClasses(className, "starting:")).not.toEqual([])
      expect(pickClasses(className, "transition-")).not.toEqual([])
      expect(resolveRestingShape(className)).toBe("raised")
    })
  })

  describe("異常系", () => {
    it("押せない選択肢は、押しても沈まず、押せるカーソルにしない", () => {
      for (const style of ALL_STYLES.filter(({ isInteractive }) => !isInteractive)) {
        const className = buildChoiceOptionClassName(style)

        expect(pickClasses(className, "active:")).toEqual([])
        expect(className.split(" ")).not.toContain("cursor-pointer")
      }
    })

    it("採点の直後でも、自分の答えでない正解・結果の一覧の正解・答えた不正解は、はねない", () => {
      expect(pickClasses(buildClassName({ isJustGraded: true, state: "correct" }), "starting:")).toEqual([])
      expect(pickClasses(buildClassName({ isUserChoice: true, state: "correct" }), "starting:")).toEqual([])
      expect(pickClasses(buildClassName({ isJustGraded: true, isUserChoice: true, state: "wrong" }), "starting:")).toEqual([])
    })
  })
})
