import { buildButtonClassName, type ButtonStyle, type ButtonVariant } from "@/components/ui/button-class-name"

const VARIANTS: ButtonVariant[] = ["danger", "ghost", "primary", "secondary"]

const PRESSABLE_VARIANTS: ButtonVariant[] = ["danger", "primary", "secondary"]

const FILLED_VARIANTS: ButtonVariant[] = ["danger", "primary"]

const STATES: Pick<ButtonStyle, "isBusy" | "isDisabled">[] = [{}, { isBusy: true }, { isDisabled: true }]

/**
 * 接頭辞（`bg-`・`active:` など）が同じクラスを取り出す。トークンの名前は見ず、同じ性質のクラスの数と組だけを比べるため
 */
const pickClasses = (className: string, prefix: string): string[] => className.split(" ").filter(token => token.startsWith(prefix))

/**
 * 地の色のクラスを取り出す。面の光のグラデーション（`bg-linear-*`）は地の色の上に重ねる絵なので、地の色に数えない
 */
const pickBackgroundColorClasses = (className: string): string[] => pickClasses(className, "bg-").filter(token => !token.startsWith("bg-linear-"))

/**
 * 地の状態の transition（動かす性質・時間・緩急と、動きを減らす設定でのそれら）のクラスを取り出す。押している間の `active:` のものは含めない
 */
const pickTransitionClasses = (className: string): string[] => ["duration-", "ease-", "motion-reduce:", "transition-"].flatMap(prefix => pickClasses(className, prefix))

/**
 * 地の状態の transition のクラスのうち、曲線（`ease-*`）を除いたもの（動かす性質と時間と、動きを減らす設定でのそれら）を取り出す
 */
const pickTransitionTimingClasses = (className: string): string[] => pickTransitionClasses(className).filter(token => !token.startsWith("ease-"))

describe("buildButtonClassName", () => {
  describe("正常系", () => {
    it.each(VARIANTS)("%s は、通常・送信中・無効のどれでも、地の色とカーソルのクラスを 1 つずつだけ付ける（同じ性質のクラスを重ねない）", (variant) => {
      for (const state of STATES) {
        const className = buildButtonClassName({ ...state, variant })

        expect(pickBackgroundColorClasses(className)).toHaveLength(1)
        expect(pickClasses(className, "cursor-")).toHaveLength(1)
      }
    })

    it.each(VARIANTS)("%s の送信中は、通常と同じ地の色のまま", (variant) => {
      expect(pickClasses(buildButtonClassName({ isBusy: true, variant }), "bg-")).toEqual(pickClasses(buildButtonClassName({ variant }), "bg-"))
    })

    it.each(VARIANTS)("%s の送信中は薄くしない（送信中の文言を読めるコントラストのまま出す）", (variant) => {
      expect(pickClasses(buildButtonClassName({ isBusy: true, variant }), "opacity-")).toEqual([])
    })

    it.each(FILLED_VARIANTS)("%s の無効は、種類の色の塗りを使わない", (variant) => {
      expect(pickBackgroundColorClasses(buildButtonClassName({ isDisabled: true, variant }))).not.toEqual(pickBackgroundColorClasses(buildButtonClassName({ variant })))
    })

    it.each(PRESSABLE_VARIANTS)("%s の送信中は、通常と同じ立体の影のまま", (variant) => {
      expect(pickClasses(buildButtonClassName({ isBusy: true, variant }), "shadow-")).toEqual(pickClasses(buildButtonClassName({ variant }), "shadow-"))
    })

    it.each(PRESSABLE_VARIANTS)("%s の送信中は、通常と同じ戻りの動きを付ける（押した直後に替わっても、はねて戻るのを打ち切らない）", (variant) => {
      const normalTransitionClasses = pickTransitionClasses(buildButtonClassName({ variant }))

      expect(normalTransitionClasses).not.toEqual([])
      expect(pickTransitionClasses(buildButtonClassName({ isBusy: true, variant }))).toEqual(normalTransitionClasses)
    })

    it.each(PRESSABLE_VARIANTS)("%s の無効は、通常と同じ性質と時間で動かし、曲線は行き過ぎない ease-out にする（押した直後に替わっても打ち切らず、無効の深さを越えて沈まない）", (variant) => {
      const disabledClassName = buildButtonClassName({ isDisabled: true, variant })

      expect(pickTransitionTimingClasses(disabledClassName)).toEqual(pickTransitionTimingClasses(buildButtonClassName({ variant })))
      expect(pickClasses(disabledClassName, "ease-")).toEqual(["ease-out"])
    })

    it.each(PRESSABLE_VARIANTS)("%s の無効は、通常と違う影にする（床の影の無い薄い厚みで、押せないことを形で示す）", (variant) => {
      expect(pickClasses(buildButtonClassName({ isDisabled: true, variant }), "shadow-")).not.toEqual(pickClasses(buildButtonClassName({ variant }), "shadow-"))
    })

    it.each(PRESSABLE_VARIANTS)("%s は、どの状態でも強制カラーで輪郭の枠を付ける（厚みと影が消えても形が見える）", (variant) => {
      for (const state of STATES) {
        expect(pickClasses(buildButtonClassName({ ...state, variant }), "forced-colors:border")).not.toEqual([])
      }
    })

    it.each(PRESSABLE_VARIANTS)("%s は、押している間に押せる範囲を上へ広げる（沈んだ面の上の帯で離しても click が届く）", (variant) => {
      expect(pickClasses(buildButtonClassName({ variant }), "active:after:")).not.toEqual([])
    })

    it.each(VARIANTS)("%s の送信中と無効は、押しても沈まない（active: のクラスを付けない）", (variant) => {
      expect(pickClasses(buildButtonClassName({ isBusy: true, variant }), "active:")).toEqual([])
      expect(pickClasses(buildButtonClassName({ isDisabled: true, variant }), "active:")).toEqual([])
    })

    it.each(PRESSABLE_VARIANTS)("%s は、どの状態でも厚みの分の下の余白と影を付ける", (variant) => {
      for (const state of STATES) {
        const className = buildButtonClassName({ ...state, variant })

        expect(pickClasses(className, "mb-")).toHaveLength(1)
        expect(pickClasses(className, "shadow-")).toHaveLength(1)
      }
    })

    it("控えめは、どの状態でも厚みの分の下の余白と影を付けない", () => {
      for (const state of STATES) {
        const className = buildButtonClassName({ ...state, variant: "ghost" })

        expect(pickClasses(className, "mb-")).toEqual([])
        expect(pickClasses(className, "shadow-")).toEqual([])
      }
    })

    it("幅いっぱいを指定したときだけ w-full を付ける", () => {
      expect(buildButtonClassName({ isBlock: true }).split(" ")).toContain("w-full")
      expect(buildButtonClassName().split(" ")).not.toContain("w-full")
    })
  })
})
