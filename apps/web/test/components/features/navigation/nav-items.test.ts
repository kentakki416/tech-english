import { DESIGN_GALLERY_NAV_ITEM, isCompactNavPath, isNavItemActive, NAV_ITEMS, type NavItem, type NavItemKey } from "@/components/features/navigation/nav-items"

/**
 * NAV_ITEMS から key の項目を返す。無ければ例外を投げる
 */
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

    it("文法は章の一覧・章のトップ・節のページで今いる項目にする", () => {
      for (const pathname of ["/grammar", "/grammar/passive-voice", "/grammar/passive-voice/basics"]) {
        expect(isNavItemActive(pathname, findItem("grammar"))).toBe(true)
      }
    })

    it("項目はホーム・読解・単語・文法・進捗の順", () => {
      expect(NAV_ITEMS.map(item => item.key)).toEqual(["home", "passages", "vocabulary", "grammar", "progress"])
    })

    it("進捗は学習履歴でも今いる項目にする", () => {
      expect(isNavItemActive("/progress", findItem("progress"))).toBe(true)
      expect(isNavItemActive("/progress/history", findItem("progress"))).toBe(true)
    })

    it("どの URL でも、今いる項目は多くても 1 つ（デザインの見本を足しても）", () => {
      for (const pathname of ["/", "/passages/42", "/vocabulary", "/grammar/passive-voice", "/progress/history", "/settings", "/design"]) {
        expect([...NAV_ITEMS, DESIGN_GALLERY_NAV_ITEM].filter(item => isNavItemActive(pathname, item)).length).toBeLessThanOrEqual(1)
      }
    })
  })

  describe("異常系", () => {
    it("区切りでない前方一致は今いる項目にしない", () => {
      expect(isNavItemActive("/passages-archive", findItem("passages"))).toBe(false)
      expect(isNavItemActive("/progressive", findItem("progress"))).toBe(false)
      expect(isNavItemActive("/grammar-x", findItem("grammar"))).toBe(false)
    })

    it("設定ではどの項目も今いる項目にしない", () => {
      expect(NAV_ITEMS.some(item => isNavItemActive("/settings", item))).toBe(false)
      expect(NAV_ITEMS.some(item => isNavItemActive("/settings/delete-account", item))).toBe(false)
    })
  })
})

describe("isCompactNavPath", () => {
  describe("正常系", () => {
    it("文法の節のページではナビを畳む", () => {
      expect(isCompactNavPath("/grammar/passive-voice/basics")).toBe(true)
    })
  })

  describe("異常系", () => {
    it("文法の章の一覧・章のトップ・節より深いパスとほかの画面では畳まない", () => {
      for (const pathname of ["/grammar", "/grammar/passive-voice", "/grammar/passive-voice/basics/x", "/passages/1", "/"]) {
        expect(isCompactNavPath(pathname)).toBe(false)
      }
    })
  })
})
