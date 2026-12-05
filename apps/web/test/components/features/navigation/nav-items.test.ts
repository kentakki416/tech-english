import { DESIGN_GALLERY_NAV_ITEM, isNavItemActive, NAV_ITEMS, type NavItem, type NavItemKey } from "@/components/features/navigation/nav-items"

const findItem = (key: NavItemKey): NavItem => {
  const item = NAV_ITEMS.find(candidate => candidate.key === key)
  if (!item) throw new Error(`NAV_ITEMS に ${key} が無い`)
  return item
}

describe("isNavItemActive", () => {
  describe("正常系", () => {
    it("ホームは / のときだけ今いる項目にする", () => {
      expect(isNavItemActive("/", findItem("home"))).toBe(true)
      expect(isNavItemActive("/passages", findItem("home"))).toBe(false)
    })

    it("読解は一覧と、その下の開始確認でも今いる項目にする", () => {
      expect(isNavItemActive("/passages", findItem("passages"))).toBe(true)
      expect(isNavItemActive("/passages/42", findItem("passages"))).toBe(true)
    })

    it("単語は単語帳のトップで今いる項目にする", () => {
      expect(isNavItemActive("/vocabulary", findItem("vocabulary"))).toBe(true)
    })

    it("進捗は学習履歴でも今いる項目にする", () => {
      expect(isNavItemActive("/progress", findItem("progress"))).toBe(true)
      expect(isNavItemActive("/progress/history", findItem("progress"))).toBe(true)
    })

    it("どの URL でも、今いる項目は多くても 1 つ（デザインの見本を足しても）", () => {
      for (const pathname of ["/", "/passages/42", "/vocabulary", "/progress/history", "/settings", "/design"]) {
        expect([...NAV_ITEMS, DESIGN_GALLERY_NAV_ITEM].filter(item => isNavItemActive(pathname, item)).length).toBeLessThanOrEqual(1)
      }
    })
  })

  describe("異常系", () => {
    it("区切りでない前方一致は今いる項目にしない", () => {
      expect(isNavItemActive("/passages-archive", findItem("passages"))).toBe(false)
      expect(isNavItemActive("/progressive", findItem("progress"))).toBe(false)
    })

    it("設定ではどの項目も今いる項目にしない", () => {
      expect(NAV_ITEMS.some(item => isNavItemActive("/settings", item))).toBe(false)
      expect(NAV_ITEMS.some(item => isNavItemActive("/settings/delete-account", item))).toBe(false)
    })
  })
})
