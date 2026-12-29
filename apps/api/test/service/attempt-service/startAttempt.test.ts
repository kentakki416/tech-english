import { PLAN_LIMITS, type UserSubscription } from "@repo/domain"

import type { UserSubscriptionRepository } from "../../../src/repository"
import { type InProgressAttemptView, startAttempt } from "../../../src/service/attempt-service"
import { FakeEventTracker } from "../../fixture/fake-event-tracker"
import { createMockPassageRepository, createMockReadingAttemptRepository } from "../../fixture/passage-repository-mock"

import {
  ALIVE_SINCE,
  buildAttempt,
  buildAttemptContent,
  createMockUserRepository,
  EXPECTED_ATTRIBUTION,
  EXPECTED_BLOCKS_WITHOUT_SEGMENTS,
  EXPECTED_QUESTIONS,
  FIXED_NOW,
  USER,
} from "./fixtures"

const passageRepository = createMockPassageRepository()
const readingAttemptRepository = createMockReadingAttemptRepository()
const userRepository = createMockUserRepository()
const userSubscriptionRepository = {
  findByUserId: vi.fn<UserSubscriptionRepository["findByUserId"]>(),
  upsert: vi.fn<UserSubscriptionRepository["upsert"]>(),
}
const repo = { passageRepository, readingAttemptRepository, userRepository, userSubscriptionRepository }

const eventTracker = new FakeEventTracker()
const DEPS = { eventTracker, promoProUntil: null }

const INPUT = { now: FIXED_NOW, passageId: 1, userId: 7 }

const PRIMARY = { fromPrimary: true }

/**
 * USER の期限なしの Pro の購読（FIXED_NOW より前に始まった）
 */
const PRO_SUBSCRIPTION: UserSubscription = {
  id: 1,
  billingInterval: null,
  cancelAtPeriodEnd: false,
  endsAt: null,
  note: null,
  plan: "pro",
  source: "manual",
  startsAt: new Date("2026-10-01T00:00:00.000Z"),
  status: "active",
  stripeSubscriptionId: null,
  trialEndsAt: null,
  userId: 7,
  createdAt: new Date("2026-10-01T00:00:00.000Z"),
  updatedAt: new Date("2026-10-01T00:00:00.000Z"),
}

/**
 * 挑戦中が無い公開中の問題を新しく始めようとしている状態にする（作れたら id 302 の挑戦中を返す）
 */
const setupNewPassageStart = () => {
  passageRepository.findAttemptContentById.mockResolvedValue(buildAttemptContent())
  readingAttemptRepository.findAliveInProgress.mockResolvedValue(null)
  readingAttemptRepository.createInProgress.mockResolvedValue(buildAttempt({ id: 302, startedAt: FIXED_NOW }))
}

/**
 * startAttempt の結果から解答中の形を取り出す。ok でなければ throw する
 */
const extractView = (result: Awaited<ReturnType<typeof startAttempt>>): InProgressAttemptView => {
  if (!result.ok) throw new Error("Expected ok result")
  return result.value.view
}

describe("startAttempt", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    eventTracker.inputs.length = 0
    userRepository.findById.mockResolvedValue(USER)
    userSubscriptionRepository.findByUserId.mockResolvedValue(null)
    readingAttemptRepository.expireStale.mockResolvedValue(0)
    readingAttemptRepository.hasAttempted.mockResolvedValue(false)
    readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(0)
  })

  describe("正常系", () => {
    it("挑戦中が無ければ公開中の問題の制限時間で挑戦中を作り、isCreated: true で解答中の形を返す", async () => {
      passageRepository.findAttemptContentById.mockResolvedValue(buildAttemptContent({ timeLimitSeconds: 240 }))
      readingAttemptRepository.findAliveInProgress.mockResolvedValue(null)
      readingAttemptRepository.createInProgress.mockResolvedValue(
        buildAttempt({ id: 302, startedAt: FIXED_NOW, timeLimitSeconds: 240 }),
      )

      const result = await startAttempt(INPUT, repo, DEPS)

      expect(result).toEqual({
        ok: true,
        value: {
          isCreated: true,
          view: {
            id: 302,
            attribution: EXPECTED_ATTRIBUTION,
            blocks: EXPECTED_BLOCKS_WITHOUT_SEGMENTS.map((block) => ({ ...block, segments: expect.any(Array) })),
            expiresAt: new Date("2026-10-14T00:00:00.000Z"),
            glossary: [
              {
                id: 101,
                lemma: "stay in sync with",
                meaningJa: "〜と同期した状態を保つ",
                noteJa: null,
                partOfSpeech: "熟語",
                surface: "stay in sync with",
              },
              {
                id: 103,
                lemma: "opt out of",
                meaningJa: "〜をやめる、（既定の動作を）無効にする",
                noteJa: null,
                partOfSpeech: "熟語",
                surface: "opt out of",
              },
            ],
            passage: { id: 1, difficulty: 2, isPublished: true, title: "Synchronizing with Effects", wordCount: 60 },
            questions: EXPECTED_QUESTIONS,
            serverNow: FIXED_NOW,
            startedAt: FIXED_NOW,
            status: "in_progress",
            timeLimitSeconds: 240,
          },
        },
      })
      expect(readingAttemptRepository.createInProgress).toHaveBeenCalledWith({
        passageId: 1,
        startedAt: FIXED_NOW,
        timeLimitSeconds: 240,
        userId: 7,
      })
    })

    it("本文をセグメントに分け、語義設問の対象語句（escape hatch）は用語集にもセグメントの glossaryEntryId にも無い。設問に正解・解説・根拠が無い", async () => {
      passageRepository.findAttemptContentById.mockResolvedValue(buildAttemptContent())
      readingAttemptRepository.findAliveInProgress.mockResolvedValue(buildAttempt())

      const view = extractView(await startAttempt(INPUT, repo, DEPS))

      expect(view.blocks.map((block) => block.segments.flatMap((segment) => segment.glossaryEntryId ?? []))).toEqual([
        [],
        [101],
        [],
        [],
        [103],
      ])
      expect(view.blocks[3]?.segments).toEqual([])
      expect(view.blocks[4]?.segments).toEqual([
        { canLookUp: false, kind: "word", text: "You" },
        { kind: "space", text: " " },
        { canLookUp: false, kind: "word", text: "can" },
        { kind: "space", text: " " },
        { canLookUp: true, glossaryEntryId: 103, kind: "word", text: "opt out of" },
        { kind: "space", text: " " },
        { canLookUp: true, kind: "word", text: "re-running" },
        { kind: "space", text: " " },
        { canLookUp: false, kind: "word", text: "an" },
        { kind: "space", text: " " },
        { canLookUp: true, kind: "word", text: "Effect" },
        { kind: "space", text: " " },
        { canLookUp: false, kind: "word", text: "by" },
        { kind: "space", text: " " },
        { canLookUp: true, kind: "word", text: "specifying" },
        { kind: "space", text: " " },
        { canLookUp: false, kind: "word", text: "a" },
        { kind: "space", text: " " },
        { canLookUp: true, kind: "word", text: "dependency" },
        { kind: "space", text: " " },
        { canLookUp: true, kind: "word", text: "array" },
        { kind: "punct", text: "." },
      ])
      expect(view.blocks[1]?.segments).toEqual(
        expect.arrayContaining([{ canLookUp: true, kind: "word", text: "escape" }, { canLookUp: true, kind: "word", text: "hatch" }]),
      )
      expect(view.glossary.map((entry) => entry.id)).toEqual([101, 103])
      expect(view.questions).toEqual(EXPECTED_QUESTIONS)
      const serialized = JSON.stringify(view)
      expect(serialized).not.toContain("correctChoiceIndex")
      expect(serialized).not.toContain("explanationJa")
      expect(serialized).not.toContain("evidence")
    })

    it("用語集の語句はほかの段落の同じ表記も glossaryEntryId を持ち、語義設問の対象語句（escape hatch）はほかの段落でも普通の単語になる", async () => {
      const blocks = buildAttemptContent().passage.blocks.map((block, index) =>
        index === 2 ? { ...block, text: "Use an escape hatch only when you need to stay in sync with a server." } : block,
      )
      passageRepository.findAttemptContentById.mockResolvedValue(buildAttemptContent({ blocks }))
      readingAttemptRepository.findAliveInProgress.mockResolvedValue(buildAttempt())

      const view = extractView(await startAttempt(INPUT, repo, DEPS))

      expect(view.blocks.map((block) => block.segments.flatMap((segment) => segment.glossaryEntryId ?? []))).toEqual([
        [],
        [101],
        [101],
        [],
        [103],
      ])
      expect(view.blocks[2]?.segments).toEqual(
        expect.arrayContaining([{ canLookUp: true, kind: "word", text: "escape" }, { canLookUp: true, kind: "word", text: "hatch" }]),
      )
    })

    it("語義設問の対象語句と表記が同じ別の項目も用語集から外し、対象語句の位置に意味が出ない", async () => {
      const content = buildAttemptContent()
      const blocks = content.passage.blocks.map((block, index) =>
        index === 2 ? { ...block, text: "Use an escape hatch only when you need it." } : block,
      )
      const vocabularyTargetEntry = content.glossary.find((entry) => entry.id === 102)
      if (!vocabularyTargetEntry) throw new Error("Expected glossary entry 102")
      const sameSurfaceEntry = { ...vocabularyTargetEntry, id: 104, blockIndex: 2, endOffset: 19, startOffset: 7 }
      passageRepository.findAttemptContentById.mockResolvedValue({
        ...content,
        glossary: [...content.glossary, sameSurfaceEntry],
        passage: { ...content.passage, blocks },
      })
      readingAttemptRepository.findAliveInProgress.mockResolvedValue(buildAttempt())

      const view = extractView(await startAttempt(INPUT, repo, DEPS))

      expect(view.blocks.map((block) => block.segments.flatMap((segment) => segment.glossaryEntryId ?? []))).toEqual([
        [],
        [101],
        [],
        [],
        [103],
      ])
      expect(view.glossary.map((entry) => entry.id)).toEqual([101, 103])
    })

    it("期限内の挑戦中があれば isCreated: false でそれを返し（制限時間は開始時点の値）、挑戦中を作らない", async () => {
      passageRepository.findAttemptContentById.mockResolvedValue(buildAttemptContent({ timeLimitSeconds: 240 }))
      readingAttemptRepository.findAliveInProgress.mockResolvedValue(buildAttempt({ id: 301, timeLimitSeconds: 180 }))

      const result = await startAttempt(INPUT, repo, DEPS)

      expect(result.ok && result.value.isCreated).toBe(false)
      expect(result.ok && result.value.view).toMatchObject({
        id: 301,
        expiresAt: new Date("2026-10-13T10:00:00.000Z"),
        startedAt: new Date("2026-10-12T10:00:00.000Z"),
        timeLimitSeconds: 180,
      })
      expect(readingAttemptRepository.createInProgress).not.toHaveBeenCalled()
    })

    it("期限切れの更新（expireStale）を、挑戦中を探すより先に、そのユーザーと 24 時間前の境目で呼ぶ。挑戦中は primary から探す", async () => {
      passageRepository.findAttemptContentById.mockResolvedValue(buildAttemptContent())
      readingAttemptRepository.findAliveInProgress.mockResolvedValue(buildAttempt())

      await startAttempt(INPUT, repo, DEPS)

      expect(readingAttemptRepository.expireStale).toHaveBeenCalledWith(7, ALIVE_SINCE)
      expect(readingAttemptRepository.findAliveInProgress).toHaveBeenCalledWith(7, 1, ALIVE_SINCE, PRIMARY)
      const [expireOrder] = readingAttemptRepository.expireStale.mock.invocationCallOrder
      const [findOrder] = readingAttemptRepository.findAliveInProgress.mock.invocationCallOrder
      expect(expireOrder).toBeLessThan(findOrder ?? 0)
    })

    it("非公開に戻された問題でも、期限内の挑戦中があれば再開できる", async () => {
      passageRepository.findAttemptContentById.mockResolvedValue(buildAttemptContent({ status: "draft" }))
      readingAttemptRepository.findAliveInProgress.mockResolvedValue(buildAttempt())

      const result = await startAttempt(INPUT, repo, DEPS)

      expect(result.ok && result.value.isCreated).toBe(false)
      expect(readingAttemptRepository.createInProgress).not.toHaveBeenCalled()
    })

    it("同時に開始されて createInProgress が null なら、先に作られた挑戦中を isCreated: false で返す", async () => {
      passageRepository.findAttemptContentById.mockResolvedValue(buildAttemptContent())
      readingAttemptRepository.findAliveInProgress
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(buildAttempt({ id: 305, startedAt: new Date("2026-10-12T23:59:59.000Z") }))
      readingAttemptRepository.createInProgress.mockResolvedValue(null)

      const result = await startAttempt(INPUT, repo, DEPS)

      expect(result.ok && result.value.isCreated).toBe(false)
      expect(result.ok && result.value.view.id).toBe(305)
      expect(readingAttemptRepository.findAliveInProgress).toHaveBeenCalledTimes(2)
    })

    it("最初の確認も、同時に開始されたときの読み直しも、read replica の遅れで見失わないよう primary から読む", async () => {
      passageRepository.findAttemptContentById.mockResolvedValue(buildAttemptContent())
      readingAttemptRepository.findAliveInProgress
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(buildAttempt({ id: 305 }))
      readingAttemptRepository.createInProgress.mockResolvedValue(null)

      await startAttempt(INPUT, repo, DEPS)

      expect(readingAttemptRepository.findAliveInProgress.mock.calls).toEqual([
        [7, 1, ALIVE_SINCE, PRIMARY],
        [7, 1, ALIVE_SINCE, PRIMARY],
      ])
    })

    it("新しく作れたときは読み直さない", async () => {
      passageRepository.findAttemptContentById.mockResolvedValue(buildAttemptContent())
      readingAttemptRepository.findAliveInProgress.mockResolvedValue(null)
      readingAttemptRepository.createInProgress.mockResolvedValue(buildAttempt({ id: 302, startedAt: FIXED_NOW }))

      await startAttempt(INPUT, repo, DEPS)

      expect(readingAttemptRepository.findAliveInProgress.mock.calls).toEqual([[7, 1, ALIVE_SINCE, PRIMARY]])
    })

    it("1 日の上限は、そのユーザーの購読と、その問題に挑戦したことがあるかと、ユーザーのタイムゾーンの今日に始めた新しい問題の数で決め、ユーザーと挑戦の 2 つは primary から読む", async () => {
      setupNewPassageStart()

      await startAttempt(INPUT, repo, DEPS)

      expect(userRepository.findById).toHaveBeenCalledWith(7, PRIMARY)
      expect(userSubscriptionRepository.findByUserId).toHaveBeenCalledWith(7)
      expect(readingAttemptRepository.hasAttempted).toHaveBeenCalledWith(7, 1, PRIMARY)
      expect(readingAttemptRepository.countNewPassagesStartedOn).toHaveBeenCalledWith(7, { now: FIXED_NOW, timeZone: "Asia/Tokyo" }, PRIMARY)
    })

    it("Free で今日の新しい問題が上限の 1 つ手前なら作る（境界値）", async () => {
      setupNewPassageStart()
      readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(PLAN_LIMITS.dailyNewPassages - 1)

      const result = await startAttempt(INPUT, repo, DEPS)

      expect(result.ok && result.value.isCreated).toBe(true)
      expect(eventTracker.inputs).toEqual([])
    })

    it("Free で上限に達していても、前に挑戦した問題なら作る（解き直しは数えない）", async () => {
      setupNewPassageStart()
      readingAttemptRepository.hasAttempted.mockResolvedValue(true)
      readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(PLAN_LIMITS.dailyNewPassages)

      const result = await startAttempt(INPUT, repo, DEPS)

      expect(result.ok && result.value.isCreated).toBe(true)
      expect(eventTracker.inputs).toEqual([])
    })

    it("Pro の購読があれば、上限に達していても作る", async () => {
      setupNewPassageStart()
      userSubscriptionRepository.findByUserId.mockResolvedValue(PRO_SUBSCRIPTION)
      readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(PLAN_LIMITS.dailyNewPassages)

      const result = await startAttempt(INPUT, repo, DEPS)

      expect(result.ok && result.value.isCreated).toBe(true)
    })

    it("全員 Pro の期間の中なら、購読が無く上限に達していても作る", async () => {
      setupNewPassageStart()
      readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(PLAN_LIMITS.dailyNewPassages)

      const result = await startAttempt(INPUT, repo, { eventTracker, promoProUntil: new Date("2026-10-14T00:00:00.000Z") })

      expect(result.ok && result.value.isCreated).toBe(true)
    })

    it("期限内の挑戦中を再開するときは、上限を確かめない", async () => {
      passageRepository.findAttemptContentById.mockResolvedValue(buildAttemptContent())
      readingAttemptRepository.findAliveInProgress.mockResolvedValue(buildAttempt())
      readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(PLAN_LIMITS.dailyNewPassages)

      const result = await startAttempt(INPUT, repo, DEPS)

      expect(result.ok && result.value.isCreated).toBe(false)
      expect(readingAttemptRepository.countNewPassagesStartedOn).not.toHaveBeenCalled()
    })
  })

  describe("異常系", () => {
    it("ユーザーが居なければ 401 を返し、期限切れの更新も挑戦中の作成もしない", async () => {
      userRepository.findById.mockResolvedValue(null)

      const result = await startAttempt(INPUT, repo, DEPS)

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 401, type: "UNAUTHORIZED" }), ok: false })
      expect(readingAttemptRepository.expireStale).not.toHaveBeenCalled()
      expect(readingAttemptRepository.createInProgress).not.toHaveBeenCalled()
    })

    it("問題が無ければ 404 を返し、挑戦中を作らない", async () => {
      passageRepository.findAttemptContentById.mockResolvedValue(null)

      const result = await startAttempt(INPUT, repo, DEPS)

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 404, type: "NOT_FOUND" }), ok: false })
      expect(readingAttemptRepository.createInProgress).not.toHaveBeenCalled()
    })

    it.each([
      ["draft"],
      ["rejected"],
    ] as const)("%s の問題で挑戦中が無ければ 404 を返し、挑戦中を作らない", async (status) => {
      passageRepository.findAttemptContentById.mockResolvedValue(buildAttemptContent({ status }))
      readingAttemptRepository.findAliveInProgress.mockResolvedValue(null)

      const result = await startAttempt(INPUT, repo, DEPS)

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 404, type: "NOT_FOUND" }), ok: false })
      expect(readingAttemptRepository.createInProgress).not.toHaveBeenCalled()
    })

    it("状態は公開中でも、公開中なら必ずある列が欠けて isPublished が false の問題で挑戦中が無ければ 404 を返し、挑戦中を作らない", async () => {
      passageRepository.findAttemptContentById.mockResolvedValue({ ...buildAttemptContent({ publishedAt: null }), isPublished: false })
      readingAttemptRepository.findAliveInProgress.mockResolvedValue(null)

      const result = await startAttempt(INPUT, repo, DEPS)

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 404, type: "NOT_FOUND" }), ok: false })
      expect(readingAttemptRepository.createInProgress).not.toHaveBeenCalled()
    })

    it("Free で今日の新しい問題が上限に達していて、前に挑戦の無い問題なら 403 で上限・残り・次の日の始まりを返し、作らずに plan_limit_reached を送る（境界値）", async () => {
      setupNewPassageStart()
      readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(PLAN_LIMITS.dailyNewPassages)

      const result = await startAttempt(INPUT, repo, DEPS)

      expect(result).toEqual({
        error: {
          details: [
            {
              code: "daily_new_passage_limit",
              message: expect.any(String),
              meta: { limit: PLAN_LIMITS.dailyNewPassages, remaining: 0, resets_at: "2026-10-13T15:00:00.000Z" },
              path: [],
            },
          ],
          message: expect.any(String),
          statusCode: 403,
          type: "FORBIDDEN",
        },
        ok: false,
      })
      expect(readingAttemptRepository.createInProgress).not.toHaveBeenCalled()
      expect(eventTracker.inputs).toEqual([
        {
          name: "plan_limit_reached",
          properties: { limit: "daily_new_passage_limit", max: PLAN_LIMITS.dailyNewPassages, used: PLAN_LIMITS.dailyNewPassages },
          source: "api",
          userId: 7,
        },
      ])
    })

    it("同時に始められて上限を超えていても、残りは 0 にして 403 を返す", async () => {
      setupNewPassageStart()
      readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(PLAN_LIMITS.dailyNewPassages + 1)

      const result = await startAttempt(INPUT, repo, DEPS)

      expect(result.ok ? null : result.error.details?.[0]?.meta).toEqual({
        limit: PLAN_LIMITS.dailyNewPassages,
        remaining: 0,
        resets_at: "2026-10-13T15:00:00.000Z",
      })
    })

    it("上限に達していても、公開中でない問題は 404 を返す（403 にしない）", async () => {
      passageRepository.findAttemptContentById.mockResolvedValue(buildAttemptContent({ status: "draft" }))
      readingAttemptRepository.findAliveInProgress.mockResolvedValue(null)
      readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(PLAN_LIMITS.dailyNewPassages)

      const result = await startAttempt(INPUT, repo, DEPS)

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 404, type: "NOT_FOUND" }), ok: false })
      expect(eventTracker.inputs).toEqual([])
    })

    it("上限の確認で今日の新しい問題を数えられなければ、throw をそのまま伝え、挑戦中を作らない", async () => {
      setupNewPassageStart()
      readingAttemptRepository.countNewPassagesStartedOn.mockRejectedValue(new Error("connection lost"))

      await expect(startAttempt(INPUT, repo, DEPS)).rejects.toThrow()
      expect(readingAttemptRepository.createInProgress).not.toHaveBeenCalled()
    })

    it("createInProgress が null なのに挑戦中も見つからなければ throw する", async () => {
      passageRepository.findAttemptContentById.mockResolvedValue(buildAttemptContent())
      readingAttemptRepository.findAliveInProgress.mockResolvedValue(null)
      readingAttemptRepository.createInProgress.mockResolvedValue(null)

      await expect(startAttempt(INPUT, repo, DEPS)).rejects.toThrow()
    })
  })
})
