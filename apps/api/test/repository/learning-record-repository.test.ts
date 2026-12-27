import { eq, passages } from "@repo/db"

import { DrizzleGrammarProgressRepository } from "../../src/repository/drizzle/grammar-progress-repository"
import { DrizzleLearningRecordRepository } from "../../src/repository/drizzle/learning-record-repository"
import { DrizzleTransactionRunner } from "../../src/repository/drizzle/transaction-runner"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../controller/setup"
import { insertGrammarActivity, insertGrammarAnswer, insertGrammarProgress } from "../fixture/grammar-progress"
import { insertPathCompletion } from "../fixture/learning-path"
import { createSubmittedAttempt } from "../fixture/learning-record"
import {
  insertAttemptUser,
  insertGeneratedPassage,
  insertPassageContent,
  insertPassageDocument,
  insertPassageSource,
  insertPublishedPassage,
  insertReadingAttempt,
} from "../fixture/passage"
import { insertVocabularyCard, insertVocabularyReview } from "../fixture/vocabulary"

const learningRecordRepository = new DrizzleLearningRecordRepository(testDb)

/**
 * ISO 8601 の文字列を Date にする
 */
const parseIsoDate = (iso: string): Date => new Date(iso)

/**
 * 設問 3 問（要旨・詳細・語義の順）つきの公開中の問題を入れ、問題の ID と設問の ID を返す
 */
const insertPassageWithQuestions = async (title = "Synchronizing with Effects") => {
  const generated = await insertGeneratedPassage({ publishedAt: parseIsoDate("2026-10-01T03:00:00.000Z"), status: "published", title })
  return { id: generated.passage.id, questionIds: generated.questions.map((question) => question.id) }
}

/**
 * 数えてはいけない挑戦（そのユーザーの挑戦中・期限切れと、他のユーザーの提出済み）を入れる
 */
const insertNoiseAttempts = async (passageId: number, questionIds: number[], userId: number, studyDate: string) => {
  const otherUser = await insertAttemptUser()
  await insertReadingAttempt(passageId, { startedAt: parseIsoDate(`${studyDate}T01:00:00.000Z`), userId })
  await insertReadingAttempt(passageId, { startedAt: parseIsoDate(`${studyDate}T00:00:00.000Z`), status: "expired", userId })
  await createSubmittedAttempt({ elapsedSeconds: 999, passageId, questionIds, studyDate, userId: otherUser.id })
  return otherUser
}

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("LearningRecordRepository", () => {
  describe("提出していない挑戦・他のユーザーの挑戦", () => {
    describe("異常系", () => {
      it("挑戦中・期限切れの挑戦と他のユーザーの挑戦は、どのメソッドの結果にも入らない", async () => {
        const passage = await insertPassageWithQuestions()
        const user = await insertAttemptUser()
        await insertNoiseAttempts(passage.id, passage.questionIds, user.id, "2026-10-10")

        expect(await learningRecordRepository.findStudyDates(user.id)).toEqual([])
        expect(await learningRecordRepository.findSubmittedAttempts(user.id, { limit: 10 })).toEqual([])
        expect(await learningRecordRepository.summarizeAccuracyByQuestionType(user.id)).toEqual([])
        expect(await learningRecordRepository.summarizeByDate(user.id, { from: "2026-10-01", to: "2026-10-31" })).toEqual([])
        expect(await learningRecordRepository.summarizeNoAssistAccuracy(user.id)).toEqual({ correctCount: 0, questionCount: 0 })
        expect(await learningRecordRepository.summarizeTotals(user.id)).toEqual({
          attemptCount: 0,
          correctCount: 0,
          passageCount: 0,
          questionCount: 0,
          studySeconds: 0,
        })
      })
    })
  })

  describe("findStudyDates", () => {
    describe("正常系", () => {
      it("提出した挑戦の学習した日を、重複なしで日付の昇順に返す", async () => {
        const passage = await insertPassageWithQuestions()
        const user = await insertAttemptUser()
        await insertNoiseAttempts(passage.id, passage.questionIds, user.id, "2026-10-09")
        for (const studyDate of ["2026-10-11", "2026-09-30", "2026-10-11", "2026-10-01"]) {
          await createSubmittedAttempt({ passageId: passage.id, questionIds: passage.questionIds, studyDate, userId: user.id })
        }

        expect(await learningRecordRepository.findStudyDates(user.id)).toEqual(["2026-09-30", "2026-10-01", "2026-10-11"])
      })
    })
  })

  describe("summarizeByDate", () => {
    describe("正常系", () => {
      it("期間内の日ごとに、挑戦数・正答数・設問数・学習秒数をまとめて日付の昇順に返す", async () => {
        const passage = await insertPassageWithQuestions()
        const user = await insertAttemptUser()
        await insertNoiseAttempts(passage.id, passage.questionIds, user.id, "2026-10-06")
        await createSubmittedAttempt({
          correctness: [true, false, true],
          elapsedSeconds: 200,
          passageId: passage.id,
          questionIds: passage.questionIds,
          studyDate: "2026-10-06",
          userId: user.id,
        })
        await createSubmittedAttempt({
          correctness: [true, true, true],
          elapsedSeconds: 150,
          passageId: passage.id,
          questionIds: passage.questionIds,
          studyDate: "2026-10-06",
          userId: user.id,
        })
        await createSubmittedAttempt({
          correctness: [false, false, true],
          elapsedSeconds: 90,
          passageId: passage.id,
          questionIds: passage.questionIds,
          studyDate: "2026-10-08",
          userId: user.id,
        })

        expect(await learningRecordRepository.summarizeByDate(user.id, { from: "2026-10-05", to: "2026-10-11" })).toEqual([
          { attemptCount: 2, cardCount: 0, correctCount: 5, date: "2026-10-06", grammarSectionCount: 0, grammarTestCount: 0, questionCount: 6, rememberedCount: 0, studySeconds: 350 },
          { attemptCount: 1, cardCount: 0, correctCount: 1, date: "2026-10-08", grammarSectionCount: 0, grammarTestCount: 0, questionCount: 3, rememberedCount: 0, studySeconds: 90 },
        ])
      })

      it("from と to の日を含み、範囲外の日（前日・翌日）を含まない（境界値）", async () => {
        const passage = await insertPassageWithQuestions()
        const user = await insertAttemptUser()
        for (const studyDate of ["2026-10-04", "2026-10-05", "2026-10-11", "2026-10-12"]) {
          await createSubmittedAttempt({ passageId: passage.id, questionIds: passage.questionIds, studyDate, userId: user.id })
        }

        const summaries = await learningRecordRepository.summarizeByDate(user.id, { from: "2026-10-05", to: "2026-10-11" })

        expect(summaries.map((summary) => summary.date)).toEqual(["2026-10-05", "2026-10-11"])
      })

      it("from と to が同じ日ならその日だけを返す", async () => {
        const passage = await insertPassageWithQuestions()
        const user = await insertAttemptUser()
        for (const studyDate of ["2026-10-10", "2026-10-11"]) {
          await createSubmittedAttempt({ passageId: passage.id, questionIds: passage.questionIds, studyDate, userId: user.id })
        }

        const summaries = await learningRecordRepository.summarizeByDate(user.id, { from: "2026-10-11", to: "2026-10-11" })

        expect(summaries.map((summary) => summary.date)).toEqual(["2026-10-11"])
      })
    })
  })

  describe("summarizeTotals", () => {
    describe("正常系", () => {
      it("挑戦数・解いた問題の数・正答数・設問数・学習秒数の累計を返す。同じ問題を 2 回解いても問題の数は 1", async () => {
        const passage = await insertPassageWithQuestions()
        const otherPassage = await insertPassageWithQuestions("Pod Lifecycle")
        const user = await insertAttemptUser()
        await insertNoiseAttempts(passage.id, passage.questionIds, user.id, "2026-10-10")
        await createSubmittedAttempt({
          correctness: [true, false, false],
          elapsedSeconds: 100,
          passageId: passage.id,
          questionIds: passage.questionIds,
          studyDate: "2026-10-09",
          userId: user.id,
        })
        await createSubmittedAttempt({
          correctness: [true, true, true],
          elapsedSeconds: 120,
          passageId: passage.id,
          questionIds: passage.questionIds,
          studyDate: "2026-10-10",
          userId: user.id,
        })
        await createSubmittedAttempt({
          correctness: [true, true, false],
          elapsedSeconds: 300,
          passageId: otherPassage.id,
          questionIds: otherPassage.questionIds,
          studyDate: "2026-10-10",
          userId: user.id,
        })

        expect(await learningRecordRepository.summarizeTotals(user.id)).toEqual({
          attemptCount: 3,
          correctCount: 6,
          passageCount: 2,
          questionCount: 9,
          studySeconds: 520,
        })
      })
    })
  })

  describe("summarizeAccuracyByQuestionType", () => {
    describe("正常系", () => {
      it("設問の種類ごとの設問数と正答数を返す（設問の無い種類は返さない）", async () => {
        const passage = await insertPassageWithQuestions()
        const user = await insertAttemptUser()
        await insertNoiseAttempts(passage.id, passage.questionIds, user.id, "2026-10-10")
        await createSubmittedAttempt({
          correctness: [true, false, false],
          passageId: passage.id,
          questionIds: passage.questionIds,
          studyDate: "2026-10-09",
          userId: user.id,
        })
        await createSubmittedAttempt({
          correctness: [true, true, false],
          passageId: passage.id,
          questionIds: passage.questionIds,
          studyDate: "2026-10-10",
          userId: user.id,
        })

        const counts = await learningRecordRepository.summarizeAccuracyByQuestionType(user.id)

        expect([...counts].sort((left, right) => left.type.localeCompare(right.type))).toEqual([
          { correctCount: 1, questionCount: 2, type: "detail" },
          { correctCount: 2, questionCount: 2, type: "main_idea" },
          { correctCount: 0, questionCount: 2, type: "vocabulary" },
        ])
      })
    })
  })

  describe("summarizeNoAssistAccuracy", () => {
    describe("正常系", () => {
      it("段落の和訳・設問の和訳・単語の意味・読み上げをどれも使わなかった挑戦だけの正答数と設問数を返す", async () => {
        const passage = await insertPassageWithQuestions()
        const user = await insertAttemptUser()
        const base = { passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-10", userId: user.id }
        await createSubmittedAttempt({ ...base, correctness: [true, true, false] })
        await createSubmittedAttempt({ ...base, correctness: [true, false, false] })
        await createSubmittedAttempt({ ...base, correctness: [true, true, true], translatedBlockCount: 1 })
        await createSubmittedAttempt({ ...base, correctness: [true, true, true], translatedQuestionCount: 1 })
        await createSubmittedAttempt({ ...base, correctness: [true, true, true], wordLookupCount: 1 })
        await createSubmittedAttempt({ ...base, correctness: [true, true, true], listenedBlockCount: 1 })

        expect(await learningRecordRepository.summarizeNoAssistAccuracy(user.id)).toEqual({ correctCount: 3, questionCount: 6 })
      })
    })
  })

  describe("findSubmittedAttempts", () => {
    /**
     * 提出日時の異なる 3 件と、同時刻の 2 件（id の降順に並ぶ）を入れる
     */
    const setupAttempts = async () => {
      const passage = await insertPassageWithQuestions()
      const otherPassage = await insertPassageWithQuestions("Pod Lifecycle")
      const user = await insertAttemptUser()
      const base = { passageId: passage.id, questionIds: passage.questionIds, userId: user.id }
      const oldest = await createSubmittedAttempt({ ...base, studyDate: "2026-10-09", submittedAt: parseIsoDate("2026-10-09T03:00:00.000Z") })
      const sameTimeFirst = await createSubmittedAttempt({ ...base, studyDate: "2026-10-10", submittedAt: parseIsoDate("2026-10-10T03:00:00.000Z") })
      const sameTimeSecond = await createSubmittedAttempt({ ...base, studyDate: "2026-10-10", submittedAt: parseIsoDate("2026-10-10T03:00:00.000Z") })
      const newest = await createSubmittedAttempt({
        correctness: [true, false, true],
        elapsedSeconds: 312,
        isOvertime: true,
        listenedBlockCount: 3,
        passageId: otherPassage.id,
        questionIds: otherPassage.questionIds,
        studyDate: "2026-10-11",
        submittedAt: parseIsoDate("2026-10-10T23:14:05.123Z"),
        translatedBlockCount: 1,
        translatedQuestionCount: 2,
        userId: user.id,
        wordLookupCount: 2,
      })
      await insertNoiseAttempts(passage.id, passage.questionIds, user.id, "2026-10-11")
      return { newest, oldest, otherPassage, sameTimeFirst, sameTimeSecond, user }
    }

    describe("正常系", () => {
      it("提出日時の新しい順（同時刻は id の降順）に、問題のタイトルつきで返す", async () => {
        const { newest, oldest, otherPassage, sameTimeFirst, sameTimeSecond, user } = await setupAttempts()

        const attempts = await learningRecordRepository.findSubmittedAttempts(user.id, { limit: 10 })

        expect(attempts.map((attempt) => attempt.id)).toEqual([newest.id, sameTimeSecond.id, sameTimeFirst.id, oldest.id])
        expect(attempts[0]).toEqual({
          id: newest.id,
          correctCount: 2,
          elapsedSeconds: 312,
          isOvertime: true,
          listenedBlockCount: 3,
          passageId: otherPassage.id,
          passageTitle: "Pod Lifecycle",
          questionCount: 3,
          studyDate: "2026-10-11",
          submittedAt: parseIsoDate("2026-10-10T23:14:05.123Z"),
          translatedBlockCount: 1,
          translatedQuestionCount: 2,
          wordLookupCount: 2,
        })
      })

      it("limit 件だけ返し、cursor の挑戦より後ろ（古い側）から続きを返す。同時刻の挑戦の間でも続きが取れる", async () => {
        const { newest, oldest, sameTimeFirst, sameTimeSecond, user } = await setupAttempts()

        const firstPage = await learningRecordRepository.findSubmittedAttempts(user.id, { limit: 2 })
        const secondPage = await learningRecordRepository.findSubmittedAttempts(user.id, { cursor: firstPage[1].id, limit: 2 })
        const lastPage = await learningRecordRepository.findSubmittedAttempts(user.id, { cursor: oldest.id, limit: 2 })

        expect(firstPage.map((attempt) => attempt.id)).toEqual([newest.id, sameTimeSecond.id])
        expect(secondPage.map((attempt) => attempt.id)).toEqual([sameTimeFirst.id, oldest.id])
        expect(lastPage).toEqual([])
      })

      it("date を指定するとその日（学習した日）の挑戦だけを返す", async () => {
        const { sameTimeFirst, sameTimeSecond, user } = await setupAttempts()

        const attempts = await learningRecordRepository.findSubmittedAttempts(user.id, { date: "2026-10-10", limit: 10 })

        expect(attempts.map((attempt) => attempt.id)).toEqual([sameTimeSecond.id, sameTimeFirst.id])
      })

      it("range を指定すると学習した日がその期間（from と to を含む）の挑戦だけを返し、limit を省くと全件（境界値）", async () => {
        const { newest, sameTimeFirst, sameTimeSecond, user } = await setupAttempts()

        const attempts = await learningRecordRepository.findSubmittedAttempts(user.id, { range: { from: "2026-10-10", to: "2026-10-11" } })

        expect(attempts.map((attempt) => attempt.id)).toEqual([newest.id, sameTimeSecond.id, sameTimeFirst.id])
      })

      it("date と cursor を組み合わせられる", async () => {
        const { sameTimeFirst, sameTimeSecond, user } = await setupAttempts()

        const attempts = await learningRecordRepository.findSubmittedAttempts(user.id, {
          cursor: sameTimeSecond.id,
          date: "2026-10-10",
          limit: 10,
        })

        expect(attempts.map((attempt) => attempt.id)).toEqual([sameTimeFirst.id])
      })
    })

    describe("異常系", () => {
      it("他のユーザーの挑戦・存在しない id を cursor にすると 0 件", async () => {
        const { user } = await setupAttempts()
        const passage = await insertPassageWithQuestions("Other")
        const otherUser = await insertAttemptUser()
        const othersAttempt = await createSubmittedAttempt({
          passageId: passage.id,
          questionIds: passage.questionIds,
          studyDate: "2026-10-12",
          userId: otherUser.id,
        })

        expect(await learningRecordRepository.findSubmittedAttempts(user.id, { cursor: othersAttempt.id, limit: 10 })).toEqual([])
        expect(await learningRecordRepository.findSubmittedAttempts(user.id, { cursor: 999_999, limit: 10 })).toEqual([])
      })
    })
  })

  describe("単語帳の答え（vocabulary-cards）", () => {
    /**
     * 2026-10-06 は挑戦だけ、10-07 は単語帳だけ、10-08 は両方。単語帳は 10-07 に 3 枚（覚えた 2）、10-08 に 1 枚（まだ）
     */
    const insertMixedStudy = async () => {
      const user = await insertAttemptUser()
      const passage = await insertPassageWithQuestions()
      await createSubmittedAttempt({ elapsedSeconds: 200, passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-06", userId: user.id })
      await createSubmittedAttempt({ elapsedSeconds: 100, passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-08", userId: user.id })
      const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
      await insertVocabularyReview(user.id, card.id, { activeSeconds: 10, grade: "remembered", studyDate: "2026-10-07" })
      await insertVocabularyReview(user.id, card.id, { activeSeconds: 20, grade: "remembered", studyDate: "2026-10-07" })
      await insertVocabularyReview(user.id, card.id, { activeSeconds: 30, grade: "forgot", studyDate: "2026-10-07" })
      await insertVocabularyReview(user.id, card.id, { activeSeconds: 5, grade: "forgot", studyDate: "2026-10-08" })
      return user
    }

    describe("正常系", () => {
      it("findStudyDates は挑戦だけの日・単語帳だけの日・両方の日を重複なしの昇順で返す", async () => {
        const user = await insertMixedStudy()

        expect(await learningRecordRepository.findStudyDates(user.id)).toEqual(["2026-10-06", "2026-10-07", "2026-10-08"])
      })

      it("summarizeByDate は単語帳だけの日も返し、両方の日の学習秒数は合計、挑戦数は挑戦だけ", async () => {
        const user = await insertMixedStudy()

        expect(await learningRecordRepository.summarizeByDate(user.id, { from: "2026-10-06", to: "2026-10-08" })).toEqual([
          { attemptCount: 1, cardCount: 0, correctCount: 3, date: "2026-10-06", grammarSectionCount: 0, grammarTestCount: 0, questionCount: 3, rememberedCount: 0, studySeconds: 200 },
          { attemptCount: 0, cardCount: 3, correctCount: 0, date: "2026-10-07", grammarSectionCount: 0, grammarTestCount: 0, questionCount: 0, rememberedCount: 2, studySeconds: 60 },
          { attemptCount: 1, cardCount: 1, correctCount: 3, date: "2026-10-08", grammarSectionCount: 0, grammarTestCount: 0, questionCount: 3, rememberedCount: 0, studySeconds: 105 },
        ])
      })

      it("summarizeByDate は期間の境界ちょうどの単語帳の答えを含め、外は含めない（境界値）", async () => {
        const user = await insertMixedStudy()

        expect((await learningRecordRepository.summarizeByDate(user.id, { from: "2026-10-07", to: "2026-10-07" })).map((day) => day.date)).toEqual(["2026-10-07"])
      })

      it("summarizeTotals は学習秒数にだけ単語帳の秒数を足し、挑戦数・問題数は変えない", async () => {
        const user = await insertMixedStudy()

        expect(await learningRecordRepository.summarizeTotals(user.id)).toMatchObject({ attemptCount: 2, passageCount: 1, studySeconds: 365 })
      })

      it("summarizeVocabularyByDate は単語帳で答えた日だけを昇順に、答えた枚数・覚えた数・秒数・その日の最後の答えの時刻で返し、期間の境界ちょうどを含める（境界値）", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
        const otherCard = await insertVocabularyCard(other.id, { lemma: "opt out of" })
        await insertVocabularyReview(user.id, card.id, { activeSeconds: 10, studyDate: "2026-10-04", createdAt: parseIsoDate("2026-10-04T01:00:00.000Z") })
        await insertVocabularyReview(user.id, card.id, { activeSeconds: 10, grade: "remembered", studyDate: "2026-10-05", createdAt: parseIsoDate("2026-10-05T01:00:00.000Z") })
        await insertVocabularyReview(user.id, card.id, { activeSeconds: 20, grade: "forgot", studyDate: "2026-10-05", createdAt: parseIsoDate("2026-10-05T02:30:15.250Z") })
        await insertVocabularyReview(user.id, card.id, { activeSeconds: 5, grade: "remembered", studyDate: "2026-10-11", createdAt: parseIsoDate("2026-10-11T03:00:00.000Z") })
        await insertVocabularyReview(user.id, card.id, { activeSeconds: 10, studyDate: "2026-10-12", createdAt: parseIsoDate("2026-10-12T01:00:00.000Z") })
        await insertVocabularyReview(other.id, otherCard.id, { activeSeconds: 50, studyDate: "2026-10-05", createdAt: parseIsoDate("2026-10-05T09:00:00.000Z") })

        expect(await learningRecordRepository.summarizeVocabularyByDate(user.id, { from: "2026-10-05", to: "2026-10-11" })).toEqual([
          { cardCount: 2, lastReviewedAt: parseIsoDate("2026-10-05T02:30:15.250Z"), rememberedCount: 1, studyDate: "2026-10-05", studySeconds: 30 },
          { cardCount: 1, lastReviewedAt: parseIsoDate("2026-10-11T03:00:00.000Z"), rememberedCount: 1, studyDate: "2026-10-11", studySeconds: 5 },
        ])
      })
    })

    describe("異常系", () => {
      it("他のユーザーの単語帳の答えは、どの集計にも入らない", async () => {
        await insertMixedStudy()
        const other = await insertAttemptUser()

        expect(await learningRecordRepository.findStudyDates(other.id)).toEqual([])
        expect(await learningRecordRepository.summarizeByDate(other.id, { from: "2026-10-01", to: "2026-10-31" })).toEqual([])
        expect(await learningRecordRepository.summarizeTotals(other.id)).toMatchObject({ attemptCount: 0, studySeconds: 0 })
      })

      it("単語帳の答えしか無いユーザーの正答率の集計は 0 件のまま", async () => {
        const user = await insertAttemptUser()
        const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
        await insertVocabularyReview(user.id, card.id)

        expect(await learningRecordRepository.summarizeNoAssistAccuracy(user.id)).toEqual({ correctCount: 0, questionCount: 0 })
        expect(await learningRecordRepository.summarizeAccuracyByQuestionType(user.id)).toEqual([])
      })
    })
  })
})

describe("LearningRecordRepository の XP の元の数", () => {
  const RANGE = { from: "2026-10-05", to: "2026-10-11" }

  const ZERO_COUNTS = {
    grammarSections: { completedCount: 0, firstCorrectCount: 0 },
    grammarTests: { completedCount: 0, gainedCorrectCount: 0 },
    readingFirstSubmissions: { correctCount: 0, submissionCount: 0 },
    readingRepeatSubmissions: { correctCount: 0, submissionCount: 0 },
    vocabularyReviewCount: 0,
  }

  describe("countXpActivities", () => {
    describe("正常系", () => {
      it("問題ごとに submitted_at が一番早い提出を初めて、残りを解き直しに数え、正解の合計を分ける。単語帳は答えの数", async () => {
        const passage = await insertPassageWithQuestions()
        const otherPassage = await insertPassageWithQuestions("Pod Lifecycle")
        const user = await insertAttemptUser()
        /**
         * id の順と submitted_at の順を逆にして、id ではなく submitted_at で初めてを決めることを確かめる
         */
        await createSubmittedAttempt({ correctness: [false, false, false], passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-08", userId: user.id })
        await createSubmittedAttempt({ correctness: [true, true, true], passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-07", userId: user.id })
        await createSubmittedAttempt({ correctness: [true, false, true], passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-06", userId: user.id })
        await createSubmittedAttempt({ correctness: [true, true, false], passageId: otherPassage.id, questionIds: otherPassage.questionIds, studyDate: "2026-10-07", userId: user.id })
        const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
        for (const studyDate of ["2026-10-06", "2026-10-07", "2026-10-07"]) {
          await insertVocabularyReview(user.id, card.id, { studyDate })
        }

        expect(await learningRecordRepository.countXpActivities(user.id)).toEqual({
          grammarSections: { completedCount: 0, firstCorrectCount: 0 },
          grammarTests: { completedCount: 0, gainedCorrectCount: 0 },
          readingFirstSubmissions: { correctCount: 4, submissionCount: 2 },
          readingRepeatSubmissions: { correctCount: 3, submissionCount: 2 },
          vocabularyReviewCount: 3,
        })
      })

      it("submitted_at が同じなら id の小さい方を初めてに数える", async () => {
        const passage = await insertPassageWithQuestions()
        const user = await insertAttemptUser()
        const submittedAt = parseIsoDate("2026-10-07T03:00:00.000Z")
        await createSubmittedAttempt({ correctness: [true, true, true], passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-07", submittedAt, userId: user.id })
        await createSubmittedAttempt({ correctness: [true, false, false], passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-07", submittedAt, userId: user.id })

        expect(await learningRecordRepository.countXpActivities(user.id)).toEqual({
          grammarSections: { completedCount: 0, firstCorrectCount: 0 },
          grammarTests: { completedCount: 0, gainedCorrectCount: 0 },
          readingFirstSubmissions: { correctCount: 3, submissionCount: 1 },
          readingRepeatSubmissions: { correctCount: 1, submissionCount: 1 },
          vocabularyReviewCount: 0,
        })
      })

      it("範囲を渡すと study_date で絞る。範囲の初日と最終日を含み、前日と翌日を含まない。範囲の前に初めて解いた問題の範囲の中の提出は解き直し（境界値）", async () => {
        const passage = await insertPassageWithQuestions()
        const otherPassage = await insertPassageWithQuestions("Pod Lifecycle")
        const user = await insertAttemptUser()
        for (const studyDate of ["2026-10-04", "2026-10-05", "2026-10-11", "2026-10-12"]) {
          await createSubmittedAttempt({ correctness: [true, false, false], passageId: passage.id, questionIds: passage.questionIds, studyDate, userId: user.id })
        }
        await createSubmittedAttempt({ correctness: [true, true, false], passageId: otherPassage.id, questionIds: otherPassage.questionIds, studyDate: "2026-10-11", userId: user.id })
        const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
        for (const studyDate of ["2026-10-04", "2026-10-05", "2026-10-11", "2026-10-12"]) {
          await insertVocabularyReview(user.id, card.id, { studyDate })
        }

        expect(await learningRecordRepository.countXpActivities(user.id, RANGE)).toEqual({
          grammarSections: { completedCount: 0, firstCorrectCount: 0 },
          grammarTests: { completedCount: 0, gainedCorrectCount: 0 },
          readingFirstSubmissions: { correctCount: 2, submissionCount: 1 },
          readingRepeatSubmissions: { correctCount: 2, submissionCount: 2 },
          vocabularyReviewCount: 2,
        })
      })

      it("primary から読んでも同じ結果", async () => {
        const passage = await insertPassageWithQuestions()
        const user = await insertAttemptUser()
        await createSubmittedAttempt({ passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-07", userId: user.id })

        expect(await learningRecordRepository.countXpActivities(user.id, undefined, { fromPrimary: true })).toEqual({
          ...ZERO_COUNTS,
          readingFirstSubmissions: { correctCount: 3, submissionCount: 1 },
        })
      })
    })

    describe("異常系", () => {
      it("挑戦中・期限切れの挑戦と、他のユーザーの挑戦・答えは数えない", async () => {
        const passage = await insertPassageWithQuestions()
        const user = await insertAttemptUser()
        const otherUser = await insertNoiseAttempts(passage.id, passage.questionIds, user.id, "2026-10-07")
        const otherCard = await insertVocabularyCard(otherUser.id, { lemma: "opt out of" })
        await insertVocabularyReview(otherUser.id, otherCard.id, { studyDate: "2026-10-07" })

        expect(await learningRecordRepository.countXpActivities(user.id)).toEqual(ZERO_COUNTS)
        expect(await learningRecordRepository.countXpActivities(user.id, RANGE)).toEqual(ZERO_COUNTS)
      })

      it("何も無ければ全部 0", async () => {
        const user = await insertAttemptUser()

        expect(await learningRecordRepository.countXpActivities(user.id)).toEqual(ZERO_COUNTS)
      })
    })
  })

  describe("countXpActivitiesUntil", () => {
    const UNTIL = parseIsoDate("2026-10-07T05:00:00.000Z")
    const BEFORE_UNTIL = parseIsoDate("2026-10-07T04:00:00.000Z")
    const AFTER_UNTIL = parseIsoDate("2026-10-07T05:00:00.001Z")

    describe("正常系", () => {
      it("提出・単語帳の答え・節の完了・章末テストの採点を、時刻がちょうど until のものまで数え、後のものを数えない（境界値）", async () => {
        const passage = await insertPassageWithQuestions()
        const otherPassage = await insertPassageWithQuestions("Pod Lifecycle")
        const user = await insertAttemptUser()
        const base = { passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-07", userId: user.id }
        await createSubmittedAttempt({ ...base, correctness: [true, true, false], submittedAt: BEFORE_UNTIL })
        await createSubmittedAttempt({ ...base, correctness: [true, true, true], submittedAt: UNTIL })
        await createSubmittedAttempt({ ...base, correctness: [true, true, true], passageId: otherPassage.id, questionIds: otherPassage.questionIds, submittedAt: AFTER_UNTIL })
        const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
        await insertVocabularyReview(user.id, card.id, { studyDate: "2026-10-07", createdAt: UNTIL })
        await insertVocabularyReview(user.id, card.id, { studyDate: "2026-10-07", createdAt: AFTER_UNTIL })
        await insertGrammarProgress(user.id, { completedActivityId: 1, completedAt: UNTIL, completedStudyDate: "2026-10-07", correctCount: 3, sectionKey: "alpha.one" })
        await insertGrammarProgress(user.id, { completedActivityId: 2, completedAt: AFTER_UNTIL, completedStudyDate: "2026-10-07", correctCount: 2, sectionKey: "alpha.two" })
        await insertGrammarActivity(user.id, { correctCount: 5, exerciseCount: 10, kind: "test", sectionKey: "alpha.test", studyDate: "2026-10-07", createdAt: UNTIL })
        await insertGrammarActivity(user.id, { correctCount: 8, exerciseCount: 10, kind: "test", sectionKey: "alpha.test", studyDate: "2026-10-07", createdAt: AFTER_UNTIL })

        expect(await learningRecordRepository.countXpActivitiesUntil(user.id, UNTIL, { fromPrimary: true })).toEqual({
          grammarSections: { completedCount: 1, firstCorrectCount: 3 },
          grammarTests: { completedCount: 1, gainedCorrectCount: 5 },
          readingFirstSubmissions: { correctCount: 2, submissionCount: 1 },
          readingRepeatSubmissions: { correctCount: 3, submissionCount: 1 },
          vocabularyReviewCount: 1,
        })
      })
    })

    describe("異常系", () => {
      it("until より前に記録が無ければ全部 0", async () => {
        const passage = await insertPassageWithQuestions()
        const user = await insertAttemptUser()
        await createSubmittedAttempt({ passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-07", submittedAt: AFTER_UNTIL, userId: user.id })

        expect(await learningRecordRepository.countXpActivitiesUntil(user.id, UNTIL)).toEqual(ZERO_COUNTS)
      })
    })
  })

  describe("findReadingSubmissionFacts", () => {
    describe("正常系", () => {
      it("問題の最初の提出は初めて、後の提出は初めてでない。正解の数・学習した日・提出の時刻を返す", async () => {
        const passage = await insertPassageWithQuestions()
        const user = await insertAttemptUser()
        const first = await createSubmittedAttempt({ correctness: [true, false, true], passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-06", userId: user.id })
        const second = await createSubmittedAttempt({ correctness: [true, true, true], passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-07", userId: user.id })

        expect(await learningRecordRepository.findReadingSubmissionFacts(user.id, first.id)).toEqual({
          correctCount: 2,
          isFirstSubmission: true,
          studyDate: "2026-10-06",
          submittedAt: parseIsoDate("2026-10-06T03:00:00.000Z"),
        })
        expect(await learningRecordRepository.findReadingSubmissionFacts(user.id, second.id, { fromPrimary: true })).toEqual({
          correctCount: 3,
          isFirstSubmission: false,
          studyDate: "2026-10-07",
          submittedAt: parseIsoDate("2026-10-07T03:00:00.000Z"),
        })
      })

      it("submitted_at が同じなら id の小さい方が初めて（countXpActivities と同じ順）", async () => {
        const passage = await insertPassageWithQuestions()
        const user = await insertAttemptUser()
        const submittedAt = parseIsoDate("2026-10-07T03:00:00.000Z")
        const first = await createSubmittedAttempt({ passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-07", submittedAt, userId: user.id })
        const second = await createSubmittedAttempt({ passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-07", submittedAt, userId: user.id })

        expect((await learningRecordRepository.findReadingSubmissionFacts(user.id, first.id))?.isFirstSubmission).toBe(true)
        expect((await learningRecordRepository.findReadingSubmissionFacts(user.id, second.id))?.isFirstSubmission).toBe(false)
      })

      it("同じ問題の挑戦中・期限切れの挑戦と、他のユーザーの先の提出があっても初めて", async () => {
        const passage = await insertPassageWithQuestions()
        const user = await insertAttemptUser()
        await insertNoiseAttempts(passage.id, passage.questionIds, user.id, "2026-10-06")
        const attempt = await createSubmittedAttempt({ passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-07", userId: user.id })

        expect((await learningRecordRepository.findReadingSubmissionFacts(user.id, attempt.id))?.isFirstSubmission).toBe(true)
      })
    })

    describe("異常系", () => {
      it("挑戦中の挑戦・他のユーザーの挑戦・無い ID は null", async () => {
        const passage = await insertPassageWithQuestions()
        const user = await insertAttemptUser()
        const otherUser = await insertAttemptUser()
        const inProgress = await insertReadingAttempt(passage.id, { userId: user.id })
        const othersAttempt = await createSubmittedAttempt({ passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-07", userId: otherUser.id })

        expect(await learningRecordRepository.findReadingSubmissionFacts(user.id, inProgress.id)).toBeNull()
        expect(await learningRecordRepository.findReadingSubmissionFacts(user.id, othersAttempt.id)).toBeNull()
        expect(await learningRecordRepository.findReadingSubmissionFacts(user.id, othersAttempt.id + 1000)).toBeNull()
      })
    })
  })

  describe("findPathCompletions", () => {
    describe("正常系", () => {
      it("そのユーザーの埋まったマスのキーと完了の時刻を返す", async () => {
        const user = await insertAttemptUser()
        await insertPathCompletion(user.id, { completedAt: parseIsoDate("2026-10-07T03:00:00.000Z"), tileKey: "passive-voice.basics", tileKind: "grammar_section" })
        await insertPathCompletion(user.id, {
          celebratedAt: parseIsoDate("2026-10-07T03:10:00.000Z"),
          completedAt: parseIsoDate("2026-10-07T04:00:00.000Z"),
          tileKey: "passive-voice.test",
          tileKind: "grammar_test",
        })

        const completions = await learningRecordRepository.findPathCompletions(user.id)

        expect(completions).toHaveLength(2)
        expect(completions).toEqual(expect.arrayContaining([
          { completedAt: parseIsoDate("2026-10-07T03:00:00.000Z"), tileKey: "passive-voice.basics" },
          { completedAt: parseIsoDate("2026-10-07T04:00:00.000Z"), tileKey: "passive-voice.test" },
        ]))
      })
    })

    describe("異常系", () => {
      it("他のユーザーの埋まったマスは返さない", async () => {
        const user = await insertAttemptUser()
        const otherUser = await insertAttemptUser()
        await insertPathCompletion(otherUser.id, { completedAt: parseIsoDate("2026-10-07T03:00:00.000Z"), tileKey: "passive-voice.basics", tileKind: "grammar_section" })

        expect(await learningRecordRepository.findPathCompletions(user.id)).toEqual([])
      })
    })
  })

  describe("findVocabularyReviewFacts", () => {
    describe("正常系", () => {
      it("client_review_id で学習した日・作った時刻を返す", async () => {
        const user = await insertAttemptUser()
        const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
        const review = await insertVocabularyReview(user.id, card.id, { studyDate: "2026-10-07", createdAt: parseIsoDate("2026-10-07T03:00:00.000Z") })

        expect(await learningRecordRepository.findVocabularyReviewFacts(user.id, review.clientReviewId, { fromPrimary: true })).toEqual({
          studyDate: "2026-10-07",
          createdAt: parseIsoDate("2026-10-07T03:00:00.000Z"),
        })
      })
    })

    describe("異常系", () => {
      it("他のユーザーの同じ client_review_id の答えは返さず、無ければ null", async () => {
        const user = await insertAttemptUser()
        const otherUser = await insertAttemptUser()
        const otherCard = await insertVocabularyCard(otherUser.id, { lemma: "opt out of" })
        const othersReview = await insertVocabularyReview(otherUser.id, otherCard.id)

        expect(await learningRecordRepository.findVocabularyReviewFacts(user.id, othersReview.clientReviewId)).toBeNull()
        expect(await learningRecordRepository.findVocabularyReviewFacts(user.id, crypto.randomUUID())).toBeNull()
      })
    })
  })

  describe("hasActivityBefore", () => {
    const STUDY_DATE = "2026-10-07"
    const BEFORE = parseIsoDate("2026-10-07T03:00:00.000Z")

    describe("正常系", () => {
      it("同じ日のより前の提出があれば true", async () => {
        const passage = await insertPassageWithQuestions()
        const user = await insertAttemptUser()
        await createSubmittedAttempt({ passageId: passage.id, questionIds: passage.questionIds, studyDate: STUDY_DATE, submittedAt: parseIsoDate("2026-10-07T02:59:59.999Z"), userId: user.id })

        expect(await learningRecordRepository.hasActivityBefore(user.id, { before: BEFORE, studyDate: STUDY_DATE })).toBe(true)
      })

      it("同じ日のより前の単語帳の答えがあれば true", async () => {
        const user = await insertAttemptUser()
        const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
        await insertVocabularyReview(user.id, card.id, { studyDate: STUDY_DATE, createdAt: parseIsoDate("2026-10-07T02:59:59.999Z") })

        expect(await learningRecordRepository.hasActivityBefore(user.id, { before: BEFORE, studyDate: STUDY_DATE }, { fromPrimary: true })).toBe(true)
      })
    })

    describe("異常系", () => {
      it("前日の活動・同じ時刻の活動（その活動自身）・同じ日の後の活動・他のユーザーの活動・挑戦中の挑戦だけなら false（境界値）", async () => {
        const passage = await insertPassageWithQuestions()
        const user = await insertAttemptUser()
        const otherUser = await insertAttemptUser()
        await createSubmittedAttempt({ passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-06", submittedAt: parseIsoDate("2026-10-06T03:00:00.000Z"), userId: user.id })
        await createSubmittedAttempt({ passageId: passage.id, questionIds: passage.questionIds, studyDate: STUDY_DATE, submittedAt: BEFORE, userId: user.id })
        await createSubmittedAttempt({ passageId: passage.id, questionIds: passage.questionIds, studyDate: STUDY_DATE, submittedAt: parseIsoDate("2026-10-07T03:00:00.001Z"), userId: user.id })
        await createSubmittedAttempt({ passageId: passage.id, questionIds: passage.questionIds, studyDate: STUDY_DATE, submittedAt: parseIsoDate("2026-10-07T01:00:00.000Z"), userId: otherUser.id })
        await insertReadingAttempt(passage.id, { startedAt: parseIsoDate("2026-10-07T01:00:00.000Z"), userId: user.id })
        const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
        await insertVocabularyReview(user.id, card.id, { studyDate: "2026-10-06", createdAt: parseIsoDate("2026-10-06T03:00:00.000Z") })
        await insertVocabularyReview(user.id, card.id, { studyDate: STUDY_DATE, createdAt: BEFORE })
        await insertVocabularyReview(user.id, card.id, { studyDate: STUDY_DATE, createdAt: parseIsoDate("2026-10-07T04:00:00.000Z") })
        const otherCard = await insertVocabularyCard(otherUser.id, { lemma: "opt out of" })
        await insertVocabularyReview(otherUser.id, otherCard.id, { studyDate: STUDY_DATE, createdAt: parseIsoDate("2026-10-07T01:00:00.000Z") })

        expect(await learningRecordRepository.hasActivityBefore(user.id, { before: BEFORE, studyDate: STUDY_DATE })).toBe(false)
      })
    })
  })

  describe("findStudyDates", () => {
    describe("正常系", () => {
      it("primary から読んでも同じ結果", async () => {
        const passage = await insertPassageWithQuestions()
        const user = await insertAttemptUser()
        await createSubmittedAttempt({ passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-07", userId: user.id })
        const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
        await insertVocabularyReview(user.id, card.id, { studyDate: "2026-10-06" })

        expect(await learningRecordRepository.findStudyDates(user.id, { fromPrimary: true })).toEqual(["2026-10-06", "2026-10-07"])
      })
    })
  })
})

describe("LearningRecordRepository の文法の活動", () => {
  describe("findStudyDates", () => {
    describe("正常系", () => {
      it("文法の答えだけの日も学習した日に入り、挑戦と同じ日は 1 つにまとめる", async () => {
        const passage = await insertPassageWithQuestions()
        const user = await insertAttemptUser()
        await createSubmittedAttempt({ passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-07", userId: user.id })
        await insertGrammarAnswer(user.id, { studyDate: "2026-10-07" })
        await insertGrammarAnswer(user.id, { studyDate: "2026-10-08" })

        expect(await learningRecordRepository.findStudyDates(user.id)).toEqual(["2026-10-07", "2026-10-08"])
      })
    })

    describe("異常系", () => {
      it("ほかのユーザーの文法の活動の日は入らない", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await insertGrammarAnswer(other.id, { studyDate: "2026-10-07" })

        expect(await learningRecordRepository.findStudyDates(user.id)).toEqual([])
      })
    })
  })

  describe("hasActivityBefore", () => {
    const BEFORE = { before: parseIsoDate("2026-10-07T05:00:00.000Z"), studyDate: "2026-10-07" }

    describe("正常系", () => {
      it.each([["complete" as const], ["test" as const]])("同じ日のそれより前の文法の %s があれば true", async (kind) => {
        const user = await insertAttemptUser()
        await insertGrammarActivity(user.id, { createdAt: parseIsoDate("2026-10-07T04:59:59.999Z"), kind, sectionKey: kind === "test" ? "alpha.test" : "alpha.one", studyDate: "2026-10-07" })

        expect(await learningRecordRepository.hasActivityBefore(user.id, BEFORE)).toBe(true)
      })
    })

    describe("異常系", () => {
      it("同じ日のそれより前に文法の答えだけがあっても false（答えはその日の最初を決めない）", async () => {
        const user = await insertAttemptUser()
        await insertGrammarAnswer(user.id, { createdAt: parseIsoDate("2026-10-07T01:00:00.000Z"), studyDate: "2026-10-07" })

        expect(await learningRecordRepository.hasActivityBefore(user.id, BEFORE)).toBe(false)
      })

      it("before ちょうどの完了と、ほかの日の完了は含めない（境界値）", async () => {
        const user = await insertAttemptUser()
        await insertGrammarActivity(user.id, { createdAt: BEFORE.before, kind: "complete", sectionKey: "alpha.one", studyDate: "2026-10-07" })
        await insertGrammarActivity(user.id, { createdAt: parseIsoDate("2026-10-06T01:00:00.000Z"), kind: "complete", sectionKey: "alpha.two", studyDate: "2026-10-06" })

        expect(await learningRecordRepository.hasActivityBefore(user.id, BEFORE)).toBe(false)
      })
    })
  })

  describe("summarizeByDate・summarizeTotals", () => {
    describe("正常系", () => {
      it("文法だけの日にも行を作って秒数を入れ、挑戦と単語帳と文法の秒数を日ごとに足す。累計の秒数にも文法を足す", async () => {
        const passage = await insertPassageWithQuestions()
        const user = await insertAttemptUser()
        await createSubmittedAttempt({ elapsedSeconds: 600, passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-07", userId: user.id })
        const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
        await insertVocabularyReview(user.id, card.id, { activeSeconds: 20, studyDate: "2026-10-07" })
        await insertGrammarAnswer(user.id, { activeSeconds: 100, studyDate: "2026-10-07" })
        await insertGrammarActivity(user.id, { activeSeconds: 15, kind: "complete", sectionKey: "alpha.one", studyDate: "2026-10-07" })
        await insertGrammarAnswer(user.id, { activeSeconds: 90, studyDate: "2026-10-08" })

        const days = await learningRecordRepository.summarizeByDate(user.id, { from: "2026-10-05", to: "2026-10-11" })

        expect(days.map((day) => ({ attemptCount: day.attemptCount, date: day.date, studySeconds: day.studySeconds }))).toEqual([
          { attemptCount: 1, date: "2026-10-07", studySeconds: 600 + 20 + 100 + 15 },
          { attemptCount: 0, date: "2026-10-08", studySeconds: 90 },
        ])
        expect((await learningRecordRepository.summarizeTotals(user.id)).studySeconds).toBe(600 + 20 + 100 + 15 + 90)
      })
    })

    describe("異常系", () => {
      it("範囲の外の日とほかのユーザーの文法の活動は入れない（境界値）", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await insertGrammarAnswer(user.id, { activeSeconds: 10, studyDate: "2026-10-04" })
        await insertGrammarAnswer(user.id, { activeSeconds: 11, studyDate: "2026-10-05" })
        await insertGrammarAnswer(user.id, { activeSeconds: 12, studyDate: "2026-10-11" })
        await insertGrammarAnswer(user.id, { activeSeconds: 13, studyDate: "2026-10-12" })
        await insertGrammarAnswer(other.id, { activeSeconds: 99, studyDate: "2026-10-07" })

        const days = await learningRecordRepository.summarizeByDate(user.id, { from: "2026-10-05", to: "2026-10-11" })

        expect(days.map((day) => ({ date: day.date, studySeconds: day.studySeconds }))).toEqual([
          { date: "2026-10-05", studySeconds: 11 },
          { date: "2026-10-11", studySeconds: 12 },
        ])
      })
    })
  })

  describe("summarizeByDate（文法の節と章末テストの数）", () => {
    describe("正常系", () => {
      it("日ごとに、答え・完了のあった節の数（同じ節は 1 つ。章末テストは数えない）と章末テストの採点の数を返す", async () => {
        const user = await insertAttemptUser()
        await insertGrammarAnswer(user.id, { sectionKey: "alpha.one", studyDate: "2026-10-07" })
        await insertGrammarAnswer(user.id, { sectionKey: "alpha.one", studyDate: "2026-10-07" })
        await insertGrammarActivity(user.id, { kind: "complete", sectionKey: "alpha.one", studyDate: "2026-10-07" })
        await insertGrammarActivity(user.id, { kind: "complete", sectionKey: "alpha.two", studyDate: "2026-10-07" })
        await insertGrammarActivity(user.id, { kind: "test", sectionKey: "alpha.test", studyDate: "2026-10-07" })
        await insertGrammarActivity(user.id, { kind: "test", sectionKey: "alpha.test", studyDate: "2026-10-07" })
        await insertGrammarActivity(user.id, { kind: "test", sectionKey: "alpha.test", studyDate: "2026-10-08" })

        const days = await learningRecordRepository.summarizeByDate(user.id, { from: "2026-10-07", to: "2026-10-08" })

        expect(days.map((day) => ({ date: day.date, grammarSectionCount: day.grammarSectionCount, grammarTestCount: day.grammarTestCount }))).toEqual([
          { date: "2026-10-07", grammarSectionCount: 2, grammarTestCount: 2 },
          { date: "2026-10-08", grammarSectionCount: 0, grammarTestCount: 1 },
        ])
      })
    })
  })

  describe("findGrammarStudyRecords", () => {
    describe("正常系", () => {
      it("学習した日が期間（from と to を含む）の文法の活動を、作った順に返す（境界値）", async () => {
        const user = await insertAttemptUser()
        await insertGrammarAnswer(user.id, { studyDate: "2026-10-04", createdAt: parseIsoDate("2026-10-04T01:00:00.000Z") })
        const answer = await insertGrammarAnswer(user.id, { activeSeconds: 40, isCorrect: false, studyDate: "2026-10-05", createdAt: parseIsoDate("2026-10-05T02:00:00.000Z") })
        const test = await insertGrammarActivity(user.id, {
          answer: { items: [] },
          correctCount: 7,
          createdAt: parseIsoDate("2026-10-11T01:00:00.000Z"),
          exerciseCount: 9,
          kind: "test",
          sectionKey: "alpha.test",
          studyDate: "2026-10-11",
        })
        const complete = await insertGrammarActivity(user.id, { createdAt: parseIsoDate("2026-10-05T03:00:00.000Z"), kind: "complete", sectionKey: "alpha.one", studyDate: "2026-10-05" })
        await insertGrammarAnswer(user.id, { studyDate: "2026-10-12", createdAt: parseIsoDate("2026-10-12T01:00:00.000Z") })

        expect(await learningRecordRepository.findGrammarStudyRecords(user.id, { from: "2026-10-05", to: "2026-10-11" })).toEqual([
          {
            id: answer.id,
            activeSeconds: 40,
            correctCount: null,
            exerciseCount: null,
            isCorrect: false,
            kind: "answer",
            sectionKey: "alpha.one",
            studyDate: "2026-10-05",
            createdAt: parseIsoDate("2026-10-05T02:00:00.000Z"),
          },
          expect.objectContaining({ id: complete.id, isCorrect: null, kind: "complete" }),
          expect.objectContaining({ id: test.id, correctCount: 7, exerciseCount: 9, kind: "test", sectionKey: "alpha.test" }),
        ])
      })
    })

    describe("異常系", () => {
      it("ほかのユーザーの文法の活動は返さない", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await insertGrammarAnswer(other.id, { studyDate: "2026-10-07" })

        expect(await learningRecordRepository.findGrammarStudyRecords(user.id, { from: "2026-10-01", to: "2026-10-31" })).toEqual([])
      })
    })
  })

  describe("countXpActivities（文法の節）", () => {
    /**
     * 完了した日を completedStudyDate、1 回目の正解の数を correctCount にした、完了した節の進み具合の行の値を作る
     */
    const buildCompletedSectionProgress = (sectionKey: string, completedStudyDate: string, correctCount: number) => ({
      completedActivityId: 1,
      completedAt: parseIsoDate(`${completedStudyDate}T03:00:00.000Z`),
      completedStudyDate,
      correctCount,
      sectionKey,
    })

    describe("正常系", () => {
      it("完了した節の数と 1 回目の正解の合計を数え、範囲は完了した日の初日と最終日を含む（境界値）", async () => {
        const user = await insertAttemptUser()
        await insertGrammarProgress(user.id, buildCompletedSectionProgress("alpha.one", "2026-10-04", 3))
        await insertGrammarProgress(user.id, buildCompletedSectionProgress("alpha.two", "2026-10-05", 2))
        await insertGrammarProgress(user.id, buildCompletedSectionProgress("beta.one", "2026-10-11", 1))
        await insertGrammarProgress(user.id, buildCompletedSectionProgress("beta.two", "2026-10-12", 3))

        expect((await learningRecordRepository.countXpActivities(user.id)).grammarSections).toEqual({ completedCount: 4, firstCorrectCount: 9 })
        expect((await learningRecordRepository.countXpActivities(user.id, { from: "2026-10-05", to: "2026-10-11" })).grammarSections)
          .toEqual({ completedCount: 2, firstCorrectCount: 3 })
      })
    })

    describe("異常系", () => {
      it("途中の節・章末テストの行（{章}.test）・ほかのユーザーの節は数えない", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await insertGrammarProgress(user.id, { sectionKey: "alpha.one" })
        await insertGrammarProgress(user.id, { ...buildCompletedSectionProgress("alpha.test", "2026-10-07", 3), exerciseCount: 3 })
        await insertGrammarProgress(other.id, buildCompletedSectionProgress("alpha.one", "2026-10-07", 3))

        expect((await learningRecordRepository.countXpActivities(user.id)).grammarSections).toEqual({ completedCount: 0, firstCorrectCount: 0 })
      })
    })
  })

  describe("findGrammarActivityFacts", () => {
    describe("正常系", () => {
      it("節を完了させた活動は、その節の 1 回目の正解の数と活動の時刻・日を返す", async () => {
        const user = await insertAttemptUser()
        const activity = await insertGrammarActivity(user.id, { createdAt: parseIsoDate("2026-10-07T03:00:00.000Z"), kind: "complete", sectionKey: "alpha.one", studyDate: "2026-10-07" })
        await insertGrammarProgress(user.id, { completedActivityId: activity.id, completedAt: parseIsoDate("2026-10-07T03:00:00.000Z"), completedStudyDate: "2026-10-07", correctCount: 2, sectionKey: "alpha.one" })

        expect(await learningRecordRepository.findGrammarActivityFacts(user.id, activity.clientActivityId)).toEqual({
          activityId: activity.id,
          completedCorrectCount: 2,
          kind: "complete",
          sectionKey: "alpha.one",
          studyDate: "2026-10-07",
          createdAt: parseIsoDate("2026-10-07T03:00:00.000Z"),
        })
      })
    })

    describe("異常系", () => {
      it("節を完了させていない活動（2 回目の完了・答え）と、章末テストを完了させた採点は completedCorrectCount が null", async () => {
        const user = await insertAttemptUser()
        const first = await insertGrammarActivity(user.id, { kind: "complete", sectionKey: "alpha.one", studyDate: "2026-10-07" })
        const second = await insertGrammarActivity(user.id, { kind: "complete", sectionKey: "alpha.one", studyDate: "2026-10-08" })
        await insertGrammarProgress(user.id, { completedActivityId: first.id, completedAt: parseIsoDate("2026-10-07T03:00:00.000Z"), completedStudyDate: "2026-10-07", correctCount: 2, sectionKey: "alpha.one" })
        const answer = await insertGrammarAnswer(user.id)
        const test = await insertGrammarActivity(user.id, { kind: "test", sectionKey: "alpha.test", studyDate: "2026-10-08" })
        await insertGrammarProgress(user.id, { completedActivityId: test.id, completedAt: parseIsoDate("2026-10-08T03:00:00.000Z"), completedStudyDate: "2026-10-08", correctCount: 0, exerciseCount: 0, sectionKey: "alpha.test" })

        for (const activity of [second, answer, test]) {
          expect(await learningRecordRepository.findGrammarActivityFacts(user.id, activity.clientActivityId)).toMatchObject({ completedCorrectCount: null })
        }
      })

      it("ほかのユーザーの client_activity_id なら null", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        const activity = await insertGrammarAnswer(other.id)

        expect(await learningRecordRepository.findGrammarActivityFacts(user.id, activity.clientActivityId)).toBeNull()
      })
    })
  })

  describe("countXpActivities（章末テスト）", () => {
    /**
     * 章末テストの採点（10 問中 correctCount 問正解）の活動を 1 行入れる
     */
    const insertGrammarTestActivity = async (userId: number, sectionKey: string, studyDate: string, correctCount: number) =>
      insertGrammarActivity(userId, { correctCount, exerciseCount: 10, kind: "test", sectionKey, studyDate })

    describe("正常系", () => {
      it("全期間は採点した章の数と最高点の合計、今週は今週の study_date の採点の初めてと伸びだけ（週の月曜・日曜を含み、前の日曜を含まない）", async () => {
        const user = await insertAttemptUser()
        await insertGrammarTestActivity(user.id, "alpha.test", "2026-10-04", 5)
        await insertGrammarTestActivity(user.id, "alpha.test", "2026-10-05", 7)
        await insertGrammarTestActivity(user.id, "alpha.test", "2026-10-06", 6)
        await insertGrammarTestActivity(user.id, "beta.test", "2026-10-11", 4)
        await insertGrammarTestActivity(user.id, "gamma.test", "2026-10-12", 9)

        expect((await learningRecordRepository.countXpActivities(user.id)).grammarTests).toEqual({ completedCount: 3, gainedCorrectCount: 7 + 4 + 9 })
        expect((await learningRecordRepository.countXpActivities(user.id, { from: "2026-10-05", to: "2026-10-11" })).grammarTests)
          .toEqual({ completedCount: 1, gainedCorrectCount: 2 + 4 })
      })
    })

    describe("異常系", () => {
      it("ほかのユーザーの採点と、節の完了・答えは数えない", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await insertGrammarTestActivity(other.id, "alpha.test", "2026-10-07", 8)
        await insertGrammarActivity(user.id, { kind: "complete", sectionKey: "alpha.one", studyDate: "2026-10-07" })
        await insertGrammarAnswer(user.id)

        expect((await learningRecordRepository.countXpActivities(user.id)).grammarTests).toEqual({ completedCount: 0, gainedCorrectCount: 0 })
      })
    })
  })

  describe("findGrammarTestSubmissionFacts", () => {
    describe("正常系", () => {
      it("同じ章の採点の順で、初めてか・それより前の最高点・時刻と日を返す（初めて・上回る・下回る）", async () => {
        const user = await insertAttemptUser()
        const first = await insertGrammarActivity(user.id, { correctCount: 5, exerciseCount: 10, kind: "test", sectionKey: "alpha.test", studyDate: "2026-10-07", createdAt: parseIsoDate("2026-10-07T03:00:00.000Z") })
        await insertGrammarActivity(user.id, { correctCount: 9, exerciseCount: 10, kind: "test", sectionKey: "beta.test", studyDate: "2026-10-07" })
        const second = await insertGrammarActivity(user.id, { correctCount: 7, exerciseCount: 10, kind: "test", sectionKey: "alpha.test", studyDate: "2026-10-08" })
        const third = await insertGrammarActivity(user.id, { correctCount: 6, exerciseCount: 10, kind: "test", sectionKey: "alpha.test", studyDate: "2026-10-09" })

        expect(await learningRecordRepository.findGrammarTestSubmissionFacts(user.id, first.clientActivityId)).toEqual({
          activityId: first.id,
          correctCount: 5,
          isFirstSubmission: true,
          previousBestCorrectCount: null,
          studyDate: "2026-10-07",
          createdAt: parseIsoDate("2026-10-07T03:00:00.000Z"),
        })
        expect(await learningRecordRepository.findGrammarTestSubmissionFacts(user.id, second.clientActivityId))
          .toMatchObject({ correctCount: 7, isFirstSubmission: false, previousBestCorrectCount: 5 })
        expect(await learningRecordRepository.findGrammarTestSubmissionFacts(user.id, third.clientActivityId, { fromPrimary: true }))
          .toMatchObject({ correctCount: 6, isFirstSubmission: false, previousBestCorrectCount: 7 })
      })
    })

    describe("異常系", () => {
      it("答え・節の完了の ID と、ほかのユーザーの採点の ID なら null", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        const answer = await insertGrammarAnswer(user.id)
        const complete = await insertGrammarActivity(user.id, { kind: "complete", sectionKey: "alpha.one", studyDate: "2026-10-07" })
        const othersTest = await insertGrammarActivity(other.id, { correctCount: 3, exerciseCount: 10, kind: "test", sectionKey: "alpha.test", studyDate: "2026-10-07" })

        for (const activity of [answer, complete, othersTest]) {
          expect(await learningRecordRepository.findGrammarTestSubmissionFacts(user.id, activity.clientActivityId)).toBeNull()
        }
      })
    })
  })
})

describe("LearningRecordRepository.findStudyDates（トランザクションの中）", () => {
  class RollbackForTest extends Error {}

  const grammarProgressRepository = new DrizzleGrammarProgressRepository(testDb)
  const transactionRunner = new DrizzleTransactionRunner(testDb)

  describe("正常系", () => {
    it("tx を渡すと、同じトランザクションで入れたまだコミットしていない活動の日が入る", async () => {
      const user = await insertAttemptUser()
      await insertGrammarAnswer(user.id, { studyDate: "2026-10-12" })
      let seen: string[] = []

      await expect(transactionRunner.run(async (tx) => {
        await grammarProgressRepository.insertActivity(
          {
            activeSeconds: 30,
            answer: { choiceIndex: 0, type: "choice" },
            clientActivityId: crypto.randomUUID(),
            correctCount: null,
            exerciseCount: null,
            exerciseKey: "alpha-choice",
            isCorrect: true,
            kind: "answer",
            sectionKey: "alpha.one",
            studyDate: "2026-10-13",
            userId: user.id,
            createdAt: parseIsoDate("2026-10-13T03:00:00.000Z"),
          },
          tx,
        )
        seen = await learningRecordRepository.findStudyDates(user.id, { tx })
        throw new RollbackForTest()
      })).rejects.toThrow(RollbackForTest)

      expect(seen).toEqual(["2026-10-12", "2026-10-13"])
      expect(await learningRecordRepository.findStudyDates(user.id)).toEqual(["2026-10-12"])
    })
  })
})

describe("LearningRecordRepository.hasMultipleActivitiesOn", () => {
  const grammarProgressRepository = new DrizzleGrammarProgressRepository(testDb)
  const transactionRunner = new DrizzleTransactionRunner(testDb)

  /**
   * hasMultipleActivitiesOn をトランザクションの中で呼び、その結果を返す
   */
  const hasMultipleActivitiesOn = async (userId: number, studyDate: string) =>
    transactionRunner.run(async (tx) => learningRecordRepository.hasMultipleActivitiesOn(userId, studyDate, tx))

  describe("正常系", () => {
    it("同じトランザクションで書いたまだコミットしていない行も数える（コミット済みの 1 つと tx で書いた 1 つで true）", async () => {
      const user = await insertAttemptUser()
      await insertGrammarAnswer(user.id, { studyDate: "2026-10-13" })

      const hasMultiple = await transactionRunner.run(async (tx) => {
        await grammarProgressRepository.insertActivity(
          {
            activeSeconds: 30,
            answer: { choiceIndex: 0, type: "choice" },
            clientActivityId: crypto.randomUUID(),
            correctCount: null,
            exerciseCount: null,
            exerciseKey: "alpha-fill",
            isCorrect: true,
            kind: "answer",
            sectionKey: "alpha.one",
            studyDate: "2026-10-13",
            userId: user.id,
            createdAt: parseIsoDate("2026-10-13T03:00:00.000Z"),
          },
          tx,
        )
        return learningRecordRepository.hasMultipleActivitiesOn(user.id, "2026-10-13", tx)
      })

      expect(hasMultiple).toBe(true)
    })

    it("その日の活動が表をまたいで 2 つあれば true（提出した挑戦と文法の答え）", async () => {
      const passage = await insertPassageWithQuestions()
      const user = await insertAttemptUser()
      await createSubmittedAttempt({ passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-13", userId: user.id })
      await insertGrammarAnswer(user.id, { studyDate: "2026-10-13" })

      expect(await hasMultipleActivitiesOn(user.id, "2026-10-13")).toBe(true)
    })

    it("同じ表に 2 つあっても true（文法の答え 2 つ）", async () => {
      const user = await insertAttemptUser()
      await insertGrammarAnswer(user.id, { studyDate: "2026-10-13" })
      await insertGrammarAnswer(user.id, { exerciseKey: "alpha-fill", studyDate: "2026-10-13" })

      expect(await hasMultipleActivitiesOn(user.id, "2026-10-13")).toBe(true)
    })
  })

  describe("異常系", () => {
    it("その日の活動が 1 つなら false（ほかの日・ほかのユーザー・挑戦中と期限切れの挑戦は数えない）", async () => {
      const passage = await insertPassageWithQuestions()
      const user = await insertAttemptUser()
      await insertGrammarAnswer(user.id, { studyDate: "2026-10-13" })
      await insertGrammarAnswer(user.id, { studyDate: "2026-10-12" })
      await insertNoiseAttempts(passage.id, passage.questionIds, user.id, "2026-10-13")

      expect(await hasMultipleActivitiesOn(user.id, "2026-10-13")).toBe(false)
    })
  })
})

describe("LearningRecordRepository.countXpActivitiesByDate", () => {
  const RANGE = { from: "2026-10-05", to: "2026-10-11" }

  /**
   * date の日の、何もしていない XP の元の数を作る。overrides で数を変える
   */
  const buildDailyCounts = (date: string, overrides: Record<string, unknown> = {}) => ({
    date,
    grammarSections: { completedCount: 0, firstCorrectCount: 0 },
    grammarTests: { completedCount: 0, gainedCorrectCount: 0 },
    readingFirstSubmissions: { correctCount: 0, submissionCount: 0 },
    readingRepeatSubmissions: { correctCount: 0, submissionCount: 0 },
    vocabularyReviewCount: 0,
    ...overrides,
  })

  describe("正常系", () => {
    it("countXpActivities と同じ数え方で範囲の日ごとに数え、活動のある日だけを日付の昇順に返す。範囲の初日と最終日を含み、前日と翌日を含まない（境界値）", async () => {
      const passage = await insertPassageWithQuestions()
      const otherPassage = await insertPassageWithQuestions("Pod Lifecycle")
      const user = await insertAttemptUser()
      /**
       * 範囲の前日に初めて解いた問題を初日に解き直す（解き直しに数える）。範囲の最終日に別の問題を初めて解き、翌日にまた解き直す
       */
      await createSubmittedAttempt({ correctness: [true, false, false], passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-04", userId: user.id })
      await createSubmittedAttempt({ correctness: [true, true, false], passageId: passage.id, questionIds: passage.questionIds, studyDate: "2026-10-05", userId: user.id })
      await createSubmittedAttempt({ correctness: [true, true, true], passageId: otherPassage.id, questionIds: otherPassage.questionIds, studyDate: "2026-10-11", userId: user.id })
      await createSubmittedAttempt({ correctness: [true, true, true], passageId: otherPassage.id, questionIds: otherPassage.questionIds, studyDate: "2026-10-12", userId: user.id })
      const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
      for (const studyDate of ["2026-10-04", "2026-10-05", "2026-10-05", "2026-10-12"]) {
        await insertVocabularyReview(user.id, card.id, { studyDate })
      }
      for (const [sectionKey, completedStudyDate, correctCount] of [["alpha.one", "2026-10-04", 3], ["alpha.two", "2026-10-07", 2]] as const) {
        await insertGrammarProgress(user.id, { completedActivityId: 1, completedAt: parseIsoDate(`${completedStudyDate}T03:00:00.000Z`), completedStudyDate, correctCount, sectionKey })
      }
      /**
       * 章末テストは、範囲の前の初めての採点（5 点）の後に範囲の中で 7 点（伸び 2）、別の章を範囲の最終日に初めて 4 点
       */
      for (const [sectionKey, studyDate, correctCount] of [["alpha.test", "2026-10-04", 5], ["alpha.test", "2026-10-06", 7], ["beta.test", "2026-10-11", 4]] as const) {
        await insertGrammarActivity(user.id, { correctCount, exerciseCount: 10, kind: "test", sectionKey, studyDate })
      }

      expect(await learningRecordRepository.countXpActivitiesByDate(user.id, RANGE)).toEqual([
        buildDailyCounts("2026-10-05", { readingRepeatSubmissions: { correctCount: 2, submissionCount: 1 }, vocabularyReviewCount: 2 }),
        buildDailyCounts("2026-10-06", { grammarTests: { completedCount: 0, gainedCorrectCount: 2 } }),
        buildDailyCounts("2026-10-07", { grammarSections: { completedCount: 1, firstCorrectCount: 2 } }),
        buildDailyCounts("2026-10-11", { grammarTests: { completedCount: 1, gainedCorrectCount: 4 }, readingFirstSubmissions: { correctCount: 3, submissionCount: 1 } }),
      ])
    })
  })

  describe("異常系", () => {
    it("挑戦中・期限切れの挑戦と、他のユーザーの挑戦・答え・文法の活動は数えず、何も無ければ空", async () => {
      const passage = await insertPassageWithQuestions()
      const user = await insertAttemptUser()
      const otherUser = await insertNoiseAttempts(passage.id, passage.questionIds, user.id, "2026-10-07")
      const otherCard = await insertVocabularyCard(otherUser.id, { lemma: "opt out of" })
      await insertVocabularyReview(otherUser.id, otherCard.id, { studyDate: "2026-10-07" })
      await insertGrammarActivity(otherUser.id, { correctCount: 8, exerciseCount: 10, kind: "test", sectionKey: "alpha.test", studyDate: "2026-10-07" })

      expect(await learningRecordRepository.countXpActivitiesByDate(user.id, RANGE)).toEqual([])
    })
  })
})

describe("LearningRecordRepository.summarizeReadingByDifficulty", () => {
  describe("正常系", () => {
    it("提出した挑戦の解いた問題の数（重複なし）・正答数・設問数を、難易度の昇順で返し、難易度の無い問題は最後", async () => {
      const user = await insertAttemptUser()
      const publishedAt = parseIsoDate("2026-10-01T03:00:00.000Z")
      const easy = await insertGeneratedPassage({ difficulty: 1, publishedAt, status: "published", title: "Easy" })
      const hard = await insertGeneratedPassage({ difficulty: 3, publishedAt, status: "published", title: "Hard" })
      const unrated = await insertGeneratedPassage({ difficulty: null, publishedAt, status: "published", title: "Unrated" })
      for (const [generated, correctness] of [[hard, [false, false, true]], [easy, [true, false, true]], [easy, [true, true, true]], [unrated, [true, true, false]]] as const) {
        await createSubmittedAttempt({
          correctness: [...correctness],
          passageId: generated.passage.id,
          questionIds: generated.questions.map((question) => question.id),
          studyDate: "2026-10-07",
          userId: user.id,
        })
      }

      expect(await learningRecordRepository.summarizeReadingByDifficulty(user.id)).toEqual([
        { correctCount: 5, difficulty: 1, passageCount: 1, questionCount: 6 },
        { correctCount: 1, difficulty: 3, passageCount: 1, questionCount: 3 },
        { correctCount: 2, difficulty: null, passageCount: 1, questionCount: 3 },
      ])
    })
  })

  describe("異常系", () => {
    it("挑戦中・期限切れの挑戦と他のユーザーの挑戦は数えず、何も無ければ空", async () => {
      const passage = await insertPassageWithQuestions()
      const user = await insertAttemptUser()
      await insertNoiseAttempts(passage.id, passage.questionIds, user.id, "2026-10-07")

      expect(await learningRecordRepository.summarizeReadingByDifficulty(user.id)).toEqual([])
    })
  })
})

/**
 * tagNames のタグを付けたソースの、設問 3 問（要旨・詳細・語義の順）つきの公開中の問題を入れ、問題の行と設問の行を返す
 */
const insertTaggedPassage = async (tagNames: string[], overrides: { title?: string; wordCount?: number } = {}) => {
  const source = await insertPassageSource({ tags: tagNames })
  const document = await insertPassageDocument(source.id)
  const passage = await insertPublishedPassage(document.id, overrides)
  const { questions } = await insertPassageContent(passage.id)
  return { passage, questionIds: questions.map((question) => question.id), questions }
}

describe("LearningRecordRepository.summarizeAccuracyByTag", () => {
  describe("正常系", () => {
    it("提出した挑戦の回答の正答数と設問数を、問題のソースのタグごとに数え、タグが 2 つ付いたソースの問題は両方に数える", async () => {
      const user = await insertAttemptUser()
      const react = await insertTaggedPassage(["react", "frontend"])
      const docker = await insertTaggedPassage(["Docker"])
      await createSubmittedAttempt({ correctness: [true, false, false], passageId: react.passage.id, questionIds: react.questionIds, studyDate: "2026-10-05", userId: user.id })
      await createSubmittedAttempt({ correctness: [true, true, false], passageId: react.passage.id, questionIds: react.questionIds, studyDate: "2026-10-06", userId: user.id })
      await createSubmittedAttempt({ correctness: [false, false, true], passageId: docker.passage.id, questionIds: docker.questionIds, studyDate: "2026-10-06", userId: user.id })

      const counts = await learningRecordRepository.summarizeAccuracyByTag(user.id)

      expect([...counts].sort((left, right) => left.tag.name.localeCompare(right.tag.name))).toEqual([
        { correctCount: 1, questionCount: 3, tag: { id: expect.any(Number), name: "Docker" } },
        { correctCount: 3, questionCount: 6, tag: { id: expect.any(Number), name: "frontend" } },
        { correctCount: 3, questionCount: 6, tag: { id: expect.any(Number), name: "react" } },
      ])
    })
  })

  describe("異常系", () => {
    it("タグの無いソースの問題と、挑戦中・期限切れの挑戦・他のユーザーの挑戦は数えず、何も無ければ空", async () => {
      const user = await insertAttemptUser()
      const untagged = await insertTaggedPassage([])
      const tagged = await insertTaggedPassage(["react"])
      await createSubmittedAttempt({ correctness: [true, false, true], passageId: untagged.passage.id, questionIds: untagged.questionIds, studyDate: "2026-10-05", userId: user.id })
      await insertNoiseAttempts(tagged.passage.id, tagged.questionIds, user.id, "2026-10-05")

      expect(await learningRecordRepository.summarizeAccuracyByTag(user.id)).toEqual([])
    })
  })
})

describe("LearningRecordRepository.findFirstReadingSpeedAttempts", () => {
  const range = { from: "2026-10-05", to: "2026-10-11" }

  describe("正常系", () => {
    it("問題ごとの初めての提出を、秒数・本文の語数・答えなかった設問の数と一緒に学習した日の昇順で返し、解き直しは返さない", async () => {
      const user = await insertAttemptUser()
      const short = await insertTaggedPassage(["react"], { wordCount: 200 })
      const long = await insertTaggedPassage(["react"], { wordCount: 300 })
      await createSubmittedAttempt({ elapsedSeconds: 180, passageId: long.passage.id, questionIds: long.questionIds, studyDate: "2026-10-08", userId: user.id })
      await createSubmittedAttempt({
        correctness: [true, false, false],
        elapsedSeconds: 5,
        passageId: short.passage.id,
        questionIds: short.questionIds,
        selectedChoiceIndexes: [1, null, null],
        studyDate: "2026-10-07",
        userId: user.id,
      })
      await createSubmittedAttempt({ elapsedSeconds: 60, passageId: short.passage.id, questionIds: short.questionIds, studyDate: "2026-10-08", userId: user.id })

      expect(await learningRecordRepository.findFirstReadingSpeedAttempts(user.id, range)).toEqual([
        { elapsedSeconds: 5, studyDate: "2026-10-07", unansweredQuestionCount: 2, wordCount: 200 },
        { elapsedSeconds: 180, studyDate: "2026-10-08", unansweredQuestionCount: 0, wordCount: 300 },
      ])
    })

    it("range の始まりと終わりの日を含み、range の前に初めて解いた問題の range の中の解き直しは返さない", async () => {
      const user = await insertAttemptUser()
      const solvedBefore = await insertTaggedPassage(["react"], { wordCount: 100 })
      const solvedOnFrom = await insertTaggedPassage(["react"], { wordCount: 200 })
      const solvedOnTo = await insertTaggedPassage(["react"], { wordCount: 300 })
      const solvedAfter = await insertTaggedPassage(["react"], { wordCount: 400 })
      await createSubmittedAttempt({ passageId: solvedBefore.passage.id, questionIds: solvedBefore.questionIds, studyDate: "2026-10-04", userId: user.id })
      await createSubmittedAttempt({ passageId: solvedBefore.passage.id, questionIds: solvedBefore.questionIds, studyDate: "2026-10-05", userId: user.id })
      await createSubmittedAttempt({ elapsedSeconds: 100, passageId: solvedOnFrom.passage.id, questionIds: solvedOnFrom.questionIds, studyDate: "2026-10-05", userId: user.id })
      await createSubmittedAttempt({ elapsedSeconds: 150, passageId: solvedOnTo.passage.id, questionIds: solvedOnTo.questionIds, studyDate: "2026-10-11", userId: user.id })
      await createSubmittedAttempt({ passageId: solvedAfter.passage.id, questionIds: solvedAfter.questionIds, studyDate: "2026-10-12", userId: user.id })

      expect(await learningRecordRepository.findFirstReadingSpeedAttempts(user.id, range)).toEqual([
        { elapsedSeconds: 100, studyDate: "2026-10-05", unansweredQuestionCount: 0, wordCount: 200 },
        { elapsedSeconds: 150, studyDate: "2026-10-11", unansweredQuestionCount: 0, wordCount: 300 },
      ])
    })
  })

  describe("異常系", () => {
    it("挑戦中・期限切れの挑戦と他のユーザーの挑戦は返さず、何も無ければ空", async () => {
      const passage = await insertPassageWithQuestions()
      const user = await insertAttemptUser()
      await insertNoiseAttempts(passage.id, passage.questionIds, user.id, "2026-10-07")

      expect(await learningRecordRepository.findFirstReadingSpeedAttempts(user.id, range)).toEqual([])
    })
  })
})

describe("LearningRecordRepository.findMissedQuestions", () => {
  describe("正常系", () => {
    it("設問ごとに最後に答えた回答が不正解の設問を、その提出の新しい順（同じ挑戦なら設問の順）に返し、後で正解した設問は返さない", async () => {
      const user = await insertAttemptUser()
      const first = await insertTaggedPassage(["react"], { title: "First passage" })
      const second = await insertTaggedPassage(["react"], { title: "Second passage" })
      await createSubmittedAttempt({ correctness: [false, false, true], passageId: first.passage.id, questionIds: first.questionIds, studyDate: "2026-10-05", userId: user.id })
      const retry = await createSubmittedAttempt({ correctness: [true, false, false], passageId: first.passage.id, questionIds: first.questionIds, studyDate: "2026-10-06", userId: user.id })
      const latest = await createSubmittedAttempt({ correctness: [false, true, true], passageId: second.passage.id, questionIds: second.questionIds, studyDate: "2026-10-07", userId: user.id })

      const result = await learningRecordRepository.findMissedQuestions(user.id, 10)

      expect(result).toEqual({
        items: [
          {
            attempt: { id: latest.id, passageId: second.passage.id, studyDate: "2026-10-07" },
            isPassagePublished: true,
            passageTitle: "Second passage",
            question: { id: second.questions[0].id, prompt: second.questions[0].prompt, type: "main_idea" },
          },
          {
            attempt: { id: retry.id, passageId: first.passage.id, studyDate: "2026-10-06" },
            isPassagePublished: true,
            passageTitle: "First passage",
            question: { id: first.questions[1].id, prompt: first.questions[1].prompt, type: "detail" },
          },
          {
            attempt: { id: retry.id, passageId: first.passage.id, studyDate: "2026-10-06" },
            isPassagePublished: true,
            passageTitle: "First passage",
            question: { id: first.questions[2].id, prompt: first.questions[2].prompt, type: "vocabulary" },
          },
        ],
        totalCount: 3,
      })
    })

    it("先頭の limit 件だけを返し、全部の数は返さない分も数える", async () => {
      const user = await insertAttemptUser()
      const passage = await insertTaggedPassage(["react"])
      await createSubmittedAttempt({ correctness: [false, false, false], passageId: passage.passage.id, questionIds: passage.questionIds, studyDate: "2026-10-05", userId: user.id })

      const result = await learningRecordRepository.findMissedQuestions(user.id, 2)

      expect(result.items.map((item) => item.question.id)).toEqual(passage.questionIds.slice(0, 2))
      expect(result.totalCount).toBe(3)
    })

    it("公開を終えた問題の設問も返し、公開中かを添える", async () => {
      const user = await insertAttemptUser()
      const published = await insertTaggedPassage(["react"])
      const unpublished = await insertTaggedPassage(["react"])
      await createSubmittedAttempt({ correctness: [false, true, true], passageId: published.passage.id, questionIds: published.questionIds, studyDate: "2026-10-05", userId: user.id })
      await createSubmittedAttempt({ correctness: [false, true, true], passageId: unpublished.passage.id, questionIds: unpublished.questionIds, studyDate: "2026-10-06", userId: user.id })
      await testDb.update(passages).set({ status: "draft" }).where(eq(passages.id, unpublished.passage.id))

      const result = await learningRecordRepository.findMissedQuestions(user.id, 10)

      expect(result.items.map((item) => [item.attempt.passageId, item.isPassagePublished])).toEqual([
        [unpublished.passage.id, false],
        [published.passage.id, true],
      ])
    })
  })

  describe("異常系", () => {
    it("どの設問にも最後に正解していれば、空で全部の数は 0", async () => {
      const user = await insertAttemptUser()
      const passage = await insertTaggedPassage(["react"])
      await createSubmittedAttempt({ correctness: [false, false, false], passageId: passage.passage.id, questionIds: passage.questionIds, studyDate: "2026-10-05", userId: user.id })
      await createSubmittedAttempt({ passageId: passage.passage.id, questionIds: passage.questionIds, studyDate: "2026-10-06", userId: user.id })

      expect(await learningRecordRepository.findMissedQuestions(user.id, 10)).toEqual({ items: [], totalCount: 0 })
    })

    it("他のユーザーの間違えた回答は数えない", async () => {
      const user = await insertAttemptUser()
      const otherUser = await insertAttemptUser()
      const passage = await insertTaggedPassage(["react"])
      await createSubmittedAttempt({ correctness: [false, false, false], passageId: passage.passage.id, questionIds: passage.questionIds, studyDate: "2026-10-05", userId: otherUser.id })
      await insertReadingAttempt(passage.passage.id, { startedAt: parseIsoDate("2026-10-05T01:00:00.000Z"), userId: user.id })

      expect(await learningRecordRepository.findMissedQuestions(user.id, 10)).toEqual({ items: [], totalCount: 0 })
    })
  })
})

describe("LearningRecordRepository.countWeeklyMissionActivities", () => {
  const WEEK = { from: "2026-10-05", to: "2026-10-11" }

  /**
   * 完了した日を completedStudyDate にした、完了した節・章末テストの進み具合の行の値を作る
   */
  const buildCompletedProgress = (sectionKey: string, completedStudyDate: string) => ({
    completedActivityId: 1,
    completedAt: parseIsoDate(`${completedStudyDate}T03:00:00.000Z`),
    completedStudyDate,
    correctCount: 0,
    sectionKey,
  })

  describe("正常系", () => {
    it("週の初日と最終日を含め、提出（初めてと解き直し）・単語帳の答え・節と章末テストの完了を数え、前日と翌日を含まない（境界値）", async () => {
      const passage = await insertPassageWithQuestions()
      const user = await insertAttemptUser()
      for (const studyDate of ["2026-10-04", "2026-10-05", "2026-10-11", "2026-10-12"]) {
        await createSubmittedAttempt({ passageId: passage.id, questionIds: passage.questionIds, studyDate, userId: user.id })
      }
      const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
      for (const studyDate of ["2026-10-04", "2026-10-05", "2026-10-11", "2026-10-11", "2026-10-12"]) {
        await insertVocabularyReview(user.id, card.id, { studyDate })
      }
      await insertGrammarProgress(user.id, buildCompletedProgress("alpha.one", "2026-10-05"))
      await insertGrammarProgress(user.id, buildCompletedProgress("alpha.test", "2026-10-11"))
      await insertGrammarProgress(user.id, buildCompletedProgress("alpha.two", "2026-10-04"))
      await insertGrammarProgress(user.id, buildCompletedProgress("beta.one", "2026-10-12"))

      expect(await learningRecordRepository.countWeeklyMissionActivities(user.id, WEEK)).toEqual({ grammar: 2, reading: 2, vocabulary: 3 })
    })
  })

  describe("異常系", () => {
    it("提出していない挑戦（挑戦中・期限切れ）・完了していない節と、ほかのユーザーの行は数えない", async () => {
      const passage = await insertPassageWithQuestions()
      const user = await insertAttemptUser()
      const otherUser = await insertNoiseAttempts(passage.id, passage.questionIds, user.id, "2026-10-07")
      const otherCard = await insertVocabularyCard(otherUser.id, { lemma: "opt out of" })
      await insertVocabularyReview(otherUser.id, otherCard.id, { studyDate: "2026-10-07" })
      await insertGrammarProgress(otherUser.id, buildCompletedProgress("alpha.one", "2026-10-07"))
      await insertGrammarProgress(user.id, { sectionKey: "alpha.one" })

      expect(await learningRecordRepository.countWeeklyMissionActivities(user.id, WEEK)).toEqual({ grammar: 0, reading: 0, vocabulary: 0 })
    })
  })
})
