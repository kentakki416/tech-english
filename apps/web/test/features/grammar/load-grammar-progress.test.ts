import type { GetGrammarProgressResponse } from "@repo/api-schema"

import { grammarProgressApi } from "@/features/grammar/grammar-progress.api"
import { loadGrammarProgress } from "@/features/grammar/load-grammar-progress"
import { getAccessToken } from "@/libs/auth"

vi.mock("@/libs/auth", () => ({ getAccessToken: vi.fn() }))
vi.mock("@/features/grammar/grammar-progress.api", () => ({ grammarProgressApi: { get: vi.fn() } }))

describe("loadGrammarProgress", () => {
  afterEach(() => {
    vi.mocked(grammarProgressApi.get).mockReset()
  })

  describe("正常系", () => {
    it("ログインしていれば、api の自分の進みを返す", async () => {
      const progress: GetGrammarProgressResponse = { locked_chapter_keys: ["relative-clauses"], sections: [], tests: [] }
      vi.mocked(getAccessToken).mockResolvedValue("access-1")
      vi.mocked(grammarProgressApi.get).mockResolvedValue(progress)

      expect(await loadGrammarProgress()).toEqual(progress)
    })

    it("ログインしていなければ、api を呼ばずに、何も始めておらず鍵の章も無い進みを返す", async () => {
      vi.mocked(getAccessToken).mockResolvedValue(null)

      expect(await loadGrammarProgress()).toEqual({ locked_chapter_keys: [], sections: [], tests: [] })
      expect(grammarProgressApi.get).not.toHaveBeenCalled()
    })
  })
})
