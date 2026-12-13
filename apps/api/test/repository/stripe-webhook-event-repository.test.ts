import { DrizzleStripeWebhookEventRepository } from "../../src/repository/drizzle/stripe-webhook-event-repository"
import { DrizzleTransactionRunner } from "../../src/repository/drizzle/transaction-runner"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../controller/setup"

const stripeWebhookEventRepository = new DrizzleStripeWebhookEventRepository(testDb)
const transactionRunner = new DrizzleTransactionRunner(testDb)

const PROCESSED_AT = new Date("2026-12-01T00:00:00.000Z")
const EVENT = { eventId: "evt_1", eventType: "customer.subscription.updated" }

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("StripeWebhookEventRepository", () => {
  describe("record・exists", () => {
    describe("正常系", () => {
      it("初めてのイベントは覚えて true を返し、その後は覚えている", async () => {
        const isFirst = await transactionRunner.run(async (tx) => stripeWebhookEventRepository.record(EVENT, PROCESSED_AT, tx))

        expect(isFirst).toBe(true)
        expect(await stripeWebhookEventRepository.exists(EVENT.eventId)).toBe(true)
      })
    })

    describe("異常系", () => {
      it("同じイベントの 2 回目は何もせず false を返す", async () => {
        await transactionRunner.run(async (tx) => stripeWebhookEventRepository.record(EVENT, PROCESSED_AT, tx))

        const isFirst = await transactionRunner.run(async (tx) => stripeWebhookEventRepository.record(EVENT, PROCESSED_AT, tx))

        expect(isFirst).toBe(false)
      })

      it("覚えていないイベントは exists が false。巻き戻したトランザクションで覚えたものも覚えていない", async () => {
        await expect(transactionRunner.run(async (tx) => {
          await stripeWebhookEventRepository.record(EVENT, PROCESSED_AT, tx)
          throw new Error("rollback")
        })).rejects.toThrow()

        expect(await stripeWebhookEventRepository.exists(EVENT.eventId)).toBe(false)
        expect(await stripeWebhookEventRepository.exists("evt_missing")).toBe(false)
      })
    })
  })
})
