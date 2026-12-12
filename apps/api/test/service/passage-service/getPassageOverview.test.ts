import { PLAN_LIMITS } from "@repo/domain"

import { getPassageOverview } from "../../../src/service/passage-service"
import { createMockPassageRepository, createMockReadingAttemptRepository } from "../../fixture/passage-repository-mock"
import { buildUserSubscription, createMockUserRepository, createMockUserSubscriptionRepository, USER } from "../plan-service/fixtures"

import { buildInProgressAttempt, buildPublishedSummary, buildUnpublishedAttemptContent, FIXED_NOW } from "./fixtures"

const passageRepository = createMockPassageRepository()
const readingAttemptRepository = createMockReadingAttemptRepository()
const userRepository = createMockUserRepository()
const userSubscriptionRepository = createMockUserSubscriptionRepository()
const repo = { passageRepository, readingAttemptRepository, userRepository, userSubscriptionRepository }

const DEPS = { promoProUntil: null }

const INPUT = { now: FIXED_NOW, passageId: 1, userId: 7 }

/**
 * 東京の FIXED_NOW の次の日の始まり
 */
const NEXT_DAY_START = new Date("2026-10-13T15:00:00.000Z")

/**
 * Free で今日の新しい問題がまだ無く、前に挑戦の無い問題の上限
 */
const FRESH_FREE_LIMIT = {
  hasAttemptedPassage: false,
  isReached: false,
  limit: PLAN_LIMITS.dailyNewPassages,
  remaining: PLAN_LIMITS.dailyNewPassages,
  resetsAt: NEXT_DAY_START,
}

/**
 * buildPublishedSummary / buildUnpublishedAttemptContent のソース・問題から作った出典
 */
const EXPECTED_ATTRIBUTION = {
  commitSha: "3f9c2a1b4d5e6f708192a3b4c5d6e7f809102a3b",
  licenseSpdx: "CC-BY-4.0",
  licenseUrl: "https://github.com/reactjs/react.dev/blob/main/LICENSE-DOCS.md",
  pageUrl: "https://react.dev/learn/synchronizing-with-effects",
  permalinkUrl:
    "https://github.com/reactjs/react.dev/blob/3f9c2a1b4d5e6f708192a3b4c5d6e7f809102a3b/src/content/learn/synchronizing-with-effects.md",
  retrievedAt: new Date("2026-10-10T03:00:00.000Z"),
  sourceKind: "docs",
  sourceName: "React 公式ドキュメント",
}

describe("getPassageOverview", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    userRepository.findById.mockResolvedValue(USER)
    userSubscriptionRepository.findByUserId.mockResolvedValue(null)
    readingAttemptRepository.hasAttempted.mockResolvedValue(false)
    readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(0)
  })

  describe("正常系", () => {
    it("公開中の問題は概要・出典・サーバーの現在時刻を canStart: true で返し、挑戦中が無ければ inProgressAttempt は null", async () => {
      const summary = buildPublishedSummary(1)
      passageRepository.findPublishedById.mockResolvedValue(summary)
      readingAttemptRepository.findAliveInProgress.mockResolvedValue(null)

      const result = await getPassageOverview(INPUT, repo, DEPS)

      expect(result).toEqual({
        ok: true,
        value: {
          attribution: EXPECTED_ATTRIBUTION,
          canStart: true,
          dailyNewPassageLimit: FRESH_FREE_LIMIT,
          inProgressAttempt: null,
          passage: summary.passage,
          questionCount: 3,
          serverNow: FIXED_NOW,
          tags: ["react"],
        },
      })
      expect(readingAttemptRepository.findAliveInProgress).toHaveBeenCalledWith(7, 1, new Date("2026-10-12T00:00:00.000Z"))
      expect(passageRepository.findAttemptContentById).not.toHaveBeenCalled()
    })

    it("期限内の挑戦中があれば、開始の 24 時間後を expiresAt にして返す", async () => {
      passageRepository.findPublishedById.mockResolvedValue(buildPublishedSummary(1))
      readingAttemptRepository.findAliveInProgress.mockResolvedValue(
        buildInProgressAttempt({ id: 301, startedAt: new Date("2026-10-12T10:00:00.000Z") }),
      )

      const result = await getPassageOverview(INPUT, repo, DEPS)

      expect(result.ok && result.value.canStart).toBe(true)
      expect(result.ok && result.value.inProgressAttempt).toEqual({
        expiresAt: new Date("2026-10-13T10:00:00.000Z"),
        id: 301,
        startedAt: new Date("2026-10-12T10:00:00.000Z"),
      })
    })

    it("公開中でなくても期限内の自分の挑戦中があれば、問題の内容から再開用の概要を canStart: false で返す（制限時間は挑戦の開始時点の値）", async () => {
      passageRepository.findPublishedById.mockResolvedValue(null)
      readingAttemptRepository.findAliveInProgress.mockResolvedValue(
        buildInProgressAttempt({ id: 301, startedAt: new Date("2026-10-12T10:00:00.000Z"), timeLimitSeconds: 180 }),
      )
      /**
       * 非公開の間に制限時間が 240 秒に直された
       */
      passageRepository.findAttemptContentById.mockResolvedValue(buildUnpublishedAttemptContent({ timeLimitSeconds: 240 }))
      readingAttemptRepository.hasAttempted.mockResolvedValue(true)

      const result = await getPassageOverview(INPUT, repo, DEPS)

      expect(result).toEqual({
        ok: true,
        value: {
          attribution: EXPECTED_ATTRIBUTION,
          canStart: false,
          dailyNewPassageLimit: { ...FRESH_FREE_LIMIT, hasAttemptedPassage: true },
          inProgressAttempt: {
            expiresAt: new Date("2026-10-13T10:00:00.000Z"),
            id: 301,
            startedAt: new Date("2026-10-12T10:00:00.000Z"),
          },
          passage: { id: 1, difficulty: 2, timeLimitSeconds: 180, title: "Synchronizing with Effects", wordCount: 60 },
          questionCount: 3,
          serverNow: FIXED_NOW,
          tags: ["react"],
        },
      })
      expect(passageRepository.findAttemptContentById).toHaveBeenCalledWith(1)
    })
  })

  describe("1 日の新しい問題の上限", () => {
    beforeEach(() => {
      passageRepository.findPublishedById.mockResolvedValue(buildPublishedSummary(1))
      readingAttemptRepository.findAliveInProgress.mockResolvedValue(null)
    })

    it("Free で今日の新しい問題が上限に達していれば、前に挑戦の無い問題は isReached: true・残り 0 で返す。挑戦は read replica から読む", async () => {
      readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(PLAN_LIMITS.dailyNewPassages)

      const result = await getPassageOverview(INPUT, repo, DEPS)

      expect(result.ok && result.value.dailyNewPassageLimit).toEqual({ ...FRESH_FREE_LIMIT, isReached: true, remaining: 0 })
      expect(readingAttemptRepository.hasAttempted).toHaveBeenCalledWith(7, 1, undefined)
      expect(readingAttemptRepository.countNewPassagesStartedOn).toHaveBeenCalledWith(7, { now: FIXED_NOW, timeZone: "Asia/Tokyo" }, undefined)
    })

    it("Free で上限に達していても、前に挑戦した問題は hasAttemptedPassage: true・isReached: false で返す", async () => {
      readingAttemptRepository.hasAttempted.mockResolvedValue(true)
      readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(PLAN_LIMITS.dailyNewPassages)

      const result = await getPassageOverview(INPUT, repo, DEPS)

      expect(result.ok && result.value.dailyNewPassageLimit).toEqual({ ...FRESH_FREE_LIMIT, hasAttemptedPassage: true, remaining: 0 })
    })

    it.each([
      ["Pro の購読がある", () => userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription()), DEPS],
      ["全員 Pro の期間の中", () => undefined, { promoProUntil: new Date("2026-10-14T00:00:00.000Z") }],
    ])("%sなら、上限に達していても dailyNewPassageLimit は null", async (_label, setup, deps) => {
      setup()
      readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(PLAN_LIMITS.dailyNewPassages)

      const result = await getPassageOverview(INPUT, repo, deps)

      expect(result.ok && result.value.dailyNewPassageLimit).toBeNull()
    })
  })

  describe("異常系", () => {
    it("ユーザーが居なければ 401 を返す", async () => {
      passageRepository.findPublishedById.mockResolvedValue(buildPublishedSummary(1))
      readingAttemptRepository.findAliveInProgress.mockResolvedValue(null)
      userRepository.findById.mockResolvedValue(null)

      const result = await getPassageOverview(INPUT, repo, DEPS)

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 401, type: "UNAUTHORIZED" }), ok: false })
    })

    it("公開中でなく、期限内の自分の挑戦中も無ければ 404 を返し、問題の内容を読まない", async () => {
      passageRepository.findPublishedById.mockResolvedValue(null)
      readingAttemptRepository.findAliveInProgress.mockResolvedValue(null)

      const result = await getPassageOverview(INPUT, repo, DEPS)

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 404, type: "NOT_FOUND" }), ok: false })
      expect(passageRepository.findAttemptContentById).not.toHaveBeenCalled()
    })

    it("公開中でない問題の挑戦中があるのに問題が見つからなければ throw する", async () => {
      passageRepository.findPublishedById.mockResolvedValue(null)
      readingAttemptRepository.findAliveInProgress.mockResolvedValue(buildInProgressAttempt())
      passageRepository.findAttemptContentById.mockResolvedValue(null)

      await expect(getPassageOverview(INPUT, repo, DEPS)).rejects.toThrow()
    })
  })
})
