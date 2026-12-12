import { type PassageAudioManifest, PLAN_LIMITS, VOCABULARY_DAILY_NEW_WORD_LIMIT } from "@repo/domain"

import type { PassageAudioWithPassage, WordAudioRepository } from "../../../src/repository"
import { getVocabularySession } from "../../../src/service/vocabulary-service"
import { buildPassageAudio } from "../../fixture/passage-audio"
import { PASSAGE_BLOCKS } from "../../fixture/passage-content"
import { createMockPassageAudioRepository } from "../../fixture/passage-repository-mock"
import { buildUserSubscription } from "../plan-service/fixtures"

import { buildEncounter, createMockUserRepository, createMockUserSubscriptionRepository, createMockVocabularyRepository, FIXED_NOW, USER } from "./fixtures"

const AUDIO_BASE = "https://cdn.example.com"

/**
 * 今日の復習のカードを count 枚作る。見出し語は due-{番号}
 */
const buildDueCards = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    card: { dueDate: "2026-10-15", id: index + 1, lemma: `due-${index}`, stage: index % 4 },
    encounter: buildEncounter(`due-${index}`),
  }))

const SENTENCE_BLOCK = PASSAGE_BLOCKS[2]?.text ?? ""

/**
 * 「logic」の 1 文（PASSAGE_BLOCKS のブロック 2 全体）の最初と最後の単語に時刻を付けたマニフェスト。間の単語は省く
 */
const LOGIC_MANIFEST: PassageAudioManifest = {
  blocks: [
    {
      blockIndex: 2,
      parts: [{
        durationMs: 6000,
        key: "passages/5/hash/2-0.mp3",
        words: [[120, 300, 0, 2], [5200, 5800, SENTENCE_BLOCK.length - 7, SENTENCE_BLOCK.length - 1]],
      }],
    },
  ],
}

/**
 * 音声を作った後に公開し直されていない、公開中の問題の音声
 */
const READY_AUDIO: PassageAudioWithPassage = {
  audio: buildPassageAudio({ manifest: LOGIC_MANIFEST, passageId: 5 }),
  passage: { publishedAt: new Date("2026-10-12T03:00:00.000Z"), status: "published" },
}

/**
 * まだ出ていない新しい単語が 1 日の上限より多く、今日はまだ新しい単語を始めていない
 */
const COUNTS_WITH_MANY_NEW_WORDS = { dueCount: 0, learningCount: 0, masteredCount: 0, newCount: 300, newStartedTodayCount: 0, nextDueDate: null }

/**
 * getVocabularySession に渡す repo の mock を作る。単語帳の数は COUNTS_WITH_MANY_NEW_WORDS で、読み上げの音声は無い。既定は Free（購読の行が無い）
 */
const setup = () => {
  const userRepository = createMockUserRepository()
  const userSubscriptionRepository = createMockUserSubscriptionRepository()
  const vocabularyRepository = createMockVocabularyRepository()
  vocabularyRepository.summarize.mockResolvedValue(COUNTS_WITH_MANY_NEW_WORDS)
  const passageAudioRepository = createMockPassageAudioRepository()
  passageAudioRepository.findByPassageIds.mockResolvedValue(new Map())
  const wordAudioRepository = {
    findReadyKeysByLemmas: vi.fn<WordAudioRepository["findReadyKeysByLemmas"]>().mockResolvedValue(new Map()),
  } satisfies WordAudioRepository
  return {
    passageAudioRepository,
    repo: { passageAudioRepository, userRepository, userSubscriptionRepository, vocabularyRepository, wordAudioRepository },
    userRepository,
    userSubscriptionRepository,
    vocabularyRepository,
    wordAudioRepository,
  }
}

const DEPS = { audioPublicUrlBase: AUDIO_BASE, now: FIXED_NOW, promoProUntil: null }

describe("getVocabularySession", () => {
  describe("正常系", () => {
    it("今日の復習が 10 枚なら新しい単語を引かない", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.summarize.mockResolvedValue({ ...COUNTS_WITH_MANY_NEW_WORDS, dueCount: 10 })
      vocabularyRepository.findDueCards.mockResolvedValue(buildDueCards(10))

      const result = await getVocabularySession(USER.id, repo, DEPS)

      expect(result.ok && result.value.cards).toHaveLength(10)
      expect(vocabularyRepository.findNewEncounters).not.toHaveBeenCalled()
    })

    it("今日の復習が 3 枚なら新しい単語を 7 件引き、復習 → 新しい単語の順に並べる（新しい単語の段階は null）", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.summarize.mockResolvedValue({ ...COUNTS_WITH_MANY_NEW_WORDS, dueCount: 3 })
      vocabularyRepository.findDueCards.mockResolvedValue(buildDueCards(3))
      vocabularyRepository.findNewEncounters.mockResolvedValue([buildEncounter("logic")])

      const result = await getVocabularySession(USER.id, repo, DEPS)

      expect(vocabularyRepository.findNewEncounters).toHaveBeenCalledWith(USER.id, 7)
      expect(result.ok && result.value.cards.map((card) => [card.lemma, card.stage])).toEqual([
        ["due-0", 0],
        ["due-1", 1],
        ["due-2", 2],
        ["logic", null],
      ])
    })

    it.each([
      ["今日の分が 1 回分より多い", { dueCount: 12, newCount: 5 }, { due: 10, new: 0 }, 7],
      ["今日の分がちょうど 1 回分", { dueCount: 3, newCount: 7 }, { due: 3, new: 7 }, 0],
      ["今日の分が 1 回分より少ない", { dueCount: 1, newCount: 2 }, { due: 1, new: 2 }, 0],
    ])("%s：今日の残りは、今日の復習と新しい単語の数からこの 1 回分に選んだ数を引いた枚数（%o）", async (_label, counts, selected, remainingCount) => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.summarize.mockResolvedValue({ ...COUNTS_WITH_MANY_NEW_WORDS, ...counts })
      vocabularyRepository.findDueCards.mockResolvedValue(buildDueCards(selected.due))
      vocabularyRepository.findNewEncounters.mockResolvedValue(Array.from({ length: selected.new }, (_, index) => buildEncounter(`new-${index}`)))

      const result = await getVocabularySession(USER.id, repo, DEPS)

      expect(result.ok && result.value.remainingCount).toBe(remainingCount)
      expect(vocabularyRepository.summarize).toHaveBeenCalledWith(USER.id, "2026-10-15")
    })

    it.each([
      ["Asia/Tokyo", "2026-10-15"],
      ["UTC", "2026-10-14"],
    ])("今日は users.timezone（%s）で求める（%s）", async (timezone, today) => {
      const { repo, userRepository, vocabularyRepository } = setup()
      userRepository.findById.mockResolvedValue({ ...USER, timezone })

      const result = await getVocabularySession(USER.id, repo, DEPS)

      expect(result).toMatchObject({ ok: true, value: { cards: [], today } })
      expect(vocabularyRepository.findDueCards).toHaveBeenCalledWith(USER.id, today, 10)
      expect(vocabularyRepository.summarize).toHaveBeenCalledWith(USER.id, today)
    })

    it("今日まだ新しい単語を始めていなければ、今日の残りには、まだ出ていない単語が多くても 1 日の上限までの新しい単語を数える", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.findNewEncounters.mockResolvedValue(Array.from({ length: 10 }, (_, index) => buildEncounter(`new-${index}`)))

      const result = await getVocabularySession(USER.id, repo, DEPS)

      expect(vocabularyRepository.findNewEncounters).toHaveBeenCalledWith(USER.id, 10)
      expect(result.ok && result.value.remainingCount).toBe(VOCABULARY_DAILY_NEW_WORD_LIMIT - 10)
    })

    it("1 日の上限まであと 3 語なら、新しい単語を 3 件だけ引き、今日の残りに上限を超える新しい単語を数えない", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.summarize.mockResolvedValue({ ...COUNTS_WITH_MANY_NEW_WORDS, dueCount: 2, newStartedTodayCount: VOCABULARY_DAILY_NEW_WORD_LIMIT - 3 })
      vocabularyRepository.findDueCards.mockResolvedValue(buildDueCards(2))
      vocabularyRepository.findNewEncounters.mockResolvedValue([buildEncounter("logic"), buildEncounter("effect"), buildEncounter("hatch")])

      const result = await getVocabularySession(USER.id, repo, DEPS)

      expect(vocabularyRepository.findNewEncounters).toHaveBeenCalledWith(USER.id, 3)
      expect(result.ok && result.value.cards).toHaveLength(5)
      expect(result.ok && result.value.remainingCount).toBe(0)
    })

    it("今日の新しい単語が 1 日の上限に達していれば新しい単語を引かず、今日の復習は上限に数えずに 1 回分まで出し、入らなかった復習を残りに数える", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.summarize.mockResolvedValue({ ...COUNTS_WITH_MANY_NEW_WORDS, dueCount: 15, newStartedTodayCount: VOCABULARY_DAILY_NEW_WORD_LIMIT })
      vocabularyRepository.findDueCards.mockResolvedValue(buildDueCards(10))

      const result = await getVocabularySession(USER.id, repo, DEPS)

      expect(vocabularyRepository.findNewEncounters).not.toHaveBeenCalled()
      expect(result.ok && result.value.cards).toHaveLength(10)
      expect(result.ok && result.value.remainingCount).toBe(5)
    })

    it("Free で今日の復習を上限の 3 枚手前まで答えていれば、復習は 3 枚だけ出し、余った枠を新しい単語で埋め、上限で出せない復習を残りに数えない", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.summarize.mockResolvedValue({ ...COUNTS_WITH_MANY_NEW_WORDS, dueCount: 30 })
      vocabularyRepository.countCardsAndTodayReviews.mockResolvedValue({ cardCount: 100, reviewedTodayCount: PLAN_LIMITS.vocabularyDailyReviews - 3 })
      vocabularyRepository.findDueCards.mockResolvedValue(buildDueCards(10))
      vocabularyRepository.findNewEncounters.mockResolvedValue(Array.from({ length: 7 }, (_, index) => buildEncounter(`new-${index}`)))

      const result = await getVocabularySession(USER.id, repo, DEPS)

      expect(result.ok && result.value.cards.map((card) => card.lemma)).toEqual(["due-0", "due-1", "due-2", ...Array.from({ length: 7 }, (_, index) => `new-${index}`)])
      expect(vocabularyRepository.findNewEncounters).toHaveBeenCalledWith(USER.id, 7)
      expect(result.ok && result.value.remainingCount).toBe(VOCABULARY_DAILY_NEW_WORD_LIMIT - 7)
    })

    it("Free で今日の復習が上限に達し、カードも上限なら、今日の復習があってもまだ出ていない単語があってもカードを出さず、残りも 0", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.summarize.mockResolvedValue({ ...COUNTS_WITH_MANY_NEW_WORDS, dueCount: 30 })
      vocabularyRepository.countCardsAndTodayReviews.mockResolvedValue({ cardCount: PLAN_LIMITS.vocabularyCards, reviewedTodayCount: PLAN_LIMITS.vocabularyDailyReviews })
      vocabularyRepository.findDueCards.mockResolvedValue(buildDueCards(10))

      const result = await getVocabularySession(USER.id, repo, DEPS)

      expect(result).toMatchObject({ ok: true, value: { cards: [], remainingCount: 0 } })
      expect(vocabularyRepository.findNewEncounters).not.toHaveBeenCalled()
    })

    it("Free でカードが上限の 2 枚手前なら、1 日の新しい単語の上限に余りがあっても新しい単語は 2 件だけ引く（両方の上限が効く）", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.countCardsAndTodayReviews.mockResolvedValue({ cardCount: PLAN_LIMITS.vocabularyCards - 2, reviewedTodayCount: 0 })
      vocabularyRepository.findNewEncounters.mockResolvedValue([buildEncounter("logic"), buildEncounter("effect")])

      const result = await getVocabularySession(USER.id, repo, DEPS)

      expect(vocabularyRepository.findNewEncounters).toHaveBeenCalledWith(USER.id, 2)
      expect(result.ok && result.value.remainingCount).toBe(0)
    })

    it("Pro は今日の復習とカードが Free の上限を超えていても、上限で切らずに 1 回分まで出す", async () => {
      const { repo, userSubscriptionRepository, vocabularyRepository } = setup()
      userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ userId: USER.id }))
      vocabularyRepository.summarize.mockResolvedValue({ ...COUNTS_WITH_MANY_NEW_WORDS, dueCount: 30 })
      vocabularyRepository.countCardsAndTodayReviews.mockResolvedValue({ cardCount: PLAN_LIMITS.vocabularyCards, reviewedTodayCount: PLAN_LIMITS.vocabularyDailyReviews })
      vocabularyRepository.findDueCards.mockResolvedValue(buildDueCards(10))

      const result = await getVocabularySession(USER.id, repo, DEPS)

      expect(result.ok && result.value.cards).toHaveLength(10)
      expect(result.ok && result.value.remainingCount).toBe(20 + VOCABULARY_DAILY_NEW_WORD_LIMIT)
    })

    it("読み取りだけなので、タイムゾーンは primary を指定せずに読む（read replica から読む）", async () => {
      const { repo, userRepository } = setup()

      await getVocabularySession(USER.id, repo, DEPS)

      expect(userRepository.findById.mock.calls).toEqual([[USER.id]])
    })

    it("中身を組み立てられない材料（意味が無い）は飛ばす", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.findNewEncounters.mockResolvedValue([buildEncounter("logic", { dictionaryMeaningJa: null }), buildEncounter("effect")])

      const result = await getVocabularySession(USER.id, repo, DEPS)

      expect(result.ok && result.value.cards.map((card) => card.lemma)).toEqual(["effect"])
    })

    it("見出し語の音声が ready なら単語の URL、元の問題の音声が ready なら 1 文の最初の単語から最後の単語までの区間を返す", async () => {
      const { passageAudioRepository, repo, vocabularyRepository, wordAudioRepository } = setup()
      vocabularyRepository.findNewEncounters.mockResolvedValue([buildEncounter("logic")])
      wordAudioRepository.findReadyKeysByLemmas.mockResolvedValue(new Map([["logic", "words/abc.mp3"]]))
      passageAudioRepository.findByPassageIds.mockResolvedValue(new Map([[5, READY_AUDIO]]))

      const result = await getVocabularySession(USER.id, repo, DEPS)

      expect(result.ok && result.value.cards[0]?.pronunciation).toEqual({
        sentence: { endMs: 5800, startMs: 120, url: `${AUDIO_BASE}/passages/5/hash/2-0.mp3` },
        wordUrl: `${AUDIO_BASE}/words/abc.mp3`,
      })
    })

    it("見出し語と元の問題は、カードの数だけ引かずに 1 回ずつまとめて引く（同じ問題は 1 つにする）", async () => {
      const { passageAudioRepository, repo, vocabularyRepository, wordAudioRepository } = setup()
      vocabularyRepository.summarize.mockResolvedValue({ ...COUNTS_WITH_MANY_NEW_WORDS, dueCount: 3 })
      vocabularyRepository.findDueCards.mockResolvedValue(buildDueCards(3))
      vocabularyRepository.findNewEncounters.mockResolvedValue([buildEncounter("logic")])

      await getVocabularySession(USER.id, repo, DEPS)

      expect(wordAudioRepository.findReadyKeysByLemmas.mock.calls).toEqual([[["due-0", "due-1", "due-2", "logic"]]])
      expect(passageAudioRepository.findByPassageIds.mock.calls).toEqual([[[5]]])
    })

    it("最初の束の語は、見出し語の音声だけを返し（1 文の読み上げは null）、元の問題の音声を引かない", async () => {
      const { passageAudioRepository, repo, vocabularyRepository, wordAudioRepository } = setup()
      vocabularyRepository.findNewEncounters.mockResolvedValue([
        buildEncounter("ensure", {
          passage: null,
          starter: { id: 3, citation: "自作", meaningJa: "確実にする", noteJa: null, partOfSpeech: "動詞", sentence: "Ensure that the port is free." },
          surface: "Ensure",
        }),
      ])
      wordAudioRepository.findReadyKeysByLemmas.mockResolvedValue(new Map([["ensure", "words/ensure.mp3"]]))

      const result = await getVocabularySession(USER.id, repo, DEPS)

      expect(result.ok && result.value.cards[0]).toMatchObject({
        citation: "自作",
        meaningSource: "starter",
        passage: null,
        pronunciation: { sentence: null, wordUrl: `${AUDIO_BASE}/words/ensure.mp3` },
        sentence: { highlightEnd: 6, highlightStart: 0, text: "Ensure that the port is free." },
      })
      expect(passageAudioRepository.findByPassageIds.mock.calls).toEqual([[[]]])
    })

    it("見出し語の音声がまだ無い・元の問題の音声が無いカードは、単語も 1 文も null", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.findNewEncounters.mockResolvedValue([buildEncounter("logic")])

      const result = await getVocabularySession(USER.id, repo, DEPS)

      expect(result.ok && result.value.cards[0]?.pronunciation).toEqual({ sentence: null, wordUrl: null })
    })
  })

  describe("異常系", () => {
    it("ユーザーが無ければ 401 で、単語帳のリポジトリを呼ばない", async () => {
      const { repo, userRepository, vocabularyRepository } = setup()
      userRepository.findById.mockResolvedValue(null)

      const result = await getVocabularySession(USER.id, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 401, type: "UNAUTHORIZED" }, ok: false })
      expect(vocabularyRepository.findDueCards).not.toHaveBeenCalled()
    })

    it("数えた後に候補が増えて、選んだ数が数えた数を超えても、残りは 0 より小さくならない", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.summarize.mockResolvedValue({ ...COUNTS_WITH_MANY_NEW_WORDS, newCount: 1 })
      vocabularyRepository.findNewEncounters.mockResolvedValue([buildEncounter("logic"), buildEncounter("effect")])

      const result = await getVocabularySession(USER.id, repo, DEPS)

      expect(result.ok && result.value.remainingCount).toBe(0)
    })

    it("リポジトリが throw したらそのまま reject する", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.findDueCards.mockRejectedValue(new Error("Database connection failed"))

      await expect(getVocabularySession(USER.id, repo, DEPS)).rejects.toThrow()
    })

    it.each([
      ["準備中（pending）", { ...READY_AUDIO, audio: buildPassageAudio({ manifest: null, status: "pending" }) }],
      ["非公開に戻した", { ...READY_AUDIO, passage: { ...READY_AUDIO.passage, status: "draft" as const } }],
      ["音声を作った後に公開し直した", { ...READY_AUDIO, passage: { ...READY_AUDIO.passage, publishedAt: new Date("2026-10-13T00:00:00.000Z") } }],
    ])("元の問題の音声が %s なら 1 文は null", async (_label, audio) => {
      const { passageAudioRepository, repo, vocabularyRepository } = setup()
      vocabularyRepository.findNewEncounters.mockResolvedValue([buildEncounter("logic")])
      passageAudioRepository.findByPassageIds.mockResolvedValue(new Map([[5, audio]]))

      const result = await getVocabularySession(USER.id, repo, DEPS)

      expect(result.ok && result.value.cards[0]?.pronunciation.sentence).toBeNull()
    })

    it("カードに 1 文が無い（本文に語句が見つからない）なら 1 文は null", async () => {
      const { passageAudioRepository, repo, vocabularyRepository } = setup()
      vocabularyRepository.findNewEncounters.mockResolvedValue([buildEncounter("missing", { surface: "not in the passage" })])
      passageAudioRepository.findByPassageIds.mockResolvedValue(new Map([[5, READY_AUDIO]]))

      const result = await getVocabularySession(USER.id, repo, DEPS)

      expect(result.ok && result.value.cards[0]?.pronunciation.sentence).toBeNull()
    })

    it("audioPublicUrlBase が null（本番で AUDIO_PUBLIC_URL_BASE が未設定）なら単語も 1 文も null で、音声のリポジトリを呼ばない", async () => {
      const { passageAudioRepository, repo, vocabularyRepository, wordAudioRepository } = setup()
      vocabularyRepository.findNewEncounters.mockResolvedValue([buildEncounter("logic")])

      const result = await getVocabularySession(USER.id, repo, { ...DEPS, audioPublicUrlBase: null })

      expect(result.ok && result.value.cards[0]?.pronunciation).toEqual({ sentence: null, wordUrl: null })
      expect(wordAudioRepository.findReadyKeysByLemmas).not.toHaveBeenCalled()
      expect(passageAudioRepository.findByPassageIds).not.toHaveBeenCalled()
    })
  })
})
