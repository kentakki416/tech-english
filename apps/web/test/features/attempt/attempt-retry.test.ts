import { buildExpiredAttemptGuide, buildExpiredResultRedirectHref, buildRetryHref } from "@/features/attempt/attempt-retry"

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

describe("buildExpiredAttemptGuide", () => {
  describe("正常系", () => {
    it("公開中の問題は、新しく挑戦できると書き、「問題を開く」で開始確認へ送る", () => {
      expect(buildExpiredAttemptGuide({ id: 119, is_published: true })).toEqual({
        canRetry: true,
        message: "開始から 24 時間が過ぎたため、この挑戦は提出できません。問題を開くと、新しく挑戦できます。",
        nextHref: "/passages/119",
        nextLabel: "問題を開く",
      })
    })
  })

  describe("異常系", () => {
    it("公開を終了した問題は、新しく挑戦できるとは書かず、「ほかの問題を選ぶ」で読解の一覧へ案内する（上の戻るリンクの「読解の一覧に戻る」と同じ名前を並べない）", () => {
      expect(buildExpiredAttemptGuide({ id: 117, is_published: false })).toEqual({
        canRetry: false,
        message: "開始から 24 時間が過ぎたため、この挑戦は提出できません。この問題は公開を終了したので、読解の一覧からほかの問題を選んでください。",
        nextHref: "/passages",
        nextLabel: "ほかの問題を選ぶ",
      })
    })
  })
})

describe("buildExpiredResultRedirectHref", () => {
  describe("正常系", () => {
    it("公開中の問題は、その問題の開始確認を返す", () => {
      expect(buildExpiredResultRedirectHref({ id: 160, passage: { id: 119, difficulty: 1, is_published: true, title: "Responding to events", word_count: 325 } })).toBe("/passages/119")
    })
  })

  describe("異常系", () => {
    it("公開を終了した問題は、開始確認（404）ではなく期限切れを伝える解答の URL を返す", () => {
      expect(buildExpiredResultRedirectHref({ id: 160, passage: { id: 117, difficulty: 1, is_published: false, title: "Responding to events", word_count: 325 } })).toBe("/attempts/160")
    })
  })
})
