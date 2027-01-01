import { buildReadAloudDockClassName } from "@/components/features/read-aloud/read-aloud-dock-class-name"

/**
 * 1024px 以上でバーの下に重ねる帯の、位置と大きさのクラス（本文の列の下の余白 `pb-5` と同じ 20px）
 */
const GAP_FILL_LAYOUT_CLASSES = ["lg:after:absolute", "lg:after:inset-x-0", "lg:after:top-full", "lg:after:h-5"]

/**
 * 1024px 以上でバーの下の角の丸みの外を埋める、外側の箱の地のクラス（段落番号の列の padding を除いた中身の下端から、バーの角の丸み〈`rounded-xl`〉の高さだけ `canvas`。padding を塗らないので、段落番号の列の番号とボタンを隠さない）
 */
const CORNER_FILL_CLASSES = ["lg:bg-clip-content", "lg:bg-[linear-gradient(to_top,var(--color-canvas)_var(--radius-xl),transparent_var(--radius-xl))]"]

/**
 * 読み上げも Pro の案内も止まっている（閉じている）状態
 */
const IDLE_DOCK = { isActive: false, isUpsellOpen: false }

describe("buildReadAloudDockClassName", () => {
  describe("正常系", () => {
    it("読み上げが止まっていて Pro の案内も閉じている間は、1024px 未満の高さ 500px 以下だけ張り付かせず本文の後に置く", () => {
      const classNames = buildReadAloudDockClassName(IDLE_DOCK).split(" ")

      expect(classNames).toContain("max-lg:short-window:static")
      expect(classNames).not.toContain("short-window:static")
    })

    it("再生・一時停止の間（止めるまで）は、1024px 未満の高さ 500px 以下でも張り付かせる", () => {
      const classNames = buildReadAloudDockClassName({ ...IDLE_DOCK, isActive: true }).split(" ")

      expect(classNames.filter(className => className.endsWith(":static"))).toEqual([])
    })

    it("読み上げが止まっていても、Pro の案内を開いている間は 1024px 未満の高さ 500px 以下でも張り付かせる", () => {
      const classNames = buildReadAloudDockClassName({ ...IDLE_DOCK, isUpsellOpen: true }).split(" ")

      expect(classNames.filter(className => className.endsWith(":static"))).toEqual([])
    })

    it("1024px 以上は、読み上げているかに依らず、バーの直下に本文の列の下の余白と同じ 20px の帯を重ねる", () => {
      expect(buildReadAloudDockClassName(IDLE_DOCK).split(" ")).toEqual(expect.arrayContaining(GAP_FILL_LAYOUT_CLASSES))
      expect(buildReadAloudDockClassName({ ...IDLE_DOCK, isActive: true }).split(" ")).toEqual(expect.arrayContaining(GAP_FILL_LAYOUT_CLASSES))
    })

    it("帯は 1024px 以上だけに付け、1024px 未満のバーの下には重ねない", () => {
      const afterClasses = buildReadAloudDockClassName(IDLE_DOCK).split(" ").filter(className => className.includes("after:"))

      expect(afterClasses.length).toBeGreaterThan(0)
      expect(afterClasses.every(className => className.startsWith("lg:after:"))).toBe(true)
    })

    it("1024px 以上は、読み上げているかに依らず、バーの下の角の丸みの外に裏の本文の字の端が見えないよう、バーの裏の下端を丸みの高さだけ `canvas` の地で塗る", () => {
      expect(buildReadAloudDockClassName(IDLE_DOCK).split(" ")).toEqual(expect.arrayContaining(CORNER_FILL_CLASSES))
      expect(buildReadAloudDockClassName({ ...IDLE_DOCK, isActive: true }).split(" ")).toEqual(expect.arrayContaining(CORNER_FILL_CLASSES))
    })
  })
})
