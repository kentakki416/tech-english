import { eq, stripeCustomers } from "@repo/db"

import { DrizzleStripeCustomerRepository } from "../../src/repository/drizzle/stripe-customer-repository"
import { DrizzleTransactionRunner } from "../../src/repository/drizzle/transaction-runner"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../controller/setup"
import { insertAttemptUser } from "../fixture/passage"

const stripeCustomerRepository = new DrizzleStripeCustomerRepository(testDb)
const transactionRunner = new DrizzleTransactionRunner(testDb)

const FIRST_TRIAL_AT = new Date("2026-12-01T00:00:00.000Z")

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("StripeCustomerRepository", () => {
  describe("create", () => {
    describe("正常系", () => {
      it("行を作って返す。体験はまだ使っていない", async () => {
        const user = await insertAttemptUser()

        const customer = await stripeCustomerRepository.create({ stripeCustomerId: "cus_new", userId: user.id })

        expect(customer).toEqual({
          id: expect.any(Number),
          stripeCustomerId: "cus_new",
          trialUsedAt: null,
          userId: user.id,
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        })
      })

      it("ユーザーの行がもうあれば作らずに、ある行を返す", async () => {
        const user = await insertAttemptUser()
        await stripeCustomerRepository.create({ stripeCustomerId: "cus_first", userId: user.id })

        const customer = await stripeCustomerRepository.create({ stripeCustomerId: "cus_second", userId: user.id })

        expect(customer).toMatchObject({ stripeCustomerId: "cus_first", userId: user.id })
        expect(await testDb.$count(stripeCustomers, eq(stripeCustomers.userId, user.id))).toBe(1)
      })
    })
  })

  describe("findByUserId・findByStripeCustomerId", () => {
    describe("正常系", () => {
      it("ユーザーと顧客 ID のどちらでも、その行を返す", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await stripeCustomerRepository.create({ stripeCustomerId: "cus_other", userId: other.id })
        const created = await stripeCustomerRepository.create({ stripeCustomerId: "cus_target", userId: user.id })

        expect(await stripeCustomerRepository.findByUserId(user.id)).toEqual(created)
        expect(await stripeCustomerRepository.findByStripeCustomerId("cus_target")).toEqual(created)
      })
    })

    describe("異常系", () => {
      it("行が無ければ null", async () => {
        const user = await insertAttemptUser()

        expect(await stripeCustomerRepository.findByUserId(user.id)).toBeNull()
        expect(await stripeCustomerRepository.findByStripeCustomerId("cus_missing")).toBeNull()
      })
    })
  })

  describe("markTrialUsed", () => {
    describe("正常系", () => {
      it("体験を使った時刻を覚え、2 回目は最初の時刻のまま変えない", async () => {
        const user = await insertAttemptUser()
        await stripeCustomerRepository.create({ stripeCustomerId: "cus_trial", userId: user.id })

        await transactionRunner.run(async (tx) => stripeCustomerRepository.markTrialUsed(user.id, FIRST_TRIAL_AT, tx))
        await transactionRunner.run(async (tx) => stripeCustomerRepository.markTrialUsed(user.id, new Date("2026-12-20T00:00:00.000Z"), tx))

        expect(await stripeCustomerRepository.findByUserId(user.id)).toMatchObject({ trialUsedAt: FIRST_TRIAL_AT })
      })
    })
  })
})
