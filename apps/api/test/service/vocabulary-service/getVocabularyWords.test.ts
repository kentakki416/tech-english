import type { VocabularyWord } from "../../../src/repository"
import { getVocabularyWords } from "../../../src/service/vocabulary-service"

import { buildEncounter, createMockUserRepository, createMockVocabularyRepository, USER } from "./fixtures"

/**
 * 段階 1・次に出す日 2026-10-20 のカードがある単語を、見出し語ごとに 1 語ずつ作る
 */
const buildLearningWords = (lemmas: string[]): VocabularyWord[] =>
  lemmas.map((lemma, index) => ({
    card: { dueDate: "2026-10-20", id: index + 1, lemma, stage: 1 },
    encounter: buildEncounter(lemma),
  }))

describe("getVocabularyWords", () => {
  describe("正常系", () => {
    it("区分と cursor で limit + 1 語を読み、limit より多ければ limit 語と、そのページの最後の見出し語を次の cursor にして返す", async () => {
      const vocabularyRepository = createMockVocabularyRepository()
      vocabularyRepository.findWords.mockResolvedValue(buildLearningWords(["escape hatch", "logic", "opt out of"]))

      const result = await getVocabularyWords(
        { cursor: "deprecate", limit: 2, status: "learning", userId: USER.id },
        { userRepository: createMockUserRepository(), vocabularyRepository },
      )

      expect(result).toMatchObject({ ok: true, value: { nextCursor: "logic", words: [{ lemma: "escape hatch" }, { lemma: "logic" }] } })
      expect(vocabularyRepository.findWords).toHaveBeenCalledWith(USER.id, { cursor: "deprecate", lemmaPrefix: null, limit: 3, status: "learning" })
    })

    it("見出し語の始まりを、前後の空白を除いた小文字にそろえて、区分と cursor と一緒にリポジトリに渡す", async () => {
      const vocabularyRepository = createMockVocabularyRepository()
      vocabularyRepository.findWords.mockResolvedValue([{ card: null, encounter: buildEncounter("opt out of") }])

      const result = await getVocabularyWords(
        { cursor: "deprecate", lemmaPrefix: " OpT ", limit: 2, status: "new", userId: USER.id },
        { userRepository: createMockUserRepository(), vocabularyRepository },
      )

      expect(result).toMatchObject({ ok: true, value: { nextCursor: null, words: [{ lemma: "opt out of" }] } })
      expect(vocabularyRepository.findWords).toHaveBeenCalledWith(USER.id, { cursor: "deprecate", lemmaPrefix: "opt", limit: 3, status: "new" })
    })

    it("読めた語がちょうど limit 語なら続きは無く、次の cursor は null（境界値）", async () => {
      const vocabularyRepository = createMockVocabularyRepository()
      vocabularyRepository.findWords.mockResolvedValue(buildLearningWords(["escape hatch", "logic"]))

      const result = await getVocabularyWords(
        { limit: 2, status: "learning", userId: USER.id },
        { userRepository: createMockUserRepository(), vocabularyRepository },
      )

      expect(result).toMatchObject({ ok: true, value: { nextCursor: null, words: [{ lemma: "escape hatch" }, { lemma: "logic" }] } })
    })

    it("cursor と見出し語の始まりが無ければ絞らずに先頭から読み、カードの段階と次に出す日を付けたカードと同じ中身で返す。まだ出ていない単語は段階も次に出す日も null", async () => {
      const vocabularyRepository = createMockVocabularyRepository()
      vocabularyRepository.findWords.mockResolvedValue([
        { card: null, encounter: buildEncounter("logic") },
        { card: { dueDate: null, id: 3, lemma: "render", stage: 4 }, encounter: buildEncounter("render") },
      ])

      const result = await getVocabularyWords(
        { limit: 20, status: "new", userId: USER.id },
        { userRepository: createMockUserRepository(), vocabularyRepository },
      )

      expect(result).toMatchObject({
        ok: true,
        value: {
          nextCursor: null,
          words: [
            { dueDate: null, lemma: "logic", meaningJa: "logic の意味", meaningSource: "dictionary", sentence: { text: expect.stringContaining("logic") }, stage: null },
            { dueDate: null, lemma: "render", meaningJa: "render の意味", meaningSource: "dictionary", stage: 4 },
          ],
        },
      })
      expect(vocabularyRepository.findWords).toHaveBeenCalledWith(USER.id, { cursor: null, lemmaPrefix: null, limit: 21, status: "new" })
    })
  })

  describe("異常系", () => {
    it("ユーザーが無ければ 401 で、単語帳のリポジトリを呼ばない", async () => {
      const userRepository = createMockUserRepository()
      userRepository.findById.mockResolvedValue(null)
      const vocabularyRepository = createMockVocabularyRepository()

      const result = await getVocabularyWords({ limit: 20, status: "mastered", userId: USER.id }, { userRepository, vocabularyRepository })

      expect(result).toMatchObject({ error: { statusCode: 401, type: "UNAUTHORIZED" }, ok: false })
      expect(vocabularyRepository.findWords).not.toHaveBeenCalled()
    })

    it("リポジトリが throw したらそのまま reject する", async () => {
      const vocabularyRepository = createMockVocabularyRepository()
      vocabularyRepository.findWords.mockRejectedValue(new Error("Database connection failed"))

      await expect(
        getVocabularyWords({ limit: 20, status: "mastered", userId: USER.id }, { userRepository: createMockUserRepository(), vocabularyRepository }),
      ).rejects.toThrow()
    })
  })
})
