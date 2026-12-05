import { resolveLoadedPageTitle } from "@/libs/page-title"

const titles = {
  buildTitle: (passage: { title: string }) => passage.title,
  notFoundTitle: "問題が見つかりません",
}

describe("resolveLoadedPageTitle", () => {
  describe("正常系", () => {
    it("取得できたときは中身から題名を作る", async () => {
      await expect(resolveLoadedPageTitle(Promise.resolve({ title: "Understanding Closures" }), titles)).resolves.toBe("Understanding Closures")
    })
  })

  describe("異常系", () => {
    it("見つからない（null）ときは見つからない題名にする", async () => {
      await expect(resolveLoadedPageTitle(Promise.resolve(null), titles)).resolves.toBe("問題が見つかりません")
    })

    it("取得に失敗したときは、見つからない題名ではなく読み込めなかった題名にする", async () => {
      await expect(resolveLoadedPageTitle(Promise.reject(new TypeError("fetch failed")), titles)).resolves.toBe("ページを読み込めませんでした")
    })
  })
})
