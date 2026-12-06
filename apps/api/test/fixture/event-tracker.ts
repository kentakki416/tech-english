import type { FakeEventTracker } from "@repo/events"

import type { TransactionContext, TransactionRunner } from "../../src/repository"

/**
 * callback が返った時点（コミットの前）で、まだイベントを送っていないことを確かめる TransactionRunner
 */
export const createTransactionRunnerExpectingNoEvents = (tx: TransactionContext, eventTracker: FakeEventTracker): TransactionRunner => ({
  run: vi.fn(async (fn) => {
    const result = await fn(tx)
    expect(eventTracker.inputs).toEqual([])
    return result
  }),
})
