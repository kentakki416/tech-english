import type { TransactionContext, TransactionRunner } from "../../src/repository"

import type { FakeEventTracker } from "./fake-event-tracker"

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
