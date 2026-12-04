import { moveMenuFocusIndex } from "@/components/features/navigation/menu-focus"

describe("moveMenuFocusIndex", () => {
  describe("正常系", () => {
    it("下と Tab は次へ、最後の次は最初に戻る", () => {
      expect(moveMenuFocusIndex(0, 2, "ArrowDown", false)).toBe(1)
      expect(moveMenuFocusIndex(1, 2, "ArrowDown", false)).toBe(0)
      expect(moveMenuFocusIndex(1, 2, "Tab", false)).toBe(0)
    })

    it("上と Shift+Tab は前へ、最初の前は最後に戻る", () => {
      expect(moveMenuFocusIndex(0, 2, "ArrowUp", false)).toBe(1)
      expect(moveMenuFocusIndex(1, 2, "ArrowUp", false)).toBe(0)
      expect(moveMenuFocusIndex(0, 2, "Tab", true)).toBe(1)
    })

    it("Home と End は端へ移る", () => {
      expect(moveMenuFocusIndex(1, 3, "Home", false)).toBe(0)
      expect(moveMenuFocusIndex(0, 3, "End", false)).toBe(2)
    })
  })

  describe("異常系", () => {
    it("メニューの外にフォーカスがあるときは、下で最初・上で最後へ移る", () => {
      expect(moveMenuFocusIndex(-1, 2, "ArrowDown", false)).toBe(0)
      expect(moveMenuFocusIndex(-1, 2, "ArrowUp", false)).toBe(1)
    })

    it("ほかのキーと、項目が無いときは移らない", () => {
      expect(moveMenuFocusIndex(0, 2, "a", false)).toBeNull()
      expect(moveMenuFocusIndex(0, 2, "Enter", false)).toBeNull()
      expect(moveMenuFocusIndex(0, 0, "ArrowDown", false)).toBeNull()
    })
  })
})
