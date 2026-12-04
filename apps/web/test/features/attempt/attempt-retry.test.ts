import { buildRetryHref } from "@/features/attempt/attempt-retry"

describe("buildRetryHref", () => {
  describe("正常系", () => {
    it("公開中の問題は、その問題の開始確認を返す", () => {
      expect(buildRetryHref({ id: 119, is_published: true })).toBe("/passages/119")
    })
  })

  describe("異常系", () => {
    it("公開中でない問題（非公開に戻された・公開中なら必ずある列が欠けている）は null を返す（開始確認が 404 になるため）", () => {
      expect(buildRetryHref({ id: 117, is_published: false })).toBeNull()
    })
  })
})
