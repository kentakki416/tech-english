import { buildExpiredAttemptRedirectHref, buildRetryHref } from "@/features/attempt/attempt-retry"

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

describe("buildExpiredAttemptRedirectHref", () => {
  describe("正常系", () => {
    it("公開中の問題は、その問題の開始確認を返す", () => {
      expect(buildExpiredAttemptRedirectHref({ id: 160, passage: { id: 119, difficulty: 1, is_published: true, title: "Responding to events", word_count: 325 } })).toBe("/passages/119")
    })
  })

  describe("異常系", () => {
    it("公開を終了した問題は、開始確認（404）ではなく期限切れを伝える解答の URL を返す", () => {
      expect(buildExpiredAttemptRedirectHref({ id: 160, passage: { id: 117, difficulty: 1, is_published: false, title: "Responding to events", word_count: 325 } })).toBe("/attempts/160")
    })
  })
})
