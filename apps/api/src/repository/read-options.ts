import type { TransactionContext } from "./transaction"

/**
 * fromPrimary が true なら、read replica の遅れを避けて primary から読む
 */
export type ReadOptions = { fromPrimary?: boolean }

/**
 * tx を渡すと、そのトランザクションで書いたばかりの行も見える（fromPrimary より優先する）
 */
export type TransactionReadOptions = ReadOptions & { tx?: TransactionContext }
