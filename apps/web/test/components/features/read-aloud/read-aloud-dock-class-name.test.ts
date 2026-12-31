import { buildReadAloudDockClassName } from "@/components/features/read-aloud/read-aloud-dock-class-name"

/**
 * 1024px 以上でバーの下に重ねる帯の、位置と大きさのクラス（本文の列の下の余白 `pb-5` と同じ 20px）
 */
const GAP_FILL_LAYOUT_CLASSES = ["lg:after:absolute", "lg:after:inset-x-0", "lg:after:top-full", "lg:after:h-5"]

describe("buildReadAloudDockClassName", () => {
  describe("正常系", () => {
    it("読み上げが止まっている間は、1024px 未満の高さ 500px 以下だけ張り付かせず本文の後に置く", () => {
      const classNames = buildReadAloudDockClassName(false).split(" ")

      expect(classNames).toContain("max-lg:short-window:static")
      expect(classNames).not.toContain("short-window:static")
    })

    it("再生・一時停止の間（止めるまで）は、1024px 未満の高さ 500px 以下でも張り付かせる", () => {
      const classNames = buildReadAloudDockClassName(true).split(" ")

      expect(classNames.filter(className => className.endsWith(":static"))).toEqual([])
    })

    it("1024px 以上は、読み上げているかに依らず、バーの直下に本文の列の下の余白と同じ 20px の帯を重ねる", () => {
      expect(buildReadAloudDockClassName(false).split(" ")).toEqual(expect.arrayContaining(GAP_FILL_LAYOUT_CLASSES))
      expect(buildReadAloudDockClassName(true).split(" ")).toEqual(expect.arrayContaining(GAP_FILL_LAYOUT_CLASSES))
    })

    it("帯は 1024px 以上だけに付け、1024px 未満のバーの下（区画の上の 12px・閉じた設問シートの上）には重ねない", () => {
      const afterClasses = buildReadAloudDockClassName(false).split(" ").filter(className => className.includes("after:"))

      expect(afterClasses.length).toBeGreaterThan(0)
      expect(afterClasses.every(className => className.startsWith("lg:after:"))).toBe(true)
    })
  })
})
