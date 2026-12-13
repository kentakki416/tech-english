declare const transactionContextBrand: unique symbol

/**
 * Service から見て中身の無い**不透明トークン**。構造を持たない brand 型にしているのは、
 * Drizzle のトランザクションを公開すると service / controller が永続化技術に
 * 型付けされてしまうため。実体を解決するのは Repository 実装だけ。
 */
export type TransactionContext = {
  readonly [transactionContextBrand]: true
}

export type TransactionOptions = {
  /**
   * トランザクションの中で行のロックを待つ上限（ミリ秒）。超えたら待っていたクエリが失敗し、トランザクションごと巻き戻る。省くと DB の既定（待ち続ける）
   */
  lockTimeoutMs?: number
}

export interface TransactionRunner {
  /**
   * fn を 1 つのトランザクションの中で実行し、fn の戻り値を返す。fn の中で Repository に `tx` を渡した書き込みは、
   * すべてそのトランザクションで実行され、fn が throw すると全部巻き戻る
   */
  run<T>(fn: (tx: TransactionContext) => Promise<T>, options?: TransactionOptions): Promise<T>
}
