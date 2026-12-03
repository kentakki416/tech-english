import { buildButtonClassName, type ButtonStyle, type ButtonVariant } from "@/components/ui/button-class-name"

const VARIANTS: ButtonVariant[] = ["danger", "ghost", "primary", "secondary"]

const LIPPED_VARIANTS: ButtonVariant[] = ["danger", "primary", "secondary"]

const FILLED_VARIANTS: ButtonVariant[] = ["danger", "primary"]

const STATES: Pick<ButtonStyle, "isBusy" | "isDisabled">[] = [{}, { isBusy: true }, { isDisabled: true }]

/**
 * 接頭辞（`bg-`・`active:` など）が同じクラスを取り出す。トークンの名前は見ず、同じ性質のクラスの数と組だけを比べるため
 */
const pickClasses = (className: string, prefix: string): string[] => className.split(" ").filter(token => token.startsWith(prefix))

describe("buildButtonClassName", () => {
  describe("正常系", () => {
    it.each(VARIANTS)("%s は、通常・送信中・無効のどれでも、地の色とカーソルのクラスを 1 つずつだけ付ける（同じ性質のクラスを重ねない）", (variant) => {
      for (const state of STATES) {
        const className = buildButtonClassName({ ...state, variant })

        expect(pickClasses(className, "bg-")).toHaveLength(1)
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
      expect(pickClasses(buildButtonClassName({ isDisabled: true, variant }), "bg-")).not.toEqual(pickClasses(buildButtonClassName({ variant }), "bg-"))
    })

    it.each(VARIANTS)("%s の送信中と無効は、押しても沈まない（active: のクラスを付けない）", (variant) => {
      expect(pickClasses(buildButtonClassName({ isBusy: true, variant }), "active:")).toEqual([])
      expect(pickClasses(buildButtonClassName({ isDisabled: true, variant }), "active:")).toEqual([])
    })

    it.each(LIPPED_VARIANTS)("%s は、どの状態でも厚みの分の下の余白と影を付ける", (variant) => {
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
