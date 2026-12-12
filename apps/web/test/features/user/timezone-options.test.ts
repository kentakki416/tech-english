import { groupTimezoneOptions } from "@/features/user/timezone-options"

describe("groupTimezoneOptions", () => {
  describe("正常系", () => {
    it("よく使うタイムゾーンを国・地域の名前付きで先に出し、すべての一覧からは外す", () => {
      const groups = groupTimezoneOptions("Asia/Tokyo", ["Africa/Abidjan", "Asia/Tokyo", "Europe/Paris"])

      expect(groups.common[0]).toEqual({ label: "日本（Asia/Tokyo）", value: "Asia/Tokyo" })
      expect(groups.others).toEqual([
        { label: "Africa/Abidjan", value: "Africa/Abidjan" },
        { label: "Europe/Paris", value: "Europe/Paris" },
      ])
    })

    it("今の値がどちらの一覧にも無ければ（別名など）、よく使うものの先頭に足す", () => {
      const groups = groupTimezoneOptions("Asia/Calcutta", ["Asia/Tokyo"])

      expect(groups.common[0]).toEqual({ label: "Asia/Calcutta", value: "Asia/Calcutta" })
    })

    it("今の値がすべての一覧にあれば、よく使うものには足さない", () => {
      const groups = groupTimezoneOptions("Europe/Paris", ["Europe/Paris"])

      expect(groups.common.map(({ value }) => value)).not.toContain("Europe/Paris")
      expect(groups.others).toEqual([{ label: "Europe/Paris", value: "Europe/Paris" }])
    })
  })
})
