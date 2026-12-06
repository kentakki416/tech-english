import type { TransactionContext } from "./transaction"

/**
 * fromPrimary: true は read replica の遅れを避けて primary から読む
 * （書き込みの直後の読み直しや、同時操作で書き込めなかった後の読み直しに使う）
 */
export type ReadOptions = { fromPrimary?: boolean }

/**
 * tx を渡すと、そのトランザクションで書いたばかりの行も見える（fromPrimary より優先する）
 */
export type TransactionReadOptions = ReadOptions & { tx?: TransactionContext }
