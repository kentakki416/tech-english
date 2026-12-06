import {
  buildGrammarTestProgressKey,
  clearGrammarTestProgress,
  readGrammarTestProgress,
  writeGrammarTestProgress,
} from "@/features/grammar/test-progress-storage"

const KEY = buildGrammarTestProgressKey(12, "passive-voice")

const PROGRESS = {
  activeSeconds: 95,
  answers: {
    "error-returned-when": { tokens: ["This", "error", "is", "returned"], type: "reorder" as const },
    "logs-are-kept": { text: "are kept", type: "fill_blank" as const },
    "was-deprecated": { choice_index: 1, type: "choice" as const },
  },
  clientActivityId: "0c7e5f2a-9b14-4d36-8a1e-2f6b3c9d4e51",
  currentIndex: 3,
  exercisesFingerprint: "[]",
  isSubmitPending: false,
  savedAt: 1_700_000_000_000,
}

describe("test-progress-storage", () => {
  afterEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  describe("正常系", () => {
    it("キーにユーザーの ID と章のキーを入れる", () => {
      expect(KEY).toBe("grammar-test-progress:12:passive-voice")
    })

    it("保存した答え・番号・秒数・client_activity_id を読める", () => {
      writeGrammarTestProgress(KEY, PROGRESS)
      expect(readGrammarTestProgress(KEY)).toEqual({ ...PROGRESS, version: 1 })
    })

    it("消すと読めない", () => {
      writeGrammarTestProgress(KEY, PROGRESS)
      clearGrammarTestProgress(KEY)
      expect(readGrammarTestProgress(KEY)).toBeNull()
    })

    it("client_activity_id を渡すと、その受験の保存だけを消し、別のタブで始めた受験の保存は残す", () => {
      writeGrammarTestProgress(KEY, PROGRESS)
      clearGrammarTestProgress(KEY, "another-activity")
      expect(readGrammarTestProgress(KEY)).not.toBeNull()
      clearGrammarTestProgress(KEY, PROGRESS.clientActivityId)
      expect(readGrammarTestProgress(KEY)).toBeNull()
    })
  })

  describe("異常系", () => {
    it("保存が無ければ null", () => {
      expect(readGrammarTestProgress(KEY)).toBeNull()
    })

    it("版が違う保存は null", () => {
      window.localStorage.setItem(KEY, JSON.stringify({ ...PROGRESS, version: 2 }))
      expect(readGrammarTestProgress(KEY)).toBeNull()
    })

    it("壊れた JSON は null", () => {
      window.localStorage.setItem(KEY, "{")
      expect(readGrammarTestProgress(KEY)).toBeNull()
    })

    it("答えの形が違う保存は null", () => {
      window.localStorage.setItem(KEY, JSON.stringify({ ...PROGRESS, answers: { a: { choice_index: "1", type: "choice" } }, version: 1 }))
      expect(readGrammarTestProgress(KEY)).toBeNull()
    })

    it("localStorage が例外を投げても、読み書きと消すのは例外にならない", () => {
      vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
        throw new Error("SecurityError")
      })
      vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("QuotaExceededError")
      })
      vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
        throw new Error("SecurityError")
      })
      expect(() => writeGrammarTestProgress(KEY, PROGRESS)).not.toThrow()
      expect(readGrammarTestProgress(KEY)).toBeNull()
      expect(() => clearGrammarTestProgress(KEY)).not.toThrow()
    })
  })
})
