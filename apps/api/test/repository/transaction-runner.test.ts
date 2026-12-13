import { DrizzleTransactionRunner } from "../../src/repository/drizzle/transaction-runner"
import { DrizzleUserRepository } from "../../src/repository/drizzle/user-repository"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../controller/setup"

const transactionRunner = new DrizzleTransactionRunner(testDb)
const userRepository = new DrizzleUserRepository(testDb)

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("TransactionRunner", () => {
  describe("正常系", () => {
    it("callback が成功すると、tx を渡した書き込みが commit される", async () => {
      const created = await transactionRunner.run(async (tx) =>
        userRepository.create({ email: "commit@example.com" }, tx))

      expect(await userRepository.findById(created.id)).toEqual(created)
    })
  })

  describe("異常系", () => {
    it("callback が throw すると、tx を渡した書き込みが rollback される", async () => {
      await expect(
        transactionRunner.run(async (tx) => {
          await userRepository.create({ email: "rollback@example.com" }, tx)
          throw new Error("rollback")
        }),
      ).rejects.toThrow("rollback")

      expect(await userRepository.findByEmail("rollback@example.com")).toBeNull()
    })

    it("lockTimeoutMs を渡すと、ほかのトランザクションが持つ行のロックを待ち続けずに throw する（lock_not_available）", async () => {
      const user = await userRepository.create({ email: "lock@example.com" })
      let markLocked: () => void = () => undefined
      const locked = new Promise<void>((resolve) => {
        markLocked = resolve
      })
      let releaseLock: () => void = () => undefined
      const released = new Promise<void>((resolve) => {
        releaseLock = resolve
      })
      const holder = transactionRunner.run(async (tx) => {
        await userRepository.lockUser(user.id, tx)
        markLocked()
        await released
      })
      await locked

      await expect(
        transactionRunner.run(async (tx) => userRepository.lockUser(user.id, tx), { lockTimeoutMs: 100 }),
      ).rejects.toMatchObject({ cause: expect.objectContaining({ code: "55P03" }) })

      releaseLock()
      await holder
    })
  })
})
